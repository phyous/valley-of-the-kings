// The visible wall must stay fully resident through a reversal when the
// connection stalls. Check the real 4x zoom with every new tile held.
import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {preview} from 'vite'

const local=process.env.SITE?null:await preview({preview:{host:'127.0.0.1',port:4193}})
const engine=process.env.ENGINE==='webkit'?webkit:chromium
const browser=await engine.launch(engine===chromium?{args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']}: {})
const page=await browser.newPage({viewport:{width:1235,height:854},deviceScaleFactor:2,reducedMotion:'reduce'})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/Keeping the base|Using the preview/.test(m.text()))errors.push(m.text())})
let release
const gate=new Promise(resolve=>{release=resolve})
const state=()=>page.locator('#world').evaluate(c=>({...c.dataset,width:c.width}))
const settled=probe=>page.waitForFunction(previous=>{
  const c=document.querySelector('#world'),[n,k]=(c.dataset.tiles||'0/0').split('/')
  return c.dataset.probe!==previous&&n===k&&+n>0&&!c.classList.contains('refining')
},probe,{timeout:5000})
const zoom=factor=>page.locator('#world').evaluate((c,f)=>c.dispatchEvent(new WheelEvent('wheel',{deltaY:-1000*Math.log(f),cancelable:true})),factor)
try{
  await page.goto((process.env.SITE||local.resolvedUrls.local[0])+'#kv9/review-relief')
  await page.waitForSelector('#load',{state:'hidden'})
  await settled('')
  const before=await state()
  assert(+before.medium>0&&before.detail.includes('kv9/b-left1'))
  await page.route('**/close/**',async route=>{await gate;await route.continue()})
  await page.evaluate(()=>{
    const c=document.querySelector('#world')
    window.handoff=[]
    requestAnimationFrame(function sample(){
      window.handoff.push([c.dataset.detail,c.width,c.classList.contains('refining')])
      if(window.handoff.length<180)requestAnimationFrame(sample)
    })
  })
  let prior=before
  for(const factor of [4,.25,4,2]){
    await zoom(factor)
    await settled(prior.probe)
    prior=await state()
    assert.equal(+prior.medium===0,factor>1)
    assert(prior.detail.includes('kv9/b-left1'))
  }
  await page.waitForTimeout(450)
  const frames=await page.evaluate(()=>window.handoff)
  assert(frames.length>=8)
  assert(frames.every(([detail,width,refining])=>detail.includes('kv9/b-left1')&&width===before.width&&!refining))
  assert.deepEqual(errors,[])
  console.log(engine.name(),frames.length,'frames with the network held, 1× → 4× → 1× → 4× → 8× at',before.width,'pixels. Resident throughout.')
}finally{
  release()
  await browser.close()
  await local?.close()
}
