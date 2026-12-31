// Reading tiles from fine to coarse must not change the picture. Freeze the
// streaming at many moments, then draw the same uniforms with this shader
// and with the one it replaced (finish.js at 5a059c7, read from git).
// Since then tiles stay out of distant walls and a fresh photograph comes into
// focus. Give the old reader the same two rules, copied from today's shader.
import {execFileSync} from 'node:child_process'
import {createServer} from 'vite'
import {chromium,webkit} from 'playwright'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const before=execFileSync('git',['show',(process.env.REFERENCE||'5a059c7')+':src/finish.js'],{encoding:'utf8'})
const today=readFileSync('src/finish.js','utf8')
const plate=today.match(/uniform vec2 arriving;\nvec4 readPlate[\s\S]*?\n}\n/)[0]
const near=today.match(/  vec2 grain=[\s\S]*?  if\(near==0\.\)return base;\n/)[0]
const reference=before.replace('vec4 pigmentSample(',`${plate}vec4 readTile(sampler2D plate,vec2 coords){
  vec4 base=readPlate(plate,coords);
  if(!detailed)return base;
${near}  return mix(base,readTiles(plate,coords,base),near);
}
vec4 pigmentSample(`)
  .replace('vec4 readTile(sampler2D plate, vec2 coords)','vec4 readTiles(sampler2D plate, vec2 coords, vec4 shown)')
  .replace('vec4 original=texture2D(plate,coords)','vec4 original=shown')
assert(reference.includes('readTiles(plate,coords,base)')&&reference.includes('vec4 original=shown'))
function install(){
  const real=window.requestAnimationFrame.bind(window)
  let held,frozen=false
  window.requestAnimationFrame=fn=>frozen?(held=fn,0):real(fn)
  const gl=renderer.getContext(),wait=()=>new Promise(real)
  window.compare=async([name,z,angle,tilt,mag,x,frames])=>{
    setView(room.move(x,z),angle,tilt,mag);jump=null
    for(let i=0;i<frames;i++)await wait()
    if(frames>200)while(canvas.classList.contains('refining'))await wait()
    frozen=true
    await wait()
    const {width,height}=canvas,ctx=new OffscreenCanvas(width,height).getContext('2d',{willReadFrequently:true})
    room.dust(0,1,1,false)
    const grab=()=>{
      draw(1);draw(1)
      ctx.drawImage(canvas,0,0)
      return ctx.getImageData(0,0,width,height).data.slice()
    }
    const time=()=>{
      const pixel=new Uint8Array(4)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
      const one=()=>{renderer.render(room.scene,camera);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)}
      one()
      let best=Infinity
      for(let g=0;g<4;g++){
        const start=performance.now()
        for(let i=0;i<20;i++)one()
        best=Math.min(best,(performance.now()-start)/20)
      }
      return +best.toFixed(2)
    }
    const now=grab(),again=grab(),ms=time()
    const materials=new Map()
    room.scene.traverse(({material:m})=>{
      const old=m?.userData?.unfinished
      if(!old||materials.has(m))return
      materials.set(m,[m.onBeforeCompile,m.customProgramCacheKey])
      m.onBeforeCompile=old.compile;m.customProgramCacheKey=old.key
      reference.finish(m,old.uniforms,old.paged)
      const key=m.customProgramCacheKey
      m.customProgramCacheKey=()=>key.call(m)+'-reference'
    })
    await renderer.compileAsync(room.scene,camera)
    const old=grab(),oldMs=time()
    for(const [m,[compile,key]] of materials){m.onBeforeCompile=compile;m.customProgramCacheKey=key;m.needsUpdate=true}
    await renderer.compileAsync(room.scene,camera)
    const back=grab()
    let changed=0,most=0,unstable=0,blank=true
    for(let i=0;i<now.length;i+=4){
      const d=Math.max(Math.abs(now[i]-old[i]),Math.abs(now[i+1]-old[i+1]),Math.abs(now[i+2]-old[i+2]))
      if(d){changed++;most=Math.max(most,d)}
      if(now[i]!==again[i]||now[i+1]!==again[i+1]||back[i]!==now[i])unstable++
      if(now[i])blank=false
    }
    const result={name,zoom:mag,tiles:canvas.dataset.tiles,pages:[...new Set([...canvas.dataset.detail.split(' ')])].length,materials:materials.size,
      changed,most,unstable,blank,'new ms':ms,'old ms':oldMs}
    frozen=false
    real(held)
    return result
  }
}
// A worktree may link to the node_modules of its neighbour. Serve the fonts.
const server=await createServer({root:resolve('.'),logLevel:'error',server:{host:'127.0.0.1',port:5938,hmr:false,watch:null,fs:{strict:false}},
  plugins:[{name:'levels',enforce:'pre',
    resolveId(id){if(id==='/src/finish-reference.js')return id},
    load(id){if(id==='/src/finish-reference.js')return reference},
    transform(code,id){
      if(id.endsWith('/src/finish.js'))return code.replace("  mat.needsUpdate=true\n","  mat.needsUpdate=true\n  mat.userData.unfinished={compile:mat.onBeforeCompile,key:mat.customProgramCacheKey,uniforms,paged}\n")
      if(id.endsWith('/src/main.js'))return "import * as reference from '/src/finish-reference.js'\n"+code+'\n;('+install.toString()+')()'
    }}]})
await server.listen()
const browser=await (process.env.ENGINE==='chromium'?chromium.launch({args:['--use-angle=metal','--enable-gpu']}):webkit.launch())
try{
  const page=await browser.newPage({viewport:{width:890,height:626},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'#kv9/review-relief')
  await page.waitForFunction(()=>document.querySelector('#load')?.classList.contains('off'),null,{timeout:90000})
  const rows=[],poses=[['relief',44.643,1.2933,.253,.1353],['gate C',34,0,-.032,0],['corridor D',18.48,.21,.15,-.13],['hall',2.58,.32,.14,-.23],['burial',-32.42,.16,.07,.02],['ceiling J',-37,.3,.9,0]]
  for(const [name,z,angle,tilt,x] of poses)for(const [zoom,frames] of [[1,300],[1.6,6],[1.6,300],[4,12],[4,300]])
    rows.push(await page.evaluate(p=>window.compare(p),[name+(frames<300?' (loading)':''),z,angle,tilt,zoom,x,frames]))
  console.table(rows)
  assert.deepEqual(errors,[])
  assert(rows.every(r=>!r.blank&&r.materials>50))
  // One rounding step of 8-bit colour, on a small share of the picture.
  assert(rows.every(r=>r.most<=2&&!r.unstable),'The picture changed')
}finally{await browser.close();await server.close()}
