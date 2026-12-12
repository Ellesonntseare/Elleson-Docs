import {csvRows,mergeNodes,cleanWhite} from './studio-data.mjs'
const $=id=>document.getElementById(id)
const make=tag=>document.createElement(tag)
const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const xml=s=>new DOMParser().parseFromString(s,'application/xml')
const serialize=x=>new XMLSerializer().serializeToString(x)
export function installActions({app,show,items,notice,panel,action,link,safe}){
 function field(name,type='text',value=''){
  const row=make('label'),input=make('input');row.textContent=name;input.type=type;input.value=value;row.append(input);items.append(row);return input
 }
 function hint(s){const p=make('p');p.textContent=s;items.append(p)}
 async function currentBytes(){
  await app.pending()
  const d=app.get()
  return (await app.request('/api/save/'+d.id+'?transfer=1')).arrayBuffer()
 }
 async function preview(row,b){
  const versions=await (await app.request('/api/library/'+row.id+'/versions')).json()
  if(!versions.length||!b.isConnected)return
  const data=await (await app.request('/api/library/'+row.id+'/preview/'+versions[0].id)).arrayBuffer()
  if(/\.pdf$/i.test(row.filename)){
   const doc=await app.pdfjs.getDocument({data}).promise
   try{b.prepend(await render(doc,1,160))}finally{await doc.destroy()}
  }else{
   const {wordText}=await import('./conversion-runtime.mjs'),pre=make('pre');pre.textContent=wordText(new Uint8Array(data)).slice(0,480);b.prepend(pre)
  }
 }
 async function render(doc,i,width){
  const p=await doc.getPage(i),v=p.getViewport({scale:1}),frame=p.getViewport({scale:Math.min(width/v.width,2048/v.height)})
  const c=make('canvas');c.width=Math.ceil(frame.width);c.height=Math.ceil(frame.height)
  await p.render({canvas:c,viewport:frame}).promise
  return c
 }
 async function blank(){
  const doc=app.pdf(),d=app.get(),version=d.contentVersion,found=[]
  if(!doc)return
  show('Review blank pages')
  for(let i=1;i<=doc.numPages;i++){
   if(!panel.open||app.pdf()!==doc)return
   notice.textContent='Checking page '+i+' of '+doc.numPages
   if(d.marks?.some(m=>m.page===i))continue
   const p=await doc.getPage(i)
   if((await p.getAnnotations()).length||(await p.getTextContent()).items.some(t=>t.str?.trim()))continue
   const c=await render(doc,i,720)
   if(!cleanWhite(c.getContext('2d').getImageData(0,0,c.width,c.height).data))continue
   const input=field('Page '+i,'checkbox');input.checked=true;found.push([input,i-1])
  }
  notice.textContent=found.length?'Review selected pages before removing them.':'No blank pages detected.'
  if(found.length)action('Remove selected pages',async()=>{
   const pages=found.filter(([b])=>b.checked).map(([,n])=>n)
   if(!pages.length||pages.length===doc.numPages)throw Error('Select pages and keep at least one.')
   if(app.pdf()!==doc||app.get()?.contentVersion!==version)throw Error('Scan again after changes.')
   if(!confirm('Remove pages '+pages.map(n=>n+1).join(', ')+'?'))return
   if(await app.edit({kind:'pages',action:'delete',pages,version}))panel.close()
  })
 }
 function merge(){
  show('Mail merge')
  hint('Use {{Name}} in your Word document. Import a CSV with matching column names to create individual Word files.')
  const id=app.get()?.id,input=field('Recipients','file');input.accept='.csv'
  action('Create Word files',async()=>{
   if(!input.files[0]||id!==app.get()?.id)throw Error('Choose a CSV for this document.')
   const rows=csvRows(await input.files[0].text())
   const bytes=await currentBytes()
   if(rows.length>150||bytes.byteLength*rows.length>120000000)throw Error('Use a smaller batch of recipients.')
   const output=new window.JSZip()
   for(const [i,row] of rows.entries()){
    if(!panel.open)return
    const zip=await window.JSZip.loadAsync(bytes)
    let matches=0
    for(const f of zip.file(/^word\/(document|header\d+|footer\d+)\.xml$/)){
     const x=xml(await f.async('string'))
     for(const p of x.getElementsByTagNameNS(ns,'p'))matches+=mergeNodes([...p.getElementsByTagNameNS(ns,'t')].filter(n=>n.closest('p')===p||!n.closest('p')),row)
     zip.file(f.name,serialize(x))
    }
    if(!matches)throw Error('Insert a field such as {{Name}} in the document first.')
    output.file('Letter '+(i+1)+'.docx',await zip.generateAsync({type:'uint8array',compression:'DEFLATE'}))
    notice.textContent='Prepared '+(i+1)+' of '+rows.length
   }
   await app.downloadBytes(new Response(await output.generateAsync({type:'uint8array'})),'Merged letters.zip')
  })
 }
 function style(){
  show('Page & table design')
  const id=app.get().id,bg=field('Paper colour','color','#ffffff'),border=field('Border colour','color','#173451'),edge=field('Page borders','checkbox'),grid=field('Table borders','checkbox'),shade=field('Shade first rows','checkbox'),header=field('Table heading colour','color','#c9f6ee')
  action('Open styled copy',async()=>{
   if(id!==app.get()?.id)throw Error('The active document changed.')
   const zip=await window.JSZip.loadAsync(await currentBytes()),x=xml(await zip.file('word/document.xml').async('string'))
   function child(parent,name,attrs={},first=false){
    let el=[...parent.children].find(n=>n.localName===name&&n.namespaceURI===ns)
    if(!el){el=x.createElementNS(ns,'w:'+name);if(first)parent.prepend(el);else parent.append(el)}
    for(const [k,v] of Object.entries(attrs))el.setAttributeNS(ns,'w:'+k,v)
    return el
   }
   child(x.documentElement,'background',{color:bg.value.slice(1)},true)
   const lines=(el,inside)=>{for(const side of ['top','left','bottom','right',...(inside?['insideH','insideV']:[])])child(el,side,{val:'single',sz:'8',space:inside?'0':'16',color:border.value.slice(1)})}
   if(edge.checked)for(const s of x.getElementsByTagNameNS(ns,'sectPr'))lines(child(s,'pgBorders',{offsetFrom:'page'}),false)
   for(const t of x.getElementsByTagNameNS(ns,'tbl')){
    if(grid.checked)lines(child(child(t,'tblPr',{},true),'tblBorders'),true)
    const row=t.getElementsByTagNameNS(ns,'tr')[0]
    if(shade.checked&&row)for(const c of row.getElementsByTagNameNS(ns,'tc'))child(child(c,'tcPr',{},true),'shd',{val:'clear',fill:header.value.slice(1)})
   }
   zip.file('word/document.xml',serialize(x))
   await app.open('Styled copy.docx',await zip.generateAsync({type:'uint8array',compression:'DEFLATE'}));panel.close()
  })
 }
 async function split(){
  const existing=document.querySelector('.studio-split')
  if(existing){existing.remove();panel.close();return}
  show('Open alongside')
  const input=field('Reference file','file');input.accept='.pdf,.docx'
  action('Open reference',async()=>{
   const f=input.files[0];if(!f)throw Error('Choose a reference document.')
   const box=make('aside');box.className='studio-split'
   const close=make('button');close.textContent='Close reference';box.append(close)
   const data=await f.arrayBuffer()
   if(/\.pdf$/i.test(f.name)){
    const doc=await app.pdfjs.getDocument({data}).promise
    let number=1
    const canvas=make('div')
    const load=async n=>{number=n;const c=await render(doc,n,900);if(number===n)canvas.replaceChildren(c)}
    for(const [label,d] of [['Previous',-1],['Next',1]]){const b=make('button');b.textContent=label;b.onclick=safe(()=>load(Math.max(1,Math.min(doc.numPages,number+d))));box.append(b)}
    box.append(canvas);await load(1);close.onclick=()=>{doc.destroy();box.remove()}
   }else{
    const {wordText}=await import('./conversion-runtime.mjs'),pre=make('pre');pre.style.whiteSpace='pre-wrap';pre.textContent=wordText(new Uint8Array(data));box.append(pre);close.onclick=()=>box.remove()
   }
   $('workspace').append(box);panel.close()
  })
 }
 async function screenshot(){
  show('Long screenshot to PDF')
  const input=field('Screenshot','file');input.accept='image/png,image/jpeg,image/webp'
  action('Create PDF',async()=>{
   if(!input.files[0])throw Error('Select a screenshot.')
   const image=await createImageBitmap(input.files[0])
   try{
    const {PDFDocument}=await import('./conversion-runtime.mjs'),doc=await PDFDocument.create()
    const slice=Math.max(1,Math.floor(image.width*842/595)),canvas=make('canvas');canvas.width=Math.min(1800,image.width)
    for(let y=0;y<image.height;y+=slice){
     const h=Math.min(slice,image.height-y);canvas.height=Math.ceil(h*canvas.width/image.width)
     canvas.getContext('2d').drawImage(image,0,y,image.width,h,0,0,canvas.width,canvas.height)
     const png=await doc.embedPng(await (await new Promise(r=>canvas.toBlob(r))).arrayBuffer())
     const height=h*595/image.width
     doc.addPage([595,842]).drawImage(png,{x:0,y:842-height,width:595,height})
    }
    await app.open('Screenshot.pdf',await doc.save());panel.close()
   }finally{image.close()}
  })
 }
 function dictate(){
  const doc=app.get(),index=app.selected()
  show('Voice typing')
  const text=make('textarea');text.rows=5;text.placeholder='Tap the microphone on your keyboard to dictate.';items.append(text);text.focus()
  const insert=async()=>{
   if(doc?.id!==app.get()?.id||!text.value.trim())throw Error('Check the document and dictated text.')
   if(doc.lines){
    const line=doc.lines[index];if(!line)throw Error('Select a paragraph before dictating.')
    if(await app.edit({kind:'word',index,structureVersion:doc.structureVersion||0,before:line.text,value:(line.text+' '+text.value).trim()}))await app.renderWord()
   }else{await navigator.clipboard.writeText(text.value);app.setMode('text');app.status('Tap the page and paste the dictated text.')}
   panel.close()
  }
  action(doc?.lines?'Append to paragraph':'Copy for PDF',insert)
  if(window.EllesonAndroid?.dictate){
   window.studioSpeech=s=>{if(panel.open&&text.isConnected)text.value=s}
   action('Start dictation',()=>window.EllesonAndroid.dictate())
  }else if(window.webkitSpeechRecognition)action('Start dictation',()=>{
   const speech=new webkitSpeechRecognition();speech.onresult=e=>text.value=e.results[0][0].transcript;speech.onerror=()=>notice.textContent='Use your keyboard microphone instead.';speech.start()
  })
 }
 function tools(){
  action('Screenshot to PDF',screenshot)
  if(app.get()?.lines){action('Mail merge',merge);action('Page & table design',style)}
  if(app.pdf()&&app.get()?.extension==='pdf')action('Find blank pages',blank)
  if(app.get()){action('Dictate',dictate);action('Split screen',split)}
 }
 function settings(){if(window.EllesonAndroid?.configureLock)action('Biometric app lock',()=>window.EllesonAndroid.configureLock())}
 return {preview,split,merge,blank,dictate,settings,tools,style}
}
