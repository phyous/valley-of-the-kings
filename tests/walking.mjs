// Exercise the public controls. Sample projection and visibility together
// in animation frames so we also catch a single frame with a relocated dot.
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const local=process.env.SITE?null:await preview({preview:{port:4183,host:'127.0.0.1'}})
const site=process.env.SITE||local.resolvedUrls.local[0]
const engine=process.env.ENGINE==='webkit'?webkit:chromium
const browser=await engine.launch(engine===chromium?{args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']}:{})

try{
  for(const mobile of [false,true]){
    const viewport=mobile?{width:844,height:390}:{width:1366,height:768}
    const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const press=s=>mobile?page.tap(s):page.click(s)
    const light=async expected=>{
      await page.waitForSelector('#lightMode:visible')
      assert.equal(await page.textContent('#lightMode span'),expected)
    }
    await page.goto(site+'#kv9/a-doctor-with-a-torch')
    await page.waitForSelector('#load',{state:'hidden'})
    await page.waitForSelector('aside h2')
    await light('Warm')
    await press('#translate')
    await page.waitForSelector('#english[data-kind]')
    await page.waitForSelector('.phrase:visible')
    await page.evaluate(()=>{
      window.quiet={frames:0,bad:0}
      const sample=()=>{
        if(document.querySelector('#lettering.in-motion')){
          const aim=document.querySelector('#aim').getBoundingClientRect()
          const error=Math.hypot(aim.x+aim.width/2-innerWidth/2,aim.y+aim.height/2-innerHeight/2)
          window.quiet.frames++
          if(error>1||document.querySelector('.phrase:not([hidden])'))window.quiet.bad++
        }
        requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    })
    const x=Math.round(viewport.width*.28),y=Math.round(viewport.height*.41)
    if(mobile&&engine===chromium){
      const cdp=await page.context().newCDPSession(page)
      const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
      await touch('touchStart',[{x,y}])
      for(const d of [8,16,24,32,24,16,8,0])await touch('touchMove',[{x:x+d,y}])
      await touch('touchEnd',[])
    }else{
      await page.mouse.move(x,y)
      await page.mouse.down()
      await page.mouse.move(x+32,y,{steps:12})
      await page.mouse.move(x,y,{steps:12})
      await page.mouse.up()
    }
    await page.waitForSelector('#lettering:not(.in-motion) .phrase:visible')
    const {frames,bad}=await page.evaluate(()=>window.quiet)
    assert(frames>0,'No movement registered')
    assert.equal(bad,0)
    const dots=await page.locator('.phrase:visible').count()
    assert(dots>0&&dots<=5)
    await press('#backToStory')
    await page.keyboard.press('Escape')
    await page.waitForSelector('#reading',{state:'hidden'})
    await light('Warm')
    await press('#lightMode')
    await light('Daylight')
    await page.keyboard.press('l')
    await light('Torch')
    await press('#explain')
    await page.waitForSelector('aside h2')
    await light('Torch')
    await page.keyboard.press('Escape')
    await press('#lightMode')
    await light('Warm')
    assert.deepEqual(errors,[])
    console.log(viewport.width,frames,'motion frames, centred aim,',dots,'settled markers, walking and story lights passed')
    await page.close()
  }
}finally{
  await browser.close()
  await local?.close()
}
