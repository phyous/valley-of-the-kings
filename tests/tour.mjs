import {readFileSync} from 'node:fs'
const kv9Count=JSON.parse(readFileSync('src/hall.json','utf8')).names.length
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import {preview} from 'vite'
const local=process.env.SITE?null:await preview({preview:{port:4187,host:'127.0.0.1'}})
const url=process.env.SITE || local.resolvedUrls.local[0]
const engine=process.env.ENGINE==='webkit'?webkit:chromium
const browser=await engine.launch(engine===chromium?{args:process.platform==='darwin'&&!process.env.SOFTWARE?['--use-angle=metal','--enable-gpu']:['--enable-unsafe-swiftshader']}:{})

async function tour(mobile) {
  const problems=[]
  const page=await browser.newPage({hasTouch:mobile,isMobile:mobile,
    viewport:mobile?{width:390,height:844}:{width:1366,height:768}})
  page.on('pageerror',e=>{console.log(e.message);problems.push(e.message)})
  page.on('console',e=>{if(e.type()==='error')problems.push(e.text().slice(0,200))})
  page.on('response',r=>{if(r.status()>=400)problems.push([r.status(),r.url()])})
  const press=async locator=>mobile?locator.tap():locator.click()
  const click=async sel=>press(page.locator(sel))
  const ready=async title=>{
    await page.waitForFunction(t=>document.querySelector('#load.off')&&document.querySelector('h1').textContent.includes(t),title,{timeout:95000})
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
  await ready('Valley')
  await page.waitForFunction(()=>document.querySelector('#area').textContent==='Entrance to KV 9')
  // The valley keeps the wider field of view, even after a full scroll.
  await page.locator('#world').dispatchEvent('wheel',{deltaY:-2500})
  assert.equal(await page.textContent('#reframe'),'4.0×')
  await page.keyboard.press('r')
  assert.equal(await page.textContent('#reframe'),'1.0×')
  if(mobile&&engine===chromium){
    const cdp=await page.context().newCDPSession(page)
    const pad=await page.locator('#pad').boundingBox()
    const x=pad.x+pad.width/2,y=pad.y+pad.height/2
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-44}]})
    await ready('Ramesses')
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }else if(mobile){
    await click('.mark:has-text("KV 9")')
    await ready('Ramesses')
  }else{
    await page.keyboard.down('w')
    await ready('Ramesses')
    await page.keyboard.up('w')
  }
  await page.keyboard.press('r')
  const initial=await page.locator('#tape').getAttribute('style')
  await page.mouse.move(177,270)
  await page.mouse.down()
  await page.mouse.move(284,232,{steps:5})
  await page.mouse.up()
  await page.waitForFunction(s=>document.querySelector('#tape').getAttribute('style')!==s,initial)
  await page.keyboard.press('r')
  await click('#info')
  assert.match(await page.locator('#modal').innerText(),/Copernicus/)
  await click('#enhance')
  assert.equal(await page.locator('#world').getAttribute('data-detail'),'')
  await click('#enhance')
  await click('#pins')
  await click('#modal .close')
  assert.equal(await page.locator('.mark:visible').count(),0)
  await click('#info')
  await click('#pins')
  await click('#modal .close')
  // On since the first tap, and one more away from silence.
  await page.waitForSelector('#audio[aria-pressed=true]')
  await click('#audio')
  assert.equal(await page.locator('#audio').getAttribute('aria-pressed'),'false')
  await click('#audio')
  for (const [id,title,n] of [['kv9','Ramesses',89],['kv17','Seti I',52],['kv62','Tutankhamun',56]]) {
    if(id!=='kv9')await destination(id,title)
    await page.waitForSelector('#world[data-lit]')
    assert.equal(await page.textContent('#lightMode span'),'Warm')
    assert.equal(await page.locator('#world').getAttribute('data-lit'),({kv9:[kv9Count+1,kv9Count+1].join('/'),kv17:'23/23',kv62:'19/19'})[id])
    assert.equal(Number(await page.locator('#world').getAttribute('data-plates')),({kv9:kv9Count,kv17:21,kv62:7})[id])
    assert(await page.locator('.mark:visible').count()<=(mobile?1:2))
    await click('#explain')
    assert(!await page.locator('#continuation').isVisible())
    await click('#continue')
    assert(await page.locator('#continuation').isVisible())
    await click('#continue')
    await click('#contents')
    const list=page.locator('[data-story]')
    assert.equal(await list.count(),n)
    assert.match(await page.locator('#modal .eyebrow').textContent(),/1 of /)
    await click('#unread')
    assert.equal(await page.locator('[data-story]:visible').count(),n-1)
    await click('#unread')
    await page.fill('#searchStories',await list.first().locator('strong').innerText())
    const matches=await page.locator('[data-story]:visible').count()
    assert(matches>=1&&matches<n)
    assert(await list.first().isVisible())
    await press(list.first())
    await click('#zoomIn')
    const scale=async()=>parseFloat(await page.locator('#reframe').innerText())
    const startZoom=await scale()
    await click('#zoomIn')
    assert(await scale()>startZoom)
    await page.waitForFunction(key=>document.querySelector('#world').dataset.detail.includes(key+'/'),id)
    await click('#reframe')
    assert(await scale()<startZoom)
    if(id==='kv9'){
      const before=await scale()
      if(mobile&&engine===chromium){
        const cdp=await page.context().newCDPSession(page)
        const pinch=(type,span)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:span
          ?[{x:195-span,y:145,id:1},{x:195+span,y:145,id:2}]:[]})
        await pinch('touchStart',38)
        await pinch('touchMove',118)
        await pinch('touchEnd',0)
      }else if(mobile){
        // Playwright WebKit exposes taps but no native multi-touch gestures.
        for(let i=0;i<3;i++)await click('#zoomIn')
      }else{
        await page.mouse.move(190,144)
        await page.mouse.wheel(0,-950)
      }
      await page.waitForFunction(n=>parseFloat(document.querySelector('#reframe').innerText)>n,before)
      for(let n=0;n<7&&await scale()<8;n++)await click('#zoomIn')
      assert.equal(await scale(),8)
      await click('#zoomOut')
      assert(await scale()<8)
      await click('#reframe')
      assert.equal(await scale(),before)
    }
    await click('#continue')
    // A fast traversal can reach WebKit’s History limit. Verify the real
    // address once the deferred update arrives, including the final wrap.
    const address=()=>page.waitForFunction(()=>location.hash===document.querySelector('#reading').dataset.address,null,{timeout:40000})
    await address()
    const titles=new Set(),links=new Set()
    for(let i=0;i<n;i++){
      const heading=await page.locator('#reading h2').innerText()
      assert(heading.length>3)
      titles.add(heading)
      links.add(page.url())
      assert(page.url().includes('#'+id+'/'))
      const story=(await page.locator('#reading .story').allTextContents()).join(' ')
      assert(story.length>350,heading)
      assert(await page.locator('#reading .story').count()>=4,heading)
      assert(story.trim().split(/\s+/).length>=140,heading)
      if(await page.locator('#enlarge').count()){
        await click('#enlarge')
        await page.waitForFunction(()=>document.querySelector('#photo img').naturalWidth>0)
        assert.match(await page.locator('#photo img').getAttribute('src'),/objects\//)
        await click('#photo .more')
        assert.equal(await page.locator('#photo .scale').innerText(),'1.5×')
        await click('#photo .close')
      }
      assert((await page.locator('#reading .translation p').textContent()).length>=6)
      if(i===0){
        for(const mode of ['Daylight','Torch','Warm']){
          await click('#lightMode')
          assert.equal((await page.locator('#lightMode').innerText()).trim(),mode)
        }
        await click('#sources')
        await page.waitForFunction(()=>document.activeElement.id==='references')
      }
      const urls=await page.locator('#references a').evaluateAll(els=>els.map(el=>el.href))
      assert(new Set(urls).size>=3,heading)
      urls.forEach(url=>assert.match(url,/^https:\/\//))
      const dims=await page.locator('aside').evaluate(el=>[el.clientWidth,el.scrollWidth])
      assert.equal(...dims)
      await click('#forward')
      await address()
    }
    assert.equal(titles.size,n)
    assert.equal(links.size,n)
    assert.equal([...links][0],page.url())
    console.log(id,n,'unique stories and addresses')
    await click('#reading .close')
    await click('#next')
    await click('#prev')
    await page.keyboard.press('r')
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    await click('.mark.active:visible')
    await page.keyboard.press('Escape')
    assert(!(await page.locator('#reading').isVisible()))
  }
  await page.goto(url+'#kv9/a-breath-underwater',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.getElementById('reading').hidden===false)
  assert.equal(await page.locator('#reading h2').innerText(),'A breath underwater')
  await click('#reading .close')
  await page.goto(url+'#kv9/a-doctor-with-a-torch')
  await page.waitForFunction(()=>document.querySelector('#reading h2')?.innerText==='The visitor in red ink')
  assert.match(await page.locator('#reading aside').innerText(),/Pamonthes/)
  await click('#reading .close')
  await destination('valley','Valley')
  // Which tomb comes next depends on where the overlook faces.
  for(let i=0;i<3;i++){
    await click('#next')
    await page.waitForTimeout(500)
    if(await page.locator('.mark.active:has-text("KV 9")').count())break
  }
  await page.keyboard.press('e')
  await ready('Ramesses')
  await page.keyboard.press('r')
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
