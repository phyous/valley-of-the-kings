// A busy phone can miss its frame time for as long as a visitor turns. Then
// drain() is patient on every frame: it sends what is on screen and leaves
// each prefetched photograph waiting, already decoded. Those must not keep
// the loading lanes from the wall in view. Simulate the network, the decoder
// and the GPU, never let a frame have time to spare, and look somewhere else
// once the lanes are full.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {TextureLoader} from 'three'
import {createServer} from 'vite'

const {origin,stations}=JSON.parse(readFileSync('src/kv9-visibility.json'))
const sizes=JSON.parse(readFileSync('src/detail.json'))
const {names}=JSON.parse(readFileSync('src/hall.json'))
let compact=true
globalThis.matchMedia=()=>({matches:compact})
globalThis.document={createElement:()=>({getContext:()=>({drawImage(){}})})}
TextureLoader.prototype.loadAsync=async()=>({dispose(){}})
globalThis.fetch=async(url,{signal})=>{
  await new Promise(setImmediate)
  signal?.throwIfAborted()
  // A tile carries a border of 12 pixels. Any size will do for a whole wall.
  const [,room,key]=url.match(/(close\/kv9|kv9)\/([\w-]+)/)
  const [,,w,h]=sizes['kv9/'+key]
  // On a phone the pixels arrive as bytes and cross to the GPU in bands.
  return {ok:true,blob:()=>({width:w+24,height:h+24,name:room==='kv9'?key:'',...compact&&{data:{}}})}
}
globalThis.Worker=class{
  postMessage({id,blob,cancel}){if(cancel===undefined)this.onmessage({data:{id,image:blob}})}
}
const callbacks=[]
globalThis.requestAnimationFrame=fn=>callbacks.push(fn)
const gl=new Proxy({},{get:()=>()=>{}})
const renderer={domElement:{dataset:{},classList:{toggle(){}}},getContext:()=>gl,state:{bindTexture(){},unbindTexture(){}},properties:{get:()=>({})},
  initTexture(map){
    map.name=map.image.name
    if(!map.userData.seen)map.addEventListener('dispose',()=>{map.userData.gone=true})
    map.userData.seen=true
    map.onUpdate?.()
  }}
const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false,watch:null}})
try{
  const {residency}=await server.ssrLoadModule('/src/residency.js')
  const {plates}=await server.ssrLoadModule('/src/plates.js')
  const {drain}=await server.ssrLoadModule('/src/photographs.js')
  let book,shown
  async function frames(n,late=true){
    while(n--){
      await new Promise(setImmediate)
      drain(renderer,4e6,late)
      book?.update(.016)
      // This is the moment of the draw. A tile that made room for the next one
      // must be off its wall by now, or the wall is black for a few frames.
      if(book)for(const {name,uniforms} of shown.values())assert(!uniforms.closeTiles.value.some(map=>map?.userData.gone),'A discarded tile is still on '+name)
      for(const fn of callbacks.splice(0))fn()
    }
  }
  for(compact of [true,false]){
    const {dataset}=renderer.domElement
    const keys=new Map(names.map(name=>{
      const [w,h,z,t]=sizes['kv9/'+name],list=n=>({value:new Float32Array(n)})
      return ['kv9/'+name,{name,key:'kv9/'+name,cols:Math.ceil(w/z),rows:Math.ceil(h/t),pixels:(z+24)*(t+24),
        uniforms:{plateSize:{value:{z,w:t}},closeTiles:{value:[]},tileIds:list(10),tileOpacity:list(10),feather:list(40),tileCorners:list(40),
          detailed:{},previousGrid:{},tileScale:{},wrapping:{value:0},hasParallax:{}}}]
    }))
    shown=keys
    book=residency({room:{scene:{userData:{}}},renderer,keys,compact,fieldsFor(){},finishLoaded:Promise.resolve(),windowFields:{track(){},dispose(){}}})
    // Corridor C, nothing seen yet: every page is a prefetch.
    book.track(24,1)
    await frames(40)
    assert.equal(parseInt(dataset.residency??0),0,'A late frame uploaded a prefetch')
    // First the wide view, then one at 4x, each with more pages than lanes.
    const page=name=>({plate:keys.get('kv9/'+name.split('/')[0]),number:+name.split('/')[1]})
    const gaze=stations[origin-24].native.slice(0,10).map(page)
    for(const zoom of [1,4]){
      book.select(gaze,zoom,'look '+zoom)
      await frames(80)
      const [ready,wanted]=dataset.tiles.split('/').map(Number)
      console.log(compact?'compact':'desktop','close-ups at',zoom+'x',ready,'of',wanted,'resident')
      assert(wanted>(compact?4:6)&&dataset.probe==='look '+zoom)
      assert.equal(ready,wanted,'Prefetched close-ups hold up the wall on screen')
    }
    // Walk on until the cache is full and old tiles make room for new ones.
    for(let z=23;z>-12;z--){
      book.track(z,1)
      book.select(stations[origin-z].native.slice(0,10).map(page),1,'walk '+z)
      await frames(60,false)
    }
    book.dispose()
    book=undefined
    // The same for whole walls.
    const surfaces=new Map(),textures=await plates({userData:{}},renderer)
    for(const key of names){
      surfaces.set(key,{value:await textures.create(key)})
      textures.defer(key,surfaces.get(key))
    }
    const room=textures.finish(true)
    room.trackViews(24)
    await frames(80)
    const missing=stations[origin-24].plates.filter(key=>surfaces.get(key).value.name!==key)
    assert.deepEqual(missing,[],'Prefetched walls hold up the station itself')
    // A jump to a story looks at a wall outside the window around the visitor.
    room.prioritize(()=>['kv9/j-coffin'])
    await frames(20)
    assert.equal(surfaces.get('j-coffin').value.name,'j-coffin','Prefetched walls hold up the wall on screen')
    room.dispose()
  }
  console.log('Every page and wall in view arrived although no frame had time for a prefetch')
}finally{await server.close()}
