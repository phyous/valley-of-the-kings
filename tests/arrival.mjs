// Exercise the production bundle, including the separate photo worker.
// Delay one real wall past the old timeout and count uploads through the
// actual walk. Timing is diagnostic, since emulation uses the host GPU.
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const local=process.env.SITE?null:await preview({preview:{port:4197,host:'127.0.0.1'}})
const site=process.env.SITE||local.resolvedUrls.local[0]
const engine=process.env.ENGINE==='webkit'?webkit:chromium
const browser=await engine.launch(engine===webkit?{}:{args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:3})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  if(process.env.NO_WORKER)await page.addInitScript(()=>Object.defineProperty(window,'Worker',{value:undefined}))
  await page.addInitScript(()=>{
    const data=window.arrival={progress:[],uploads:0,frames:[],reopened:false}
    new MutationObserver(()=>{
      const bar=document.querySelector('#load [role=progressbar]')
      if(!bar)return
      const n=Number(bar.getAttribute('aria-valuenow'))
      if(data.progress.at(-1)!==n)data.progress.push(n)
      if(data.ready&&!document.querySelector('#load.off'))data.reopened=true
    }).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-valuenow','class']})
    const gl=WebGL2RenderingContext.prototype
    const upload=gl.texSubImage2D
    gl.texSubImage2D=function(...args){
      if(data.walking&&location.hash!=='#kv9')data.uploads++
      return upload.apply(this,args)
    }
    requestAnimationFrame(function sample(){
      if(data.walking)data.frames.push(performance.now())
      requestAnimationFrame(sample)
    })
  })
  let release,started
  const hold=new Promise(r=>{release=r})
  const pending=new Promise(r=>{started=r})
  await page.route('**/kv9/b-left1.webp*',async route=>{
    started()
    await hold
    await route.continue()
  })
  try{
    await page.goto(site,{waitUntil:'domcontentloaded',timeout:90000})
    await Promise.race([pending,page.waitForSelector('#load.off',{state:'attached',timeout:90000})])
    await page.waitForTimeout(1200)
    const bar=page.getByRole('progressbar')
    assert(await bar.isVisible(),'Opened before the first corridor was ready')
    // Read both in one step. Other pictures may still be arriving.
    const [percent,text]=await bar.evaluate(el=>[Number(el.getAttribute('aria-valuenow')),document.querySelector('#loadPercent').textContent])
    assert(percent>0&&percent<100)
    assert.equal(text,percent+'%')
    if(process.env.CAPTURE)await page.screenshot({path:process.env.CAPTURE})
  }finally{release()}
  await page.waitForSelector('#load',{state:'hidden',timeout:90000})
  assert.equal(await page.textContent('#loadPercent'),'100%')
  const progress=await page.evaluate(()=>{
    window.arrival.ready=true
    return window.arrival.progress
  })
  assert.equal(progress[0],0)
  assert.equal(progress.at(-1),100)
  assert(progress.length>=6&&progress.every((v,i)=>!i||v>progress[i-1]))
  await page.tap('.mark:has-text("KV 9")')
  await page.evaluate(()=>{window.arrival.walking=true})
  await page.waitForURL(/#kv9$/,{timeout:60000})
  await page.waitForTimeout(1500)
  const {reopened,uploads,frames}=await page.evaluate(()=>window.arrival)
  assert(!reopened,'Loader interrupted the walk')
  assert.equal(uploads,0,'Photograph uploaded while descending the entrance ramp')
  assert.equal(await page.textContent('#lightMode span'),'Warm')
  assert.deepEqual(errors,[])
  const gaps=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b)
  console.log(engine.name(),progress.length,'progress updates from 0 to 100%,',uploads,'approach uploads,',gaps.length,
    'frames including first steps inside, p95',gaps[Math.floor(gaps.length*.95)].toFixed(1),'ms, max',gaps.at(-1).toFixed(1),'ms')
}finally{
  await browser.close()
  await local?.close()
}
