import * as T from 'three'
import atlas from './hall.json'

// The opening room can be walked immediately after a single texture request.
// Swap in full detail as it arrives, starting with panels visible from the door.
const priority=['king','incense','ptah','thoth','osiris','nut','blue','columns','praise','libate','offer','back','rock','cedar','frieze','planks','stars']
const loader=new T.TextureLoader()
const prefix=import.meta.env.BASE_URL
function prepare(map){
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  return map
}
export async function plates(scene){
  const image=await loader.loadAsync(prefix+'hall.webp').catch(()=>null)
  const queue=[]
  let disposed=false
  // An HTMLImageElement's load event can precede decoding. Forcing those
  // decodes from texImage2D used to stall the entire descent in large bursts.
  const full=async key=>{
    const tile=new Image()
    tile.decoding='async'
    tile.src=prefix+'kv9/'+key+'.webp'
    await tile.decode()
    const map=prepare(new T.Texture(tile))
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
    return prepare(new T.CanvasTexture(tile))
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
  function finish(preview){
    image?.dispose()
    const entrances=['upper-re','upper-guide','upper-b-sky','upper-b-script','upper-b-wall','upper-b-sun','upper-post','upper-lintel','upper-cartouche','upper-wing']
    const rank=({key})=>{
      if(preview&&key.startsWith('upper-'))return entrances.includes(key)?entrances.indexOf(key)-24:-1
      return priority.includes(key)?priority.indexOf(key):50
    }
    queue.sort((a,b)=>rank(a)-rank(b))
    let loading
    function upgrade(){
      if(!loading)loading=Promise.all(Array.from({length:4},worker))
      return loading
    }
    if(!preview)upgrade()
    return {upgrade,get ready(){return loading},dispose(){disposed=true}}
  }
  return {create,defer,finish}
}
