import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const local=process.env.SITE?null:await preview({preview:{port:4189,host:'127.0.0.1'}})
const site=process.env.SITE||local.resolvedUrls.local[0]
const engine=process.env.ENGINE==='webkit'?webkit:chromium
const browser=await engine.launch(engine===chromium?{args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']}: {})
try{
  const page=await browser.newPage()
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message))
  // Observe real audio nodes, playback and fade targets without replacing audio.
  await page.addInitScript(()=>{
    const next=new Map(),sources=[],targets=new Map()
    function observe(proto,key,record){
      const original=proto[key]
      proto[key]=function(...args){
        const result=original.apply(this,args)
        record(this,args[0])
        return result
      }
    }
    observe(AudioNode.prototype,'connect',(node,out)=>next.set(node,out))
    observe(AudioBufferSourceNode.prototype,'start',node=>sources.push(node))
    observe(AudioParam.prototype,'setTargetAtTime',(param,value)=>targets.set(param,value))
    window.mixState=()=>{
      const score=sources.find(s=>s.buffer.duration>90)
      const wind=sources.find(s=>s.buffer.duration===5)
      const music=next.get(score),master=next.get(music)
      return {count:sources.length,seconds:score?.buffer.duration,loop:score?.loop,state:score?.context.state,
        shared:!!master&&next.get(next.get(next.get(wind)))===master&&next.get(master)===score.context.destination,
        music:targets.get(music?.gain),master:targets.get(master?.gain)}
    }
  })
  // Hold the download through a rapid off/on cycle to exercise in-flight reuse.
  let release
  const ready=new Promise(resolve=>{release=resolve})
  await page.route(/\.mp3(\?|$)/,async route=>{
    requests.push(route.request().url())
    await ready
    await route.continue()
  })
  const mix=()=>page.evaluate(()=>window.mixState())
  await page.goto(site+'#kv9',{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#load',{state:'hidden'})
  // On by default, but a browser stays silent until the visitor touches the
  // page. Until then the speaker offers to start it.
  assert.equal(await page.getAttribute('#audio','title'),'Play music and sound')
  assert.equal(requests.length,0)
  assert.equal((await mix()).count,0)
  await page.click('#audio')
  await page.waitForSelector('#audio[title="Mute music and sound"]')
  await page.click('#audio')
  assert.equal(await page.getAttribute('#audio','aria-pressed'),'false')
  // Muted once, it stays silent on the next visit.
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForSelector('#load',{state:'hidden'})
  await page.mouse.click(400,300)
  assert.equal((await mix()).count,0,'The choice is forgotten')
  requests.length=0
  await page.click('#audio')
  await page.click('#audio')
  await page.click('#audio')
  assert.equal(requests.length,1)
  release()
  await page.waitForFunction(()=>window.mixState().state==='running')
  const walk=await mix()
  assert(walk.loop&&walk.shared&&Math.abs(walk.seconds-93)<.1)
  assert(walk.master>0&&walk.music>0)
  await page.click('#explain')
  const reading=await mix()
  assert(reading.music>0&&reading.music<walk.music)
  await page.keyboard.press('Escape')
  assert.equal((await mix()).music,walk.music)
  await page.click('#audio')
  assert.equal((await mix()).master,0)
  await page.waitForFunction(()=>window.mixState().state==='suspended')
  await page.click('#audio')
  await page.waitForFunction(()=>window.mixState().state==='running')
  assert.deepEqual(await mix(),walk)
  assert.equal(walk.count,2)
  assert.equal(requests.length,1)
  // A new visitor: the first tap anywhere starts it, once, and slowly.
  const fresh=await browser.newPage()
  let downloads=0
  fresh.on('request',r=>{if(/\.mp3/.test(r.url()))downloads++})
  await fresh.addInitScript(()=>{
    const make=window.AudioContext
    window.contexts=[]
    window.AudioContext=class extends make{constructor(...a){super(...a);window.contexts.push(this)}}
  })
  await fresh.goto(site+'#kv9',{waitUntil:'domcontentloaded'})
  await fresh.waitForSelector('#load',{state:'hidden'})
  assert.equal(await fresh.evaluate(()=>window.contexts.length),0)
  await fresh.mouse.click(400,300)
  await fresh.waitForFunction(()=>window.contexts[0]?.state==='running',null,{timeout:8000})
  await fresh.keyboard.press('w')
  await fresh.mouse.click(420,300)
  assert.equal(await fresh.evaluate(()=>window.contexts.length),1)
  assert.equal(downloads,1)
  await fresh.waitForSelector('#audio[aria-pressed=true]')
  await fresh.click('#audio')
  await fresh.waitForFunction(()=>window.contexts[0].state==='suspended')
  await fresh.close()
  // An iPhone gives no permission for a drag: nothing may start, and the
  // speaker must offer to play. The first real tap then starts it.
  const iphone=await browser.newPage()
  await iphone.addInitScript(()=>{
    window.allowed=false
    Object.defineProperty(navigator,'userActivation',{value:{get isActive(){return window.allowed}}})
    const make=window.AudioContext
    window.contexts=[]
    window.AudioContext=class extends make{constructor(...a){super(...a);window.contexts.push(this)}}
  })
  await iphone.goto(site+'#kv9',{waitUntil:'domcontentloaded'})
  await iphone.waitForSelector('#load',{state:'hidden'})
  await iphone.mouse.move(400,300);await iphone.mouse.down();await iphone.mouse.move(460,300,{steps:5});await iphone.mouse.up()
  await iphone.keyboard.press('Escape')
  assert.equal(await iphone.evaluate(()=>window.contexts.length),0,'A drag tried to start the music')
  assert.equal(await iphone.getAttribute('#audio','title'),'Play music and sound')
  await iphone.evaluate(()=>{window.allowed=true})
  await iphone.click('#audio')
  await iphone.waitForSelector('#audio[title="Mute music and sound"]')
  assert.equal(await iphone.evaluate(()=>localStorage.getItem('kings-sound')),'on')
  // Something else silenced the page. A tap on the speaker brings it back.
  await iphone.evaluate(()=>window.contexts[0].suspend())
  await iphone.waitForSelector('#audio[title="Play music and sound"]')
  await iphone.waitForTimeout(500)
  await iphone.click('#audio')
  await iphone.waitForSelector('#audio[title="Mute music and sound"]')
  await iphone.close()
  assert.deepEqual(errors,[])
  console.log(engine.name(),walk.seconds,'s loop, one download, shared mute, reading fade and resume passed')
}finally{
  await browser.close()
  await local?.close()
}
