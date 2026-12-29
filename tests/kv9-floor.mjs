// Sample the visible limestone after the streaming layer has replaced the
// preview. UV overlap audits skip repeated materials and cannot catch a
// clamp on either texture axis. Use the real visitor cameras and shaders.
// Run with node tests/kv9-floor.mjs or point SITE at an unbundled Vite site.
import {chromium,webkit} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

// Each target is a clear patch of stone in metres, away from pillars, lamps
// and the timber walkway. The sloping floor follows the F ramp gradient.
const poses=[
  {name:'North bench',era:'today',eye:[.6,-3.58],yaw:-Math.PI/2,pitch:-.3,spots:[[2,0,-3.58],[3.15,0,-3.58]]},
  {name:'South bench',era:'today',eye:[-.6,-3.58],yaw:Math.PI/2,pitch:-.3,spots:[[-2,0,-3.58],[-3.15,0,-3.58]]},
  {name:'F descent',era:'ancient',eye:[0,-4.1],yaw:0,pitch:-.8,spots:[-.38,.38].map(x=>[x,.009-5.7*2.72/7.19,-5.7,2.72/7.19])},
  {name:'G passage',era:'ancient',eye:[0,-11.9],yaw:0,pitch:-.87,spots:[[-.38,-3.221,-13.5],[.38,-3.221,-13.5]]},
  {name:'C passage',era:'ancient',eye:[0,22],yaw:0,pitch:-.87,spots:[[-.38,.634,20.4],[.38,.634,20.4]]}
]
// Centre the join in the framebuffer. Do not score painted dividers or
// architectural corners. Internal resolution can be odd on either axis.
const joins=[
  {name:'B first join',eye:[0,37.42],yaw:Math.PI/2,pitch:.34},
  {name:'B loss in plaster',eye:[0,34.21],yaw:Math.PI/2,pitch:.24},
  {name:'H north by the step',eye:[0,-28.02+9.71*1770/6010],yaw:-Math.PI/2,pitch:.25},
  {name:'H north near the door',eye:[0,-28.02+9.71*3830/6010],yaw:-Math.PI/2,pitch:.24},
  {name:'F north descent',eye:[.6,-7.19],yaw:-Math.PI/2,pitch:.06}
]
// Repeat the visitor's close views after all downloads settle. The three
// targets are in oblique source photographs, including the first strip of
// ceiling before the high-resolution overhead photograph begins.
const details=[
  {name:'B columns',eye:[.73,32.4],yaw:-1.57,pitch:-.16,zoom:1.25,plate:'upper-b-script'},
  {name:'C beside the recess',eye:[-.75,29.27],yaw:1.12,pitch:-.26,zoom:2.1,plate:'upper-serpent'},
  {name:'D scarab',eye:[.585,16],yaw:-1.1,pitch:1.51,zoom:2.25,plate:'upper-d-sky'}
]

