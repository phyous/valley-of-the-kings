import * as T from 'three'
import { photograph, upload } from './photographs.js'
import { residency } from './residency.js'
import { fieldWindow } from './field-window.js'
import { limitCorridor } from './corridor-culling.js'
import { readback } from './readback.js'
import { finish, addressing, slots, tileFeather } from './finish.js'
import sizes from './detail.json'
import {lateInk} from './kv9-anchors.json'

// A single tiny, depth-tested render tells us exactly which pieces of which
// photographs are in view, including ceilings, surfaces at the edge of the
// screen, tiled materials, mirrored UVs and views through a narrow doorway.
const W=92,H=66
const unpainted=new Set(['limestone','floor','wood','stair','rock','sand','planks','cedar'])
function probe(uniforms,id,floor){
  return new T.ShaderMaterial({
    uniforms:{...uniforms,plateNumber:{value:id}},
    side:T.DoubleSide,
    vertexShader:`varying vec2 v;varying float depth;
      ${floor?'attribute vec4 margins;varying float stone;':''}
      void main(){
        v=uv;
        ${floor?'stone=margins.x;':''}
        vec4 p=modelViewMatrix*vec4(position,1.);
        depth=-p.z;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:addressing+`
      varying vec2 v;
      varying float depth;
      uniform float plateNumber;
      ${floor?'varying float stone;':''}
      void main(){
        float page=pageIndex(floor(pagePosition(v)/plateSize.zw));
        gl_FragColor=vec4(plateNumber${floor?'*stone':''},page,min(255.,depth*20.),255.)/255.;
      }`
  })
}

export function detailLayer(room,id,renderer,compact){
  const {scene}=room
  const canvas=renderer.domElement
  const feedback=new T.Scene()
  feedback.background=new T.Color(0)
  const target=new T.WebGLRenderTarget(W,H,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const reader=readback(renderer,target)
  const plates=[null],keys=new Map(),prepared=new Set()
  const fields=new T.TextureLoader(),copies=[]
  const fieldRequests=new AbortController()
  let finishReady
  const finishLoaded=new Promise(resolve=>{finishReady=resolve})
  const finishMap=fields.load(import.meta.env.BASE_URL+'valley/start/sandstone_cracks.webp',map=>{
    finishReady()
    if(!alive){map.dispose();return}
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    for(const plate of keys.values()){
      const u=plate.uniforms
      if(!u.hasParallax.value)u.parallax.value=map
      u.hasFinish.value=true
    }
    scene.userData.refresh=true
  },undefined,finishReady)
  function loadField(plate,type,url){
    const u=plate.uniforms
    if(plate[type])return plate[type]
    const src=import.meta.env.BASE_URL+url
    const pending=id==='kv9'?photograph(src,fieldRequests.signal).then(async map=>{
      // A field changes the whole wall, so send one in view with its tiles.
      const rank=()=>u.detailed.value?.25:1
      if(!await upload(map,{rank,signal:fieldRequests.signal}))throw Error('Interrupted '+url)
      return map
    }):fields.loadAsync(src)
    return plate[type]=pending.then(map=>{
      if(!alive){map.dispose();return}
      u[type].value=map
      u[type==='parallax'?'hasParallax':'hasGround'].value=true
      const mix=type==='parallax'?u.parallaxMix:u.groundMix
      fieldsInFlight.set(mix,0)
      if(id==='kv9')scene.userData.refresh=true
      dirty=true
    },()=>{plate[type]=false})
  }
  function fieldsFor(plate){
    if(!plate||unpainted.has(plate.name))return
    return loadField(plate,'plaster','grounds/'+plate.key+'.webp'+import.meta.env.VITE_DATASET)
  }
  const cache=new Map(),requests=new Map(),failed=new Map()
  const limit=compact?16500000:35500000
  let alive=true,enabled=true,wanted=[],generation=0,used=0
  scene.updateMatrixWorld(true)
  scene.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material.transparent)return
    for(let node=mesh;node;node=node.parent)if(node.userData.period)return
    const mat=mesh.material
    const map=mat.uniforms?.surface?.value||mat.uniforms?.pigment?.value||mat.map
    // A display name is not a texture identifier. A null key explicitly
    // marks an occluder with no UV-addressed photograph.
    const name=mesh.userData.detailKey===undefined?(map?.name||mesh.name.split(' · ')[1]):mesh.userData.detailKey
    const key=id+'/'+name
    const size=name&&sizes[key]
    let plate=keys.get(key)
    const wrap=map?.wrapS===T.MirroredRepeatWrapping?2:map?.wrapS===T.RepeatWrapping?1:0
    if(size&&(!map||map.wrapS!==map.wrapT||plate&&plate.uniforms.wrapping.value!==wrap)){
      throw Error('Missing map or inconsistent texture wrapping for '+key)
    }
    if(size&&!plate){
      const uniforms={
        plateSize:{value:new T.Vector4(...size)},wrapping:{value:wrap},
        closeTiles:{value:Array(slots).fill(null)},
        feather:{value:new Float32Array(slots*4)},
        tileOpacity:{value:new Float32Array(slots)},tileCorners:{value:new Float32Array(slots*4)},
        groundMix:{value:0},parallaxMix:{value:0},
        tileIds:{value:new Float32Array(slots).fill(-1)},
        plaster:{value:null},parallax:{value:null},hasFinish:{value:false},hasGround:{value:false},
        hasParallax:{value:false},mineral:{value:0},lateInk:{value:[new T.Vector4(0,0,1,1),new T.Vector4(0,0,1,1)]},
        previousGrid:{value:false},detailed:{value:false},tileScale:{value:1}
      }
      const cols=Math.ceil(size[0]/size[2]),rows=Math.ceil(size[1]/size[3])
      plate={key,cols,rows,uniforms,index:plates.length,pixels:(size[2]+24)*(size[3]+24)}
      plate.name=key.split('/')[1]
      keys.set(key,plate)
      plates.push(plate)
    }
    if(plate)mesh.userData.plate=key
    if(plate&&!prepared.has(mat)){
      prepared.add(mat)
      finish(mat,plate.uniforms,id==='kv9')
    }
    const u=plate?.uniforms||{plateSize:{value:new T.Vector4(1,1,1,1)},wrapping:{value:0}}
    // Reserve 255 for the always-resident stone and vector relief maps.
    const relief=mat.uniforms?.front?.value?.name==='front'&&mat.uniforms.side?.value?.name==='end'
    const index=relief?255:plate?.index||0
    // The rock batch also contains plaster infills (margins.x == 0).
    // They still occlude the wall behind them but need no floor pages.
    const copy=new T.Mesh(mesh.geometry,probe({plateSize:u.plateSize,wrapping:u.wrapping},index,mat.defines?.BEDROCK))
    copy.matrixAutoUpdate=false
    copy.matrix.copy(mesh.matrixWorld)
    feedback.add(copy)
    copies.push([mesh,copy])
  })

  if(id==='kv9'&&compact){
    const batches=copies.filter(([mesh])=>mesh.name.startsWith('KV9 · '))
    limitCorridor(scene,batches.map(pair=>pair[0]))
    limitCorridor(feedback,batches.map(pair=>pair[1]))
  }
  canvas.dataset.plates=keys.size
  const windowFields=id==='kv9'?fieldWindow({keys,fieldsFor,finishMap}):null
  const paged=id==='kv9'?residency({room,renderer,keys,compact,fieldsFor,finishLoaded,windowFields}):null
  // Decode in the worker, but don't let a burst of responses decide the
  // cost of the next frame. Pending pages share the existing cache budget.
  // Keep drawing the old grid while the first page of its replacement loads.
  let active=[],dirty=false,blending=false,queued=false
  // Reuse spare samplers for the previous scale only during a zoom.
  function feather({uniforms:u,cols,rows}){
    const scale=u.tileScale.value,repeat=u.wrapping.value===1
    const ids=u.tileIds.value,edges=u.feather.value,corners=u.tileCorners.value
    tileFeather(ids,edges,Math.ceil(cols*scale),Math.ceil(rows*scale),repeat,u.tileOpacity.value,corners)
    if(!u.previousGrid.value)return
    tileFeather(ids,edges,Math.ceil(cols*(1.5-scale)),Math.ceil(rows*(1.5-scale)),repeat,u.tileOpacity.value,corners,256)
  }
  const fieldsInFlight=new Map()
  const ease=t=>t*t*(3-2*t)
  function status(){
    const loaded=wanted.reduce((n,p)=>n+Number(!!cache.get(p.url)?.ready),0)
    canvas.dataset.tiles=loaded+'/'+wanted.length
    canvas.dataset.blending=String(blending)
    canvas.classList.toggle('refining',blending||queued||loaded<wanted.length&&requests.size>0)
  }
  function present(){
    dirty=false
    const next=[],shown=new Set()
    for(const page of wanted){
      const entry=cache.get(page.url)
      if(!entry?.ready)continue
      next.push(page)
      shown.add(page.plate)
    }
    for(const old of active){
      const entry=cache.get(old.url)
      if(!entry||next.some(p=>p.url===old.url))continue
      const plate=old.plate
      const first=wanted.find(p=>p.plate===plate)
      if(first&&!shown.has(plate)&&!old.outgoing)next.push(old)
      else if(first&&!!first.medium!==!!old.medium&&entry.progress>0){
        // Keep the highest priority tiles from the last view. An incoming
        // tile always owns its slot, even on plates filling all 10 slots.
        const slot=slots-1-next.filter(p=>p.plate===plate&&p.outgoing).length
        if(slot>=slots-4&&!next.some(p=>p.plate===plate&&p.slot===slot)){
          next.push({...old,slot,outgoing:true})
          continue
        }
        entry.progress=0
      }else entry.progress=0
    }
    for(const p of active){
      const u=p.plate.uniforms
      if(u.detailed.value){
        u.detailed.value=false
        u.previousGrid.value=false
        u.closeTiles.value.fill(null)
        u.tileIds.value.fill(-1)
        u.tileOpacity.value.fill(0)
      }
    }
    active=next
    for(const page of active){
      const entry=cache.get(page.url)
      const {key,uniforms:u}=page.plate
      u.closeTiles.value[page.slot]=entry.map
      u.tileIds.value[page.slot]=page.number+(page.outgoing?256:0)
      u.detailed.value=true
      if(page.outgoing)u.previousGrid.value=true
      else u.tileScale.value=page.medium ? .5 : 1
      shown.add(page.plate)
      if(id!=='kv62'&&!unpainted.has(page.plate.name))loadField(page.plate,'plaster','grounds/'+key+'.webp'+import.meta.env.VITE_DATASET)
    }
    canvas.dataset.detail=[...shown].map(p=>p.key).join(' ')
    canvas.dataset.parallax=[...shown].filter(p=>p.uniforms.hasParallax.value).map(p=>p.key).join(' ')
    canvas.dataset.medium=wanted.filter(p=>p.medium).length
  }
  function update(delta,holdUploads){
    if(!dirty&&!blending&&(!queued||holdUploads))return
    // Prioritize the centre on a fast cache hit as well as over the network.
    // Motion never pays for a batch of texture allocations or mipmap builds.
    if(dirty||queued&&!holdUploads){
      queued=false
      let budget=holdUploads?0:compact||delta>.020?1:2
      for(const p of wanted){
        const entry=cache.get(p.url)
        if(!entry||entry.ready)continue
        if(!budget){queued=true;break}
        renderer.initTexture(entry.map)
        entry.ready=true
        budget--
      }
      present()
      pump()
    }
    const step=Math.min(delta,.036)/.135
    blending=false
    const platesToUpdate=new Set()
    for(const p of active){
      const entry=cache.get(p.url)
      if(p.outgoing){
        // A delayed download must not expose the low-resolution base in
        // the middle of a zoom. Retire only once its successors have drawn.
        const waiting=wanted.some(n=>n.plate===p.plate&&
          (requests.has(n.url)||(cache.has(n.url)&&cache.get(n.url).progress<.75)))
        if(!waiting){
          entry.progress=Math.max(0,entry.progress-step*2)
          if(!entry.progress)dirty=true
          blending=true
        }
      }else{
        entry.progress=Math.min(1,entry.progress+step)
        if(entry.progress<1)blending=true
      }
      const u=p.plate.uniforms
      u.tileOpacity.value[p.slot]=ease(entry.progress)
      platesToUpdate.add(p.plate)
    }
    for(const plate of platesToUpdate)feather(plate)
    if(settleFields(step))blending=true
    status()
    return true
  }
  // A field evens out the light of a whole wall. In one step the wall jumps.
  function settleFields(step){
    if(!fieldsInFlight.size)return false
    for(const [uniform,progress] of fieldsInFlight){
      const t=Math.min(1,progress+step)
      uniform.value=ease(t)
      if(t===1)fieldsInFlight.delete(uniform)
      else fieldsInFlight.set(uniform,t)
    }
    return true
  }
  function evict(key){
    const {map,pixels}=cache.get(key)
    map.dispose()
    used-=pixels
    cache.delete(key)
  }
  function touch(page){
    const entry=cache.get(page.url)
    if(!entry)return
    cache.delete(page.url)
    cache.set(page.url,entry)
  }
  async function load(page){
    const request=new AbortController()
    const key=page.url
    requests.set(key,request)
    try{
      const map=await photograph(import.meta.env.BASE_URL+'close/'+key+'.webp'+import.meta.env.VITE_DATASET,request.signal)
      if(!alive||!enabled||request.signal.aborted){map.dispose();return}
      const size=page.plate.uniforms.plateSize.value
      if(map.image.width!==size.z+24||map.image.height!==size.w+24){
        map.dispose()
        throw Error('Tile dimensions do not match this photograph')
      }
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
      const pixels=page.plate.pixels
      // Evict unused pages first, then the least important part of a
      // retiring grid. Held pages never increase the GPU memory budget.
      for(const url of cache.keys()){
        if(used+pixels<=limit)break
        if(!wanted.some(item=>item.url===url)&&!active.some(item=>item.url===url))evict(url)
      }
      for(let i=active.length-1;i>=0&&used+pixels>limit;i--){
        const url=active[i].url
        if(cache.has(url)&&!wanted.some(item=>item.url===url))evict(url)
      }
      cache.set(key,{map,pixels,ready:false,progress:0})
      used+=pixels
    }catch(error){
      if(!request.signal.aborted){
        failed.set(key,Date.now()+30000)
        console.warn('Keeping the base photograph',key,error.message)
      }
    }finally{
      if(requests.get(key)===request)requests.delete(key)
      if(alive&&enabled){dirty=true;pump()}
    }
  }
  function pump(){
    if(!alive||!enabled)return
    let pending=0
    for(const p of wanted)if(cache.get(p.url)?.ready===false)pending++
    for(const page of wanted){
      if(requests.size+pending>=(compact?4:6))break
      if(!cache.has(page.url)&&!requests.has(page.url)&&!(failed.get(page.url)>Date.now()))load(page)
    }
  }
  // Look about a quarter-second ahead. A wider view leaves room for
  // changes of direction. Never delay the live probe waiting on this one.
  let lastEye
  function predict(camera){
    const now=performance.now(),before=lastEye
    lastEye={at:camera.position.clone(),rot:camera.rotation.clone(),now}
    if(!before||now-before.now>240)return
    const travel=lastEye.at.clone().sub(before.at)
    const yaw=lastEye.rot.y-before.rot.y,pitch=lastEye.rot.x-before.rot.x
    if(travel.lengthSq()<.0001&&Math.abs(yaw)+Math.abs(pitch)<.015)return
    if(travel.lengthSq()>1||Math.abs(yaw)+Math.abs(pitch)>1)return
    const look=camera.clone()
    const ahead=265/Math.max(40,now-before.now)
    look.position.add(travel.multiplyScalar(ahead).clampLength(0,.72))
    look.rotation.y+=T.MathUtils.clamp(yaw*ahead,-.65,.65)
    look.rotation.x=T.MathUtils.clamp(look.rotation.x+pitch*ahead,-1.52,1.52)
    look.projectionMatrix.elements[0]*=.78
    look.projectionMatrix.elements[5]*=.82
    look.updateMatrixWorld()
    return look
  }
  async function inspect(camera,studying,cover,zoom,preview=false){
    if(!enabled||!alive)return
    const current=++generation
    const look=paged&&!preview&&!cover?predict(camera):null
    const previous=renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    // Beyond this depth no sample can pass the page filter below. The
    // feedback camera can be off-axis so keep the projection untouched.
    feedback.userData.maxDepth=!studying&&id==='kv9'?7.1*(preview?1.22:1)*Math.max(1,zoom)+.09:Infinity
    renderer.render(feedback,camera)
    renderer.setRenderTarget(previous)
    const m=camera.projectionMatrix.elements
    const cx=-m[8],cy=-m[9]
    let slot
    try{slot=await reader.read()}
    catch{
      // The regular plates remain available even during context restoration.
      return
    }
    reader.done(slot)
    if(!alive||!enabled||generation!==current)return
    // Everything below finishes before the storage can be used again.
    const data=slot.pixels
    if(!preview&&!paged)canvas.dataset.probe=current
    const pages=new Map()
    let relief=false
    for(let i=0;i<W*H;i++){
      const plate=plates[data[4*i]]
      if(!plate&&data[4*i]!==255)continue
      const depth=data[4*i+2]/20
      // The visitor rail keeps the lid and the pilasters about 6 m away.
      const distance=(plate?.name.startsWith('j-')?7.1:4.2)*(preview?1.22:1)
      if(!studying&&depth>distance*(id==='kv9'?Math.max(1,zoom):1))continue
      const u=(i%W+.5)/W,v=(Math.floor(i/W)+.5)/H
      // A short card leaves real wall visible above and below it.
      if(cover&&u*innerWidth>cover.left&&u*innerWidth<cover.right&&
        (1-v)*innerHeight>cover.top&&(1-v)*innerHeight<cover.bottom)continue
      if(!plate){relief=true;continue}
      const x=(u*2-1-cx)/(1-Math.abs(cx))
      const y=(v*2-1-cy)/(1-Math.abs(cy))
      const number=data[4*i+1]
      if(number>=plate.rows*plate.cols)continue
      const cell=data[4*i]*256+number
      let page=pages.get(cell)
      if(!page)pages.set(cell,page={plate,number,url:plate.key+'/'+number,score:0})
      const r=x*x+y*y
      page.score+=(1+5/(.04+r))/(1+depth*.28)
    }
    if(preview)return [...pages.values()].sort((a,b)=>b.score-a.score)
    canvas.dataset.relief=String(relief)
    if(paged){
      paged.select([...pages.values()].sort((a,b)=>b.score-a.score),zoom,current)
      if(look){
        const next=await inspect(look,studying,null,zoom,true)
        if(next)paged.forecast(next)
      }
      return
    }
    // For broad views, use half-size pages where the fine grid would
    // exhaust the sampler or memory budget. At high magnification always
    // request native pages. A material uses one grid at a time.
    const demand=new Map(),mediumPlates=new Set()
    const maxPages=studying?Infinity:compact?8:13
    let footprint=0
    const halfCell=({plate,number})=>Math.floor(number/plate.cols/2)*Math.ceil(plate.cols/2)+Math.floor(number%plate.cols/2)
    for(const page of pages.values()){
      const {plate,score}=page
      footprint+=plate.pixels
      if(zoom>=2.7||plate.cols*plate.rows<=8)continue
      if(!demand.has(plate))demand.set(plate,{plate,n:0,half:new Set(),score:0})
      const d=demand.get(plate)
      d.n++
      d.half.add(halfCell(page))
      d.score+=score
    }
    // First respect the per-material sampler cap. Then give up resolution
    // on peripheral surfaces only until the visible set fits. A sliver of
    // adjoining wall shouldn't halve the detail on the inscription in focus.
    let count=pages.size
    const choices=[]
    function reduce(d){
      mediumPlates.add(d.plate)
      count-=d.saved
      footprint-=d.saved*d.plate.pixels
    }
    for(const d of demand.values()){
      d.saved=d.n-d.half.size
      if(d.saved<=0)continue
      if(d.n>slots)reduce(d)
      else choices.push(d)
    }
    choices.sort((a,b)=>a.score/(a.saved*a.plate.pixels)-b.score/(b.saved*b.plate.pixels))
    for(const d of choices){
      if(footprint<=limit&&count<=maxPages)break
      reduce(d)
    }
    const candidates=new Map()
    for(const page of pages.values()){
      const {plate}=page
      const medium=mediumPlates.has(plate)
      if(!medium){candidates.set(page.url,page);continue}
      const cell=halfCell(page)
      const url=plate.key+'/m'+cell
      if(!candidates.has(url))candidates.set(url,{plate,url,number:cell,medium,score:0})
      candidates.get(url).score+=page.score
    }
    const counts=new Map()
    let pixels=0
    const previousPages=wanted
    wanted=[]
    for(const page of [...candidates.values()].sort((a,b)=>b.score-a.score)){
      const n=counts.get(page.plate)||0
      if(n>=slots||pixels+page.plate.pixels>limit)continue
      if(wanted.length>=maxPages)break
      page.slot=n
      counts.set(page.plate,n+1)
      wanted.push(page)
      touch(page)
      pixels+=page.plate.pixels
    }
    if(wanted.length===previousPages.length&&wanted.every((p,i)=>p.url===previousPages[i].url)&&
       wanted.every(p=>cache.has(p.url)||requests.has(p.url)))return
    for(const [key,request] of requests)if(!wanted.some(p=>p.url===key)){
      requests.delete(key)
      request.abort()
    }
    room.prioritize?.(()=>wanted.map(page=>page.plate.key))
    dirty=true
    pump()
    canvas.classList.toggle('refining',wanted.length>0)
    canvas.dataset.tiles='0/'+wanted.length
  }
  return {
    settleFields:paged?settleFields:undefined,
    inspect,update:paged?.update??update,track:paged?.track,rest:paged?.rest,
    async prepare(z,progress,camera,zoom=1,cover=null){
      if(!paged)return
      if(!enabled)return windowFields.track(z)
      const rays=[],views=[]
      if(camera){
        // Start with the exact crop, then probe both side walls at zoom.
        // Run these once under the opening veil, never in the draw loop.
        paged.track(z,zoom)
        await inspect(camera,!!cover||zoom>1.14,cover,zoom)
        const eye=camera.clone()
        eye.clearViewOffset()
        eye.fov=Math.max(16.25,camera.fov*zoom/4)
        eye.updateProjectionMatrix()
        for(const angle of new Set([camera.rotation.y,Math.PI/2,-Math.PI/2])){
          eye.rotation.set(Math.max(-.4,Math.min(.4,camera.rotation.x)),angle,0,'YXZ')
          eye.updateMatrixWorld()
          const hits=await inspect(eye,false,null,1,true)
          if(hits)rays.push(...hits.slice(0,6))
        }
        eye.fov=camera.fov*zoom
        eye.updateProjectionMatrix()
        for(const [pitch,yaw] of [[camera.rotation.x,camera.rotation.y],
          [camera.rotation.x,Math.PI/2],[camera.rotation.x,-Math.PI/2],[Math.PI/2,camera.rotation.y]]){
          eye.rotation.set(pitch,yaw,0,'YXZ')
          eye.updateMatrixWorld()
          const hits=await inspect(eye,false,null,1,true)
          if(hits)views.push(hits)
        }
      }
      await paged.prepare(z,progress,rays,views)
      settleFields(1)
    },
    // Identify the panel under the visitor’s gaze. Inspection mode uses
    // an asymmetric frustum, so the physical gaze can be off screen centre.
    source(camera){
      const ray=new T.Raycaster(camera.position,camera.getWorldDirection(new T.Vector3()))
      const objects=[]
      scene.traverseVisible(mesh=>{if(mesh.userData.plate||mesh.userData.detailKey===null)objects.push(mesh)})
      return ray.intersectObjects(objects,false)[0]?.object.userData.plate
    },
    era(ancient){
      generation++
      for(const [mesh,copy] of copies){
        copy.visible=true
        for(let node=mesh;node;node=node.parent)if(!node.visible)copy.visible=false
      }
      for(const plate of keys.values()){
        if(unpainted.has(plate.name))continue
        const recipe=id==='kv62'||plate.name==='unfinished'?2:plate.key==='kv9/'+lateInk.plate?3:1
        plate.uniforms.mineral.value=ancient?recipe:0
        if(recipe===3)plate.uniforms.lateInk.value.forEach((box,i)=>box.fromArray(lateInk.boxes[i]))
        if(ancient&&!paged)loadField(plate,'plaster','grounds/'+plate.key+'.webp'+import.meta.env.VITE_DATASET)
      }
      scene.userData.refresh=true
    },
    enable(value){
      enabled=value
      if(paged){
        if(!enabled)generation++
        paged.enable(value)
        return
      }
      if(!enabled){
        generation++
        wanted=[]
        for(const request of requests.values())request.abort()
        requests.clear()
        for(const key of cache.keys())evict(key)
        dirty=true
        update(0,false)
      }
    },
    dispose(){
      alive=false
      fieldRequests.abort()
      paged?.dispose()
      windowFields?.dispose()
      for(const request of requests.values())request.abort()
      for(const key of cache.keys())evict(key)
      for(const mesh of feedback.children)mesh.material.dispose()
      for(const {uniforms:u} of keys.values()){
        u.plaster.value?.dispose()
        if(u.hasParallax.value)u.parallax.value?.dispose()
      }
      finishMap.dispose()
      target.dispose()
      reader.dispose()
      delete canvas.dataset.parallax
      delete canvas.dataset.plates
      delete canvas.dataset.relief
      delete canvas.dataset.medium
      delete canvas.dataset.tiles
      delete canvas.dataset.blending
      delete canvas.dataset.probe
      canvas.classList.remove('refining')
    }
  }
}
