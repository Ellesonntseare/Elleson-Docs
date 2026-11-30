const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {test}=require('node:test')
const {chromium}=require('playwright')

test('phone page jump syncs the number and slider and submits the selected page',async()=>{
  const browser=await chromium.launch({channel:process.env.ELLESON_TEST_CHANNEL||'msedge',headless:true,args:['--proxy-server=http://127.0.0.1:9']})
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><div id="toolbar"></div><div id="stage"></div><div id="pages"></div><div id="word-sheet"></div>')
    const helper=fs.readFileSync(path.join(__dirname,'../web/page-visibility.mjs')).toString('base64')
    const mobile=fs.readFileSync(path.join(__dirname,'../web/mobile-navigation.mjs'),'utf8')
    const source=Buffer.from(mobile.replace('./page-visibility.mjs','data:text/javascript;base64,'+helper)).toString('base64')
    await page.evaluate(async src=>{
      const {installMobileNavigation}=await import('data:text/javascript;base64,'+src)
      window.jumped=[]
      installMobileNavigation({
        stage:document.getElementById('stage'),
        get:()=>({extension:'pdf',pages:7}),
        getPage:()=>4,
        go:n=>window.jumped.push(n),
        readingView:{active:false}
      })
    },source)
    const open=page.locator('#quick-page')
    const dialog=page.locator('#page-jump-dialog')
    const numeric=dialog.getByRole('spinbutton',{name:'Go to page'})
    const slider=dialog.getByRole('slider',{name:'Page scrubber'})
    const submit=dialog.getByRole('button',{name:'Go',exact:true})
    await open.tap()
    assert.equal(await numeric.inputValue(),'4')
    assert.equal(await slider.inputValue(),'4')
    assert.equal(await numeric.getAttribute('max'),'7')
    await numeric.fill('9')
    await submit.tap()
    assert.equal(await dialog.isVisible(),true)
    assert.deepEqual(await page.evaluate(()=>window.jumped),[])
    await numeric.fill('6')
    assert.equal(await slider.inputValue(),'6')
    await submit.tap()
    assert.equal(await dialog.isVisible(),false)
    assert.deepEqual(await page.evaluate(()=>window.jumped),[6])
    await open.tap()
    await slider.press('Home')
    await slider.press('ArrowRight')
    assert.equal(await numeric.inputValue(),'2')
    await submit.tap()
    assert.deepEqual(await page.evaluate(()=>window.jumped),[6,2])
  }finally{
    await browser.close()
  }
})
