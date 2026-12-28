// Requires a network connection. Exercise the permitted public viewer
// alongside both local photogrammetric models, with no test substitutes.
import assert from 'node:assert/strict'
import {preview} from 'vite'
import {chromium,webkit} from 'playwright'

const local=process.env.SITE?null:await preview({preview:{port:4178,host:'127.0.0.1'}})
const url=process.env.SITE||local.resolvedUrls.local[0]
const agent=process.env.ENGINE==='webkit'?webkit:chromium
const browser=await agent.launch(agent===webkit?{}:{args:process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:['--enable-unsafe-swiftshader']})
try{
  for(const width of [390,1280]){
    const touch=width===390
    const page=await browser.newPage({viewport:{width,height:touch?844:780},hasTouch:touch,isMobile:touch})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.on('response',res=>{if(res.status()>=400)errors.push([res.url(),res.status()])})
    const click=sel=>touch?page.tap(sel):page.click(sel)
    const current=()=>page.locator('#scanList').inputValue()
    const screen=page.locator('#scanStage canvas')
    const study=async(key)=>{
      await page.waitForSelector('#scanStage[data-state=ready] canvas[data-zoom]',{timeout:60000})
      assert.equal(await current(),key)
      assert.equal(await screen.getAttribute('data-zoom'),'1.0')
      await click('[data-scale=".625"]')
      await page.waitForFunction(()=>+document.querySelector('#scanStage canvas').dataset.zoom>1.5)
      await click('#bareStone')
      assert.equal(await page.locator('#bareStone').getAttribute('aria-pressed'),'true')
      const light=page.getByRole('slider',{name:'Light angle'})
      await light.press('End')
      assert.equal(await light.inputValue(),'90')
      await click('#fitStone')
      await page.waitForFunction(()=>document.querySelector('#scanStage canvas').dataset.zoom==='1.0')
    }
    await page.goto(url+'#kv62/four-more-burials',{waitUntil:'domcontentloaded'})
    await click('#continue')
    await click('#zoomIn')
    const factor=await page.locator('#reframe').innerText()
    const story=page.locator('#reading aside')
    const scroll=()=>story.evaluate(el=>el.scrollTop)
    await story.evaluate(el=>el.scrollTop=122)
    // Locator taps scroll even the visible sticky footer toward the center.
    // Hit the button where the reader sees it, preserving the test position.
    const button=page.locator('#storyScan')
    await button.waitFor()
    const {x,y,width:w,height:h}=await button.boundingBox()
    if(touch)await page.touchscreen.tap(x+w/2,y+h/2)
    else await page.mouse.click(x+w/2,y+h/2)
    await page.waitForSelector('#survey[open]')
    assert.equal(await scroll(),122,'opening the viewer moved the story')
    assert.equal(await page.locator('#scanList option').count(),23)
    await study('canopic')
    await click('#scanPrev')
    await study('seti')
    assert.equal(new URL(page.url()).searchParams.get('scan'),'seti')
    await click('#survey .close')
    await page.waitForFunction(()=>!document.querySelector('#survey').open&&!location.search.includes('scan='))
    assert.equal(await page.locator('#reframe').innerText(),factor)
    assert.equal(await page.locator('#continue').getAttribute('aria-expanded'),'true')
    assert.equal(await page.locator('aside h2').innerText(),'Four more burials')
    assert.equal(await scroll(),122,'returning from the viewer moved the story')
    assert.equal(await screen.count(),0)
    // In both the iframe and standalone viewer the tab appears before
    // the viewer can switch layers. Wait for a real colour tile first.
    const baseLayer=page.context().waitForEvent('response',res=>res.url().includes('_Color_Flat.tiles/l')&&res.ok())
    await page.goto(url+'?scan=seti-south#kv17',{waitUntil:'domcontentloaded'})
    await page.waitForSelector('#survey[open]')
    assert.equal(await current(),'seti-south')
    let viewer=page
    if(agent===webkit){
      const link=page.locator('.standalone a')
      assert.match(await link.getAttribute('href'),/Room_F_South_Wall/)
      const popup=page.waitForEvent('popup')
      await link.click()
      viewer=await popup
    }
    const surface=viewer===page?page.frameLocator('#survey iframe'):viewer
    const tab=surface.getByText('Color + 3D Data',{exact:true}).first()
    await Promise.all([baseLayer,tab.waitFor()])
    // The publisher animates its menu during initialisation and ignores
    // taps during the transition. Reselect the same named layer if needed.
    let loaded=false
    for(let attempt=0;attempt<3&&!loaded;attempt++){
      await viewer.waitForTimeout(1300)
      const rect=await tab.boundingBox()
      const active=viewer.waitForResponse(r=>r.url().includes('Colour_3D_Overlay_Flat.tiles/l')&&r.ok(),
        {timeout:7000}).then(()=>true,()=>false)
      if(touch)await viewer.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2)
      else await viewer.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2)
      loaded=await active
    }
    assert(loaded,'No measured colour + 3D tile received')
    if(viewer!==page)await viewer.close()
    assert.match(page.url(),/scan=seti-south/)
    await click('#survey .close')
    await page.waitForFunction(()=>!document.querySelector('#survey').open&&!location.search.includes('scan='))
    assert.equal(await page.locator('#survey iframe').count(),0)
    assert.deepEqual(errors,[])
    console.log(agent.name(),width,'both models, relief, light angle, wall viewer and return to story passed')
    await page.close()
  }
}finally{
  await browser.close()
  await local?.close()
}
