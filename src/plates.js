import * as T from 'three'
import atlas from './hall.json'

// The opening room can be walked immediately after a single texture request.
// Swap in full detail as it arrives, starting with panels visible from the door.
const priority=['king','incense','ptah','thoth','osiris','nut','blue','columns','praise','libate','offer','frieze-l','rock','cedar','frieze','planks','stars']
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
export async function plates(scene){
  const image=await loader.loadAsync(prefix+'hall.webp'+import.meta.env.VITE_DATASET).catch(()=>null)
  const queue=[]
  let disposed=false
  // An HTMLImageElement's load event can precede decoding. Forcing those
  // decodes from texImage2D used to stall the entire descent in large bursts.
  const full=async key=>{
    const tile=new Image()
    tile.decoding='async'
    tile.src=prefix+'kv9/'+key+'.webp'+import.meta.env.VITE_DATASET
    await tile.decode()
    const map=prepare(new T.Texture(tile),key)
    map.needsUpdate=true
    return map
  }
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
  async function worker(){
    while(!disposed&&queue.length){
      const {key,uniform}=queue.shift()
      try{
        const plate=await full(key)
        await nextUpload()
        if(disposed){plate.dispose();return}
        uniform.value.dispose()
        uniform.value=plate
        scene.userData.refresh=true
      }catch{
        // A lost network connection leaves the preview on this face.
        console.warn('Using the preview for '+key)
      }
    }
  }
  function finish(preview,onUpgrade){
    image?.dispose()
    const entrances=['upper-re','upper-guide','upper-b-sky','upper-b-script','upper-b-wall','upper-b-sun','upper-post','upper-lintel','upper-cartouche','upper-wing']
    const rank=({key})=>{
      if(preview&&key.startsWith('upper-'))return entrances.includes(key)?entrances.indexOf(key)-24:-1
      return priority.includes(key)?priority.indexOf(key):50
    }
    queue.sort((a,b)=>rank(a)-rank(b))
    // A story link can land on a distant strip of ceiling before the
    // initial 288px previews have been replaced. Promote its base photo
    // ahead of unseen surfaces, keeping the same four workers and upload
    // cadence. Obtain the sightline lazily so it costs nothing once loaded.
    function prioritize(getKeys){
      if(disposed||!queue.length)return
      const order=new Map()
      for(const key of getKeys())if(key&&!order.has(key))order.set(key,order.size)
      const priority=entry=>order.get('kv9/'+entry.key)??order.size
      queue.sort((a,b)=>priority(a)-priority(b))
    }
    let loading
    function upgrade(){
      if(!loading){
        onUpgrade?.()
        loading=Promise.all(Array.from({length:4},worker))
      }
      return loading
    }
    if(!preview)upgrade()
    return {upgrade,prioritize,get ready(){return loading},dispose(){disposed=true}}
  }
  return {create,defer,finish}
}
