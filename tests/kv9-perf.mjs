// Local, unbundled Vite site. Example: SITE=http://127.0.0.1:5247/ node tests/kv9-perf.mjs
// A new browser for every run. Avoid running profiles in parallel.
// PROFILES=desktop,touch,webkit,chrome selects browsers. LABEL prefixes
// the raw traces. TRIPS=1 runs the separate portal ownership regression.
// The touch profiles use the host GPU. They do not measure a phone.
// No skipped distances, existing collision, physics, adaptive resolution and dwell timers.
// The test adds an observer only to the in-memory Playwright response.
import {chromium,webkit} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {strict as assert} from 'node:assert'
import {cpus} from 'node:os'

const site=new URL(process.env.SITE||'http://127.0.0.1:5247/')
const root='work/release/perf'
mkdirSync(root,{recursive:true})
const label=process.env.LABEL||'walk'
const trips=process.env.TRIPS==='1'
const profiles=(process.env.PROFILES||(trips?'desktop,webkit':'desktop,touch,webkit')).split(',')
const stops=[[39.05,-1.61,.28],[9.36,-1.46,.43],[-15.11,1.57,0],[-37.85,0,-.18]]

// Attribute CPU submission to its own frame. An animation timestamp gap
// following a long draw is counted against the earlier draw. GPU work
// can be pipelined, so correlation alone cannot prove a GPU cause.
function install(){
  const now=()=>performance.now()
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  const gpu=ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
  const rows=[],stalls=[],zooms=[]
  let phase='boot',cpu={},lastRoom,started,finish
  const done=new Promise(r=>finish=r)
  const record=(name,ms)=>{cpu[name]=(cpu[name]||0)+ms}
  function watch(obj,key,name){
    if(!obj?.[key])return
    const fn=obj[key]
    obj[key]=function(...args){
      const t=now()
      const v=fn.apply(this,args)
      record(name,now()-t)
      return v
    }
  }
  for(const key of ['texSubImage2D','texImage2D','generateMipmap','texStorage2D','bufferData','bufferSubData']){
    watch(gl,key,key)
  }
  watch(renderer,'render','render')
  watch(renderer,'setSize','resize')
  if(PerformanceObserver.supportedEntryTypes?.includes('longtask')){
    new PerformanceObserver(list=>list.getEntries().forEach(e=>stalls.push([e.startTime,e.duration]))).observe({type:'longtask',buffered:true})
  }
  // Record the callback time separately from the browser's rAF timestamp.
  const original=animate
  animate=function(t){
    if(lastRoom!==room&&room){
      lastRoom=room
      watch(room.door,'paint','portal')
      watch(room.outside,'paint','outward')
      watch(room.contact,'update','contact')
      watch(room.detail,'inspect','inspect')
      watch(room,'update','update')
    }
    cpu={}
    const start=now()
    original(t)
    if(!room||phase==='finished')return
    const ms=now()-start
    const z=room.door?.local(camera.position).z??camera.position.z
    const row={t,start,ms,phase,id,z,yaw,pitch,zoom,ratio:pixelRatio,draw:room.lastDraw===t,tiles:canvas.dataset.tiles,
      probe:canvas.dataset.probe,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,tex:renderer.info.memory.textures,cpu}
    rows.push(row)
  }
  const frame=()=>new Promise(requestAnimationFrame)
  const wait=async(ok,ms=15000)=>{
    const end=now()+ms
    while(!ok()){
      if(now()>end)throw Error(phase+' timeout at '+camera.position.z)
      await frame()
    }
  }
  async function change(duration,fn){
    const start=now()
    for(;;){
      const p=Math.min(1,(now()-start)/duration)
      fn(p*p*(3-2*p))
      await frame()
      if(p>=1)return
    }
  }
  async function turn(to,elevation,duration){
    const a=yaw,b=pitch
    await change(duration,p=>{yaw=a+p*(to-a);pitch=b+p*(elevation-b)})
  }
  async function magnification(to){
    phase='zoom'
    const from=zoom
    await change(to===1?470:380,p=>magnify(from*Math.pow(to/from,p)/zoom))
    if(to===1)return
    phase='refine'
    const t=now(),probe=canvas.dataset.probe
    await wait(()=>{
      const [n,total]=(canvas.dataset.tiles||'0/0').split('/').map(Number)
      return cameraStationary>.43&&inspected&&probe!==canvas.dataset.probe&&n===total&&!canvas.classList.contains('refining')
    })
    await change(100,()=>{})
    zooms.push({z:camera.position.z,zoom,tiles:canvas.dataset.tiles,detail:canvas.dataset.detail,ms:now()-t})
  }
  async function route(stops){
    await wait(()=>id==='kv9'&&!loading,30000)
    phase='crossing'
    await change(350,()=>{})
    phase='walk'
    for(const [end,angle,elevation] of stops){
      // Walk at the app's brisk pace. Steer gently while in motion.
      // Leave room for damping when releasing the input at a stop.
      const goal=end===-37.85?end:end+.155
      held.set('KeyW','w')
      held.set('ShiftLeft','shift')
      const start=now()
      while(camera.position.z>goal+.00001){
        const z=camera.position.z
        yaw=.198*Math.sin(z*.82)
        pitch=-.08+.168*Math.sin(.71*z)
        await frame()
        if(now()-start>35000)throw Error('Walk blocked at '+camera.position.z)
      }
      held.clear()
      phase=end===-37.85?'landing':'turn'
      await turn(angle,elevation,690)
      await magnification(4)
      await magnification(8)
      await magnification(1)
      phase=end===-37.85?'landing':'turn'
      if(end===39.05||end===-37.85){
        // Verify the reverse view in B and scan back over the landing.
        await turn(-Math.PI,.11,780)
        await turn(-Math.PI+.23,.17,780)
      }
      await turn(0,-.09,790)
      phase='walk'
    }
    phase='finished'
    finish({gpu,started,rows,stalls,zooms,air,enhanced,touch,lit:canvas.dataset.lit,z:camera.position.z})
  }
  window.benchmark={begin(stops){
    started=now()
    phase='approach'
    route(stops).catch(e=>finish({error:String(e)}))
  },done}
}

