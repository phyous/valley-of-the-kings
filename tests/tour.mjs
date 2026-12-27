import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import {preview} from 'vite'
const local=process.env.SITE?null:await preview({preview:{port:4187,host:'127.0.0.1'}})
const url=process.env.SITE || local.resolvedUrls.local[0]
const engine=process.env.ENGINE==='webkit'?webkit:chromium
const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}:{})

async function tour(mobile) {
  const problems=[]
  const page=await browser.newPage({hasTouch:mobile,isMobile:mobile,
    viewport:mobile?{width:390,height:844}:{width:1366,height:768}})
  page.on('pageerror',e=>problems.push(e.message))
  page.on('console',e=>{if(e.type()==='error')problems.push(e.text().slice(0,200))})
  page.on('response',r=>{if(r.status()>=400)problems.push([r.status(),r.url()])})
  const press=async locator=>mobile?locator.tap():locator.click()
  const click=async sel=>press(page.locator(sel))
  const ready=async title=>{
    await page.waitForFunction(t=>document.querySelector('#load.off')&&document.querySelector('h1').textContent.includes(t),title)
    await page.locator('#load').waitFor({state:'hidden'})
    await page.locator('.mark.active:visible').first().waitFor()
    console.log(mobile?'Touch':'Desktop',title)
  }
  const destination=async (id,title)=>{
    await click('#map')
    await click('.stop[data-go="'+id+'"]')
    await ready(title)
  }
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await ready('Ramesses')
  const initial=await page.locator('#tape').getAttribute('style')
  await page.mouse.move(177,270)
  await page.mouse.down()
  await page.mouse.move(284,232,{steps:5})
  await page.mouse.up()
  await page.waitForFunction(s=>document.querySelector('#tape').getAttribute('style')!==s,initial)
  await page.keyboard.press('r')
  await click('#info')
  assert.match(await page.locator('#modal').innerText(),/Copernicus/)
  await click('#modal .close')
  await click('#audio')
  assert.equal(await page.locator('#audio').getAttribute('aria-pressed'),'true')
  await click('#audio')
  for (const [id,title,n] of [['kv9','Ramesses',12],['kv17','Seti I',9],['kv62','Tutankhamun',6]]) {
    if(id!=='kv9')await destination(id,title)
    await click('#explain')
    const titles=new Set()
    for(let i=0;i<n;i++){
      const heading=await page.locator('#reading h2').innerText()
      assert(heading.length>3)
      titles.add(heading)
      assert((await page.locator('#reading .translation p').textContent()).length>=6)
      assert.match(await page.locator('#reading a').getAttribute('href'),/^https:\/\//)
      const dims=await page.locator('aside').evaluate(el=>[el.clientWidth,el.scrollWidth])
      assert.equal(...dims)
      await click('#forward')
    }
    assert.equal(titles.size,n)
    await click('#reading .close')
    await click('#next')
    await click('#prev')
    await page.keyboard.press('r')
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    await click('.mark.active:visible')
    await page.keyboard.press('Escape')
    assert(!(await page.locator('#reading').isVisible()))
  }
  await destination('valley','Valley')
  await click('#next')
  await click('#explain')
  await ready('Ramesses')
  if(mobile && engine===chromium){
    const cdp=await page.context().newCDPSession(page)
    const pad=await page.locator('#pad').boundingBox()
    const x=pad.x+pad.width/2,y=pad.y+pad.height/2
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+44}]})
    await page.waitForFunction(()=>document.querySelector('#area').textContent==='Chamber E')
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }else{
    await page.keyboard.down('s')
    await page.waitForFunction(()=>document.querySelector('#area').textContent==='Chamber E')
    await page.keyboard.up('s')
  }
  await page.waitForLoadState('networkidle')
  await page.close()
  assert.deepEqual(problems,[])
}
try{
  if(!process.env.MOBILE_ONLY)await tour(false)
  if(!process.env.DESKTOP_ONLY)await tour(true)
}finally{
  await browser.close()
  await local?.close()
}
