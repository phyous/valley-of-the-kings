// Private preview only. Built in with VITE_TELEMETRY=1 and absent otherwise.
// One cumulative record per visit, posted to the page's own origin. It holds
// timings, memory counts and the browser's own description of the device.
const edges=[9,12,15,18,21,25,30,35,42,50,67,100,200]
const fine=[1,2,3,4,5,6,8,10,12,16,24,40,80]
const bin=(ms,e=edges)=>{let i=0;while(i<e.length&&ms>e[i])i++;return i}
const round=(x,n=1)=>+(x||0).toFixed(n)
const blank=()=>({cpu:0,up:0,mb:0,names:[],mip:0,prog:0,sync:0,draws:0,tris:0,passes:[]})

export function telemetry(renderer,state){
  const gl=renderer.getContext(),canvas=renderer.domElement
  const sid=Math.random().toString(36).slice(2,10),opened=performance.now()
  const seconds=()=>Math.round((performance.now()-opened)/1000)
  const live=new Map(),mem={now:0,peak:0,buffers:0},notes={}
  const empty=()=>Array(edges.length+1).fill(0)
  const hist={move:empty(),still:empty(),raf:empty(),cpu:empty(),gpu:empty()}
  const zones={},worst=[],events=[],timeline={}
  let row=blank(),owner=null,recent=[]
  let last=0,drewLast=false,seq=0,posted=0,sample=0,gpuBusy=false

  // Two or three levels of the same formula cover everything Three allocates.
  const width={[gl.R8]:1,[gl.RG8]:2,[gl.DEPTH_COMPONENT16]:2,[gl.RGBA16F]:8}
  const block={0x93B0:16,0x93D0:16,0x93B4:36,0x93D4:36} // ASTC 4x4 and 6x6
  function size(levels,format,w,h){
    let n=0
    for(let i=0;i<levels;i++){
      const a=Math.max(1,w>>i),b=Math.max(1,h>>i),k=Math.sqrt(block[format]||0)
      n+=k?Math.ceil(a/k)*Math.ceil(b/k)*16:a*b*(width[format]||4)
    }
    return n
  }
  function keep(object,bytes,kind='now'){
    const old=live.get(object)
    if(old)mem[old.kind]-=old.bytes
    if(bytes)live.set(object,{bytes,kind});else live.delete(object)
    mem[kind]+=bytes
    mem.peak=Math.max(mem.peak,mem.now)
  }
  const forget=object=>{const old=live.get(object);if(old){mem[old.kind]-=old.bytes;live.delete(object)}}
  function wrap(name,after){
    const old=gl[name]
    if(!old)return
    gl[name]=function(...a){
      const start=performance.now(),result=old.apply(gl,a)
      after(performance.now()-start,a)
      return result
    }
  }
  // Asking the context what is bound would stall it. Remember it instead.
  const bound={}
  for(const name of ['bindTexture','bindBuffer','bindRenderbuffer']){
    const old=gl[name]
    gl[name]=(target,object)=>{bound[target]=object;return old.call(gl,target,object)}
  }
  wrap('texStorage2D',(ms,[,levels,f,w,h])=>{row.up+=ms;keep(bound[gl.TEXTURE_2D],size(Math.floor(levels),f,w,h))})
  wrap('texStorage3D',(ms,[,levels,f,w,h,d])=>{row.up+=ms;keep(bound[gl.TEXTURE_2D_ARRAY],size(levels,f,w,h)*d)})
  wrap('renderbufferStorage',(ms,[,f,w,h])=>keep(bound[gl.RENDERBUFFER],size(1,f,w,h)))
  wrap('bufferData',(ms,[target,data])=>{
    if(target!==gl.ARRAY_BUFFER&&target!==gl.ELEMENT_ARRAY_BUFFER)return
    keep(bound[target],data?.byteLength??data??0,'buffers')
  })
  for(const name of ['deleteTexture','deleteRenderbuffer','deleteBuffer'])wrap(name,(ms,[object])=>forget(object))
  // Three passes a target, level, offset and size first in every form that it
  // uses. Fall back to the picture for the short DOM form.
  wrap('texSubImage2D',(ms,a)=>{
    const picture=a.at(-1)
    row.up+=ms
    row.mb+=(a.length>=9?a[4]*a[5]*4:picture?.width*picture?.height*4||0)/1e6
  })
  for(const name of ['compressedTexSubImage2D','compressedTexSubImage3D'])
    wrap(name,(ms,a)=>{row.up+=ms;row.mb+=(a.find(v=>v?.byteLength)?.byteLength||0)/1e6})
  wrap('generateMipmap',ms=>{row.mip+=ms})
  wrap('linkProgram',()=>{row.prog++})
  for(const name of ['clientWaitSync','getBufferSubData','readPixels'])wrap(name,ms=>{row.sync+=ms})
  const draw=renderer.render
  renderer.render=function(scene,camera){
    const result=draw.call(this,scene,camera)
    const target=this.getRenderTarget(),{calls,triangles}=this.info.render
    row.draws+=calls;row.tris+=triangles
    if(row.passes.length<8)row.passes.push((target?target.width+'x'+target.height:'screen')+' '+calls+'/'+Math.round(triangles/1e3)+'k')
    return result
  }

  const init=renderer.initTexture
  renderer.initTexture=function(map){
    if(row.names.length<6)row.names.push((map.userData.file||map.name||'?')+' '+(map.image?.width||0)+'x'+(map.image?.height||0))
    return init.call(this,map)
  }

  function merge(into,from){
    for(const key of ['cpu','up','mb','mip','prog','sync','draws','tris'])into[key]+=from[key]
    into.names.push(...from.names);into.passes.push(...from.passes)
    into.names.length=Math.min(into.names.length,6);into.passes.length=Math.min(into.passes.length,8)
  }
  // An interval belongs to the frame that opened it, along with whatever
  // ran between the two draws. Skipped callbacks of a paced 120 Hz display
  // therefore count towards the frame that they held on screen.
  function settle(now,next){
    const s=owner,ms=now-s.at
    if(ms>2000||!s.ready||!next.ready)return
    if(!s.moving||!next.moving){hist.still[bin(ms)]++;return}
    hist.move[bin(ms)]++
    hist.cpu[bin(s.cpu,fine)]++
    for(const [table,key] of [[zones,s.id+Math.round(s.z/4)*4],[timeline,Math.floor(seconds()/30)*30]]){
      const z=table[key]??=[0,0,0,0]
      z[0]++;z[1]+=ms;if(ms>20)z[2]++;if(ms>34)z[3]++
    }
    recent.push([Math.round(ms),round(s.cpu),round(s.mb),s.names.length])
    if(recent.length>3)recent.shift()
    if(ms>20&&(worst.length<12||ms>worst.at(-1).ms)){
      const {at,...detail}=s
      for(const key of ['cpu','up','mb','mip','sync','z'])detail[key]=round(detail[key])
      worst.push({...detail,ms:Math.round(ms),tris:Math.round(s.tris/1e3)+'k',secs:seconds(),
        before:recent.slice(0,-1),mem:Math.round(mem.now/1e6)})
      worst.sort((a,b)=>b.ms-a.ms)
      worst.length=Math.min(worst.length,12)
    }
  }
  function begin(now){
    if(last&&!drewLast&&now-last<1000)hist.raf[bin(now-last)]++
    if(owner)merge(owner,row)
    row=blank();row.t=performance.now()
    last=now
  }
  function end(drew){
    row.cpu=performance.now()-row.t
    delete row.t
    if(drew){
      const next={...state(),...row,at:last}
      if(owner)settle(last,next)
      owner=next
      row=blank()
      if(++sample%30===0&&!gpuBusy)latency()
    }else if(owner){merge(owner,row);row=blank()}
    drewLast=drew
    const now=performance.now()
    if(now-posted>15000&&now-opened>8000){posted=now;post(false)}
  }
  // Safari exposes no timer query. A fence bounds GPU completion to about
  // the timer granularity. Take one frame in thirty and never block.
  function latency(){
    gpuBusy=true
    const start=performance.now(),sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    gl.flush()
    const port=new MessageChannel()
    let polls=0
    const later=()=>setTimeout(()=>port.port2.postMessage(0),1)
    port.port1.onmessage=()=>{
      const done=gl.getSyncParameter(sync,gl.SYNC_STATUS)===gl.SIGNALED
      if(!done&&++polls<400&&performance.now()-start<100){later();return}
      gl.deleteSync(sync);port.port1.close();gpuBusy=false
      if(done)hist.gpu[bin(performance.now()-start,fine)]++
    }
    later()
  }
  function device(){
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    return {ua:navigator.userAgent,gpu:info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL),screen:[screen.width,screen.height,devicePixelRatio],
      view:[innerWidth,innerHeight],cores:navigator.hardwareConcurrency,touch:navigator.maxTouchPoints,samples:gl.getParameter(gl.SAMPLES),
      astc:!!gl.getExtension('WEBGL_compressed_texture_astc'),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,standalone:!!navigator.standalone}
  }
  const table=rows=>Object.fromEntries(Object.entries(rows).map(([k,[n,sum,a,b]])=>[k,[n,round(sum/n),a,b]]))
  function record(end){
    const s=state(),w=canvas.width,h=canvas.height
    return {v:1,sid,seq:++seq,end,build:document.querySelector('meta[name=kv9-pack]')?.content.split(',')[0]||'dev',
      secs:seconds(),device:device(),edges,fine,hist,zones:table(zones),timeline:table(timeline),
      worst,events,canvas:[w,h],ratio:round(s.ratio,3),cadence:{hz:s.hz,level:s.level},pos:{id:s.id,z:round(s.z)},
      // Textures, renderbuffers and buffers are counted. The multisampled
      // canvas belongs to the browser, so its figure is an estimate.
      mem:{textures:Math.round(mem.now/1e6),peak:Math.round(mem.peak/1e6),buffers:Math.round(mem.buffers/1e6),
        count:live.size,canvas:Math.round(w*h*(4*4+4*4+3*4)/1e6)},
      ...notes}
  }
  const address=()=>new URL('beacon',document.baseURI)
  function post(end){
    const body=new Blob([JSON.stringify(record(end))],{type:'application/json'})
    if(end)navigator.sendBeacon?.(address(),body)
    else fetch(address(),{method:'POST',body,keepalive:true}).catch(()=>{})
  }
  function event(type,detail){
    if(events.length<40)events.push({type,secs:seconds(),z:round(state().z),...detail})
  }
  // iOS gives no event when it kills a page. Leave a breadcrumb while the
  // tour is visible, and report an uncollected one on the next visit.
  const crumb='kings-live'
  try{
    const old=JSON.parse(localStorage.getItem(crumb)||'null')
    if(old&&Date.now()-old.t<864e5){
      const {t,...detail}=old
      events.push({type:'died',ago:Math.round((Date.now()-t)/1000),...detail})
    }
  }catch{}
  function mark(){
    if(document.hidden)return
    const s=state()
    try{
      localStorage.setItem(crumb,JSON.stringify({t:Date.now(),id:s.id,z:round(s.z),loading:!s.ready,secs:seconds(),
        mb:Math.round(mem.now/1e6),peak:Math.round(mem.peak/1e6),buffers:Math.round(mem.buffers/1e6),lost:events.some(e=>e.type==='context-lost')}))
    }catch{}
  }
  setInterval(mark,2000)
  const leave=()=>{try{localStorage.removeItem(crumb)}catch{};post(true)}
  document.addEventListener('visibilitychange',()=>{
    owner=null;last=0
    if(document.hidden)leave();else mark()
  })
  addEventListener('pagehide',()=>{if(!document.hidden)leave()})
  addEventListener('resize',()=>event('resize',{view:[innerWidth,innerHeight]}))
  canvas.addEventListener('webglcontextlost',()=>{event('context-lost',{mb:Math.round(mem.now/1e6)});mark();post(false)})
  canvas.addEventListener('webglcontextrestored',()=>event('context-restored'))
  addEventListener('error',e=>event('error',{text:String(e.message).slice(0,160)}))
  addEventListener('unhandledrejection',e=>event('error',{text:String(e.reason?.message||e.reason).slice(0,160)}))
  mark()
  return {begin,end,post,event,note(key,value){notes[key]=value}}
}
