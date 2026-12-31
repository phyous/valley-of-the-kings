// Exercise the public controls. Sample projection and visibility together
// in animation frames so we also catch a single frame with a relocated dot.
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const local=process.env.SITE?null:await preview({preview:{port:4183,host:'127.0.0.1'}})
const site=process.env.SITE||local.resolvedUrls.local[0]
const engine=process.env.ENGINE==='webkit'?webkit:chromium
const browser=await engine.launch(engine===chromium?{args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']}:{})

async function walkAndRead(page,mobile){
  if(mobile)await page.setViewportSize({width:390,height:844})
  await page.keyboard.press('r')
  await page.waitForSelector('#markers:not(.in-motion) .mark.active:visible')
  await page.keyboard.press(']')
  await page.waitForSelector('#markers:not(.in-motion) .mark.active:visible')

  // Chromium can hold the thumbstick while another finger taps. WebKit's
  // touch API only supports single taps, so keep walking with the keyboard.
  const cdp=mobile&&engine===chromium?await page.context().newCDPSession(page):null
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  let stick
  if(cdp){
    const pad=await page.locator('#pad').boundingBox()
    stick={id:1,x:pad.x+pad.width/2,y:pad.y+pad.height/2}
    await touch('touchStart',[stick])
    stick.y+=20
    await touch('touchMove',[stick])
  }else await page.keyboard.down('s')

  // Chromium can fall to ten frames a second here, where a dot moves by more
  // than its own size between the measurement and the tap. A visitor would
  // try again. The dot must not flicker the first time.
  for(let attempt=0;;attempt++){
    if(attempt)await page.waitForSelector('#markers .mark.active:visible')
    // Playwright's :visible also matches fully transparent controls.
    const {x,y,title}=await page.evaluate(async()=>{
      const layer=document.querySelector('#markers')
      let first,point
      const moved=()=>Math.hypot(first.x-point.x,first.y-point.y)
      // Eight frames at 60 Hz. A slow machine covers the same ground in fewer.
      const start=performance.now()
      for(let n=0;n<8&&(n<3||performance.now()-start<134||moved()<1);n++){
        await new Promise(requestAnimationFrame)
        const button=layer.querySelector('.mark.active:not([hidden])')
        const ring=button?.querySelector('.ring')
        if(!ring||getComputedStyle(layer).opacity!=='1'||getComputedStyle(ring).visibility!=='visible')
          throw Error('Story dot disappeared while walking')
        const r=ring.getBoundingClientRect()
        const x=r.left+r.width/2,y=r.top+r.height/2
        if(!r.width||document.elementFromPoint(x,y)?.closest('.mark')!==button)
          throw Error('Story dot cannot receive a tap')
        point={x,y,title:button.getAttribute('aria-label').slice('Explain '.length)}
        first??=point
      }
      if(moved()<1)throw Error('Camera did not move')
      return point
    }).catch(error=>{if(!attempt||attempt>4)throw error;return {}})
    if(!title)continue
    if(cdp){
      const finger={id:2,x,y}
      await touch('touchStart',[stick,finger])
      await touch('touchEnd',[finger])
    }else if(mobile)await page.touchscreen.tap(x,y)
    else await page.mouse.click(x,y,{delay:100})
    const opened=await page.waitForSelector('#reading h2:visible',{timeout:attempt<4?800:3000}).catch(error=>{if(attempt>3)throw error})
    if(!opened)continue
    assert.equal(await page.textContent('#reading h2'),title)
    console.log(page.viewportSize().width,'opened moving story',title,'at attempt',attempt+1)
    break
  }
  if(cdp)await touch('touchEnd',[])
  else await page.keyboard.up('s')
}

async function coldStory(){
  // On a direct link, only the four already running workers can precede
  // the ceiling. Count base photographs independently of close-up tiles.
  const page=await browser.newPage()
  const photos=[]
  page.on('request',request=>{
    const path=request.url().slice(site.length).split('?')[0]
    if(/^kv9\/[^/]+\.webp$/.test(path))photos.push(path)
  })
  try{
    await Promise.all([
      page.waitForRequest(r=>r.url().split('?')[0]===site+'kv9/d-sky2.webp'),
      page.goto(site+'#kv9/the-last-shift-before-dawn',{waitUntil:'domcontentloaded'})
    ])
    await page.waitForSelector('aside h2')
    await page.waitForSelector('#world[data-detail*="d-sky2"]')
    console.log('First base photos',photos.slice(0,5))
    assert(photos.slice(0,5).includes('kv9/d-sky2.webp'),'Story ceiling waited behind unrelated walls')
  }finally{await page.close()}
}

try{
  await coldStory()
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
    await light('Torch')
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
      // WebKit can deliver both legs between animation frames. Observe
      // the outbound movement before returning to the starting bearing.
      await page.waitForFunction(()=>window.quiet.frames>0,null,{timeout:2500})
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
    await light('Torch')
    await press('#lightMode')
    await light('Warm')
    await page.keyboard.press('l')
    await light('Daylight')
    await press('#explain')
    await page.waitForSelector('aside h2')
    await light('Daylight')
    await page.keyboard.press('Escape')
    await press('#lightMode')
    await light('Torch')
    await walkAndRead(page,mobile)
    assert.deepEqual(errors,[])
    console.log(viewport.width,frames,'motion frames, centred aim,',dots,'settled markers, walking and story lights passed')
    await page.close()
  }
}finally{
  await browser.close()
  await local?.close()
}
