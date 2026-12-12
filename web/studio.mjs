import {installActions} from './studio-actions.mjs'
const $=id=>document.getElementById(id)
function node(tag,cls,html=''){const el=document.createElement(tag);el.className=cls;el.innerHTML=html;return el}
function button(label,action){const b=node('button','');b.type='button';b.textContent=label;b.onclick=action;return b}
const paths={Edit:'M4 16 16 4l4 4L8 20H4zM13 7l4 4',Insert:'M4 4h16v16H4zM8 12h8M12 8v8',Draw:'M2 17Q9 0 9 10T15 13T22 16',Dictate:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4',Review:'M3 4h18v13H9l-6 4zM8 9h8M8 13h5',Highlight:'M4 17 16 5l4 4L8 21zM2 22h15'}
function icon(name,fn){
 const b=button('',fn);b.title=name;b.setAttribute('aria-label',name)
 b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[name]+'"/></svg><span>'+name+'</span>';return b
}
export function installStudio(app){
 const root=document.body,stage=$('stage'),word=$('word-sheet'),ribbon=$('word-ribbon')
 if(!ribbon)return
 const panel=node('dialog','studio-dialog'),title=node('h2',''),items=node('div','studio-items'),notice=node('p','')
 const head=node('div','studio-head','<strong><i></i>Elleson Docs</strong><b></b><span></span>')
 const tabs=node('div','studio-tabs'),side=node('aside','studio-pages'),bar=node('div','studio-bottom'),float=node('div','studio-float'),phone=node('div','studio-phone')
 const top=node('section','studio-top'),dock=node('div','studio-dock'),mini=node('div','studio-mini'),exit=button('Exit focus',()=>root.classList.remove('studio-focus'))
 exit.className='studio-exit';top.append(head,tabs);dock.append(mini,phone,bar)
 root.prepend(top);root.append(dock,float,exit,panel);$('workspace').prepend(side)
 const close=button('×',()=>panel.close());close.setAttribute('aria-label','Close');panel.append(close,title,items,notice)
 const safe=fn=>async()=>{try{await fn()}catch(e){if(panel.open)notice.textContent=e.message;else app.fail(e)}}
 const show=(name)=>{title.textContent=name;items.replaceChildren();notice.textContent='';if(!panel.open)panel.showModal();return items}
 const invoke=id=>{const b=$(id);if(!b||b.disabled){app.status('Select the document or paragraph first.');return}panel.close();b.click()}
 const action=(label,fn)=>items.append(button(label,safe(fn)))
 const link=(label,id)=>{const b=$(id);if(!b||b.hidden)return;const t=button(label,()=>invoke(id));t.disabled=b.disabled;items.append(t)}
 const extras=installActions({app,show,items,notice,panel,action,link,safe})
 const file=()=>{
  show('Files')
  for(const [id,label] of Object.entries({open:'Open file',library:'Saved documents','new-document':'New document',scan:'Scan pages','convert-files':'Convert files','save-original':'Save',save:'Save a copy','save-as':'Save as','share-as':'Share',print:'Print',handoff:$('handoff')?.textContent,connect:'Connect phone','rename-document':'Rename'}))link(label,id)
  for(const b of document.querySelectorAll('#document-tabs button'))action(b.getAttribute('aria-label')||b.textContent,()=>{panel.close();b.click()})
  action('Workspace settings',settings);action('All tools',all)
 }
 const all=()=>{
  show('Document tools')
  const seen=new Set(['All document controls','Close','×','More','Open','Save','Upload','Draw / sign','Edit','File','Pages','All tools','View tools','Edit tools','Scan tools','Page tools','Fill & Sign'])
  for(const b of document.querySelectorAll('.app-header button,#toolbar button,.tool-menu-panel button')){
   const label=(b.textContent||b.title||b.getAttribute('aria-label')||'').trim()
   if(/^(Pen colour|Find in document|Open file$|New$|Files$|Convert files|Scan document|Save copy|Save as PDF|Share As|Print$|Rename$|Connect phone|Continue on phone|Use on phone|View side by side|Focus reading|Page$|Focus$|Aa$|Fit$|[-−+]$|Save as$|Draw$|Document tools$)/i.test(label))continue
   if(!label||b.closest('[hidden],#word-ribbon,#tool-groups,#document-tabs,.studio-top')||b.disabled||seen.has(label)||b.dataset.group)continue
   seen.add(label);action(label,()=>{panel.close();b.click()})
  }
  extras.tools()
  if(app.role()==='guest'){
   for(const b of items.querySelectorAll('button'))if(['Screenshot to PDF','Mail merge','Page & table design','Split screen'].includes(b.textContent))b.remove()
  }
  const search=node('input','');search.type='search';search.placeholder='Find a tool';search.setAttribute('aria-label','Find a tool')
  search.oninput=()=>{for(const b of items.querySelectorAll('button'))b.hidden=!b.textContent.toLowerCase().includes(search.value.trim().toLowerCase())}
  items.prepend(search)
  link('Find and replace','document-extras')
  if(app.get()&&!seen.has('Drawing tools'))action('Drawing settings',()=>invoke('writing-mode-badge'))
  action('Sync & recovery',()=>invoke('save-status-badge'))
  if(app.get())action('View options',()=>view.click())
  if(app.get()?.lines)action('Word formatting',()=>{panel.close();tab('home');root.classList.toggle('studio-format')})
  if(app.get()?.extension==='pdf')action('OCR language',()=>{
   show('Text recognition language')
   const source=$('ocr-language')
   for(const o of source.options)action(o.text,()=>{source.value=o.value;invoke('recognize')})
  })
  action('Workspace settings',settings)
 }
 const preferences=JSON.parse(localStorage.getItem('studio-prefs')||'{}')
 function apply(){
  root.dataset.palette=preferences.theme||'Navy'
  root.style.setProperty('--accent',preferences.accent||'#43eed1')
  float.hidden=preferences.floating===false
  localStorage.setItem('studio-prefs',JSON.stringify(preferences))
 }
 function settings(){
  show('Workspace settings')
  const select=node('select','');select.setAttribute('aria-label','Theme')
  for(const s of ['Navy','Light','AMOLED','Custom'])select.add(new Option(s,s,false,preferences.theme===s))
  select.onchange=()=>{preferences.theme=select.value;apply()}
  const color=node('input','');color.type='color';color.value=preferences.accent||'#43eed1';color.setAttribute('aria-label','Custom accent')
  color.oninput=()=>{preferences.theme=select.value='Custom';preferences.accent=color.value;apply()}
  items.append(select,color)
  action('Toggle floating toolbar',()=>{preferences.floating=preferences.floating===false;apply();panel.close()})
  action('Reset toolbar position',()=>{float.removeAttribute('style');localStorage.removeItem('studio-position')})
  for(const label of ['Find','Save','Undo','Files','Focus']){
   const input=node('input','');input.maxLength=1;input.placeholder='Key';input.value=preferences[label]||''
   const row=node('label','');row.textContent='Alt + key for '+label;row.append(input)
   input.onchange=()=>{preferences[label]=input.value.toLowerCase();apply()};items.append(row)
  }
  extras.settings()
 }
 apply()
 const focus=()=>{panel.close();root.classList.toggle('studio-focus')}
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape')root.classList.remove('studio-focus')
  if(!e.altKey||e.ctrlKey||panel.open||document.querySelector('dialog[open]'))return
  for(const [name,fn] of Object.entries({Find:()=>invoke('find'),Save:()=>invoke('save-original'),Undo:()=>invoke('history-undo'),Files:file,Focus:focus}))if(preferences[name]===e.key.toLowerCase()){e.preventDefault();fn();break}
 })
 const isWord=()=>!!app.get()?.lines

 const tab=name=>{ribbon.querySelector('[data-tab='+name+']')?.click();root.dataset.ribbon=name}
 const edit=()=>{if(isWord()&&innerWidth<=600&&app.mode()==='word')root.classList.toggle('studio-format');document.dispatchEvent(new Event('word-stop-drawing'));app.setMode(isWord()?'word':'edit');if(isWord())tab('home')}
 const draw=()=>{root.classList.remove('studio-format');if(isWord())invoke('word-draw');else app.setMode(app.mode()==='pen'?'edit':'pen')}
 const insert=()=>{if(!isWord())return app.setMode('text')
  tab('insert');show('Insert')
  for(const b of $('word-ribbon-controls').querySelectorAll('button'))action(b.textContent,()=>{panel.close();b.click()})
 }
 const review=()=>isWord()?tab('review'):invoke('review')
 const back=button('←',file),menu=button('⋮',all);back.title='Files';menu.title='All tools'
 head.prepend(back);head.append(menu)
 head.querySelector('span').onclick=()=>invoke($('save-original').disabled?'save':'save-original')
 const fileBtn=button('File',file),tools=button('Tools',all),view=button('View',()=>{
  show('View');action('Focus mode',focus);action('Split screen',extras.split);link('Find text','find');link('Bookmarks','bookmarks')
  action('Fit page',()=>invoke(isWord()?'word-fit':'fit'));action('Show or hide pages',()=>{panel.close();root.classList.toggle('studio-no-pages')})
  action('Reading mode',()=>{panel.close();app.setMode('read')})
  if(isWord())action('Print layout',()=>{panel.close();app.setMode('read');app.wordPageSizing.reset()})
 })
 const pdfTabs=node('div','studio-pdf')
 pdfTabs.append(button('Edit PDF',edit),button('Add text',insert),button('Review',review),button('Sign',()=>invoke('signature')),button('Pages',()=>invoke('organize')),button('Scan & OCR',()=>invoke('recognize')),button('Find blanks',safe(extras.blank)))
 tabs.append(fileBtn,ribbon,pdfTabs,view,button('Mail merge',extras.merge),tools)
 tabs.children[4].className='only-word'
 ribbon.querySelector('[data-tab=view]').hidden=true
 ribbon.addEventListener('click',e=>{if(e.target.dataset.tab)root.dataset.ribbon=e.target.dataset.tab})
 const dictateButton=icon('Dictate',extras.dictate)
 tabs.append(dictateButton)
 const handle=button('⠿',()=>{});handle.title='Move toolbar';handle.style.touchAction='none'
 handle.onpointerdown=e=>{handle.setPointerCapture(e.pointerId)}
 handle.onpointermove=e=>{if(!handle.hasPointerCapture(e.pointerId))return
  float.style.left=Math.max(0,Math.min(innerWidth-float.offsetWidth,e.clientX-14))+'px';float.style.top=Math.max(0,Math.min(innerHeight-float.offsetHeight,e.clientY-20))+'px'}
 handle.onpointerup=()=>localStorage.setItem('studio-position',JSON.stringify([float.style.left,float.style.top]))
 const [x,y]=JSON.parse(localStorage.getItem('studio-position')||'[]');if(x&&y){float.style.left=x;float.style.top=y}
 float.append(handle,icon('Draw',draw),icon('Highlight',()=>isWord()?invoke('format-paragraph'):app.setMode('highlight')),icon('Review',review))
 phone.append(icon('Edit',edit),icon('Insert',insert),icon('Draw',draw),icon('Dictate',extras.dictate))
 const pageLabel=node('span',''),scale=node('input',''),percent=node('span','');scale.type='range';scale.min=30;scale.max=300;scale.setAttribute('aria-label','Word zoom')
 scale.oninput=()=>app.wordPageSizing.setZoom(+scale.value/100)
 const zoom=id=>invoke((isWord()?'word-':'')+id)
 const finish=button('Save drawing',()=>invoke('word-ink-save'));finish.className='finish-drawing';mini.append(finish)
 const jump=$('page')
 bar.append(jump,pageLabel,button('Focus',focus),button('Split',safe(extras.split)),button('−',()=>zoom('zoom-out')),scale,button('+',()=>zoom('zoom-in')),percent)
 for(const [short,name] of [['B','Bold'],['I','Italic'],['U','Underline']]){
  const b=button(short,()=>{tab('home');ribbon.querySelector('[title='+name+']')?.click()});b.title=name;b.className='only-word';b.onpointerdown=e=>e.preventDefault();mini.append(b)
 }
 mini.append(button('≡',()=>invoke(isWord()?'format-paragraph':'organize')),button('↶',()=>invoke('history-undo')),button('↷',()=>invoke('history-redo')))
 const home=node('section','studio-recent','<h2>Recent documents</h2><div></div>')
 $('welcome').append(home);$('welcome').querySelector('nav').append(button('Workspace settings',settings),button('More tools',all))
 let last='',pages=[],generation=0
 async function recent(){
  if(app.role()==='guest')return
  const gen=++generation,rows=await (await app.request('/api/library')).json(),list=home.querySelector('div')
  list.replaceChildren()
  for(const row of rows.slice(0,5)){
   if(gen!==generation||app.get())break
   const b=button(row.filename,safe(()=>app.openSaved(row.id)));list.append(b)
   await extras.preview(row,b).catch(()=>{})
  }
  if(!list.children.length)list.textContent='Your saved documents will appear here.'
 }
 function thumbs(){
  const next=[...word.querySelectorAll('section.docx')]
  if(next.length===pages.length&&next.every((p,i)=>p===pages[i]))return
  pages=next;side.replaceChildren(node('strong','','Pages'))
  pages.forEach((p,i)=>{
   const b=button(String(i+1),()=>p.scrollIntoView({block:'start'}));b.title='Page '+(i+1);side.append(b)
   const wrap=node('div','studio-thumb');b.prepend(wrap)
   const observer=new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting)return
    observer.disconnect()
    const clone=p.cloneNode(true);clone.inert=true
    clone.setAttribute('aria-hidden','true')
    for(const el of [clone,...clone.querySelectorAll('*')]){
     for(const attr of el.getAttributeNames())if(attr==='id'||attr==='contenteditable'||attr.startsWith('data-word-'))el.removeAttribute(attr)
    }
    clone.style.cssText+=';margin:0!important;zoom:'+96/Math.max(1,p.offsetWidth)+';pointer-events:none;'
    wrap.append(clone)
   },{root:side});observer.observe(b)
  })
 }
 function update(){
  const doc=app.get(),kind=!doc?'home':isWord()?'word':'pdf'
  root.dataset.studio=kind
  if(kind!=='word')root.classList.remove('studio-format')
  root.dataset.drawing=String(kind==='word'?word.classList.contains('word-drawing'):app.mode()==='pen')
  if(last!==kind){last=kind;if(kind==='home')recent().catch(()=>{});else generation++;root.classList.remove('studio-focus');if(kind!=='word'){pages=[];side.replaceChildren()}}
  head.querySelector('b').textContent=doc?.filename||'Workspace'
  head.querySelector('span').textContent=doc?(/waiting|unavailable/.test($('save-state').textContent)?'Pending':doc.dirty?'Save':'✓  Saved'):''
  if(!doc)return
  if(isWord())thumbs()
  if(!isWord()&&!mini.querySelector('.pdf-nav')){
   for(const [name,id] of [['‹','prev'],['›','next'],['OCR','recognize']]){const b=button(name,()=>invoke(id));b.className='pdf-nav';mini.prepend(b)}
  }
  const page=isWord()?Math.max(1,pages.findIndex(p=>p.getBoundingClientRect().bottom>stage.getBoundingClientRect().top+32)+1):app.page()
  const count=isWord()?pages.length:app.pdf()?.numPages
  pageLabel.textContent=isWord()?'Page '+page+' of '+(count||1):'of '+(count||1);jump.hidden=isWord()
  side.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i+1===page))
  const z=Math.round(100*(isWord()?app.wordPageSizing.getZoom():app.zoom()))
  scale.hidden=!isWord();scale.value=z;percent.textContent=z+'%'
 }
 const observer=new MutationObserver(update)
 for(const el of [$('welcome'),$('pdf-sheet'),word,$('file-title'),$('save-state'),$('total')])observer.observe(el,{attributes:true,childList:true,subtree:el===word,attributeFilter:['hidden','data-render-document']})
 stage.addEventListener('scroll',()=>requestAnimationFrame(update),{passive:true})
 document.addEventListener('click',()=>setTimeout(update,150))
 window.addEventListener('resize',update);update()
 const backHandler=window.ellesonHandleAndroidBack
 window.ellesonHandleAndroidBack=()=>{if(root.classList.contains('studio-focus')){root.classList.remove('studio-focus');return true}return backHandler?.()||false}
 new MutationObserver(()=>{if(!$('welcome').hidden)recent().catch(()=>{})}).observe($('welcome'),{attributes:true,attributeFilter:['hidden']})
}
