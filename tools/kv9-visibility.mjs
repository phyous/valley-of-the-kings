// Run from the project root with node tools/kv9-visibility.mjs. The planner
// needs the KV9 geometry, but no change to the interactive feedback pass.
// Each station covers a one-metre z bin, including both half-metre edges.
// Entries are relative to kv9/ and close/kv9/ respectively, best first.
// pages holds medium-or-small tiles. native lists zoom-ready replacements
// only for surfaces with a separate medium grid.
import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {createServer} from 'vite'

const sizes=JSON.parse(readFileSync('src/detail.json'))
const server=await createServer({
  configFile:false,logLevel:'error',define:{'import.meta.env.VITE_DATASET':'""'},
  // plates.js normally imports this planner's output. Do not depend on a
  // pre-existing plan to build the geometry for the very first time.
  plugins:[{
    name:'kv9-planner-input',enforce:'pre',
    resolveId(id){if(id==='./kv9-visibility.json')return '\0empty-plan'},
    load(id){if(id==='\0empty-plan')return 'export default {origin:46,stations:[{plates:[],pages:[],native:[]}]}'}
  }],
  server:{host:'127.0.0.1',port:5355,hmr:false,watch:null},optimizeDeps:{include:['three']}
})
let browser
try{
  await server.listen()
  browser=await chromium.launch({args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']})
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/plan.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>KV9 planner</title>'}))
  await page.goto(server.resolvedUrls.local[0]+'plan.html')
  const result=await page.evaluate(async sizes=>{
    const [T,{createRoom},{addressing}]=await Promise.all([
      import('/node_modules/three/build/three.module.js'),import('/src/kv9.js'),import('/src/finish.js')
    ])
    const renderer=new T.WebGLRenderer()
    const room=await createRoom({preview:true,renderer})
    const scene=room.scene
    const names=[null],medium=[false]
    // Render a small visibility cube at each eye position. Occluders and
    // plaster render into the depth buffer even when they need no pages.
    scene.background=new T.Color(0)
    scene.traverse(mesh=>{
      if(!mesh.isMesh)return
      const name=mesh.userData.detailKey
      const size=sizes['kv9/'+name]
      const n=size?names.push(name)-1:0
      if(n>=255||name&&!size)throw Error('Unknown plate '+name)
      const mat=mesh.material
      const map=mat.uniforms.surface.value
      const wrap=map?.wrapS===T.MirroredRepeatWrapping?2:map?.wrapS===T.RepeatWrapping?1:0
      const bedrock=mat.defines?.BEDROCK
      if(size){
        const [w,h,x,y]=size
        const count=Math.ceil(w/x)*Math.ceil(h/y)
        if(count>255)throw Error('Tile count exceeds RGBA8 addressing on '+name)
        medium[n]=count>8
      }
      mesh.material=new T.ShaderMaterial({
        uniforms:{
          plateSize:{value:new T.Vector4(...(size||[1,1,1,1]))},wrapping:{value:wrap},
          plate:{value:n},scale:{value:medium[n] ? .5 : 1},
          // The rail keeps visitors farther from J's vault and back wall.
          // Leave some headroom beyond the live 7.1 m sampling threshold.
          radius:{value:name?.startsWith('j-')?8.25:3.8}
        },
        side:T.DoubleSide,
        vertexShader:`
          varying vec2 tex;
          varying vec3 eye;
          ${bedrock?'attribute vec4 margins; varying float floorMask;':''}
          void main(){
            ${bedrock?'floorMask=margins.x;':''}
            tex=uv;
            eye=(modelViewMatrix*vec4(position,1.)).xyz;
            gl_Position=projectionMatrix*vec4(eye,1.);
          }`,
        fragmentShader:addressing+`
          varying vec2 tex;
          varying vec3 eye;
          uniform float plate,scale,radius;
          ${bedrock?'varying float floorMask;':''}
          void main(){
            vec2 grid=gridSize(scale);
            vec2 tile=min(grid-1.,floor(pagePosition(tex)*scale/plateSize.zw));
            float page=tile.y*grid.x+tile.x;
            float range=length(eye);
            float fine=pageIndex(floor(pagePosition(tex)/plateSize.zw));
            // Reserve zero for surfaces beyond the near radius.
            gl_FragColor=vec4(plate${bedrock?'*floorMask':''},page,range*16.,range<=radius?fine+1.:0.)/255.;
          }`
      })
    })
    const side=112
    const buffer=new T.WebGLRenderTarget(side,side,{magFilter:T.NearestFilter,minFilter:T.NearestFilter})
    const image=new Uint8Array(side*side*4)
    const camera=new T.PerspectiveCamera(90,1,.035,92)
    const directions=[[0,0],[0,Math.PI],[0,Math.PI/2],[0,-Math.PI/2],[Math.PI/2,0],[-Math.PI/2,0]]
    // Weight by solid angle. Otherwise corners of a cube face would count
    // five times as much as a head-on view of the same patch of wall.
    const weights=new Float32Array(side*side)
    for(let i=0;i<weights.length;i++){
      const a=2*(i%side+.5)/side-1,b=2*(Math.floor(i/side)+.5)/side-1
      weights[i]=(1+a*a+b*b)**-1.5
    }
    const origin=46
    const bins=Array.from({length:85},()=>({plates:new Map(),pages:new Map(),native:new Map()}))
    const add=(m,k,v)=>m.set(k,(m.get(k)||0)+v)
    const key=(n,t)=>names[n]+'/'+(medium[n]?'m':'')+t
    renderer.setRenderTarget(buffer)
    // Shared edges contribute to both bins. In J, sample the two ends
    // of the wide return rail even where only part of a bin reaches it.
    const heights=Array.from({length:169},(_,i)=>origin-i*.5).concat([46.1,-37.26])
    const plateScores=new Float64Array(names.length)
    const pageScores=new Float64Array(names.length*256)
    const fineScores=new Float64Array(pageScores.length)
    for(const z of heights){
      const targets=bins.filter((_,i)=>Math.abs(origin-i-z)<=.5)
      const width=room.move(3,z)[0]
      const lateral=width>.8?[0,.4,-.4,.79,-.79,1.4,-1.4,2,-2,width,-width]:[0,.395,-.395,width,-width]
      plateScores.fill(0);pageScores.fill(0);fineScores.fill(0)
      for(const x of lateral){
        camera.position.fromArray(room.move(x,z))
        // Modern rails and decking can hide patches exposed in ancient mode.
        for(const ancient of [false,true]){
          room.era(ancient)
          for(const [pitch,yaw] of directions){
            camera.rotation.set(pitch,yaw,0,'YXZ')
            renderer.render(scene,camera)
            renderer.readRenderTargetPixels(buffer,0,0,side,side,image)
            const weight=(x===0?2:1)*(pitch<0 ? .55 : 1)
            for(let i=0;i<weights.length;i++){
              const n=image[4*i]
              if(!n)continue
              const depth=image[4*i+2]/16
              if(depth>14)continue
              const score=weight*weights[i]/(1+depth*.35)
              plateScores[n]+=score
              const fine=image[4*i+3]
              if(!fine)continue
              pageScores[n*256+image[4*i+1]]+=score
              if(medium[n])fineScores[n*256+fine-1]+=score
            }
          }
        }
      }
      for(const bin of targets){
        const weight=(targets.length===1?1:.5)/lateral.length
        for(let i=1;i<names.length;i++)if(plateScores[i])add(bin.plates,names[i],weight*plateScores[i])
        for(let i=256;i<pageScores.length;i++){
          if(pageScores[i])add(bin.pages,key(i>>8,i&255),weight*pageScores[i])
          if(fineScores[i])add(bin.native,names[i>>8]+'/'+(i&255),weight*fineScores[i])
        }
      }
    }
    function rank(scores,detail){
      const priority=([name,score])=>detail&&/^(rock|planks|cedar)\//.test(name)?score*.05:score
      return [...scores].sort((a,b)=>priority(b)-priority(a)||a[0].localeCompare(b[0])).map(([k])=>k)
    }
    return {origin,stations:bins.map(b=>({plates:rank(b.plates,false),pages:rank(b.pages,true),native:rank(b.native,true)}))}
  },sizes)
  assert.deepEqual(errors,[])
  for(const {plates,pages,native} of result.stations){
    assert(plates.length&&pages.length)
    for(const p of plates)assert(existsSync('public/kv9/'+p+'.webp'),p)
    for(const p of [...pages,...native]){
      assert(plates.includes(p.split('/')[0]))
      assert(existsSync('public/close/kv9/'+p+'.webp'),p)
    }
  }
  for(const key of ['plates','pages','native']){
    const counts=result.stations.map(s=>s[key].length).sort((a,b)=>a-b)
    console.log(key,'min',counts[0],'median',counts[42],'p95',counts[80],'max',counts.at(-1))
  }
  writeFileSync('src/kv9-visibility.json','{"origin":'+result.origin+',"stations":[\n'+result.stations.map(s=>JSON.stringify(s)).join(',\n')+'\n]}\n')
}finally{
  await browser?.close()
  await server.close()
}
