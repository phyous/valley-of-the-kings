import * as T from 'three'
import { photograph, original, enqueue, upload as send } from './photographs.js'
import atlas from './hall.json'
import visibility from './kv9-visibility.json'

const repeats=new Set(['rock','sand','planks','cedar'])
const loader=new T.TextureLoader()
const prefix=import.meta.env.BASE_URL
const {origin,stations}=visibility
const ease=t=>t*t*(3-2*t)
const station=z=>Math.max(0,Math.min(stations.length-1,Math.round(origin-z)))

function prepare(map,key){
  map.colorSpace=T.SRGBColorSpace
  // Clamp through every level, including the temporary arrival atlas.
  // Only unfinished materials can be sampled outside the camera frame.
  if(key==='cedar'||key==='planks')map.wrapS=map.wrapT=T.RepeatWrapping
  if(key==='rock'||key==='sand')map.wrapS=map.wrapT=T.MirroredRepeatWrapping
  map.anisotropy=8
  return map
}
export async function plates(scene,renderer){
  const image=await loader.loadAsync(prefix+'hall.webp'+import.meta.env.VITE_DATASET).catch(()=>null)
  const surfaces=new Map()
  async function create(key){
    const i=atlas.names.indexOf(key)
    if(!image||i<0){
      // Losing the preview mustn't trigger an unbounded full-room decode.
      const neutral=new T.DataTexture(new Uint8Array([178,147,121,255]),1,1)
      neutral.needsUpdate=true
      return prepare(neutral,key)
    }
    const tile=document.createElement('canvas')
    const s=atlas.cells,cols=atlas.cols
    tile.width=tile.height=s
    tile.getContext('2d').drawImage(image.image,(i%cols)*s,Math.floor(i/cols)*s,s,s,0,0,s,s)
    return prepare(new T.CanvasTexture(tile),key)
  }
  function defer(key,uniform,arriving){
    surfaces.set(key,{uniform,arriving,fallback:uniform.value,size:[atlas.cells,atlas.cells]})
  }
  function finish(preview,onUpgrade){
    if(image){
      // Canvas previews own their pixels now. Avoid retaining a second
      // full copy of the arrival atlas in this closure for the entire walk.
      image.dispose()
      image.image=null
    }
    const compact=matchMedia('(pointer:coarse)').matches||navigator.deviceMemory<=4
    const budget=(compact?336:396)*1024*1024
    // Past the walls at full size, the passage ahead shows at half size. The
    // small previews only hold up beyond some thirty metres.
    const reach=compact?12:19,distant=(compact?40:112)*1024*1024
    // In the wide halls the full-size walls need that memory on a phone.
    const spare=()=>compact?Math.min(distant,budget+distant*.6-bytes):distant
    const controller=new AbortController()
    const resident=new Map(),halves=new Map(),jobs=new Map(),settling=new Map()
    const running=new Set()
    let bytes=0,far=0,covered=0,shrinks=true,stone,ready,approach
    let center,tracked,direction=1,focus=[],windowKeys=new Set(),beyond=new Set(),wanted=new Set()
    // A preview is otherwise converted from its canvas on the first draw
    // that meets it. Around a doorway that was thirty in a single frame.
    // Send each one eight metres ahead instead. The bakes and audits build a
    // room without a renderer.
    const soon=new Set()
    if(renderer)for(const [key,{uniform,fallback}] of surfaces)if(fallback.isCanvasTexture)
      enqueue(fallback,{signal:controller.signal,rank:()=>uniform.value!==fallback?undefined:soon.has(key)?1.2:Infinity})

    const inSight=key=>focus.includes(key)||stations[center]?.plates.includes(key)
    // Swap the picture on a wall. Whatever it showed before is where the new
    // one starts: update() then brings it into focus.
    function show(key,map,size,half=false){
      const surface=surfaces.get(key),{uniform,fallback}=surface
      const before=settling.get(key)?.now??surface.size
      bytes-=resident.get(key)??0
      far-=halves.get(key)??0
      resident.delete(key)
      halves.delete(key)
      settling.delete(key)
      surface.arriving?.value.set(0,0)
      if(map||uniform.value!==fallback)uniform.value.dispose()
      uniform.value=map??fallback
      surface.size=map?size:[atlas.cells,atlas.cells]
      if(!map)return
      const cost=Math.ceil(size[0]*size[1]*4*4/3)
      if(half){halves.set(key,cost);far+=cost}
      else{resident.set(key,cost);bytes+=cost}
      if(surface.arriving&&!covered&&before[0]*before[1]<size[0]*size[1]){
        settling.set(key,{from:before,to:size,now:before,t:0,uniform:surface.arriving})
        surface.arriving.value.set(...before)
      }
    }
    // Move the finest detail a wall may show from the old picture's to the new
    // one's in even steps of sharpness. True while something in sight changes.
    function update(dt){
      let changed=false
      for(const [key,job] of settling){
        job.t=Math.min(1,job.t+Math.min(dt,.05)/.9)
        const e=ease(job.t)
        job.now=job.from.map((v,i)=>v**(1-e)*job.to[i]**e)
        job.uniform.value.set(...job.t<1?job.now:[0,0])
        if(job.t===1)settling.delete(key)
        changed=true
      }
      return changed
    }
    // After a cut there is no earlier picture to start from.
    function settle(){
      for(const job of settling.values())job.uniform.value.set(0,0)
      settling.clear()
    }
    // Only displace plates outside the full 360° working set. Keep recently
    // passed walls for reversals. In the widest halls the pinned window can
    // briefly exceed the soft cap. Never oscillate between two visible maps.
    function trim(){
      for(const key of resident.keys()){
        if(bytes<=budget)break
        // Stone, sand and boards are small and come back at every step.
        if(wanted.has(key)||repeats.has(key))continue
        // One still in view down the passage waits for its half-size copy.
        if(beyond.has(key)&&bytes<budget+distant*.6)continue
        show(key,null)
      }
      for(const key of halves.keys()){
        if(far<=spare())break
        if(!wanted.has(key)&&!beyond.has(key))show(key,null)
      }
    }
    async function upload(key,job){
      let map
      const {signal}=job.controller,{half}=job
      try{
        // The half-size wall kept its file. Don't fetch it a second time.
        const file=original(surfaces.get(key).uniform.value)
        map=prepare(await photograph(prefix+'kv9/'+key+'.webp'+import.meta.env.VITE_DATASET,signal,true,{half,file}),key)
        if(signal.aborted)return
        // The upload closes the bitmap. Read its size first.
        const size=[map.image.width,map.image.height]
        // A wall still showing its small preview outranks a sharper tile.
        // One at half size is in sight, if far away: it can't wait for a frame to spare.
        const rank=()=>half?1.3:focus.includes(key)?-1:stations[center]?.plates.includes(key)?.5:2
        const arrived=!renderer||await send(map,{signal,rank})
        // A lost graphics context gives up half an upload. Ask again.
        if(!arrived&&!signal.aborted)setTimeout(schedule,1000)
        if(!arrived||signal.aborted)return
        show(key,map,size,half)
        map=null
        trim()
        // Don't wake an idle scene for a prefetch beyond the next doorway.
        if(half||inSight(key))scene.userData.refresh=true
      }catch(error){
        // Without the worker nothing can shrink a photograph. Don't ask again.
        if(error.cause==='shrink')shrinks=false
        if(!signal.aborted&&!half)console.warn('Using the preview for '+key)
      }finally{
        map?.dispose()
        running.delete(job)
        if(jobs.get(key)===job)jobs.delete(key)
        job.done()
        pump()
      }
    }
    function pump(){
      if(controller.signal.aborted)return
      // Four at a time. Walls for the next stations wait for a frame with
      // time to spare and never hold up one that is in sight.
      for(const key of [...wanted,...beyond]){
        const now=inSight(key),busy=now?[...running].filter(job=>inSight(job.key)).length:running.size
        if(busy>=4){
          if(now)continue
          break
        }
        const job=jobs.get(key)
        if(!job||job.controller)continue
        job.controller=new AbortController()
        job.key=key
        running.add(job)
        upload(key,job)
      }
    }
    function cancel(job){
      job.controller?.abort()
      job.done()
    }
    function schedule(){
      // Reorder existing work in place on a story jump. Superseded queues
      // should neither block the target nor hold a loader open indefinitely.
      wanted=new Set([...focus,...windowKeys])
      for(const [key,job] of jobs)if(job.half?wanted.has(key)||!beyond.has(key):!wanted.has(key)){
        jobs.delete(key)
        cancel(job)
      }
      function ask(key,half){
        const job={half}
        job.promise=new Promise(resolve=>{job.done=resolve})
        jobs.set(key,job)
      }
      function touch(sizes,key){
        const size=sizes.get(key)
        sizes.delete(key)
        sizes.set(key,size)
      }
      for(const key of wanted){
        if(resident.has(key))touch(resident,key)
        else if(!jobs.has(key)&&surfaces.has(key))ask(key,false)
      }
      // Nearest first, as far as the memory for them goes.
      let room=spare()
      if(shrinks)for(const key of beyond){
        if(wanted.has(key)||resident.has(key)&&bytes<=budget||jobs.has(key)||!surfaces.has(key))continue
        if(halves.has(key)){touch(halves,key);room-=halves.get(key);continue}
        if((room-=2.6*1024*1024)<0)break
        ask(key,true)
      }
      trim()
      pump()
    }
    function prioritize(getKeys){
      if(controller.signal.aborted)return
      focus=getKeys().filter(Boolean).map(k=>k.replace(/^kv9\//,''))
      schedule()
    }
    function plan(index,ahead,behind,distance=0){
      // Nearer stations first, retaining the offline ranking within each.
      windowKeys=new Set(stations[index].plates)
      function include(i){
        if(stations[i])for(const key of stations[i].plates)windowKeys.add(key)
      }
      for(let n=1;n<=ahead;n++){
        include(index+n*direction)
        if(n<=behind)include(index-n*direction)
      }
      center=index
      beyond=new Set()
      for(let n=1;n<=distance;n++)for(const i of [index+n*direction,...n<=distance/2?[index-n*direction]:[]]){
        for(const key of stations[i]?.plates??[])if(!windowKeys.has(key)&&!repeats.has(key))beyond.add(key)
      }
      soon.clear()
      for(let i=index-8;i<=index+8;i++)if(stations[i])for(const key of stations[i].plates)soon.add(key)
      schedule()
    }
    function prepareViews(z,progress){
      if(controller.signal.aborted)return Promise.resolve()
      tracked=undefined
      direction=1
      plan(station(z),2,1)
      stone??=onUpgrade?.(controller.signal)
      let done=0
      progress?.(0)
      covered++
      const waiting=[stone,...Array.from(jobs.values(),job=>job.promise)]
      ready=Promise.all(waiting.map(p=>Promise.resolve(p).then(()=>progress?.(++done/waiting.length)))).finally(()=>{covered--})
      return ready
    }
    function trackViews(z){
      const index=station(z)
      if(index===tracked||controller.signal.aborted)return
      if(center!==undefined&&index!==center){
        direction=Math.sign(index-center)
        focus=[]
      }
      tracked=index
      plan(index,compact?4:6,compact?2:3,reach)
    }
    function prepareEntrance(progress){
      return approach??=prepareViews(origin,progress)
    }
    function upgrade(){
      return ready??prepareViews(preview?origin:.12)
    }
    return {
      upgrade,prioritize,prepareEntrance,prepareViews,trackViews,settleViews:update,arriveNow:settle,
      focusReady:()=>focus.every(key=>!jobs.has(key)),
      settled:()=>!settling.size,
      get ready(){
        return jobs.size?Promise.all([ready,...Array.from(jobs.values(),job=>job.promise)]):ready
      },
      dispose(){
        controller.abort()
        for(const job of jobs.values())cancel(job)
        jobs.clear()
        for(const m of [resident,halves,settling,surfaces])m.clear()
      }
    }
  }
  return {create,defer,finish}
}
