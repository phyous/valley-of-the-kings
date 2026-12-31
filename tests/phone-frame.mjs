// Cost of one complete moving frame, one second of standing still, and GPU
// memory, at the iPhone Duo's two layouts. ROOTS compares source trees:
//   ROOTS=work/perf/base,. ROUNDS=8 node tests/phone-frame.mjs
// All trees stay open side by side and take turns within a second of each
// other, so a busy GPU affects them alike. Only one draws at a time.
// Everything animate() submits is included, with one readback per frame.
// Without it Metal would shade only the last of several queued frames.
// THIN=30 cuts KV9 off 30 m beyond the gate or the eye, about 230,000
// triangles, to preview what a lighter model would cost.
// These are Mac GPU times under emulation, never iPhone times.
import {createServer} from 'vite'
import {chromium,webkit} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const {ROOTS='.',ROUNDS='1',ENGINE='webkit',PROFILE='open',POSES,FRAMES='24'}=process.env
const sizes={open:[890,626],cover:[678,466]}
const poses=[
  ['stairs 16 m','valley',16],['stairs 10 m','valley',10],['stairs 5 m','valley',5],['stairs 3 m','valley',3],
  ['entrance relief','kv9',44.643,.1353,1.2933,.253],['corridor C gate','kv9',34,0,0,-.032],['corridor D','kv9',18.48,-.13,.21,.15],
  ['pillared hall','kv9',2.58,-.23,.32,.14],['burial chamber','kv9',-32.42,.02,.16,.07]
].filter(([name])=>!POSES||POSES.split(',').some(p=>name.includes(p)))