function roundtrip(){
  // Weak keys allow a released scene to be collected during the test.
  const idMap=new WeakMap()
  let nextId=0
  const frame=()=>new Promise(requestAnimationFrame)
  const wait=async (fn,note)=>{
    const start=performance.now()
    while(!fn()){
      if(performance.now()-start>15000)throw Error(note+' at '+id+' '+camera.position.z)
      await frame()
    }
  }
  const track=[],gates=new Set(['threshold','daylight'])
  const settle=async stage=>{
    await wait(()=>!loading&&inspected&&pixelRatio===restRatio&&!room.door?.dirty&&!lookChanged&&!canvas.classList.contains('refining'),stage)
    await frame();await frame();await frame()
    if(!idMap.has(room))idMap.set(room,++nextId)
    const portals=room.scene.children.filter(m=>gates.has(m.name))
    track.push({stage,id,key:idMap.get(room),z:room.door?.local(camera.position).z??camera.position.z,
      ...renderer.info.memory,programs:renderer.info.programs.length,portals:portals.length,visible:portals.filter(m=>m.visible).length,
      n:room.scene.children.length,markerCount:markers.length,tiles:canvas.dataset.tiles,era:canvas.dataset.era})
  }
  window.trip=async()=>{
    const next=async (target,caption)=>{
      held.set('KeyW','w')
      await wait(()=>id===target&&!loading,caption)
      held.clear()
      await settle(caption)
    }
    const look=(z,heading)=>setView(room.move(0,z),heading,-.03)
    await settle('outside')
    const at=room.door.outside(0,1.0)
    setView(room.move(at.x,at.z,at.x,at.z),room.door.yaw,0)
    await next('kv9','enter')
    await room.ready
    // Repeated walking exit, look back into B, walk in again.
    for(let i=0;i<3;i++){
      if(i===1||i===2)document.querySelector('#ancient').click()
      look(44.35,Math.PI)
      await settle('reverse-'+i)
      await next('valley','exit-'+i)
      setView(camera.position.toArray(),room.door.yaw,-.065)
      await settle('approach-'+i)
      await next('kv9','reenter-'+i)
    }
    look(24,0)
    await settle('release')
    look(39,-1.58)
    await settle('sideways')
    look(42,Math.PI)
    await wait(()=>room.scene.children.some(m=>gates.has(m.name)&&m.visible),'reload')
    await settle('reload')
    await next('valley','return')
    await visit('kv62')
    await settle('kv62')
    await visit('kv17')
    await settle('kv17')
    await visit('valley',false,'entrance')
    await settle('valley')
    await visit('kv9')
    await settle('fast')
    return track
  }
}