function install(){
  const frame=()=>new Promise(requestAnimationFrame)
  window.auditFloor=async({name,eye,yaw,pitch,spots,plate,zoom=1})=>{
    await room.ready
    const before=canvas.dataset.probe
    setView(room.move(...eye),yaw,pitch,zoom)
    setLight(0)
    const end=performance.now()+15000
    for(;;){
      await frame()
      const [n,total]=(canvas.dataset.tiles||'').split('/')
      if(inspected&&canvas.dataset.probe!==before&&n===total&&cameraStationary>.45&&pixelRatio===restRatio)break
      if(performance.now()>end)throw Error('Detail did not settle on '+name)
    }
    if(plate){
      const {detail,medium,tiles}=canvas.dataset
      return {target:room.detail.source(camera),resident:detail.split(' '),medium:+medium,tiles}
    }
    // Copy the actual WebGL frame before the compositor clears it.
    lookChanged=true
    await frame()
    const w=canvas.width,h=canvas.height
    const ctx=new OffscreenCanvas(w,h).getContext('2d')
    ctx.drawImage(canvas,0,0)
    const rgba=ctx.getImageData(0,0,w,h).data
    const pixel=new T.Vector3()
    function sample(x,y,z){
      pixel.set(x,y,z).project(camera)
      const i=Math.floor((1+pixel.x)*w/2),j=Math.floor((1-pixel.y)*h/2)
      if(i<1||i>=w-1||j<1||j>=h-1)throw Error('Off-screen floor probe on '+name)
      // Suppress single-pixel quantization and aliasing along a stripe.
      let green=0
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)green+=rgba[4*((j+v)*w+i+u)+1]
      return green/9
    }
    if(!spots){
      // Compare the pixel step on this boundary with the texture on
      // either side over the middle half of the screen. One long,
      // coherent line is more conspicuous than a few carved strokes.
      const steps=[]
      const mid=Math.floor(w/2),start=Math.floor(h/4),end=h-start
      for(let i=mid-30;i<=mid+30;i++){
        let delta=0
        for(let j=start;j<end;j++){
          const k=(j*w+i)*4+1
          delta+=Math.abs(rgba[k]-rgba[k-4])
        }
        steps.push(delta/(end-start))
      }
      const middle=Math.max(...steps.splice(30,1+w%2))
      return [middle,steps.sort((a,b)=>a-b)[30]]
    }
    return spots.map(([x,y,z,dy=0])=>{
      // Second differences reject smooth falloff from the travelling
      // light. Normalize by brightness so the same bounds cover both eras.
      let across=0,along=0,sum=0
      const d=.012
      const read=(u,v)=>sample(x+u*d,y+v*d*dy,z+v*d)
      for(let i=-16;i<=16;i++)for(let j=-16;j<=16;j++){
        const center=read(i,j)
        sum+=center
        across+=Math.abs(read(i+1,j)+read(i-1,j)-2*center)
        along+=Math.abs(read(i,j+1)+read(i,j-1)-2*center)
      }
      return [across/sum,along/sum]
    })
  }
}

const server=process.env.SITE?null:await createServer({server:{host:'127.0.0.1',port:5196,hmr:false}})
await server?.listen()
const site=process.env.SITE||server.resolvedUrls.local[0]
const browser=process.env.ENGINE==='webkit'?await webkit.launch():await chromium.launch({args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1320,height:828}})
  const failures=[]
  page.on('pageerror',e=>failures.push(e.message))
  page.on('console',e=>{if(e.type()==='error')failures.push(e.text().slice(0,300))})
  await page.route('**/src/main.js*',async route=>{
    const response=await route.fetch()
    await route.fulfill({response,body:await response.text()+'\n;('+install.toString()+')()'})
  })
  for(const era of ['today','ancient']){
    await page.goto(new URL((era==='ancient'?'?era=ancient':'')+'#kv9',site).href)
    await page.waitForSelector('#load',{state:'hidden'})
    await page.waitForSelector('#world[data-lit]')
    for(const pose of [...poses.filter(p=>p.era===era),...joins,...details]){
      const samples=await page.evaluate(pose=>window.auditFloor(pose),pose)
      if(pose.plate){
        const key='kv9/'+pose.plate
        console.log(era,pose.name,samples.target,samples.tiles,'tiles,',samples.medium,'half-size')
        if(samples.target!==key||!samples.resident.includes(key)||samples.medium)failures.push(era+' '+pose.name)
        continue
      }
      if(!pose.spots){
        const [edge,normal]=samples
        console.log(era,pose.name,edge.toFixed(2),'vs',normal.toFixed(2))
        if(edge>normal*2+1.5)failures.push(era+' '+pose.name)
        continue
      }
      for(const [i,[x,z]] of samples.entries()){
        const patch=era+' '+pose.name+' '+pose.spots[i][0]+'m'
        console.log(patch,x.toFixed(4),z.toFixed(4))
        // At 1320×828 the old clamp measured <.011 in flat patches or
        // >4:1 on streaks. Compare both directions to catch either failure.
        const weak=Math.min(x,z),strong=Math.max(x,z)
        if(!(weak>.016&&strong<3.3*weak))failures.push(patch)
      }
    }
  }
  assert.deepEqual(failures,[],'Floor or wall rendering errors: '+failures.join(', '))
}finally{
  await browser.close()
  await server?.close()
}