function counter(){
  const real=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...a){
    const gl=real.call(this,type,...a)
    if(type!=='webgl2'||!gl||gl.counted)return gl
    gl.counted=true
    const live=new Map(),m=window.memory={textures:0,buffers:0,peak:0}
    const width={[gl.R8]:1,[gl.RG8]:2,[gl.DEPTH_COMPONENT16]:2}
    const keep=(o,bytes,kind)=>{const old=live.get(o);if(old)m[old[1]]-=old[0];live.set(o,[bytes,kind]);m[kind]+=bytes;m.peak=Math.max(m.peak,m.textures)}
    const wrap=(name,fn)=>{const old=gl[name];gl[name]=function(...a){const r=old.apply(gl,a);fn(a);return r}}
    wrap('texStorage2D',([,levels,f,w,h])=>{let n=0;for(let i=0;i<Math.floor(levels);i++)n+=Math.max(1,w>>i)*Math.max(1,h>>i);keep(gl.getParameter(gl.TEXTURE_BINDING_2D),n*(width[f]||4),'textures')})
    wrap('renderbufferStorage',([,f,w,h])=>keep(gl.getParameter(gl.RENDERBUFFER_BINDING),w*h*4,'textures'))
    wrap('bufferData',([t,d])=>{if(t===gl.ARRAY_BUFFER||t===gl.ELEMENT_ARRAY_BUFFER)keep(gl.getParameter(t===gl.ARRAY_BUFFER?gl.ARRAY_BUFFER_BINDING:gl.ELEMENT_ARRAY_BUFFER_BINDING),d?.byteLength??d,'buffers')})
    for(const name of ['deleteTexture','deleteRenderbuffer','deleteBuffer'])wrap(name,([o])=>{const old=live.get(o);if(old)m[old[1]]-=old[0];live.delete(o)})
    return gl
  }
}
function install(frames,thin){
  const gl=renderer.getContext(),pixel=new Uint8Array(4)
  // The visibility probe can leave its own pixel buffer bound.
  const sync=()=>{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)}
  const real=window.requestAnimationFrame.bind(window)
  let frozen=false,held=[]
  window.requestAnimationFrame=fn=>frozen?held.push(fn):real(fn)
  let calls=0,triangles=0
  const render=renderer.render
  renderer.render=function(...a){const r=render.apply(this,a);calls+=this.info.render.calls;triangles+=this.info.render.triangles;return r}
  const median=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
  let clock=performance.now()
  function hold(){frozen=true}
  function resume(){frozen=false;for(const fn of held.splice(0))real(fn)}
  function freeze(fn){clock=Math.max(clock,performance.now())+17;return fn()}
  window.phone={
    hold,
    async pose([name,place,at,x=0,angle=0,tilt=0]){
      resume()
      zoom=1
      if(place==='valley'){
        const p=room.door.outside(0,at)
        if(thin)(await room.door.prepare()).scene.userData.maxDepth=at+thin
        setView(room.move(p.x,p.z,p.x,p.z),room.door.yaw,-.075-.075*T.MathUtils.smoothstep(at,1,6))
      }else{
        if(thin)room.scene.userData.maxDepth=thin
        setView(room.move(x,at),angle,tilt)
      }
      jump=null
      const start=performance.now()
      do await new Promise(real)
      while(performance.now()-start<1500||canvas.classList.contains('refining')&&performance.now()-start<12000)
      hold()
      return canvas.dataset.tiles
    },
    moving(){
      return freeze(()=>{
        const x=camera.position.x,groups=[]
        const one=i=>{camera.position.x=x+(i&1?.012:-.012);animate(clock+=16.7);sync()}
        for(let i=0;i<4;i++)one(i)
        calls=triangles=0
        for(let g=0;g<2;g++){
          const start=performance.now()
          for(let i=0;i<frames;i++)one(i)
          groups.push((performance.now()-start)/frames)
        }
        camera.position.x=x
        return {best:Math.min(...groups),median:median(groups),calls:Math.round(calls/2/frames),triangles:Math.round(triangles/2/frames)}
      })
    },
    // Sixty callbacks of a settled view, a second of a phone in the hand.
    still(){
      return freeze(()=>{
        for(let i=0;i<60;i++){animate(clock+=16.7);sync()}
        const groups=[]
        calls=triangles=0
        for(let g=0;g<3;g++){
          const start=performance.now()
          for(let i=0;i<60;i++){
            const before=calls
            animate(clock+=16.7)
            if(calls!==before)sync()
          }
          groups.push(performance.now()-start)
        }
        return {best:Math.min(...groups),triangles:Math.round(triangles/3)}
      })
    },
    baseline(){return freeze(()=>{const start=performance.now();for(let i=0;i<60;i++){renderer.clear();sync()}return (performance.now()-start)/60})}
  }
}
const [width,height]=sizes[PROFILE],rows=[],sites=[],errors=[]
const round=(x,n=2)=>+x.toFixed(n)
for(const [i,root] of ROOTS.split(',').entries()){
  const server=await createServer({root:resolve(root),cacheDir:resolve('work/perf/cache/'+root.replace(/\W/g,'_')),logLevel:'error',
    server:{host:'127.0.0.1',port:5941+i,hmr:false,watch:null,fs:{strict:false}},
    plugins:[{name:'phone-frame',enforce:'pre',transform(code,id){
      if(id.endsWith('/src/main.js'))return code+'\n;('+install.toString()+')('+Number(FRAMES)+','+Number(process.env.THIN||0)+')'
    }}]})
  await server.listen()
  const browser=await (ENGINE==='webkit'?webkit.launch():chromium.launch({args:['--use-angle=metal','--enable-gpu']}))
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:3,isMobile:true,hasTouch:true})
  page.on('pageerror',e=>errors.push(root+' '+e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(root+' '+m.text())})
  await page.addInitScript(counter)
  sites.push({root,server,browser,page})
}
try{
  for(const place of ['valley','kv9']){
    const list=poses.filter(p=>p[1]===place)
    if(!list.length)continue
    for(const {page,server} of sites){
      await page.goto('about:blank')
      await page.goto(server.resolvedUrls.local[0]+(place==='valley'?'#valley/entrance':'#kv9/review-relief'))
      await page.waitForFunction(()=>document.querySelector('#load')?.classList.contains('off'),null,{timeout:120000})
      await page.evaluate(()=>window.phone.hold())
    }
    for(const pose of list){
      for(const site of sites)site.tiles=await site.page.evaluate(p=>window.phone.pose(p),pose)
      for(let n=0;n<Number(ROUNDS);n++)for(const {root,page,tiles} of sites){
        const [clear,move,still,memory]=await page.evaluate(last=>[window.phone.baseline(),window.phone.moving(),last?window.phone.still():null,window.memory],n<3)
        rows.push({root,round:n,pose:pose[0],best:round(move.best),median:round(move.median),clear:round(clear),calls:move.calls,
          triangles:move.triangles,still:still?round(still.best):null,stillTriangles:still?.triangles,textures:Math.round(memory.textures/1e6),
          peak:Math.round(memory.peak/1e6),buffers:Math.round(memory.buffers/1e6),tiles})
      }
      const line=sites.map(({root})=>root+' '+rows.filter(r=>r.root===root&&r.pose===pose[0]).map(r=>r.best).join(' ')).join('  |  ')
      console.log(pose[0].padEnd(16),line)
    }
  }
  assert.deepEqual(errors,[])
}finally{for(const {browser,server} of sites){await browser.close();await server.close()}}
mkdirSync('work/perf/results',{recursive:true})
writeFileSync('work/perf/results/frame-'+ENGINE+'-'+PROFILE+'-'+Date.now()+'.json',JSON.stringify(rows))
const table=[]
for(const [name] of poses)for(const {root} of sites){
  const set=rows.filter(r=>r.pose===name&&r.root===root)
  const mid=k=>set.map(r=>r[k]).filter(v=>v!=null).sort((a,b)=>a-b)[set.filter(r=>r[k]!=null).length>>1]
  table.push({pose:name,root,'frame ms (best)':Math.min(...set.map(r=>r.best)),'frame ms (median)':mid('best'),draws:mid('calls'),'k triangles':Math.round(mid('triangles')/1e3),
    'still ms/s':Math.min(...set.map(r=>r.still??Infinity)),'still k tris/s':Math.round(mid('stillTriangles')/1e3),'textures MB':mid('textures'),'peak MB':mid('peak'),'buffers MB':mid('buffers')})
}
console.log(ENGINE,PROFILE,width+'x'+height+' at 3x, Mac GPU')
console.table(table)
