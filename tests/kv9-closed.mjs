// The tomb has to be closed. Walk it at eye height in both eras and look in
// six directions with every surface white on black. Anything still black is a
// gap between two walls, a missing floor or a hole beneath the deck. The
// dusty background colour hides these well in an ordinary screenshot.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const server=await createServer({server:{host:'127.0.0.1',port:5197,hmr:false}})
await server.listen()
const site=server.resolvedUrls.local[0]
const browser=await chromium.launch({args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route(site,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><canvas id="world"></canvas>'}))
  await page.goto(site)
  const {views,holes}=await page.evaluate(async()=>{
    const {createRoom}=await import('/src/kv9.js')
    const T=await import('/node_modules/three/build/three.module.js')
    const room=await createRoom()
    const size=384,renderer=new T.WebGLRenderer()
    const target=new T.WebGLRenderTarget(size,size)
    const camera=new T.PerspectiveCamera(90,1,.05,120)
    room.scene.background=new T.Color(0)
    room.scene.overrideMaterial=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide})
    const data=new Uint8Array(size*size*4),holes=[]
    const looks={ahead:[0,0],left:[Math.PI/2,0],back:[Math.PI,0],right:[-Math.PI/2,0],up:[0,Math.PI/2],down:[0,-Math.PI/2]}
    let views=0
    for(const ancient of [false,true]){
      room.era(ancient)
      for(let z=46;z>-38.3;z-=.5)for(const x of [-.79,0,.79])for(const [look,[yaw,pitch]] of Object.entries(looks)){
        camera.position.fromArray(room.move(x,z,x))
        camera.rotation.set(pitch,yaw,0,'YXZ')
        renderer.setRenderTarget(target)
        renderer.render(room.scene,camera)
        renderer.readRenderTargetPixels(target,0,0,size,size,data)
        views++
        // Neighbouring grids meet with hairline cracks. Count a pixel only
        // when all eight around it are black too, about 1 cm at arm's length.
        let pixels=0
        for(let y=1;y<size-1;y++)for(let i=y*size+1;i<y*size+size-1;i++){
          if(data[4*i])continue
          let open=true
          for(let v=-size;open&&v<=size;v+=size)for(let u=-1;u<=1;u++)if(data[4*(i+u+v)])open=false
          if(open)pixels++
        }
        // The previous model had one slit, .14% of a view, at gate J.
        const percent=+(100*pixels/size/size).toFixed(2)
        if(percent>.14)holes.push({era:ancient?'ancient':'today',z,x,look,percent})
      }
    }
    return {views,holes}
  })
  // One row for each direction: how far along the walk, and the worst view.
  const rows=new Map()
  for(const {era,look,z,x,percent} of holes){
    const row=rows.get(era+look)??{era,look,views:0,from:z,to:z,percent:0}
    rows.set(era+look,row)
    row.views++;row.to=z
    if(percent>row.percent)Object.assign(row,{percent,'worst at':z+', '+x})
  }
  console.log(views,'views,',holes.length,'with a hole')
  if(holes.length)console.table([...rows.values()])
  assert.deepEqual(errors,[])
  assert.equal(holes.length,0,'The visitor can see through the tomb')
}finally{
  await browser.close()
  await server.close()
}
