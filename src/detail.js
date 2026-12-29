import * as T from 'three'
import { finish, addressing, slots, tileFeather } from './finish.js'
import sizes from './detail.json'

// A single tiny, depth-tested render tells us exactly which pieces of which
// photographs are in view, including ceilings, surfaces at the edge of the
// screen, tiled materials, mirrored UVs and views through a narrow doorway.
const W=92,H=66
const pairs=new Set(['king','incense','osiris','thoth','libate','jamb-l','jamb-r','sun-disc','h-sky'])
const unpainted=new Set(['limestone','floor','wood','stair','rock','planks','cedar'])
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
  const plates=[null],keys=new Map(),prepared=new Set()
  const fields=new T.TextureLoader(),copies=[]
  const finishMap=fields.load(import.meta.env.BASE_URL+'valley/start/sandstone_cracks.webp',map=>{
    if(!alive){map.dispose();return}
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    for(const plate of keys.values()){
      const u=plate.uniforms
      if(!u.hasParallax.value)u.parallax.value=map
      u.hasFinish.value=true
    }
    scene.userData.refresh=true
  })
  function loadField(plate,type,url){
    const u=plate.uniforms
    if(plate[type])return
    plate[type]=true
    fields.load(import.meta.env.BASE_URL+url,map=>{
      if(!alive){map.dispose();return}
      u[type].value=map
      u[type==='parallax'?'hasParallax':'hasGround'].value=true
      display()
    },undefined,()=>{plate[type]=false})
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
        tileIds:{value:new Float32Array(slots).fill(-1)},
        plaster:{value:null},parallax:{value:null},hasFinish:{value:false},hasGround:{value:false},
        hasParallax:{value:false},mineral:{value:0},
        detailed:{value:false},tileScale:{value:1}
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
      finish(mat,plate.uniforms)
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

  canvas.dataset.plates=keys.size
  function display(){
    if(!alive)return
    const shown=new Set()
    for(const {uniforms:u} of keys.values()){
      u.detailed.value=false
      u.closeTiles.value.fill(null)
      u.tileIds.value.fill(-1)
    }
    let loaded=0
    for(const page of wanted){
      const entry=cache.get(page.url)
      if(!entry)continue
      const {key,uniforms:u}=page.plate
      u.closeTiles.value[page.slot]=entry.map
      u.tileIds.value[page.slot]=page.number
      u.detailed.value=true
      u.tileScale.value=page.medium ? .5 : 1
      loaded++
      shown.add(key)
      if(id!=='kv62'&&!unpainted.has(page.plate.name))loadField(page.plate,'plaster','grounds/'+key+'.webp'+import.meta.env.VITE_DATASET)
      if(id==='kv9'&&pairs.has(page.plate.name))loadField(page.plate,'parallax','parallax/'+page.plate.name+'.png')
    }
    for(const key of shown){
      const {uniforms:u,cols,rows}=keys.get(key)
      const scale=u.tileScale.value
      tileFeather(u.tileIds.value,u.feather.value,Math.ceil(cols*scale),Math.ceil(rows*scale),u.wrapping.value===1)
    }
    canvas.dataset.parallax=[...shown].filter(key=>keys.get(key).uniforms.hasParallax.value).join(' ')
    canvas.dataset.detail=[...shown].join(' ')
    canvas.dataset.tiles=loaded+'/'+wanted.length
    canvas.dataset.medium=wanted.filter(p=>p.medium).length
    canvas.classList.toggle('refining',loaded<wanted.length&&requests.size>0)
    scene.userData.refresh=true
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
    let blob
    try{
      const res=await fetch(import.meta.env.BASE_URL+'close/'+key+'.webp'+import.meta.env.VITE_DATASET,{signal:request.signal})
      if(!res.ok)throw Error(res.status)
      blob=URL.createObjectURL(await res.blob())
      const image=new Image()
      image.src=blob
      await image.decode()
      if(!alive||!enabled||request.signal.aborted)return
      const size=page.plate.uniforms.plateSize.value
      if(image.width!==size.z+24||image.height!==size.w+24)
        throw Error('Tile dimensions do not match this photograph')
      const map=new T.Texture(image)
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
      map.needsUpdate=true
      const pixels=page.plate.pixels
      for(const url of cache.keys()){
        if(used+pixels<=limit)break
        if(!wanted.some(item=>item.url===url))evict(url)
      }
      cache.set(key,{map,pixels})
      used+=pixels
    }catch(error){
      if(!request.signal.aborted){
        failed.set(key,Date.now()+30000)
        console.warn('Keeping the base photograph',key,error.message)
      }
    }finally{
      if(blob)URL.revokeObjectURL(blob)
      requests.delete(key)
      pump()
      display()
    }
  }
  function pump(){
    if(!alive||!enabled)return
    for(const page of wanted){
      if(requests.size>=(compact?3:4))break
      if(!cache.has(page.url)&&!requests.has(page.url)&&!(failed.get(page.url)>Date.now()))load(page)
    }
  }
  async function inspect(camera,studying,cover,zoom){
    if(!enabled||!alive)return
    const current=++generation
    const data=new Uint8Array(W*H*4)
    const previous=renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    renderer.render(feedback,camera)
    renderer.setRenderTarget(previous)
    const m=camera.projectionMatrix.elements
    const cx=-m[8],cy=-m[9]
    try{
      await renderer.readRenderTargetPixelsAsync(target,0,0,W,H,data)
    }catch{
      // The regular plates remain available even during context restoration.
      return
    }
    if(!alive||!enabled||generation!==current)return
    canvas.dataset.probe=current
    const pages=new Map()
    let relief=false
    for(let i=0;i<W*H;i++){
      const plate=plates[data[4*i]]
      if(!plate&&data[4*i]!==255)continue
      const depth=data[4*i+2]/20
      // The visitor rail keeps the lid and the pilasters about 6 m away.
      const distance=plate?.name.startsWith('j-')?7.1:4.2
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
      const url=plate.key+'/'+number
      if(!pages.has(url))pages.set(url,{plate,number,url,score:0})
      const r=x*x+y*y
      pages.get(url).score+=(1+5/(.04+r))/(1+depth*.28)
    }
    canvas.dataset.relief=String(relief)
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
    for(const [key,request] of requests)if(!wanted.some(p=>p.url===key))request.abort()
    room.prioritize?.(()=>wanted.map(page=>page.plate.key))
    pump()
    display()
  }
  return {
    inspect,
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
        const recipe=id==='kv62'||plate.name==='unfinished'?2:plate.name==='boats'?3:1
        plate.uniforms.mineral.value=ancient?recipe:0
        if(ancient)loadField(plate,'plaster','grounds/'+plate.key+'.webp'+import.meta.env.VITE_DATASET)
      }
      scene.userData.refresh=true
    },
    enable(value){
      enabled=value
      if(!enabled){
        generation++
        wanted=[]
        for(const request of requests.values())request.abort()
        for(const key of cache.keys())evict(key)
        display()
      }
    },
    dispose(){
      alive=false
      for(const request of requests.values())request.abort()
      for(const key of cache.keys())evict(key)
      for(const mesh of feedback.children)mesh.material.dispose()
      for(const {uniforms:u} of keys.values()){
        u.plaster.value?.dispose()
        if(u.hasParallax.value)u.parallax.value?.dispose()
      }
      finishMap.dispose()
      target.dispose()
      delete canvas.dataset.parallax
      delete canvas.dataset.plates
      delete canvas.dataset.relief
      delete canvas.dataset.medium
      delete canvas.dataset.tiles
      delete canvas.dataset.probe
      canvas.classList.remove('refining')
    }
  }
}
