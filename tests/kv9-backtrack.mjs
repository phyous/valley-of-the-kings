import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Run on the unbundled site with SITE=http://127.0.0.1:5259/ node tests/kv9-backtrack.mjs
// Exercise the actual touch controller in Chromium. Skip to Z24 only
// after entering from the valley, to reproduce a visit that dropped
// the heavy outdoor resources. The timed walk then runs continuously.
const site=process.env.SITE||'http://127.0.0.1:5259/'
const tag=process.env.LABEL||'test'
const base='work/release/perf/backtrack/'
mkdirSync(base,{recursive:true})
const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu']})
function probe(){
 const frame=()=>new Promise(requestAnimationFrame)
 let t0,track=[],events=[],spans=[]
 const mark=(what)=>events.push({what,t:Math.round(performance.now()-t0),i:track.length})
 const wait=async(fn,name)=>{
   const start=performance.now()
   while(!fn()){if(performance.now()-start>32000)throw Error(name+' timeout '+id+' '+camera.position.z);await frame()}
 }
 const mem=()=>({geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs.length})
 const state=()=>({...mem(),id,loading,z:+(room.door?.local(camera.position).z??camera.position.z).toFixed(3),tiles:canvas.dataset.tiles})
 const milestones=[]
 function note(stage){milestones.push({stage,...state()})}
 window.enterPos=async()=>{
  await wait(()=>id==='valley'&&!loading&&inspected&&pixelRatio===restRatio,'landing')
  note('loaded')
  const at=room.door.outside(0,1.1)
  setView(room.move(at.x,at.z,at.x,at.z),room.door.yaw,0)
  await frame();await frame()
 }
 window.entered=()=>wait(()=>id==='kv9'&&!loading,'enter')
 window.prepare=async back=>{
  await room.ready
  await wait(()=>!loading&&inspected&&pixelRatio===restRatio,'entered')
  note('inside gate')
  setView(room.move(0,24),back?0:Math.PI,back?-.055:.02,back?1.6:1)
  await wait(()=>!inspected,'jump')
  await wait(()=>!loading&&inspected&&pixelRatio===restRatio,'released')
  await frame();await frame()
  note('at 24')
 }
 window.startLoop=()=>{
  t0=performance.now()
  let last
  const tick=t=>{
    if(last){const row={t:+(t-t0).toFixed(1),dt:+(t-last).toFixed(1),...state()};track.push(row)}
    last=t
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  const draw=renderer.render.bind(renderer)
  renderer.render=(scene,camera)=>{
    const start=performance.now()
    const target=renderer.getRenderTarget()
    const ans=draw(scene,camera)
    const end=performance.now()
    if(end-start>6)spans.push({i:track.length,id,t:Math.round(start-t0),took:+(end-start).toFixed(1),target:target?.width??'screen',...mem()})
    return ans
  }
  window.startMove=()=>mark('input')
 }
 window.exited=async()=>{
   await wait(()=>id==='valley'&&!loading,'exit')
   note('after swap')
   mark('swap')
   await wait(()=>room.door.local(camera.position).z>3.8,'outside')
   mark('stop')
 }
 window.finish=async()=>{
   await wait(()=>!loading&&inspected&&pixelRatio===restRatio,'settle')
   await frame();await frame()
   note('settled')
   return {track,milestones,events,spans}
 }
}
try{
for (const mode of ['out','back']){
 const back=mode==='back'
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(['error','warning'].includes(e.type()))errors.push(e.text())})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 await p.route('**/src/main.js*',async r=>{
   const response=await r.fetch()
   await r.fulfill({response,body:await response.text()+'\n;('+probe.toString()+')();'})
 })
 const cdp=await p.context().newCDPSession(p)
 const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 const hold=async dy=>{
   const r=await p.locator('#pad').boundingBox()
   const x=r.x+r.width/2,y=r.y+r.height/2
   await touch('touchStart',[{x,y,id:1}])
   await touch('touchMove',[{x,y:y+dy*44,id:1}])
 }
 console.log(new Date(),tag,mode,'load')
 await p.goto(site+'#valley/entrance')
 await p.waitForSelector('#load',{state:'hidden'})
 await p.evaluate(()=>enterPos())
 await hold(-1)
 await p.evaluate(()=>entered())
 await touch('touchEnd',[])
 await p.evaluate(back=>prepare(back),back)
 console.log(new Date(),tag,mode,'at 24')
 await p.waitForTimeout(300)
 await p.evaluate(()=>{startLoop();startMove()})
 await hold(back?1:-1)
 await p.evaluate(()=>exited())
 await touch('touchEnd',[])
 const data=await p.evaluate(()=>finish())
 await p.screenshot({path:base+tag+'-'+mode+'.jpg',quality:92})
 const {track,spans,events,milestones}=data
 const percentile=(p)=>track.map(i=>i.dt).sort((a,b)=>a-b)[Math.floor((track.length-1)*p)]
 const peak=k=>Math.max(...track.map(r=>r[k]))
 const result={errors,tag,mode,frames:track.length,p95:percentile(.95),p99:percentile(.99),max:percentile(1),
   peakTex:peak('textures'),peakGeom:peak('geometries'),peakProg:peak('programs'),events,milestones,spans,slow:track.filter(r=>r.dt>40)}
 writeFileSync(base+tag+'-'+mode+'.json',JSON.stringify({...result,track},null,2))
 const peakExit=Math.max(...track.filter(r=>r.id==='valley'||r.z>=27).map(r=>r.dt))
 console.log({mode,frames:track.length,p95:result.p95,p99:result.p99,peakExit})
 assert.deepEqual(errors,[])
 assert.equal(milestones.at(-1).id,'valley')
 assert(track.some(r=>r.id==='kv9'&&r.z>=45))
 // Optional device-specific budget. Never infer phone performance here.
 if(process.env.EXIT_MS)assert(peakExit<=Number(process.env.EXIT_MS),mode+' peak '+peakExit+' ms')
 await p.close()
}
}finally{await browser.close()}
