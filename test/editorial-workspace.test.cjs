'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {PDFDocument}=require('pdf-lib');
const {start}=require('../server.cjs');
const dimensions=[[1366,850],[390,844],[844,390]];
test('editorial Docs welcome and library use the real app without horizontal clipping', {timeout:120000},async()=>{
 const host=await start();const browser=await chromium.launch({channel:'msedge',args:['--proxy-server=http://127.0.0.1:9','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
 try{
 for(const [width,height] of dimensions){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<1000});
  try{
   const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const palette=page.waitForResponse(r=>r.url().endsWith('/editorial-kit/styles/color/palettes/base.css'));
   await page.goto(host.address+'/#owner='+host.owner,{waitUntil:'domcontentloaded'});
   assert.match((await palette).headers()['content-type'],/text\/css/);
   await page.getByRole('heading',{name:'Open a document'}).waitFor({timeout:22000});
   await page.waitForFunction(()=>!!customElements.get('wa-button'),null,{timeout:18000});
   const home=page.locator('#welcome');
   assert.equal(await home.getByRole('button',{name:'Open a file'}).count(),1);
   for(const name of ['Your documents','New document','Scan pages','Convert files']) assert.equal(await home.getByRole('button',{name,exact:true}).count(),1);
   assert.equal(await home.locator('.welcome-actions').count(),0);
   assert.ok(await home.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
   await page.locator('#library').evaluate(n=>n.click());
   const library=page.getByRole('dialog',{name:'Your documents'});
   await library.waitFor({timeout:16000});
   await library.getByLabel('Search saved files').fill('synthetic fixture');
   await library.getByRole('button',{name:'Search',exact:true}).evaluate(n=>n.click());
   assert.ok(await library.evaluate(n=>{const b=n.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth+1&&b.height<=innerHeight+1}));
   assert.equal(await page.evaluate(()=>window.ellesonHandleAndroidBack()),true);
   await library.waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>window.ellesonHandleAndroidBack()),false);
   assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
 }
 const pdf=await PDFDocument.create();pdf.addPage([320,440]);await host.open('editorial-fixture.pdf',Buffer.from(await pdf.save()));
 const page=await browser.newPage({viewport:{width:1200,height:800}});
 await page.goto(host.address+'/#owner='+host.owner,{waitUntil:'domcontentloaded'});
 await page.getByText('PDF ready',{exact:true}).waitFor({timeout:22000});
 assert.ok(await page.locator('#pdf-canvas').evaluate(n=>n.width>0&&n.height>0));
 await page.close();
 }finally{await browser.close();await new Promise(r=>host.server.close(r));}
});
