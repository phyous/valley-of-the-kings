// Exercise actual KV9 station planning, uniform swaps, cancellation and
// eviction. Simulate only the network, browser decode and GPU. Use the
// dimensions of the deployable base plates for the memory accounting.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {TextureLoader} from 'three'
import {createServer} from 'vite'

const {origin,stations}=JSON.parse(readFileSync('src/kv9-visibility.json'))
const {names}=JSON.parse(readFileSync('src/hall.json'))
const photos=new Map()
for(const key of names){
  const data=readFileSync('public/kv9/'+key+'.webp')
  assert.equal(data.toString('ascii',12,16),'VP8 ',key)
  photos.set(key,{key,width:data.readUInt16LE(26)&16383,height:data.readUInt16LE(28)&16383})
}
const requests=[],heavy=[]
let touch=false,concurrency=0,peak=0
globalThis.matchMedia=()=>({matches:touch})
let drain,screen
// One upload budget per frame, at the rate of a walking visitor's phone.
let callbacks=[],running=true
globalThis.requestAnimationFrame=fn=>callbacks.push(fn)
setImmediate(function frame(){
  if(screen)drain(screen,4e6)
  for(const fn of callbacks.splice(0))fn()
  if(running)setImmediate(frame)
})
globalThis.document={createElement:()=>({getContext:()=>({drawImage(){}})})}
TextureLoader.prototype.loadAsync=async()=>({dispose(){}})
globalThis.fetch=async(url,{signal})=>{
  const key=url.split('/').at(-1).split('.')[0]
  requests.push(key)
  peak=Math.max(peak,++concurrency)
  await new Promise(setImmediate)
  concurrency--
  signal.throwIfAborted()
  return {ok:true,blob:()=>photos.get(key)}
}
globalThis.Worker=class{
  postMessage({id,blob,cancel,half}){if(cancel===undefined)this.onmessage({data:{id,image:half?{key:blob.key,half,width:blob.width>>1,height:blob.height>>1}:blob}})}
}

const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false,watch:null}})
try{
  const {plates}=await server.ssrLoadModule('/src/plates.js')
  ;({drain}=await server.ssrLoadModule('/src/photographs.js'))
  for(touch of [true,false]){
    const surfaces=new Map()
    let bytes=0,high=0,where,stone=0
    const renderer={initTexture(map){
      const {key,width,height,half}=map.image
      if(!key)return // The small canvas previews are resident throughout.
      const size=Math.ceil(width*height*4*4/3)
      bytes+=size
      map.name=half?key+' at half size':key
      map.addEventListener('dispose',()=>{bytes-=size})
      map.onUpdate()
    }}
    screen=renderer
    const textures=await plates({userData:{}},renderer)
    for(const key of names){
      const uniform={value:await textures.create(key)}
      surfaces.set(key,uniform)
      textures.defer(key,uniform)
    }
    const room=textures.finish(true,()=>{stone++})
    function visible(i){
      for(const k of stations[i].plates)assert.equal(surfaces.get(k).value.name,k,'Missing '+k+' at station '+i)
      if(bytes>high){high=bytes;where=origin-i}
    }
    const far={all:0,sharp:0}
    requests.length=0
    const progress=[]
    await room.prepareEntrance(n=>progress.push(n))
    assert.equal(progress[0],0)
    assert.equal(progress.at(-1),1)
    assert(progress.every((v,i)=>!i||v>progress[i-1]))
    assert(requests.includes('b-left1')&&requests.length<25)
    const front=requests.length
    await room.upgrade()
    assert.equal(requests.length,front)
    // Eight simulated frames per metre. Check BEFORE scheduling the newly
    // entered station, without waiting for prefetch to settle at each step.
    for(const direction of [1,-1]){
      for(let i=direction>0?0:stations.length-1;stations[i];i+=direction){
        visible(i)
        room.trackViews(origin-i)
        for(let n=touch?5:7;n<=(touch?7:14);n++)for(const k of stations[i+n*direction]?.plates??[]){
          far.all++
          if(!surfaces.get(k).value.isCanvasTexture)far.sharp++
        }
        for(let frame=0;frame<8;frame++)await new Promise(requestAnimationFrame)
      }
      await room.ready
    }
    assert.equal(stone,1)
    assert.equal(new Set(requests).size,names.length)
    // A wall at the other end of the tomb that has made room by now.
    const distant=stations.at(-1).plates.find(k=>surfaces.get(k).value.isCanvasTexture)
    assert(distant,'Nothing at the far end was given up')
    const walk=requests.length
    // Beyond the full-size window a wall should already have left its preview.
    const share=far.sharp/far.all
    console.log(touch?'compact':'desktop',Math.round(share*100)+'% of the walls further down the passage are past their preview')
    assert(share>(touch?.8:.97),'Walls down the passage still show their small previews')
    room.prioritize(()=>['kv9/'+distant])
    const old=room.prepareViews(-38)
    assert.equal(requests[walk],distant)
    await Promise.all([old,room.prepareViews(16)])
    visible(origin-16)
    assert(peak<=4)
    room.trackViews(-38)
    room.dispose()
    const closed=requests.length
    await new Promise(setImmediate)
    assert.equal(requests.length,closed)
    for(const uniform of surfaces.values())uniform.value.dispose()
    assert.equal(bytes,0)
    console.log(touch?'compact':'desktop',front,'entrance maps,',walk,'total loads through both directions,',Math.ceil(high/2**20),'MiB resident peak')
    // Judge the peak last, so that a heavy room can't hide another failure.
    // On a desktop up to 112 MiB of that are half-size walls further along.
    const limit=touch?380:510
    if(high>=limit*2**20)heavy.push([touch?'compact':'desktop',Math.ceil(high/2**20)+' MiB at z '+where,'limit '+limit])
  }
  assert.deepEqual(heavy,[],'Too many base photographs resident at once')
}finally{running=false;await server.close()}
