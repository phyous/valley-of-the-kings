import * as T from 'three'
import { photograph, enqueue } from './photographs.js'
import { slots, tileFeather } from './finish.js'
import visibility from './kv9-visibility.json'

const {origin,stations}=visibility
const station=z=>Math.max(0,Math.min(stations.length-1,Math.round(origin-z)))
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
const ease=t=>t*t*(3-2*t)

// A sparse, two-level working set. Physical pages keep their exact dimensions
// and hardware mip chains. A plate's ten sampler slots are a *view* of the
// cache, not the cache itself. Turning never throws the previous view away.
export function residency({room,renderer,keys,compact,fieldsFor,finishLoaded,windowFields}){
  const {dataset,classList}=renderer.domElement
  const cache=new Map(),requests=new Map(),decoded=new Map(),failures=new Map()
  const catalogue=new Map()
  const budget=compact?68000000:112000000 // RGBA and mips cost ~5.33 bytes/texel
  const anisotropy=Math.min(8,renderer.capabilities?.getMaxAnisotropy()??1)
  let active=true,index=-1,heading=1,used=0,zoom=1,dirty=true,blending=false
  let demand=[],targets=new Map(),visible=[],bound=new Set(),sightlines=[],predicted=[]
  let anchored=false,pendingProbe,preparing=false,walking=false,onWalls=new Set()
  const order=new Map(),lastSeen=new Map()
  let looks=0
  function page(name){
    if(!catalogue.has(name)){
      const [key,id]=name.split('/')
      const plate=keys.get('kv9/'+key)
      const medium=id.startsWith('m')
      if(!plate)throw Error('Unknown KV9 surface '+key)
      catalogue.set(name,{plate,name,medium,number:Number(medium?id.slice(1):id),pixels:plate.pixels})
    }
    return catalogue.get(name)
  }
  function coarse({plate,number}){
    const cell=Math.floor(number/plate.cols/2)*Math.ceil(plate.cols/2)+Math.floor(number%plate.cols/2)
    return page(plate.name+'/m'+cell)
  }
  const layered=plate=>plate.cols*plate.rows>8

  // The nearest all-direction survey has priority over speculative work.
  // Reserve room for the centre of the current shot at native magnification
  // and for a zoom in another direction, even when the eye is at 1x.
  function plan(){
    if(!active||index<0)return
    const here=stations[index]
    const next=new Map()
    let cost=0
    function admit(p,limit=budget){
      if(next.has(p.name))return true
      if(cost+p.pixels>limit)return false
      next.set(p.name,p)
      cost+=p.pixels
      return true
    }
    const close=zoom>1.05
    order.clear()
    const counts=new Map(),parents=new Set()
    const focus=new Set()
    demand=[]
    for(const p of visible){
      const item=close||!layered(p.plate)?p:coarse(p)
      if(next.has(item.name))continue
      const count=counts.get(item.plate)||0
      const parent=close&&zoom<2.7&&layered(item.plate)?coarse(item):null
      const needed=parent&&!parents.has(parent)?2:1
      if(count+needed>slots||!admit(item,budget*.41))continue
      if(parent)parents.add(parent)
      counts.set(item.plate,count+needed)
      order.set(item.name,.001*demand.length)
      if(parent)order.set(parent.name,.0005+.001*demand.length)
      demand.push(item)
      focus.add(item.plate.key)
      if(demand.length>=(compact?10:17))break
    }
    room.prioritize?.(()=>[...focus])
    if(close)for(const p of demand)if(layered(p.plate))admit(coarse(p))
    // What already lies on the walls in view stays there. A prefetch for the
    // next room must not take the detail off a pillar two metres away.
    if(!preparing){
      for(const p of visible){
        const item=close||!layered(p.plate)?p:coarse(p)
        if(cache.has(item.name))admit(item,budget*.72)
      }
      for(const [name,entry] of cache)if(looks&&lastSeen.get(entry.plate)===looks&&onWalls.has(name)&&(close||entry.medium||!layered(entry.plate)))admit(page(name),budget*.78)
    }
    // Hold the opening set across turns. When standing at the same spot,
    // don't cycle through speculative pages on every pinch or reversal.
    for(const p of sightlines)admit(p)
    // The lid occupies very little of the survey sphere but remains the
    // focal object from the visitor rail. Keep its visible parent pages
    // underneath the arrival and the wide pan across the burial chamber.
    if(here.plates.includes('j-coffin')){
      for(const name of here.pages)if(name.startsWith('j-coffin/'))admit(page(name))
    }
    for(const p of predicted)if(admit(p,budget*.75)&&!order.has(p.name))order.set(p.name,1)
    // Interleave levels and the next two metres of the walk. The first
    // native pages under the gaze are ready before a wheel or pinch event.
    // They only show in a zoom, so don't stream them past a walking eye.
    // That was half of all the bytes decoded and uploaded on a phone.
    const inspecting=!walking||close||preparing
    for(const name of here.pages.slice(0,compact?27:31))admit(page(name),anchored?budget*.82:predicted.length?budget*.84:budget)
    if(inspecting)for(const p of visible.slice(0,4))admit(p,anchored?budget*.9:budget)
    for(let rank=0;!anchored&&rank<here.pages.length;rank++){
      if(predicted.length&&cost>budget*.9)break
      const entry=here.pages[rank]
      admit(page(entry))
      if(inspecting&&rank<(compact?10:24)&&here.native[rank])admit(page(here.native[rank]))
      if(rank>=4)for(const offset of [2,-1,4]){
        const nearby=stations[index+offset*heading]?.pages[rank-4]
        if(nearby)admit(page(nearby))
      }
      if(cost>budget-500000)break
    }
    targets=next
    // Whatever is on screen goes first, then the direction of travel. The
    // rest of the survey can wait for a frame with time to spare.
    let place=0
    for(const name of targets.keys())if(!order.has(name))order.set(name,(preparing?1:2)+.0001*++place)
    for(const [key,map] of decoded)if(!targets.has(key)){decoded.delete(key);map.dispose()}
    for(const [key,request] of requests)if(!targets.has(key)){
      request.abort()
      requests.delete(key)
    }
    for(const key of targets.keys()){
      const hit=cache.get(key)
      if(hit){cache.delete(key);cache.set(key,hit)}
    }
    dirty=true
    pump()
  }
  function failed(key){return failures.get(key)>Date.now()}
  async function fetchPage(p){
    const request=new AbortController()
    requests.set(p.name,request)
    try{
      const url=import.meta.env.BASE_URL+'close/kv9/'+p.name+'.webp'+import.meta.env.VITE_DATASET
      const map=await photograph(url,request.signal)
      if(!active||request.signal.aborted){map.dispose();return}
      const {z,w}=p.plate.uniforms.plateSize.value
      if(map.image.width!==z+24||map.image.height!==w+24){
        map.dispose()
        throw Error('Unexpected tile dimensions')
      }
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=anisotropy
      decoded.set(p.name,map)
      enqueue(map,{rank:()=>order.get(p.name)??2,before:()=>makeRoom(p),done:resident=>admitted(p,map,resident)})
    }catch(error){
      if(!request.signal.aborted){
        console.warn('Keeping the base photograph',p.name,error.message)
        failures.set(p.name,Date.now()+15000)
        dirty=true
      }
    }finally{
      if(requests.get(p.name)===request)requests.delete(p.name)
      pump()
    }
  }
  function pump(){
    if(!active)return
    // Prefetched pages wait for a frame with time to spare. On a busy phone
    // that can be a long wait, so they never hold up what is on screen.
    const lanes=compact?4:6,onScreen=key=>order.get(key)<1
    let busy=requests.size+decoded.size
    let urgent=[...requests.keys(),...decoded.keys()].filter(onScreen).length
    for(const [key,p] of targets){
      const now=onScreen(key)
      if((now?urgent:busy)>=lanes){
        if(now)continue
        break
      }
      if(cache.has(key)||requests.has(key)||decoded.has(key)||failed(key))continue
      busy++
      if(now)urgent++
      fetchPage(p)
    }
  }
  function makeRoom(p){
    // First what belongs to walls that went out of view longest ago. A tile at
    // the edge of the picture can be missing from the list of what is in frame.
    const spare=[...cache].filter(([name])=>!targets.has(name)).sort(([,a],[,b])=>(lastSeen.get(a.plate)??0)-(lastSeen.get(b.plate)??0))
    for(const [name,entry] of spare){
      if(used+p.pixels<=budget)break
      cache.delete(name)
      used-=entry.pixels
      entry.map.dispose()
      // It may still be on a wall. A large tile takes several frames to
      // replace it, and until then the wall would show black.
      dirty=true
    }
  }
  // Out in the valley only the first corridor shows, through the gate. Hand
  // half the cache back while the outdoor pictures and shadows return.
  function rest(){
    if(!active)return
    const keep=new Set()
    let cost=0
    for(const p of [...demand,...targets.values()])if(cache.has(p.name)&&!keep.has(p.name)){
      if((cost+=p.pixels)>budget/2)break
      keep.add(p.name)
    }
    for(const [name,entry] of cache){
      if(keep.has(name))continue
      cache.delete(name)
      used-=entry.pixels
      entry.map.dispose()
    }
    bind()
  }
  function admitted(p,map,resident){
    decoded.delete(p.name)
    if(resident){
      // Ease in every tile. The list of what is in frame lags behind the eye
      // and misses slivers at its edges. Nobody sees the others fade.
      cache.set(p.name,{...p,map,fade:preparing?1:0})
      used+=p.pixels
      dirty=true
    }
    pump()
  }

  function bind(){
    const groups=new Map(),primary=new Set(demand.map(p=>p.name))
    const seen=new Set()
    function include(p){
      if(seen.has(p.name))return
      const entry=cache.get(p.name)
      if(!entry||layered(p.plate)&&!p.medium&&zoom<=1.05)return
      seen.add(p.name)
      if(!groups.has(p.plate))groups.set(p.plate,[])
      const list=groups.get(p.plate)
      if(list.length<slots)list.push(entry)
    }
    // Keep the parent under a missing child on disk, in flight or fading.
    for(const p of demand)if(layered(p.plate)&&!p.medium&&
      (zoom<2.7||cache.get(p.name)?.fade!==1))include(coarse(p))
    // A wheel jump can cross both scales before asynchronous feedback
    // arrives. The last broad view can own six or more sampler slots on
    // one wall. Give its preloaded native children the first draw.
    if(zoom>=2.7&&demand.some(p=>p.medium)){
      for(const p of sightlines)if(!p.medium)include(p)
      for(const p of visible.slice(0,6))include(p)
    }
    for(const p of demand)include(p)
    for(const p of targets.values())include(p)
    // Retain historical pages during a reversal if there is space.
    for(const entry of cache.values())include(entry)
    for(const plate of bound){
      const u=plate.uniforms
      u.detailed.value=false
      u.closeTiles.value.fill(null)
      u.tileIds.value.fill(-1)
      u.tileOpacity.value.fill(0)
    }
    const blend=T.MathUtils.smoothstep(zoom,1.05,2.7)
    // On a walk a tile that waited in the cache eases onto its wall too. A
    // pinch still gets every resident level in the same frame.
    const now=new Set()
    for(const list of groups.values())for(const entry of list){
      now.add(entry.name)
      if(walking&&!preparing&&zoom<=1.05&&entry.fade===1&&!onWalls.has(entry.name)){entry.fade=0;blending=true}
    }
    onWalls=now
    bound=new Set(groups.keys())
    let loaded=0
    for(const [plate,list] of groups){
      const {uniforms:u,cols,rows}=plate
      const ids=u.tileIds.value,opacity=u.tileOpacity.value
      u.detailed.value=true
      u.previousGrid.value=list.some(p=>p.medium)
      u.tileScale.value=list.some(p=>!p.medium)?1:0
      list.forEach((p,i)=>{
        if(primary.has(p.name))loaded++
        u.closeTiles.value[i]=p.map
        ids[i]=p.number+(p.medium?256:0)
        opacity[i]=ease(p.fade)*(p.medium||!layered(plate)?1:blend)
      })
      const feather=(cols,rows,offset)=>tileFeather(ids,u.feather.value,cols,rows,
        u.wrapping.value===1,opacity,u.tileCorners.value,offset)
      if(u.tileScale.value)feather(cols,rows,0)
      if(u.previousGrid.value)feather(Math.ceil(cols/2),Math.ceil(rows/2),256)
    }
    dataset.detail=[...bound].map(p=>p.key).join(' ')
    dataset.parallax=[...bound].filter(p=>p.uniforms.hasParallax.value).map(p=>p.key).join(' ')
    dataset.medium=demand.filter(p=>p.medium).length
    dataset.tiles=loaded+'/'+demand.length
    dataset.blending=String(blending)
    dataset.residency=cache.size+'/'+Math.round(used/1e6)+'MP'
    classList.toggle('refining',demand.some(p=>!failed(p.name)&&cache.get(p.name)?.fade!==1))
    // An asynchronous readback can land between two frames. Publish the
    // new camera sample together with its tile counts and readiness, so
    // a story jump cannot see the previous wall's "ready" state.
    if(pendingProbe!==undefined){
      dataset.probe=pendingProbe
      pendingProbe=undefined
    }
    dirty=false
  }
  function select(pages,mag,probe){
    visible=pages.map(p=>page(p.plate.name+'/'+p.number))
    looks++
    for(const p of visible)lastSeen.set(p.plate,looks)
    zoom=mag
    pendingProbe=probe
    plan()
    for(const p of demand)fieldsFor(p.plate)
  }
  function forecast(pages){
    const ahead=new Set()
    for(const {plate,number} of pages){
      const p=page(plate.name+'/'+number)
      ahead.add(zoom>1.05||!layered(plate)?p:coarse(p))
      if(ahead.size>=(compact?20:26))break
    }
    predicted=[...ahead]
    plan()
  }
  function track(z,mag,moving=false){
    windowFields.track(z)
    if(!active)return
    if(zoom!==mag){zoom=mag;dirty=true}
    const k=station(z),stopped=walking&&!moving
    walking=moving
    if(k===index){if(stopped)plan();return}
    heading=index<0?1:Math.sign(k-index)
    if(index>=0){sightlines=[];anchored=false}
    if(Math.abs(k-index)>3&&index>=0){visible=[];predicted=[]}
    index=k
    plan()
  }
  async function prepare(z,progress,rays=[],views=[]){
    if(!active)return
    track(z,zoom)
    const pins=new Set()
    const reserve=p=>pins.add(page(p.plate.name+'/'+p.number))
    for(const p of rays)reserve(p)
    for(const view of views){
      const wide=new Set()
      for(const p of view){
        wide.add(layered(p.plate)?coarse(p):page(p.plate.name+'/'+p.number))
        if(wide.size===(compact?10:17))break
      }
      for(const p of wide)pins.add(p)
    }
    sightlines=[...pins]
    anchored=false
    preparing=true
    plan()
    const fields=Promise.all([finishLoaded,windowFields.track(z),...demand.map(p=>fieldsFor(p.plate))])
    const total=targets.size
    while(active&&total){
      const remaining=[...targets.keys()].filter(k=>!cache.has(k)&&!failed(k)).length
      progress?.(1-remaining/total)
      if(!remaining)break
      await frame()
    }
    preparing=false
    await fields
    if(active){
      anchored=true
      bind()
    }
  }
  function update(dt){
    if(!active)return false
    if(!dirty&&!blending)return false
    blending=false
    // This envelope is only for a real cache miss. Resident levels follow
    // the lens in the same frame, including a direction change mid-pinch.
    for(const entry of cache.values())if(entry.fade<1){
      entry.fade=Math.min(1,entry.fade+Math.min(dt,.04)/.45)
      if(entry.fade<1)blending=true
    }
    bind()
    return true
  }
  function enable(value){
    if(active===value)return
    active=value
    if(active)return
    pendingProbe=undefined
    for(const request of requests.values())request.abort()
    for(const map of [...decoded.values()])map.dispose()
    for(const entry of cache.values())entry.map.dispose()
    for(const m of [requests,decoded,cache,targets,failures])m.clear()
    demand=[];visible=[];predicted=[];sightlines=[];anchored=false;used=0;index=-1;blending=false
    bind()
    room.scene.userData.refresh=true
  }
  return {select,forecast,prepare,track,update,enable,rest,dispose(){
    enable(false)
    delete dataset.residency
  }}
}
