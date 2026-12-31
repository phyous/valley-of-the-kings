// The owner's own route in real time: down the stairs, through the gate and
// on to Corridor D, then back out into the valley. Records frame intervals,
// bytes uploaded and GPU memory for one or more source trees:
//   ROOTS=work/perf/base,. node tests/phone-walk.mjs
// Emulates the Duo on this Mac's GPU, so read intervals as a comparison only.
import {createServer} from 'vite'
import {chromium,webkit} from 'playwright'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {ROOTS='.',ENGINE='webkit',PROFILE='open',DEEP='19'}=process.env
const sizes={open:[890,626],cover:[678,466]}
function counter(){
  const real=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...a){
    const gl=real.call(this,type,...a)
    if(type!=='webgl2'||!gl||gl.counted)return gl
    gl.counted=true
    const live=new Map(),m=window.memory={now:0,peak:0,sent:0,most:0,frame:0}
    const width={[gl.R8]:1,[gl.RG8]:2,[gl.DEPTH_COMPONENT16]:2}
    const keep=(o,bytes)=>{m.now+=bytes-(live.get(o)||0);live.set(o,bytes);m.peak=Math.max(m.peak,m.now)}
    const wrap=(name,fn)=>{const old=gl[name];gl[name]=function(...a){const r=old.apply(gl,a);fn(a);return r}}
    wrap('texStorage2D',([,levels,f,w,h])=>{let n=0;for(let i=0;i<Math.floor(levels);i++)n+=Math.max(1,w>>i)*Math.max(1,h>>i);keep(gl.getParameter(gl.TEXTURE_BINDING_2D),n*(width[f]||4))})
    wrap('renderbufferStorage',([,f,w,h])=>keep(gl.getParameter(gl.RENDERBUFFER_BINDING),w*h*4))
    wrap('texSubImage2D',a=>{const bytes=a.length>=9?a[4]*a[5]*4:a.at(-1).width*a.at(-1).height*4;m.sent+=bytes;m.frame+=bytes})
    for(const name of ['deleteTexture','deleteRenderbuffer'])wrap(name,([o])=>{m.now-=live.get(o)||0;live.delete(o)})
    window.probeError=()=>gl.getError()
    return gl
  }
}
function install(deep){
  const wait=()=>new Promise(requestAnimationFrame)
  window.journey=async()=>{
    const legs={},m=window.memory
    async function leg(name,done){
      const gaps=[],start=m.sent,t=performance.now()
      let last=await wait()
      m.peak=m.now;m.most=m.frame=0
      while(!done()){
        if(performance.now()-t>60000)throw Error(name+' timed out at '+id+' '+camera.position.z)
        const now=await wait()
        gaps.push(now-last);last=now
        m.most=Math.max(m.most,m.frame);m.frame=0
      }
      gaps.sort((a,b)=>a-b)
      const q=p=>+gaps[Math.floor((gaps.length-1)*p)].toFixed(1)
      legs[name]={frames:gaps.length,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),late:gaps.filter(g=>g>20.5).length,
        'MB sent':Math.round((m.sent-start)/1e6),'most in a frame':+(m.most/1e6).toFixed(1),'peak MB':Math.round(m.peak/1e6)}
    }
    document.querySelector('#explain').click()
    await leg('stairs',()=>id==='kv9'&&!loading)
    held.set('KeyW','w')
    await leg('corridor B',()=>camera.position.z<30.7)
    await leg('corridor C',()=>camera.position.z<deep)
    held.clear();yaw=Math.PI;await wait();held.set('KeyW','w')
    await leg('back to C gate',()=>camera.position.z>30.7)
    await leg('back to B',()=>camera.position.z>38)
    await leg('exit',()=>id==='valley'&&!loading&&room.door.local(camera.position).z>3)
    held.clear()
    return {legs,error:window.probeError(),width:canvas.width}
  }
}
const [width,height]=sizes[PROFILE]
for(const root of ROOTS.split(',')){
  const server=await createServer({root:resolve(root),cacheDir:resolve('work/perf/cache/walk'+root.replace(/\W/g,'_')),logLevel:'error',
    server:{host:'127.0.0.1',port:5932,hmr:false,watch:null,fs:{strict:false}},
    plugins:[{name:'phone-walk',enforce:'pre',transform(code,id){
      if(id.endsWith('/src/main.js'))return code+'\n;('+install.toString()+')('+Number(DEEP)+')'
    }}]})
  await server.listen()
  const browser=await (ENGINE==='webkit'?webkit.launch():chromium.launch({args:['--use-angle=metal','--enable-gpu']}))
  try{
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:3,isMobile:true,hasTouch:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||/Keeping the base|Using the preview/.test(m.text()))errors.push(m.text())})
    await page.addInitScript(counter)
    await page.goto(server.resolvedUrls.local[0]+'#valley/entrance')
    await page.waitForFunction(()=>document.querySelector('#load')?.classList.contains('off'),null,{timeout:120000})
    await page.waitForTimeout(1500)
    const loaded=await page.evaluate(()=>Math.round(window.memory.now/1e6))
    const {legs,error,width:w}=await page.evaluate(()=>window.journey())
    console.log(root,ENGINE,PROFILE,'canvas',w,'textures when loaded',loaded,'MB')
    console.table(legs)
    assert.equal(error,0)
    assert.deepEqual(errors,[])
  }finally{await browser.close();await server.close()}
}