const round=x=>Math.round(x*10)/10
function stats(values){
  const v=[...values].sort((a,b)=>a-b)
  const q=p=>round(v[Math.max(0,Math.ceil(v.length*p)-1)]||0)
  return {n:v.length,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),over50:v.filter(x=>x>50.01).length}
}
function report(data){
  const frames=[]
  for(let i=0;i<data.rows.length-1;i++){
    const row=data.rows[i],next=data.rows[i+1]
    if(!row.draw||row.phase==='boot')continue
    const phase=row.id==='valley'&&row.z<2?'crossing':row.phase
    frames.push({...row,phase,dt:next.t-row.t,elapsed:next.start-row.start})
  }
  const summary={}
  for(const phase of ['active',...new Set(frames.map(r=>r.phase))]){
    const f=frames.filter(r=>phase==='active'?r.phase!=='refine':phase===r.phase)
    const elapsed=stats(f.map(r=>r.elapsed)),cpu=stats(f.map(r=>r.ms))
    summary[phase]={...stats(f.map(r=>r.dt)),elapsed95:elapsed.p95,elapsed99:elapsed.p99,
      elapsedMax:elapsed.max,cpu95:cpu.p95,cpuMax:cpu.max}
  }
  // Settle includes the app's dwell delay and a 100 ms stability hold.
  // Active and refine are deliberately separate so a tile upload cannot
  // be mistaken for a stutter while the visitor is moving.
  console.log('Dwell + refinement + hold (ms)',stats(data.zooms.map(r=>r.ms)))
  console.log(data.browser,data.gpu,'load',round(data.started),'ms','lights',data.lit,'z',data.z)
  console.table(summary)
  const slow=[...frames].sort((a,b)=>b.dt-a.dt||b.ms-a.ms).slice(0,10)
  console.table(slow.map(r=>({t:round(r.t),phase:r.phase,z:round(r.z),zoom:round(r.zoom),dt:round(r.dt),ms:round(r.ms),
    draw:round(r.cpu.render||0),upload:round(r.cpu.texSubImage2D||0),ratio:round(r.ratio),tex:r.tex})))
  return {summary,slow}
}
for(const profile of profiles){
  const mobile=['touch','webkit'].includes(profile)
  const engine=profile==='webkit'?webkit:chromium
  const browser=await engine.launch(engine===webkit?{}:{args:['--use-angle=metal','--enable-gpu'],channel:profile==='chrome'?'chrome':undefined})
  try{
    const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
    const opts={viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1}
    const page=await browser.newPage(opts)
    const warnings=[],errors=[]
    page.on('console',m=>{if(m.type()==='warning')warnings.push(m.text());if(m.type()==='error')errors.push(m.text())})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    await page.route('**/src/main.js*',async r=>{
      const response=await r.fetch()
      await r.fulfill({response,body:await response.text()+'\n;('+(trips?roundtrip:install).toString()+')();'})
    })
    console.log('Starting',profile,site.href,new Date().toISOString())
    await page.goto(new URL('#valley/entrance',site).href,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>document.querySelector('#load.off'))
    const output=join(root,label+'-'+profile+(trips?'-trips':'')+'.json')
    if(trips){
      const track=await page.evaluate(()=>window.trip())
      writeFileSync(output,JSON.stringify({track,errors,warnings}))
      console.table(track)
      assert.deepEqual(errors,[])
      const group=track.filter(s=>/^(reenter|exit)-/.test(s.stage))
      for(const s of group){
        assert.equal(s.portals,1)
        assert.equal(s.key,s.id==='kv9'?2:1)
        assert.equal(s.n,group.find(g=>g.id===s.id).n)
      }
      const stage=name=>track.find(s=>s.stage===name)
      assert.equal(stage('release').visible,0)
      assert.equal(stage('sideways').visible,0)
      // Out in the valley KV9 keeps only the pages around its entrance.
      const outside=group.filter(s=>s.id==='valley').map(s=>s.textures)
      assert(outside.every(n=>n===outside[0]))
      assert.equal(stage('reload').visible,1)
      continue
    }
    await page.evaluate(s=>window.benchmark.begin(s),stops)
    if(mobile)await page.tap('#explain')
    else await page.click('#explain')
    const result=await page.evaluate(()=>window.benchmark.done)
    if(result.error)throw Error(result.error)
    const data={...result,profile,browser:browser.version(),cpu:cpus()[0].model,site:String(site),opts,warnings,errors}
    const diagnostics=report(data)
    writeFileSync(output,JSON.stringify({...data,...diagnostics}))
    if(warnings.length)console.warn(warnings)
    assert.deepEqual(errors,[])
    assert.equal(result.z,-37.85)
    assert.equal(result.zooms.length,8)
    assert(result.air&&result.enhanced)
    if(engine===chromium&&process.platform==='darwin')assert.match(result.gpu,/Metal/i)
  }finally{await browser.close()}
}
