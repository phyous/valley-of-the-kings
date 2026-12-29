import * as T from 'three'

let worker,sequence=0
const pending=new Map()
const uploaded=new Map()
function decode(blob,flip){
  if(worker===undefined){
    try{
      worker=new Worker(new URL('./decode.worker.js',import.meta.url),{type:'module'})
      worker.onmessage=({data:{id,image}})=>{
        pending.get(id)(image)
        pending.delete(id)
      }
      worker.onerror=()=>{
        worker.terminate()
        worker=null
        for(const resolve of pending.values())resolve()
        pending.clear()
      }
    }catch{worker=null}
  }
  if(!worker)return
  return new Promise(resolve=>{
    const id=++sequence
    pending.set(id,resolve)
    try{worker.postMessage({id,blob,flip})}
    catch{pending.delete(id);resolve()}
  })
}

// When workers or ImageBitmap are unavailable, even assigning image.src
// can start decoding. Keep simultaneous fetches from decoding in a burst.
let fallbackSlot=Promise.resolve()
function decodeInPage(map,blob){
  const job=fallbackSlot.then(async()=>{
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const src=URL.createObjectURL(blob)
    try{
      const image=new Image()
      image.src=src
      await image.decode()
      map.image=image
    }finally{URL.revokeObjectURL(src)}
  })
  // Let the original caller handle failures without blocking later photos.
  fallbackSlot=job.catch(()=>{})
  return job
}

async function unpack(map,blob,flip){
  const bitmap=await decode(blob,flip)
  map.flipY=!bitmap&&flip
  if(bitmap)map.image=bitmap
  else await decodeInPage(map,blob)
  map.needsUpdate=true
}

// Full KV9 alone decodes to over 400 MiB. Retain just the compressed
// originals for context recovery after the GPU accepts the pixels.
function release(map){
  map.image?.close?.()
  map.image=null
}

export async function photograph(url,signal,flip=true){
  const response=await fetch(url,{signal})
  if(!response.ok)throw Error(response.status+' '+url)
  const blob=await response.blob()
  const map=new T.Texture()
  await unpack(map,blob,flip)
  map.onUpdate=()=>{
    uploaded.set(map,{blob,flip})
    release(map)
  }
  map.addEventListener('dispose',()=>{
    uploaded.delete(map)
    release(map)
  })
  return map
}

export function forgetHandles(){
  // Three registers disposal callbacks against a specific GL context.
  // Clear the obsolete handles while it's lost, before a new one exists.
  for(const [map,source] of [...uploaded]){
    map.dispose()
    uploaded.set(map,source)
  }
}

export async function restorePhotographs(renderer){
  // A room or close-up can be dismissed while recovery is underway.
  // Rebuild only live textures and keep the decoded working set small.
  const waiting=[...uploaded]
  async function restore(){
    while(waiting.length){
      const [map,{blob,flip}]=waiting.pop()
      if(!uploaded.has(map))continue
      await unpack(map,blob,flip)
      if(uploaded.has(map))renderer.initTexture(map)
      else release(map)
    }
  }
  await Promise.all([restore(),restore()])
}
