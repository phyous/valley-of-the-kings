// Run sequentially on an idle machine from the candidate worktree:
// APP=../valley-of-the-kings-vnext LABEL=before node tests/duo-perf.mjs
// LABEL=after node tests/duo-perf.mjs
// CULL=1 PROFILES=open node tests/duo-perf.mjs checks culling in isolation.
// Duo display sizes from https://www.apple.com/iphone-duo/specs/.
// Mac WebKit with coarse pointer, DPR 3 and full-display viewports. This
// measures submitted work and host cadence, not phone GPU time or overdraw.
import {createServer} from 'vite'
import {webkit,chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {cpus} from 'node:os'
import assert from 'node:assert/strict'

function install(deep){
  const gl=renderer.getContext(),rows=[]
  const render=renderer.render
  let active=false,current,passes=[],uploads=[],step=0,stop
  // Optional geometry attribution is deliberately separate from timed runs.
  let batch
  if(deep){
    const direct=renderer.renderBufferDirect
    renderer.renderBufferDirect=function(cam,scene,geometry,material,mesh,group){
      const before=this.info.render.triangles
      const result=direct.call(this,cam,scene,geometry,material,mesh,group)
      const triangles=this.info.render.triangles-before
      if(batch&&triangles>=10000){
        const sphere=geometry.boundingSphere
        batch.push({id:geometry.id,name:mesh.name||material.name||Object.keys(material.defines||{}).join(','),
          triangles,center:sphere?.center.toArray().map(Math.round),radius:Math.round(sphere?.radius||0)})
      }
      return result
    }
  }
  renderer.render=function(scene,...args){
    if(!active)return render.call(this,scene,...args)
    const t=this.getRenderTarget()
    const kind=!t?'screen':t.width===92&&t.height===66?'feedback':
      t.texture.format===T.RedFormat?(t.depthTexture?'contactDepth':'contactShade'):'portal'
    const pixels=t?t.width*t.height:canvas.width*canvas.height
    const start=performance.now()
    if(deep)batch=[]
    const result=render.call(this,scene,...args)
    const {calls,triangles}=this.info.render
    passes.push({kind,calls,triangles,pixels,ms:performance.now()-start,batch})
    batch=null
    return result
  }
  for(const key of ['texSubImage2D','texImage2D','generateMipmap']){
    const fn=gl[key]
    gl[key]=function(...args){
      if(!active)return fn.apply(this,args)
      const start=performance.now()
      const result=fn.apply(this,args)
      const photo=args.at(-1)
      uploads.push({key,ms:performance.now()-start,pixels:photo?.width*photo?.height||photo?.byteLength/4||0})
      return result
    }
  }
  const original=animate
  animate=function(t){
    if(!active)return original(t)
    const start=performance.now()
    if(current){
      rows.push({...current,raf:t-current.t,wall:start-current.start,passes,uploads})
      passes=[];uploads=[]
    }
    if(step>=600){
      active=false
      stop({rows,enhanced,touch,air})
      return original(t)
    }
    current={start,t}
    original(t)
    Object.assign(current,{submit:performance.now()-start,z:camera.position.z,yaw,pitch,width:canvas.width,
      height:canvas.height,tiles:canvas.dataset.tiles,textures:renderer.info.memory.textures})
  }
  window.duo={
    // Compare culling with the exact same scene, program and textures.
    // Run separately so that framebuffer readback never affects timings.
    verify(){
      const results=[],view=camera.clone(),origin=room.door.yaw
      const {width,height}=canvas
      const ctx=new OffscreenCanvas(width,height).getContext('2d',{willReadFrequently:true})
      const scene=room.scene,cull=scene.onBeforeRender
      function draw(){
        renderer.render(scene,view)
        ctx.drawImage(canvas,0,0)
        return ctx.getImageData(0,0,width,height).data
      }
      for(const ancient of [false,true]){
        room.era(ancient)
        for(const [depth,pan,tilt] of [[17,0,-.065],[12,0,-.14],[5,0,-.15],[2,0,-.09],[10,.18,.1],[7,.6,.2],[10,1.6,.22],[14,3,.13]]){
          const {x,z}=room.door.outside(0,depth)
          view.position.fromArray(room.move(x,z,x,z))
          view.rotation.set(tilt,origin+pan,0,'YXZ')
          view.updateMatrixWorld()
          const pixels=draw(),after=renderer.info.render.triangles
          // Orthographic shadow cameras restore the full geometry.
          cull(null,null,{isOrthographicCamera:true})
          scene.onBeforeRender=()=>{}
          const full=draw(),before=renderer.info.render.triangles
          scene.onBeforeRender=cull
          let changes=0,nonblank=false
          for(let i=0;i<full.length;i++){
            if(full[i]!==pixels[i])changes++
            if(i%4!==3&&pixels[i])nonblank=true
          }
          results.push({ancient,depth,pan,after,before,changes,nonblank})
        }
      }
      return results
    },
    run(){return new Promise(done=>{active=true;stop=done})},
    move(){
      if(!active||!current)return false
      if(id==='valley'){
        current.phase=room.door.local(camera.position).z<3?'gate':'approach'
        return false
      }
      if(id!=='kv9')throw Error('Unexpected room '+id)
      // Fixed positions avoid letting FPS determine the corridor sampled.
      // Walk 20 m in 600 rendered steps. Turn across both sides, then look
      // overhead and reverse toward the portal before proceeding down B.
      const keys=[[0,0,-5],[45,-86,7],[98,84,12],[145,92,70],[210,175,2],
        [270,6,-3],[330,-75,10],[402,85,15],[486,-2,72],[555,-20,2],[600,0,-10]]
      const i=++step,k=keys.findIndex(a=>a[0]>=i)
      const [a,b,c]=keys[k-1],[d,e,f]=keys[k]
      const t=T.MathUtils.smoothstep(i,a,d)
      yaw=degToRad(b+t*(e-b));pitch=degToRad(c+t*(f-c))
      const at=room.move(0,46.1-i/30)
      camera.position.fromArray(at)
      floorY=at[1];velocity.set(0,-2)
      current.phase=i<=145?'panels':i<=270?'reverse':'walk'
      return true
    }
  }
}
function summarize(rows){
  const stats={}
  for(const phase of ['all',...new Set(rows.map(r=>r.phase).filter(Boolean))]){
    const f=rows.filter(r=>phase==='all'||r.phase===phase)
    const avg=fn=>Math.round(f.reduce((s,r)=>s+fn(r),0)/f.length*100)/100
    const pct=(fn,p=.95)=>Math.round(f.map(fn).sort((a,b)=>a-b)[Math.floor((f.length-1)*p)]*100)/100
    const passes=f.flatMap(r=>r.passes)
    const work={}
    for(const name of ['all',...new Set(passes.map(p=>p.kind))]){
      const s=passes.filter(p=>name==='all'||p.kind===name)
      const mean=k=>Math.round(s.reduce((n,a)=>n+a[k],0)/f.length)
      work[name]={count:s.length,calls:mean('calls'),triangles:mean('triangles'),pixels:mean('pixels')}
    }
    const uploads=r=>r.uploads.reduce((a,u)=>a+u.ms,0)
    stats[phase]={frames:f.length,fps:+(1000/avg(r=>r.raf)).toFixed(1),wall95:pct(r=>r.wall),
      wallMax:pct(r=>r.wall,1),submit95:pct(r=>r.submit),uploadFrames:f.filter(r=>r.uploads.length).length,
      uploadMax:pct(uploads,1),work}
    console.log(phase,JSON.stringify(stats[phase]))
  }
  return stats
}
const {APP='.',LABEL='after',ENGINE='webkit',PROFILES='open,cover'}=process.env
const out=resolve('work/duo/perf')
mkdirSync(out,{recursive:true})
const root=resolve(APP)
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:5798,hmr:false,watch:null},
  plugins:[{name:'duo-observer',enforce:'pre',transform(code,id){
    if(!id.endsWith('/src/main.js'))return
    const marker='if(panel.hidden&&!time.open)walk(dt)'
    assert(code.includes(marker))
    return code.replace(marker,'if(panel.hidden&&!time.open&&!window.duo.move())walk(dt)')+'\n;('+install.toString()+')('+!!process.env.MESH+');'
  }}]})
