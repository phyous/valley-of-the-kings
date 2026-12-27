import * as T from 'three'
import { finish } from './finish.js'
import sizes from './detail.json'

// Only request plates under the eye. All original textures stay usable if the
// network goes away, and can be restored immediately for comparison.
export function detailLayer(room,id,renderer,compact){
  const {scene}=room
  const canvas=renderer.domElement
  const limit=renderer.capabilities.maxTextureSize
  const budget=compact?13000000:34000000
  const plates=new Map(), meshes=[], keys=new Map(), cache=new Map()
  const ray=new T.Raycaster()
  const applied=new Map(), prepared=new Set()
  const plaster={value:null}
  let alive=true, ready=false, enabled=true, pending, wanted=[]
  scene.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material.transparent)return
    meshes.push(mesh)
    const mat=mesh.material
    const uniform=mat.uniforms?.surface||mat.uniforms?.pigment
    const key=id+'/'+(uniform?.value?.name||mesh.name.split(' · ')[1])
    if(!sizes[key])return
    keys.set(mesh,key)
    if(prepared.has(mat))return
    prepared.add(mat)
    if(!applied.has(key))applied.set(key,{value:false})
    finish(mat,plaster,applied.get(key))
    if(!plates.has(key))plates.set(key,[])
    plates.get(key).push(uniform?[uniform,'value']:[mat,'map'])
  })
  // KV9 progressively swaps an initial atlas for the regular plates.
  Promise.resolve(room.ready).then(()=>{ready=true; pump()})
  function display(){
    canvas.dataset.detail=enabled?[...cache.keys()].join(' '):''
    scene.userData.refresh=true
  }
  function evict(key){
    const item=cache.get(key)
    for(const [target,slot,base] of item.bindings)target[slot]=base
    applied.get(key).value=false
    item.map.dispose()
    cache.delete(key)
  }
  async function pump(){
    if(!alive||!enabled||!ready||pending)return
    const key=wanted.find(k=>!cache.has(k))
    if(!key)return
    const [w,h]=sizes[key]
    const scale=Math.min(1,limit/Math.max(w,h),Math.sqrt(budget/(w*h)))
    const width=Math.floor(w*scale),height=Math.floor(h*scale)
    const request=new AbortController()
    pending={key,request}
    let url
    try{
      const res=await fetch(import.meta.env.BASE_URL+'detail/'+key+'.webp',{signal:request.signal})
      if(!res.ok)throw Error(res.status)
      url=URL.createObjectURL(await res.blob())
      const image=new Image()
      image.src=url
      await image.decode()
      if(!alive||!enabled||!wanted.includes(key))return
      let source=image
      if(scale<1){
        source=document.createElement('canvas')
        source.width=width;source.height=height
        const ctx=source.getContext('2d',{alpha:false})
        ctx.imageSmoothingQuality='high'
        ctx.drawImage(image,0,0,width,height)
      }
      const bindings=plates.get(key).map(([target,slot])=>[target,slot,target[slot]])
      const base=bindings[0][2]
      const map=new T.Texture(source)
      map.colorSpace=base.colorSpace
      map.wrapS=base.wrapS;map.wrapT=base.wrapT
      map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
      map.needsUpdate=true
      const pixels=width*height
      let used=pixels
      for(const item of cache.values())used+=item.pixels
      for(const [k,item] of cache){
        if(used<=budget && cache.size<5)break
        used-=item.pixels
        evict(k)
      }
      for(const [target,slot,original] of bindings){
        target[slot]=map
        original.dispose()
      }
      if(!plaster.value){
        const texture=new T.TextureLoader().load(import.meta.env.BASE_URL+'valley/rock_face_03.webp',()=>{
          if(!alive){texture.dispose();return}
          for(const k of cache.keys())applied.get(k).value=true
          display()
        })
        texture.wrapS=texture.wrapT=T.RepeatWrapping
        plaster.value=texture
      }
      applied.get(key).value=!!plaster.value.image
      cache.set(key,{bindings,map,pixels})
      display()
    }catch(error){
      if(!request.signal.aborted){
        console.warn('Showing original plate',key,error.message)
        wanted=wanted.filter(k=>k!==key)
      }
    }finally{
      if(url)URL.revokeObjectURL(url)
      pending=null
      pump()
    }
  }
  return {
    inspect(camera,studying){
      if(!enabled)return
      wanted=[]
      // The projection is shifted to leave space for the reading panel.
      const m=camera.projectionMatrix.elements
      const cx=-m[8],cy=-m[9]
      let left=budget
      for(const [dx,dy] of [[0,0],[-.72,0],[.72,0],[0,.59],[0,-.59]]){
        ray.setFromCamera({x:cx+dx*(1-Math.abs(cx)),y:cy+dy*(1-Math.abs(cy))},camera)
        const hit=ray.intersectObjects(meshes,false)[0]
        if(!hit||(!studying&&hit.distance>3.2))continue
        const key=keys.get(hit.object)
        if(!key||wanted.includes(key))continue
        const [w,h]=sizes[key]
        const size=Math.min(budget,w*h)
        if(size>left)continue
        left-=size
        wanted.push(key)
        if(wanted.length===2||left===0)break
      }
      for(const k of wanted)if(cache.has(k)){
        const item=cache.get(k)
        cache.delete(k);cache.set(k,item)
      }
      if(pending&&!wanted.includes(pending.key))pending.request.abort()
      pump()
    },
    enable(value){
      enabled=value
      if(!enabled){
        pending?.request.abort()
        for(const k of cache.keys())evict(k)
        display()
      }
    },
    dispose(){
      alive=false
      plaster.value?.dispose()
      pending?.request.abort()
      for(const k of cache.keys())evict(k)
    }
  }
}
