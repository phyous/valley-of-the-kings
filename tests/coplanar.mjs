// Two surfaces in one plane take turns in front of each other as the visitor
// moves, and a whole band of wall flickers. Give every triangle its own
// colour, creep forward a few millimetres at a time, and count the pixels
// that keep changing hands between the same two triangles.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const server=await createServer({configFile:false,logLevel:'error',define:{'import.meta.env.VITE_DATASET':'""'},
  server:{host:'127.0.0.1',port:5378,hmr:false,watch:null},optimizeDeps:{include:['three']}})
await server.listen()
const browser=await chromium.launch({args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  page.on('pageerror',e=>console.log(e.message))
  await page.route('**/blank.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>.</title>'}))
  await page.goto(server.resolvedUrls.local[0]+'blank.html')
  const found=await page.evaluate(async()=>{
    const T=await import('/node_modules/three/build/three.module.js')
    const [{createRoom},{createValley}]=await Promise.all([import('/src/kv9.js'),import('/src/valley.js')])
    const W=560,H=400
    const renderer=new T.WebGLRenderer({antialias:false})
    renderer.setSize(W,H,false)
    const target=new T.WebGLRenderTarget(W,H,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
    const px=new Uint8Array(W*H*4)
    const paint=new T.ShaderMaterial({side:T.DoubleSide,
      vertexShader:'attribute vec3 id;flat out vec3 c;void main(){c=id;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'flat in vec3 c;void main(){gl_FragColor=vec4(c,1.);}'})
    function flat(room){
      const scene=new T.Scene(),names=[null]
      const add=(mesh,geo)=>{
        const g=geo.index?geo.toNonIndexed():geo.clone()
        for(const k of Object.keys(g.attributes))if(k!=='position')g.deleteAttribute(k)
        const n=g.attributes.position.count,id=new Float32Array(n*3)
        for(let i=0;i<n;i+=3){
          const k=names.push([mesh,i/3])-1
          for(let j=0;j<3;j++)id.set([(k&255)/255,(k>>8&255)/255,(k>>16)/255],3*(i+j))
        }
        g.setAttribute('id',new T.BufferAttribute(id,3))
        const m=new T.Mesh(g,paint)
        m.matrixAutoUpdate=false;m.matrix.copy(mesh.matrixWorld);m.frustumCulled=false
        scene.add(m)
      }
      room.scene.updateMatrixWorld(true)
      room.scene.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&m.visible&&m.geometry.attributes.position&&!m.material.transparent)add(m,m.geometry)})
      return {scene,names}
    }
    const camera=new T.PerspectiveCamera(65,W/H,.035,2450)
    camera.rotation.order='YXZ'
    function sweep(place,room,views){
      const {scene,names}=flat(room),out=[]
      renderer.setRenderTarget(target)
      for(const {name,at,yaw,pitch,step} of views){
        const seen=Array.from({length:W*H},()=>[])
        for(let i=0;i<9;i++){
          camera.position.set(at[0]+step[0]*i,at[1]+step[1]*i,at[2]+step[2]*i)
          camera.rotation.set(pitch,yaw,0)
          renderer.render(scene,camera)
          renderer.readRenderTargetPixels(target,0,0,W,H,px)
          for(let p=0;p<W*H;p++)seen[p].push(px[4*p]+(px[4*p+1]<<8)+(px[4*p+2]<<16))
        }
        // The same two triangles, again and again.
        const pairs=new Map()
        for(const s of seen){
          let swaps=0
          for(let i=2;i<s.length;i++)if(s[i]!==s[i-1]&&s[i]===s[i-2])swaps++
          if(swaps<2)continue
          const key=[...new Set(s)].sort((a,b)=>a-b).join('/')
          pairs.set(key,(pairs.get(key)||0)+1)
        }
        // Thin edges crawl by a pixel. A plane shared by two walls is an area.
        const total=[...pairs.values()].reduce((a,b)=>a+b,0)
        const worst=[...pairs].sort((a,b)=>b[1]-a[1])[0]
        if(total>60&&worst[1]>25){
          const ids=worst[0].split('/').map(Number).slice(0,2)
          const where=ids.map(k=>{const [m,t]=names[k]||[];if(!m)return 'sky';const g=m.geometry,i=v=>g.index?g.index.getX(v):v,v=new T.Vector3().fromBufferAttribute(g.attributes.position,i(3*t));return (m.name||'part')+' '+v.toArray().map(q=>q.toFixed(2)).join(',')})
          out.push({place,view:name,pixels:total,largest:worst[1],where})
        }
      }
      return out
    }
    const all=[]
    const valley=await createValley(renderer,()=>{},false)
    const {gate}=valley,ax=-Math.sin(gate.yaw),az=-Math.cos(gate.yaw),V=[]
    for(let d=1;d<24;d+=1.5)for(const [yaw,pitch] of [[0,0],[0,.22],[.5,.1],[-.5,.1]]){
      const x=gate.origin[0]-ax*d,z=gate.origin[2]-az*d
      V.push({name:d+' m from the gate '+yaw+'/'+pitch,at:valley.move(x,z,x,z),yaw:gate.yaw+yaw,pitch,step:[ax*.004,-.0006,az*.004]})
    }
    for(const old of [false,true]){valley.era(old);all.push(...sweep(old?'valley, ancient':'valley',valley,V))}
    const tomb=await createRoom({preview:true}),K=[]
    for(let z=46;z>-38;z-=2)for(const [yaw,pitch] of [[0,0],[Math.PI,0],[Math.PI/2,-.3],[-Math.PI/2,-.3],[0,-.7]])
      K.push({name:'z '+z+' '+yaw.toFixed(1)+'/'+pitch,at:tomb.move(.1,z),yaw,pitch,step:[-Math.sin(yaw)*.004,.0004,-Math.cos(yaw)*.004]})
    // The corners of the light boxes are small. Look at them from close by.
    for(let z=1;z>-8;z-=.75)for(const yaw of [0,.6,-.6,Math.PI])
      K.push({name:'boxes from z '+z+' '+yaw.toFixed(1),at:tomb.move(.1,z),yaw,pitch:-.12,step:[-Math.sin(yaw)*.004,.0004,-Math.cos(yaw)*.004]})
    for(const old of [false,true]){tomb.era(old);all.push(...sweep(old?'tomb, ancient':'tomb',tomb,K))}
    return all
  })
  for(const f of found)console.log(f.place+' | '+f.view+' | '+f.pixels+' px flicker, '+f.largest+' between '+f.where.join(' and '))
  assert.equal(found.length,0,'Surfaces in the same plane flicker')
  console.log('No flicker between surfaces on the approach or in KV9')
}finally{
  await browser.close()
  await server.close()
}
