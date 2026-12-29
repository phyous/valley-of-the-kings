import * as T from 'three'
import { photograph } from './photographs.js'
import atlas from './hall.json'

// A direct visit opens at the pillared hall. Prioritize its base photographs
// separately from the visitor who walks in through the exterior gate.
const priority=['king','incense','ptah','thoth','osiris','nut','blue','columns','praise','libate','offer','frieze-l','rock','cedar','frieze','planks','stars']
// The photographs and building materials in the first 16 metres of KV9.
// A visitor can see all the way through B before reaching the door.
const entrance=new Set(['rock','cedar','planks','upper-cartouche','upper-re','upper-guide','upper-b-sky',
  'upper-b-script','upper-b-wall','upper-b-sun','upper-sleepers','upper-b-damage'])
const loader=new T.TextureLoader()
const prefix=import.meta.env.BASE_URL
function prepare(map,key){
  map.colorSpace=T.SRGBColorSpace
  // Clamp through every level, including the temporary arrival atlas.
  // Only unfinished materials can be sampled outside the camera frame.
  if(key==='cedar'||key==='planks')map.wrapS=map.wrapT=T.RepeatWrapping
  if(key==='rock')map.wrapS=map.wrapT=T.MirroredRepeatWrapping
  map.anisotropy=8
  return map
}
export async function plates(scene,renderer){
  const image=await loader.loadAsync(prefix+'hall.webp'+import.meta.env.VITE_DATASET).catch(()=>null)
  const queue=[]
  let disposed=false
  const controller=new AbortController()
  const full=async key=>prepare(await photograph(prefix+'kv9/'+key+'.webp'+import.meta.env.VITE_DATASET,controller.signal),key)
  let slot=Promise.resolve()
  function nextUpload(){
    // Reserve a new frame for each decoded plate, including on cache hits.
    slot=slot.then(()=>new Promise(resolve=>requestAnimationFrame(resolve)))
    return slot
  }
  async function create(key){
    const i=atlas.names.indexOf(key)
    if(!image||i<0)return full(key)
    const tile=document.createElement('canvas')
    const s=atlas.cells
    tile.width=tile.height=s
    tile.getContext('2d').drawImage(image.image,(i%8)*s,Math.floor(i/8)*s,s,s,0,0,s,s)
    return prepare(new T.CanvasTexture(tile),key)
  }
  function defer(key,uniform){
    if(image&&atlas.names.includes(key))queue.push({key,uniform})
  }
  async function worker(pending,complete){
    while(!disposed&&pending.length){
      const {key,uniform}=pending.shift()
      try{
        const plate=await full(key)
        await nextUpload()
        if(disposed){plate.dispose();return}
        // Stage GPU storage and mipmaps in this slot too. Otherwise the
        // first frame facing a surface can trigger many uploads at once.
        renderer?.initTexture(plate)
        uniform.value.dispose()
        uniform.value=plate
        scene.userData.refresh=true
      }catch{
        // A lost network connection leaves the preview on this face.
        if(!disposed)console.warn('Using the preview for '+key)
      }
      complete?.()
    }
  }
  function finish(preview,onUpgrade){
    image?.dispose()
    const front=preview?queue.filter(({key})=>entrance.has(key)):[]
    const remaining=preview?queue.filter(({key})=>!entrance.has(key)):queue
    const rank=({key})=>{
      if(preview&&key.startsWith('upper-c-'))return -2
      if(preview&&key.startsWith('upper-'))return -1
      return priority.includes(key)?priority.indexOf(key):50
    }
    remaining.sort((a,b)=>rank(a)-rank(b))
    // A story link can land on a distant strip of ceiling before the
    // initial 288px previews have been replaced. Promote its base photo
    // ahead of unseen surfaces, keeping the same four workers and upload
    // cadence. Obtain the sightline lazily so it costs nothing once loaded.
    function prioritize(getKeys){
      if(disposed||!remaining.length)return
      const order=new Map()
      for(const key of getKeys())if(key&&!order.has(key))order.set(key,order.size)
      const priority=entry=>order.get('kv9/'+entry.key)??order.size
      remaining.sort((a,b)=>priority(a)-priority(b))
    }
    let loading,approach
    function prepareEntrance(progress){
      if(!approach){
        const count=front.length
        let done=0
        approach=Promise.all(Array.from({length:4},()=>worker(front,()=>progress?.(++done/count))))
      }
      return approach
    }
    function upgrade(){
      if(!loading){
        loading=Promise.all([prepareEntrance(),onUpgrade?.(controller.signal),...Array.from({length:4},()=>worker(remaining))])
      }
      return loading
    }
    if(!preview)upgrade()
    return {upgrade,prioritize,prepareEntrance,get ready(){return loading},dispose(){disposed=true;controller.abort()}}
  }
  return {create,defer,finish}
}
