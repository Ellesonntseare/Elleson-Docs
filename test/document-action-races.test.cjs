const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')

// Run the installed callbacks with fake document/bridge boundaries. Holding a
// promise deliberately puts a tab/peer switch between click and completion.
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8').replaceAll('\r\n','\n')
function between(source,start,end){
  const first=source.indexOf(start),last=source.indexOf(end,first+start.length)
  assert.ok(first>=0&&last>first,'missing callback boundary: '+start)
  return source.slice(first+start.length,last)
}
function deferred(){
  let release
  const promise=new Promise(resolve=>{release=resolve})
  return {promise,release}
}
const tools=read('web/workspace-tools.mjs')
const viewer=read('web/viewer.mjs')

test('switching documents during sync aborts Save, Save As and handoff before side effects',async()=>{
  const helper='  const requireTarget = id => {'+between(tools,'  const requireTarget = id => {','\n  on("new-document"')
  const calls=[]
  for(const name of ['save-original','save-as','handoff']){
    let current={id:'A',filename:'first.pdf'}
    const gate=deferred(),targetIds=[]
    const app={
      get:()=>({current,page:4,zoom:1.5}),
      ensureSynced:id=>{targetIds.push(id);return gate.promise},
      postJson:(...args)=>calls.push(args),
      status(){}
    }
    const win=name==='handoff'?{}:{desktopDocs:{
      saveOriginal:id=>calls.push(['original',id]),
      save:id=>calls.push(['copy',id])
    }}
    const body=between(tools,'  on("'+name+'", "click", async () => {\n','\n  })')
    const callback=new Function('app','document','window','$',helper+'\nreturn async()=>{'+body+'}')
      (app,{activeElement:{blur(){}}},win,()=>({click:()=>calls.push(['fallback'])}))
    const running=callback()
    current={id:'B',filename:'second.pdf'}
    gate.release()
    await assert.rejects(running,/active document changed/)
    assert.deepEqual(targetIds,['A'])
  }
  assert.deepEqual(calls,[])
})

test('sync checks its original document after edits and before queuing or exporting another document',async()=>{
  const sync='function requireCurrentDocument(id) {'+between(viewer,'function requireCurrentDocument(id) {','\n// Flush on ordinary backgrounding')
  const gate=deferred(),calls=[]
  const run=new Function('pendingEdit','calls','let current={id:"A",lines:[]},queuedChanges=[];const inputDrafts={all:()=>[]},flushWord=()=>calls.push("flush-word"),wordInk={pending:async()=>calls.push("word-ink")},flushQueue=async()=>calls.push("flush-queue");'+sync+';return {ensureSynced,setCurrent:id=>{current={id,lines:[]}}}')
    (gate.promise,calls)
  const inFlight=run.ensureSynced('A')
  run.setCurrent('B');gate.release()
  await assert.rejects(inFlight,/active document changed/)
  assert.deepEqual(calls,['flush-word'])
})

test('native fallback cannot switch tabs and save the other document as a copy',async()=>{
  let current={id:'A',filename:'first.pdf'},writes=[]
  const gate=deferred()
  const helper='  const requireTarget = id => {'+between(tools,'  const requireTarget = id => {','\n  on("new-document"')
  const body=between(tools,'  on("save-original", "click", async () => {\n','\n  })')
  const handler=new Function('app','document','window','$',helper+'\nreturn async()=>{'+body+'}')(
    {get:()=>({current}),ensureSynced:async id=>assert.equal(id,'A')},
    {activeElement:null},
    {desktopDocs:{saveOriginal:async id=>{writes.push(id);return gate.promise}}},
    ()=>({click:()=>writes.push('copy-to-other-file')})
  )
  const running=handler();await Promise.resolve()
  current={id:'B',filename:'second.pdf'}
  gate.release({chooseCopy:true})
  await assert.rejects(running,/active document changed/)
  assert.deepEqual(writes,['A'])
})

test('server handoff rejects a stale pinned document without replacing a legitimate handoff',()=>{
  const source=read('server.cjs')
  const body=between(source,'  web.post("/api/handoff", (request, response) => {\n','\n  })')
  const run=new Function(
    'let document={id:"B",pages:5}, revision=10, handoff=null;const token=()=>"fake";return {snapshot:()=>({revision,handoff}),fn:(request,response)=>{'+body+'}}'
  )()
  function send(body){
    const response={code:0,status(code){this.code=code;return this},json(){return this},sendStatus(code){this.code=code;return this}}
    run.fn({body},response)
    return response.code
  }
  assert.equal(send({target:'phone',page:2}),204,'a client without a pinned ID remains compatible')
  const before=run.snapshot()
  assert.equal(send({document:'A',target:'phone',page:3}),409)
  assert.deepEqual(run.snapshot(),before)
  assert.equal(send({document:'B',target:'phone',page:3}),204)
  assert.equal(run.snapshot().handoff.document,'B')
  assert.equal(run.snapshot().handoff.page,3)
})

test('a superseded PDF search cannot change the page, matches or status of the newer phrase',async()=>{
  const state='let searchPhrase = ""'+between(viewer,'let searchPhrase = ""','\nlet thumbnailObserver')
  const body=between(viewer,'$["search-form"].addEventListener("submit", async event => {\n','\n})\n$.undo.addEventListener')
  const gate=deferred(),entered=deferred(),pages=[],statuses=[]
  let held=false
  const pdf={numPages:2,getPage:async number=>({getTextContent:()=>{
    if(number===1&&!held){held=true;entered.release();return gate.promise}
    return Promise.resolve({items:[{str:number===1?'Alpha':'Beta'}]})
  }})}
  const $={search:{value:'Alpha'}}
  const search=new Function('pdf','$','pages','statuses','let current={id:"PDF",extension:"pdf"},page=1;const status=t=>statuses.push(t),renderPage=async()=>pages.push(page),fail=e=>{throw e};'+state+'\nreturn async event=>{'+body+'}')(pdf,$,pages,statuses)
  const event={preventDefault(){}}
  const old=search(event)
  await entered.promise
  $.search.value='Beta'
  await search(event)
  const newestStatus=statuses.at(-1)
  gate.release({items:[{str:'Alpha'}]})
  await old
  assert.deepEqual(pages,[2])
  assert.equal(newestStatus,'Found on 1 page(s)')
  assert.equal(statuses.at(-1),newestStatus)
})

test('Word find starts a new phrase at its first paragraph rather than reusing the old cursor',async()=>{
  const state='let searchPhrase = ""'+between(viewer,'let searchPhrase = ""','\nlet thumbnailObserver')
  const body=between(viewer,'$["search-form"].addEventListener("submit", async event => {\n','\n})\n$.undo.addEventListener')
  const visits=[]
  const paragraphs=['Alpha One','Alpha Two','Beta One','Beta Two'].map(textContent=>({textContent,classList:{add(){},remove(){}},scrollIntoView:()=>visits.push(textContent)}))
  const $={search:{value:'Alpha'},'word-sheet':{querySelectorAll:selector=>selector==='p'?paragraphs:[]}}
  const search=new Function('$','const current={id:"Word",extension:"docx",contentVersion:1};const status=()=>{};'+state+'\nreturn async event=>{'+body+'}')($)
  const event={preventDefault(){}}
  await search(event);await search(event);await search(event)
  $.search.value='Beta'
  await search(event)
  assert.deepEqual(visits,['Alpha One','Alpha Two','Alpha One','Beta One'])
})
