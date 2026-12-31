import * as T from 'three'

let worker,sequence=0
const pending=new Map()
const uploaded=new Map()
// Safari can defer conversion of ImageBitmap pixels until texSubImage2D.
// Materialize RGBA in the worker on touch devices, keeping mipmaps and
// filtering identical to ordinary photographs.
const raw=globalThis.matchMedia?.('(pointer:coarse)').matches&&typeof OffscreenCanvas!=='undefined'
function decode(blob,flip,signal,half){
  if(worker===undefined){
    try{
      worker=new Worker(new URL('./decode.worker.js',import.meta.url),{type:'module'})
      worker.onmessage=({data:{id,image}})=>{
        // A cancelled photograph may already have been halfway through.
        if(pending.has(id))pending.get(id)(image)
        else image?.close?.()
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
    signal?.addEventListener('abort',()=>{
      if(!pending.delete(id))return
      worker?.postMessage({cancel:id})
      resolve()
    },{once:true})
    try{worker.postMessage({id,blob,flip,raw,half})}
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

async function unpack(map,blob,flip,signal,half){
  const bitmap=await decode(blob,flip,signal,half)
  signal?.throwIfAborted()
  // Only the worker can shrink one. Without it the preview has to do.
  if(half&&!bitmap)throw Error('No half-size photograph',{cause:'shrink'})
  map.isDataTexture=!!bitmap?.data
  map.flipY=!bitmap&&flip
  if(bitmap)map.image=bitmap
  else await decodeInPage(map,blob)
  map.needsUpdate=true
}

// Full KV9 alone decodes to over 400 MiB. Retain just the compressed
// originals for context recovery after the GPU accepts the pixels.
function release(map){
  map.image?.close?.()
  // Release transferred pixel storage as soon as GL owns it.
  map.image?.data?.buffer?.transfer?.(0)
  map.image=null
}

// The compressed file behind a map the GPU has taken, to decode it again.
export const original=map=>uploaded.get(map)?.blob
export async function photograph(url,signal,flip=true,{half=false,file}={}){
  let blob=file
  if(!blob){
    const response=await fetch(url,{signal})
    if(!response.ok)throw Error(response.status+' '+url)
    blob=await response.blob()
  }
  const map=new T.Texture()
  if(import.meta.env.VITE_TELEMETRY)map.userData.file=String(url).replace(/\?.*/,'').split('/').slice(-3).join('/')
  await unpack(map,blob,flip,signal,half)
  map.onUpdate=()=>{
    uploaded.set(map,{blob,flip,half})
    release(map)
  }
  map.addEventListener('dispose',()=>{
    uploaded.delete(map)
    leave(map,false)
    release(map)
  })
  return map
}

// Every photograph enters the GPU through one gate. Tiles, whole plates,
// plaster fields and the valley each used to pace themselves, so their
// uploads could all land on the same frame. A frame now has one budget in
// bytes, and the wall on screen always goes first.
//   rank() is read again each frame: below 1 is on screen, 1 is expected
//   soon, 2 is a prefetch and Infinity waits. Undefined withdraws it.
//   before() makes room in a cache just ahead of the allocation.
//   done(resident) runs once, false if the photograph was given up.
//   bytes overrides the RGBA size, for a compressed texture.
const queue=new Map()
export function enqueue(map,{rank,before,done,signal,bytes}){
  queue.set(map,{map,rank,before,done,signal,bytes,row:-1})
}
export const upload=(map,options)=>new Promise(done=>enqueue(map,{...options,done}))
function leave(map,resident){
  const job=queue.get(map)
  if(!job)return
  queue.delete(map)
  job.done?.(resident)
}
// Reserve storage for every level without touching the pixels. Three only
// offers this through its list of ready-made levels, so borrow that path.
function allocate(renderer,map){
  const {width,height}=map.image,{onUpdate,source}=map
  const levels=1+Math.floor(Math.log2(Math.max(width,height)))
  map.mipmaps=Array.from({length:levels},()=>({width,height}))
  source.dataReady=false
  map.onUpdate=null
  try{renderer.initTexture(map)}
  finally{
    map.mipmaps=[]
    map.generateMipmaps=source.dataReady=true
    map.onUpdate=onUpdate
  }
}
// Returns the bytes sent. A large photograph crosses in bands of rows over
// several frames. Nothing samples it before the last one.
function advance(renderer,job,room){
  const {map}=job,{width,height,data}=map.image
  const stride=width*4,total=job.bytes??stride*height
  if(job.row<0){
    job.before?.()
    if(!data||total<=room){
      renderer.initTexture(map)
      leave(map,true)
      return total
    }
    allocate(renderer,map)
    job.row=0
  }
  const gl=renderer.getContext(),{state}=renderer
  // The smaller levels cost about as much as a band. They get a frame of their own.
  const rows=Math.min(height-job.row,Math.max(16,Math.floor(room/stride)))
  state.bindTexture(gl.TEXTURE_2D,renderer.properties.get(map).__webglTexture,gl.TEXTURE0)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
  if(rows)gl.texSubImage2D(gl.TEXTURE_2D,0,0,job.row,width,rows,gl.RGBA,gl.UNSIGNED_BYTE,data,job.row*stride)
  job.row+=rows
  const complete=job.row===height&&(rows===height||!rows)
  if(complete)gl.generateMipmap(gl.TEXTURE_2D)
  state.unbindTexture()
  if(job.row===height)job.sent=calls
  if(complete){
    map.onUpdate()
    leave(map,true)
  }
  return rows?rows*stride:Math.round(total/3)
}
let calls=0
export function drain(renderer,budget,patient=false){
  let spent=0
  calls++
  while(queue.size&&spent<budget){
    let best,first=Infinity
    for(const job of queue.values()){
      if(job.sent===calls)continue
      const wanted=job.signal?.aborted?undefined:job.rank()
      if(wanted===undefined){leave(job.map,false);continue}
      // Finish a photograph that is already under way among its equals.
      const rank=wanted-(job.row>0?.05:0)
      if(rank<first){best=job;first=rank}
    }
    // Speculative work gives way to a frame that is already late.
    if(!best||patient&&first>1.5)break
    const {width,height,data}=best.map.image,room=budget-spent
    if(spent&&(data?room<width*64:room<(best.bytes??width*height*4)))break
    spent+=advance(renderer,best,room)
  }
  return spent
}

export function forgetHandles(){
  // Three registers disposal callbacks against a specific GL context.
  // Clear the obsolete handles while it's lost, before a new one exists.
  for(const [map,source] of [...uploaded]){
    map.dispose()
    uploaded.set(map,source)
  }
  // Half an upload has no copy to restore. Its owner can ask again.
  for(const {map,row} of [...queue.values()])if(row>=0)map.dispose()
}

export async function restorePhotographs(renderer){
  // A room or close-up can be dismissed while recovery is underway.
  // Rebuild only live textures and keep the decoded working set small.
  const waiting=[...uploaded]
  async function restore(){
    while(waiting.length){
      const [map,{blob,flip,half}]=waiting.pop()
      if(!uploaded.has(map))continue
      await unpack(map,blob,flip,undefined,half)
      if(uploaded.has(map))renderer.initTexture(map)
      else release(map)
    }
  }
  await Promise.all([restore(),restore()])
}