await server.listen()
try{
  for(const profile of PROFILES.split(',')){
    const [width,height]={open:[890,626],cover:[678,466],portrait:[466,678]}[profile]
    const browser=await (ENGINE==='webkit'?webkit:chromium).launch()
    try{
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:3,hasTouch:true,isMobile:true})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.goto(server.resolvedUrls.local[0]+'#valley/entrance')
      await page.waitForSelector('#load',{state:'hidden',timeout:60000})
      if(process.env.CULL){
        const frames=await page.evaluate(()=>window.duo.verify())
        console.table(frames)
        assert(frames.every(r=>r.nonblank&&!r.changes&&r.after<=r.before))
        assert(frames.some(r=>r.after<r.before*.6))
        assert.deepEqual(errors,[])
        continue
      }
      await page.evaluate(()=>{window.results=window.duo.run()})
      await page.tap('#explain')
      await page.waitForURL(/#kv9$/,{timeout:45000})
      const data=await page.evaluate(()=>Promise.race([window.results,new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),45000))]))
      console.log(profile,ENGINE)
      const stats=summarize(data.rows)
      writeFileSync(out+'/'+LABEL+'-'+ENGINE+'-'+profile+'.json',JSON.stringify({root,profile,width,height,version:browser.version(),cpu:cpus()[0].model,stats,errors,...data}))
      assert.deepEqual(errors,[])
      assert(data.enhanced&&data.touch&&data.air)
      assert.equal(stats.walk.frames,330)
      assert(stats.panels.work.screen.pixels>0)
    }finally{await browser.close()}
  }
}finally{await server.close()}
