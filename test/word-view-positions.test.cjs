const {test}=require('node:test')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {Document,Paragraph,Packer}=require('docx')
const {unzipSync,zipSync,strFromU8,strToU8}=require('fflate')
const {start}=require('../server.cjs')
const {clickTool}=require('./menu-helper.cjs')

async function word(name){
  const labels=[1,2,3,4].map(page=>name+' page '+page)
  const doc=new Document({sections:[{children:labels.map(text=>new Paragraph(text))}]})
  const archive=unzipSync(await Packer.toBuffer(doc))
  let xml=strFromU8(archive['word/document.xml'])
  for(const label of labels.slice(1))xml=xml.replace('<w:t xml:space="preserve">'+label,'<w:lastRenderedPageBreak/><w:t xml:space="preserve">'+label)
  archive['word/document.xml']=strToU8(xml)
  return zipSync(archive)
}
function browserOptions(){
  const executablePath=process.env.ELLESON_BROWSER_EXECUTABLE
  return {
    ...(executablePath?{executablePath}:{channel:'msedge'}),
    headless:true,
    args:['--no-sandbox','--proxy-server=http://127.0.0.1:9','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']
  }
}
function deferred(){
  let resolve
  const promise=new Promise(r=>{resolve=r})
  return {promise,resolve}
}

test('Word tabs begin at page one and restore their own view after switch and rerender',{timeout:90000},async()=>{
  const host=await start()
  let browser
  const release=deferred()
  try{
    browser=await chromium.launch(browserOptions())
    await host.open('First.docx',await word('First'))
    const headers={Authorization:'Bearer '+host.owner,'Content-Type':'application/json'}
    const state=async()=>await(await fetch(host.address+'/api/state',{headers})).json()
    const firstDoc=(await state()).document
    const screen=await browser.newPage({viewport:{width:1000,height:730}})
    const errors=[]
    screen.on('pageerror',error=>errors.push(error.message))
    await screen.goto(host.address+'/#owner='+host.owner,{waitUntil:'domcontentloaded'})
    const sheet=screen.locator('#word-sheet')
    const stage=screen.locator('#stage')
    const openReady=label=>screen.waitForFunction(name=>{
      const pages=document.querySelectorAll('#word-sheet section.docx')
      return document.getElementById('file-title').textContent===name+'.docx'&&pages.length===4&&pages[0].textContent.includes(name+' page 1')
    },label)
    const view=()=>stage.evaluate(element=>{
      const pages=[...element.querySelectorAll('#word-sheet section.docx')]
      const visible=pages.findIndex(page=>page.getBoundingClientRect().bottom>element.getBoundingClientRect().top+16)
      return {page:visible+1,top:element.scrollTop,left:element.scrollLeft,zoom:Number(document.getElementById('word-sheet').style.zoom)}
    })
    const move=page=>stage.evaluate((element,number)=>{
      const target=element.querySelectorAll('#word-sheet section.docx')[number-1]
      element.scrollTo({top:element.scrollTop+target.getBoundingClientRect().top-element.getBoundingClientRect().top+25,left:65,behavior:'instant'})
    },page)
    async function restored(expected){
      const actual=await view()
      assert.equal(actual.page,expected.page,'same visible Word page')
      assert.ok(Math.abs(actual.top-expected.top)<=3,JSON.stringify({actual,expected}))
      assert.ok(Math.abs(actual.left-expected.left)<=3,JSON.stringify({actual,expected}))
      assert.ok(Math.abs(actual.zoom-expected.zoom)<0.00001,'same Word zoom')
    }
    const tab=name=>screen.locator('#document-tabs').getByRole('button',{name:name+'.docx',exact:true}).click()

    await openReady('First')
    assert.equal((await view()).page,1)
    await clickTool(screen,screen.locator('#word-zoom-in'))
    await clickTool(screen,screen.locator('#word-zoom-in'))
    await move(3)
    const first=await view()
    assert.equal(first.page,3)
    assert.ok(first.top>500)

    await host.open('Second.docx',await word('Second'))
    await openReady('Second')
    const fresh=await view()
    assert.deepEqual({page:fresh.page,top:fresh.top,left:fresh.left},{page:1,top:0,left:0})
    assert.ok(fresh.zoom<first.zoom,'new document defaults to fit width')
    await clickTool(screen,screen.locator('#word-zoom-in'))
    await move(2)
    const second=await view()
    assert.equal(second.page,2)

    await tab('First')
    await openReady('First')
    await restored(first)
    await tab('Second')
    await openReady('Second')
    await restored(second)
    await tab('First')
    await openReady('First')

    // Simulate a peer edit and scroll after the replacement render has begun.
    const started=deferred()
    await screen.route('**/api/source/'+firstDoc.id,async route=>{
      started.resolve()
      await release.promise
      await route.continue()
    })
    const edit=await fetch(host.address+'/api/edit/'+firstDoc.id,{
      method:'POST',headers,body:JSON.stringify({id:'word-view-peer-edit',kind:'word',index:1,before:'First page 2',value:'Updated second page',structureVersion:firstDoc.structureVersion||0})
    })
    assert.equal(edit.status,200)
    await Promise.race([started.promise,new Promise((_,reject)=>{const timer=setTimeout(()=>reject(new Error('Word rerender did not fetch new content')),12000);timer.unref()})])
    await move(2)
    const latest=await view()
    assert.equal(latest.page,2)
    release.resolve()
    await sheet.getByText('Updated second page',{exact:true}).waitFor()
    await restored(latest)
    assert.deepEqual(errors,[])
  }finally{
    release.resolve()
    if(browser)await browser.close()
    host.server.closeAllConnections()
    await new Promise(resolve=>host.server.close(resolve))
  }
})
