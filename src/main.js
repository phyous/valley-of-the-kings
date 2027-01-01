import { views as reviewViews } from './review-views.js'
import { address } from './address.js'
import { translator } from './translation.js'
import { scanRoom } from './scan-room.js'
import { timeline } from './time.js'
import * as T from 'three'
import { icon, icons } from './icons.js'
import { stops, atlas, help, reading, stories } from './guide.js'
import { soundscape } from './sound.js'
import { objectView } from './object-view.js'
import { threshold, outward } from './threshold.js'
import { detailLayer } from './detail.js'
import { mountDownload } from './download.js'
import { bowls } from './bowls.js'
import { dust } from './particles.js'
import { contactLight } from './contact.js'
import { stillFrame } from './still.js'
import { collect, contextLost } from './readback.js'
import { display, governor } from './cadence.js'
import { setProgress, finishLoading, resetLoading, failLoading } from './loading.js'
import { drain, forgetHandles, restorePhotographs } from './photographs.js'
import { telemetry } from './telemetry.js'
import { bench } from './bench.js'
import {sky,night,reveal} from './night.js'
import {coach} from './coach.js'

const $=s=>document.querySelector(s)
const body=document.body, canvas=$('#world'), modal=$('#modal'), panel=$('#reading'), veil=$('#load')
const {clamp,degToRad,radToDeg}=T.MathUtils
const camera=new T.PerspectiveCamera(65,1,.035,2400)
const landingCamera=new T.PerspectiveCamera()
camera.rotation.order='YXZ'
const renderer=initRenderer()
const sound=soundscape()
const showObject=objectView($('#photo'))
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const touch=matchMedia('(pointer:coarse)').matches
const compact=touch||navigator.deviceMemory<=4
const picture=stillFrame(renderer)
const seen=new Set()
const lightNames=['Warm','Daylight','Torch']
let enhanced=true,air=!reduced,music=true,lightMode=lightNames.indexOf('Warm'),showPins=true
try{
  for(const key of JSON.parse(localStorage.getItem('kings-stories')||'[]'))seen.add(key)
  showPins=localStorage.getItem('kings-pins')!=='off'
  enhanced=localStorage.getItem('kings-enhance')!=='off'
  air=!reduced&&localStorage.getItem('kings-air')!=='off'
  music=localStorage.getItem('kings-sound')!=='off'
}catch{}
function store(key,value){
  try{localStorage.setItem('kings-'+key,value)}catch{}
}
const held=new Map(), pointers=new Map()
const stick=new T.Vector2(), velocity=new T.Vector2()
const vec=new T.Vector3(), screen=new T.Vector3()
const baseFov=()=>innerHeight>innerWidth*1.2?82:65
const isOutside=()=>id==='valley'
const zoomLimit=()=>isOutside()?4:8
const locked=()=>loading || time.open || !modal.hidden || !panel.hidden
const home='valley'
const loaders={
  kv9:()=>import('./kv9.js'),kv62:()=>import('./kv62.js'),kv17:()=>import('./kv17.js'),
  valley:()=>import('./valley.js')
}
let id='',room,loading=true,markers=[],selected=0,readIndex=0,returnView=null, previousFocus
let yaw=0,pitch=0,zoom=1,floorY=0,travel=0,walking=0,spin=0
let motionRatio=1,restRatio=1,inspected=false,pixelRatio=1,lastFrame=0,totalTime=0,slowCount=0,fastCount=0,changed=0,noticeTimeout
let activeTouch, dragDistance=0, focusOverride=-1, interest=-1
let guided=false,inView=false
// The first view by night is turned towards the goddess. Whoever then simply
// walks on still arrives at the gate.
let approach=false
// Two fingers, or a drag that began on a control. No tap comes out of it.
let gesture=false
let hidden=false, recovering=false, lookChanged=true, viewKey='', cameraStationary=0
// Head bob continues after a key or joystick is released. Preserve exact
// stillness for contact shadows, but stream from the intended view.
let focusTime=0,focusKey='',focusX=0,focusZ=0,checkLanding=false,lastProbe=-Infinity
let jump=null
// One resolution at rest and in motion. A phone keeps it all over the
// valley, so stepping out of the tomb never softens the picture.
const fixedView=()=>id==='kv9'||isOutside()&&(compact||room?.entrance)
const rate=display(),pace=governor()
// The private preview reports how it runs on the visitor's own phone. The
// flag is a build constant, so the public bundle contains none of this.
const meter=import.meta.env.VITE_TELEMETRY?telemetry(renderer,()=>({id,z:camera.position.z,x:+camera.position.x.toFixed(1),
  yaw:+yaw.toFixed(2),pitch:+pitch.toFixed(2),zoom:+zoom.toFixed(2),ratio:pixelRatio,ready:!loading&&!hidden,
  moving:cameraStationary===0,level:pace.level,hz:Math.round(1000/rate.interval),tiles:canvas.dataset.tiles,pages:canvas.dataset.residency})):null

const english=translator(camera,reframe=>{
  lookChanged=true
  if(reframe)project()
},(from,to,magnification)=>{
  if(from&&!panel.hidden)closeReading()
  face(from||camera.position.toArray(),to.toArray(),magnification??Math.max(zoom,1.65))
})

function currentSurface(){
  const direction=camera.getWorldDirection(new T.Vector3())
  const wall=Math.abs(direction.x)>Math.abs(direction.z)?
    direction.x>0?'East':'West':direction.z>0?'South':'North'
  return {id,z:camera.position.z,point:panel.hidden?null:room.points[readIndex],wall,source:room.detail?.source(camera)}
}
const survey=scanRoom(currentSurface,clearInput,()=>{
  lookChanged=true
  lastFrame=0
})
const time=timeline(currentSurface,ancient=>{
  if(!room)return
  room.contact?.invalidate()
  room.era?.(ancient)
  if(!panel.hidden)adaptStory(ancient)
  room.bowls?.era(ancient)
  room.lightingReady=room.illuminate?.era(ancient)
  room.detail?.era(ancient)
  room.door?.era(ancient)
  room.outside?.era(ancient)
  room.scene.userData.refresh=true
  canvas.dataset.era=ancient?'ancient':'today'
  inspected=false
  lookChanged=true
})
$('#compare').addEventListener('click',clearInput)
const teach=coach(reduced)
let walked=0
function initRenderer(){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
  if(!gl){
    failLoading(true)
    throw new Error('WebGL 2 is unavailable')
  }
  const r=new T.WebGLRenderer({canvas,context:gl,antialias:true})
  r.autoClear=true
  return r
}
function resetResolution(){
  const budget=compact?1900000:4150000
  restRatio=Math.max(.83,Math.min(Math.max(devicePixelRatio,1.36),3,Math.sqrt((compact?3500000:8300000)/(innerWidth*innerHeight))))
  if(fixedView())restRatio*=pace.scale
  const max=Math.min(devicePixelRatio,2.25,Math.sqrt(budget/(innerWidth*innerHeight)))
  motionRatio=pixelRatio=fixedView()?restRatio:clamp(max,.7,2.25)
  changeResolution()
}
function changeResolution(){
  // setPixelRatio calls setSize itself. A second resize discards the
  // drawing buffer again, even when its dimensions have not changed.
  if(renderer.getPixelRatio()!==pixelRatio||canvas.width!==Math.floor(innerWidth*pixelRatio)||canvas.height!==Math.floor(innerHeight*pixelRatio))
    renderer.setDrawingBufferSize(innerWidth,innerHeight,pixelRatio)
  slowCount=fastCount=0
  changed=performance.now()
  lookChanged=true
}
function adaptiveResolution(dt){
  if(performance.now()-changed<1800||dt>.16||dt<.005)return
  if(dt>1/39){slowCount++;fastCount=0}
  else if(dt<1/56){slowCount=Math.max(slowCount-2,0);fastCount++}
  if(slowCount>31 && pixelRatio>.93){
    pixelRatio=Math.max(.9,pixelRatio*.85);changeResolution()
  }
  if(fastCount>180){
    const limit=Math.min(devicePixelRatio,2.25,Math.sqrt((touch?1900000:4150000)/(innerWidth*innerHeight)))
    if(pixelRatio<limit-.05){pixelRatio=Math.min(limit,pixelRatio*1.12);changeResolution()}
  }
}
// `clean` marks an interval with no upload or resize to blame for a miss.
function govern(now,delta,clean){
  if(!clean||!fixedView()||cameraStationary)return
  const change=pace.frame(now,delta*1000,rate.interval)
  if(!change)return
  resetResolution()
  meter?.event('governor',{change,level:pace.level,ratio:+pixelRatio.toFixed(2)})
}
function fitIntro(aside){
  if(aside.classList.contains('expanded'))return
  const lead=aside.querySelector('.story')
  if(!lead)return
  lead.classList.remove('clamped')
  const over=aside.scrollHeight-aside.clientHeight
  if(over>1){
    const height=parseFloat(getComputedStyle(lead).lineHeight)
    const lines=Math.max(1,Math.floor((lead.offsetHeight-over)/height))
    lead.style.setProperty('--lines',lines)
    lead.classList.add('clamped')
  }
}
function project(){
  const w=innerWidth,h=innerHeight
  inspected=false
  room?.contact?.invalidate()
  body.classList.toggle('micro',zoom>=3.15&&!isOutside())
  body.classList.toggle('magnified',zoom>=1.85&&!isOutside())
  const lens=$('#reframe')
  lens.textContent=zoom.toFixed(1)+'×'
  lens.setAttribute('aria-label','Reset view, current zoom '+lens.textContent)
  camera.clearViewOffset()
  camera.aspect=w/h
  camera.fov=baseFov()/zoom
  if(!panel.hidden&&!english.active){
    const aside=$('#reading aside')
    const rect=aside.getBoundingClientRect()
    // Preserve the target in the unobscured part of the view.
    if(rect.width>w*.72) camera.setViewOffset(w,h,0,(h-rect.top)*.5,w,h)
    else camera.setViewOffset(w,h,(w-rect.left)*.49,0,w,h)
  }
  camera.updateProjectionMatrix()
  if(!panel.hidden)aimLight()
  lookChanged=true
}
function resize(){
  if(!panel.hidden)fitIntro(panel.querySelector('aside'))
  resetResolution()
  project()
}
window.addEventListener('resize',resize)
document.fonts.addEventListener('loadingdone',()=>{if(!panel.hidden)fitIntro(panel.querySelector('aside'))})
new ResizeObserver(()=>{if(!panel.hidden)project()}).observe($('#reading aside'))
function say(text){
  const notice=$('#notice')
  notice.textContent=text
  notice.hidden=false
  clearTimeout(noticeTimeout)
  noticeTimeout=setTimeout(()=>{notice.hidden=true},2800)
}
function clearInput(){
  guided=false
  held.clear();pointers.clear();activeTouch=undefined
  velocity.set(0,0);joystick(0,0);walking=spin=0
}
function dispose(old){
  if(!old)return
  old.illuminate?.dispose()
  old.contact?.dispose()
  old.detail?.dispose()
  const resources=new Set()
  old.scene.traverse(obj=>{
    if(obj.isInstancedMesh)resources.add(obj)
    if(obj.geometry)resources.add(obj.geometry)
    if(!obj.material)return
    for(const mat of [obj.material].flat()){
      resources.add(mat)
      for(const val of Object.values(mat))if(val?.isTexture)resources.add(val)
      for(const u of Object.values(mat.uniforms||{}))if(u.value?.isTexture)resources.add(u.value)
    }
  })
  for(const r of resources)r.dispose()
  old.dispose?.()
}
function setView(at,angle,tilt,mag=1){
  // A distant story can cross half the tomb in one event. Keep the last
  // completed frame while preparing that cut. A drag, a pinch or a step
  // always wins.
  jump=!loading&&id==='kv9'&&Math.abs(at[2]-camera.position.z)>1.5?
    {start:performance.now(),probe:canvas.dataset.probe,angle,tilt,z:at[2],mag}:null
  camera.position.fromArray(at)
  floorY=at[1];yaw=angle;pitch=tilt;zoom=mag
  camera.rotation.set(pitch,yaw,0,'YXZ')
  velocity.set(0,0)
  project()
}
function face(from,at,mag){
  const d=vec.fromArray(at).sub(new T.Vector3(...from)).normalize()
  setView(from,Math.atan2(-d.x,-d.z),Math.asin(d.y),mag)
}
function resetView(){
  guided=false
  if(room.entrance){
    const p=room.points.find(p=>p.key==='kv9')
    let angle=Math.atan2(p.view[0]-p.focus[0],p.view[2]-p.focus[2])
    if(night){
      // Keep the goddess's face in the picture, left of the gate, on a phone
      // held upright too.
      const half=Math.atan(Math.tan(degToRad(innerHeight>innerWidth*1.2?41:32.5))*innerWidth/innerHeight)
      angle+=clamp(.72-half,.05,Math.max(.05,half-.09))
    }
    approach=night
    setView(p.view,angle,night?.195:-.064)
  }else{approach=false;setView(room.spawn,room.yaw,room.pitch)}
  focusOverride=room.points.findIndex(p=>p.preferred);selected=0
  updateScene()
  if(!loading){
    camera.updateMatrixWorld()
    placeMarkers()
  }
}
// The title greets an arrival and then leaves the view alone. Inside a tomb
// the small line with the name of the room and its stories stays.
let titleTimer
function introduce(){
  clearTimeout(titleTimer)
  body.classList.remove('settled')
  titleTimer=setTimeout(()=>body.classList.add('settled'),4500)
}
function updateScene(){
  const stop=stops[id]
  introduce()
  body.classList.toggle('exterior',isOutside())
  body.classList.toggle('hide-pins',!showPins)
  $('#period').innerHTML=stop.code+'<b class="diamond"></b>'+stop.time
  $('#place').textContent=stop.title
  $('#area').textContent=room.area
  $('#stories').hidden=isOutside()
  $('#stories').innerHTML=icon('book')+'Stories'
  $('#explain').removeAttribute('aria-label')
  // Outside, the open gate and its label are invitation enough.
  $('#explain').hidden=isOutside()
  $('#explain').innerHTML=icon('eye')+' Explain<kbd>E</kbd>'
  $('#hints').style.opacity=1
}
function openLink(name){
  if(!name||isOutside())return
  // The private comparison includes only curated, walkable positions.
  // Derive height from the live path so a review link never bypasses it.
  if(id==='kv9'&&name.startsWith('review-')){
    const pose=reviewViews.find(([key])=>'review-'+key===name)
    if(pose){
      const [,z,angle,tilt,mag,x]=pose
      setView(room.move(x,z),angle,tilt,mag)
      room.prioritize?.(()=>[room.detail.source(camera)])
      return
    }
  }
  const i=room.points.findIndex(p=>address(p)===name)
  if(i>=0)openReading(i)
}
// WebKit can rate-limit History calls during very fast paging. Defer the
// address update in that case, without interrupting the painting or text.
let linkTimer
function setLink(hash,push=false){
  clearTimeout(linkTimer)
  if(location.hash===hash)return
  try{
    if(push)history.pushState(null,'',hash)
    else history.replaceState(null,'',hash)
  }catch(error){
    if(error.name!=='SecurityError')throw error
    linkTimer=setTimeout(()=>setLink(hash,push),1200)
  }
}
function followLink(){
  clearTimeout(linkTimer)
  const [key,name]=location.hash.slice(1).split('/')
  return visit(Object.hasOwn(loaders,key)?key:home,true,key?name:'entrance')
}
function setupTomb(target,key,lights){
  target.illuminate=lights.readingLight(target.scene,key)
  // The doorway renders the interior before the lighting button is shown.
  target.illuminate.setMode(lightMode)
  target.detail=detailLayer(target,key,renderer,compact)
  target.detail.enable(enhanced)
  // A room whose photographs hold their own contact shadows returns
  // contact:false. Nothing of the pass is then created, drawn or sampled.
  // With contact:'ancient' it exists, and runs only in that era.
  target.contactEra=target.contact
  target.contact=target.contact===false?null:contactLight(renderer,target.scene,target.illuminate,compact,false)
  target.dust=dust(target,key)
  target.bowls=bowls(target,key)
}
async function visit(key,fromHistory=false,name){
  if(!Object.hasOwn(loaders,key))return
  const first=!room
  time.dismiss()
  if(!panel.hidden)closeReading(!fromHistory)
  if(!modal.hidden)hideModal()
  const entrance=key==='valley'&&name==='entrance'
  if(id===key&&room){
    room.entrance=entrance
    if(!fromHistory)setLink('#'+key+(entrance?'/entrance':''),true)
    time.sync();resetView();openLink(name);survey.follow();return
  }
  const crossing=key==='kv9'&&name==='walk'&&room?.door
  const entering=!!crossing
  const leaving=key==='valley'&&name==='exit'&&id==='kv9'
  const lateral=camera.position.x
  const local=crossing?.local?.(camera.position)
  const angle=entering?yaw-crossing.yaw:yaw
  const tilt=pitch
  const motion=(entering||leaving)?velocity.clone():null
  loading=true
  guided=false
  if(!entering&&!leaving){
    if(!first)resetLoading()
    veil.classList.remove('off')
    clearInput()
  }
  try{
    const nearby=key==='kv9'&&room?.door?await room.door.take():leaving?await room.outside.take():null
    // Count startup work, including both sides of the gate. Downloads
    // overlap, so accumulate their contributions independently.
    let target=nearby,lights,base=0,interior=0
    const report=()=>setProgress(6+(entrance?44*base+36*interior:54*base))
    if(!nearby){
      const [mod,lightModule]=await Promise.all([loaders[key](),key==='valley'?null:import('./reading-light.js')])
      lights=lightModule
      if(first)setProgress(6)
      const progress=first?n=>{base=n;report()}:undefined
      target=key==='valley'?await mod.createValley(renderer,progress):await mod.createRoom({renderer,progress})
    }
    const old=room
    // Crossing the real gate transfers the adjacent scene to the reverse
    // view. A map jump still releases everything from the previous stop.
    if(entering)old.door.detach()
    else if(leaving)old.outside.detach()
    else dispose(old)
    id=key;room=target;room.entrance=entrance
    camera.far=isOutside()?2450:92
    travel=0
    canvas.dataset.detail=''
    if(isOutside()){
      room.door=threshold(room,renderer,loaders.kv9,dispose,setupTomb,leaving?old:null)
      room.contact??=contactLight(renderer,room.scene,room.contactInputs,compact,true)
      room.dust??=dust(room,id)
    }else if(!room.illuminate)setupTomb(room,id,lights)
    else room.detail.enable(enhanced)
    if(id==='kv9')room.outside=outward(room,renderer,loaders.valley,dispose,entering?old:null)
    $('#compare').before($('#lightMode'))
    $('#lightMode').hidden=isOutside()
    if(!isOutside())setLight(lightMode)
    english.attach(room,id)
    time.sync()
    resetResolution()
    if(!entering&&!leaving){
      resetView()
    }else{
      const a=entering?-crossing.yaw:room.door.yaw
      if(entering)setView(room.move(local.x,46.1),angle,tilt,zoom)
      else{
        const {x,z}=room.door.outside(lateral,.84)
        setView(room.move(x,z,x,z),angle+a,tilt,zoom)
      }
      velocity.set(motion.x*Math.cos(a)+motion.y*Math.sin(a),
        motion.y*Math.cos(a)-motion.x*Math.sin(a))
      focusOverride=-1
      selected=0
      updateScene()
      if(entering)$('#area').textContent=room.where(0,46.1)
    }
    makeMarkers()
    sound.change(isOutside())
    document.title=stops[id].title+(isOutside()?' · Luxor, Egypt':' · Valley of the Kings')
    if(!fromHistory)setLink('#'+id+(entrance?'/entrance':''),true)
    if(fromHistory && !location.hash && id!==home) setLink('#'+id)
    // Select the story's own photograph before other workers claim it.
    canvas.focus({preventScroll:true})
    openLink(name)
    // Finish every program behind the loader. A timeout here used
    // to move the most expensive first draw onto the moving camera.
    if(entrance){
      const opening=room.door.prepare(first?n=>{interior=n;report()}:undefined)
      const [hall]=await Promise.all([opening,room.ready])
      if(first)setProgress(87)
      // Some drivers create the final pipeline only at first draw. Submit
      // that draw to the real framebuffer before the exterior paints over it.
      if(hall){
        const view=new T.PerspectiveCamera(65,camera.aspect,.035,92)
        view.position.set(0,3.37,46.1)
        hall.dust(0,1,1,air)
        renderer.setScissor(0,0,8,8)
        renderer.setScissorTest(true)
        try{renderer.render(hall.scene,view)}
        finally{renderer.setScissorTest(false);hall.dust(0,1,1,false)}
      }
    }else if(id==='kv9'&&!entering){
      const z=camera.position.z
      let plates=0,tiles=0,exit=0
      const reportInside=()=>{if(first)setProgress(60+12*plates+14*tiles+5*exit)}
      const prepareDetail=async()=>{
        const cover=panel.hidden?null:panel.querySelector('aside').getBoundingClientRect()
        await room.detail.prepare(z,n=>{tiles=n;reportInside()},camera,zoom,cover)
      }
      await Promise.all([
        room.lightingReady,
        room.prepareViews(z,n=>{plates=n;reportInside()}),
        prepareDetail(),
        renderer.compileAsync(room.scene,camera),
        room.outside.primeExit(camera,n=>{exit=n;reportInside()})
      ])
    }else if(first){
      if(isOutside())await room.ready
      else{
        setProgress(60)
        await renderer.compileAsync(room.scene,camera)
      }
    }
    if(first)setProgress(92)
    if(id==='kv9')room.illuminate.update(performance.now()+330)
    draw(fixedView()?1:0)
    if(first)await finishLoading()
    lastFrame=performance.now();loading=false
    veil.classList.add('off')
    introduce()
    survey.follow()
  }catch(error){
    console.error(error)
    loading=false
    if(!first&&room){
      veil.classList.add('off')
      say('Could not load this location. Reopen the map to try again.')
    }else{
      failLoading()
    }
  }
}
function makeMarkers(){
  $('#markers').replaceChildren()
  markers=room.points.map((point,index)=>({point,index,at:new T.Vector3(...point.at),el:null}))
  interest=-1;lookChanged=true
}
// Most of the 89 story points are well beyond the doorway. Create
// a button only on first sight, then retain it for pointer capture.
function markerButton(point,i){
  const el=document.createElement('button')
  const label=isOutside()?stops[point.key].name:point.title
  const code=isOutside()?'<span class="code">'+stops[point.key].code+'</span>':''
  el.className='mark'
  el.hidden=true
  el.setAttribute('aria-label',(isOutside()?'Enter ':'Explain ')+label)
  el.innerHTML='<span class="ring"></span><span class="tag">'+code+label+icon(isOutside()?'arrow':'up')+'</span>'
  el.onclick=()=>interact(i)
  if(!isOutside()){
    // A moving dot can leave the pointer between press and release.
    // Keep the original target for a tap, but let a drag cancel it.
    let startX,startY
    el.onpointerdown=e=>{
      if(e.button!==0)return
      startX=e.clientX;startY=e.clientY
      el.setPointerCapture(e.pointerId)
    }
    el.onpointermove=e=>{
      if(el.hasPointerCapture(e.pointerId)&&Math.hypot(e.clientX-startX,e.clientY-startY)>12)
        el.releasePointerCapture(e.pointerId)
    }
    el.onpointerup=e=>{
      // With one thumb on the joystick, the second touch gets no click.
      if(e.pointerType==='touch'&&!e.isPrimary&&!gesture&&el.hasPointerCapture(e.pointerId))interact(i)
    }
  }
  el.onpointerenter=e=>{if(e.pointerType==='mouse')interest=i}
  el.onpointerleave=()=>interest=-1
  $('#markers').append(el)
  return el
}
function placeMarkers(){
  const w=innerWidth,h=innerHeight
  const narrow=w<720
  const toolbar=!isOutside()&&zoom<1.85?$('#eras').getBoundingClientRect():null
  const candidates=[]
  // With no marker on screen, offer a nearby reading instead of the last
  // marker seen in a different chamber.
  let nearest=selected, minScore=Infinity
  const gaze=camera.getWorldDirection(vec)
  const doorView=room.door?.local(camera.position)
  const descending=doorView&&Math.abs(doorView.x)<2.2&&doorView.z>0&&doorView.z<room.gate.length
  const direction=new T.Vector3()
  for(const marker of markers){
    const {el,point,at}=marker
    const displacement=direction.copy(at).sub(camera.position)
    const distance=displacement.length()
    const proximity=distance*(1.35-.63*direction.normalize().dot(gaze))
    if(proximity<minScore){nearest=marker.index; minScore=proximity}
    screen.copy(at).project(camera)
    const x=screen.x*w*.5+w*.5,y=h*.5-screen.y*h*.5
    // Smaller details come into consideration as you approach or zoom.
    const distant=point.secondary&&marker.index!==focusOverride&&distance>3.3*zoom
    // A second row of controls can cover the entire tap target on a phone.
    const covered=toolbar&&x>toolbar.left-23&&x<toolbar.right+23&&y>toolbar.top-23&&y<toolbar.bottom+23
    if(descending||distant||covered||screen.z>1||screen.z<0||x<23||x>w-23||y<(h<500?62:90)||y>h-(h<500?105:narrow?248:150)
      ||(room.visible&&!room.visible(point,camera))){
      if(el&&!el.hidden){
        el.hidden=true
        el.classList.remove('active')
      }
      continue
    }
    const score=Math.hypot(screen.x*.84,screen.y)+Math.min(.28,distance/(isOutside()?390:30))
      +(point.secondary&&zoom<1.4 ? .08 : 0)
    // Break near ties in favour of dots already on the wall. Keep their
    // projected positions exact and drop them as soon as they leave view.
    const rank=score-(!isOutside()&&el&&!el.hidden ? .06 : 0)
    Object.assign(marker,{x,y,score,rank})
    candidates.push(marker)
  }
  candidates.sort((a,b)=>a.rank-b.rank)
  const has=(i)=>candidates.some(m=>m.index===i)
  const key=has(interest)?interest:has(focusOverride)?focusOverride:candidates[0]?.index
  selected=descending?room.points.findIndex(p=>p.key==='kv9'):key??nearest
  if(!isOutside()){
    const hint='Explain '+room.points[selected].title
    if($('#explain').getAttribute('aria-label')!==hint)$('#explain').setAttribute('aria-label',hint)
  }
  inView=key!=null&&!isOutside()&&candidates.find(m=>m.index===key).score<.76
  if(zoom>=1.85&&!isOutside()){
    const nearby=$('#nearby')
    const label=inView?'In view':'Nearby story'
    if(nearby.firstChild.textContent!==label)nearby.firstChild.textContent=label
    const title=room.points[selected].title
    if(nearby.lastChild.textContent!==title)nearby.lastChild.textContent=title
  }
  const used=[]
  // Exterior marker offsets must stay fixed while hovering a destination.
  // Interior popovers reserve enough room to avoid obscuring another button.
  const order=isOutside()?candidates.sort((a,b)=>a.index-b.index)
    :candidates.sort((a,b)=>Number(b.index===selected)-Number(a.index===selected))
  for(const marker of order){
    const {index,x,y}=marker
    const el=marker.el??=markerButton(marker.point,index)
    const active=index===selected
    el.classList.toggle('active',active)
    el.classList.toggle('flipped',x>w*.56)
    const collision=used.some(other=>Math.abs(other.x-x)<(isOutside()?117:68)&&Math.abs(other.y-y)<53)
    el.hidden=!active&&(collision||used.length>=(isOutside()?3:narrow?1:2))
    if(isOutside()&&collision){
      // The KV9 and KV62 entrances are only a short walk apart.
      const flip=y>h*.48
      const offset=flip?-76:76
      marker.y=y+offset
      el.classList.toggle('above',flip)
      el.classList.add('raised')
      el.hidden=false
    }else el.classList.remove('raised')
    if(el.hidden)continue
    used.push(marker)
    el.style.transform='translate3d('+x.toFixed(1)+'px,'+marker.y.toFixed(1)+'px,0)'
    const tag=el.querySelector('.tag')
    el.classList.remove('stacked')
    if(active||isOutside()){
      const width=tag.offsetWidth
      if(w<720 && width+39>Math.max(x,w-x)){
        el.classList.add('stacked')
        const half=tag.offsetWidth/2+9
        tag.style.setProperty('--shift',(clamp(x,half,w-half)-x)+'px')
      }
    }
  }
}
function interact(i=selected){
  if(locked()||!room)return
  if(isOutside()){
    const p=room.points[i]
    if(!p)return
    const local=room.door.local(camera.position)
    if(!guided&&p.key==='kv9'&&!reduced&&Math.abs(local.x)<1.6&&local.z>.3&&local.z<26){
      clearInput()
      guided=true
      focusOverride=i
      zoom=1;project()
      return
    }
    if(p.key==='kv9'&&Math.abs(local.x)<1.6&&local.z>.3&&local.z<26){
      yaw=room.door.yaw
      pitch=-.055
      return visit('kv9',false,'walk')
    }
    visit(p.key)
  }else{
    if(english.active)english.toggle(false)
    openReading(i,zoom>=1.85&&inView&&i===selected)
  }
}
function step(dir){
  const n=room.points.length
  selected=(selected+dir+n)%n
  const p=room.points[selected]
  guided=false
  focusOverride=selected
  face(p.view,p.focus??p.at,isOutside()?1:1.03)
}
function adaptStory(ancient){
  const p=room.points[readIndex]
  const lead=panel.querySelector('.story')
  if(!lead||!p.label.includes('visitors in Roman Egypt'))return
  const greek=p.slug==='a-doctor-with-a-torch'
  lead.textContent=ancient?(greek?
    'Look at the gap beneath the seated gods. More than a thousand years will pass before a visitor named Pamonthes writes his name here twice. Switch off Ancient to see his Greek letters in red.':
    'The plaster above the women’s heads has no Latin letters yet. Centuries from now a visitor called Januarius will use that space to tell us what he thought of the tomb. Switch off Ancient to find his three lines.'):
    p.story.split('\n')[0]
  fitIntro(panel.querySelector('aside'))
}
function openReading(i,keepZoom=false){
  clearInput()
  readIndex=(i+room.points.length)%room.points.length
  const p=room.points[readIndex]
  if(panel.hidden){
    returnView={at:camera.position.toArray(),yaw,pitch,zoom,selected}
    previousFocus=document.activeElement
  }
  panel.dataset.address='#'+id+'/'+address(p)
  sound.reading(true)
  setLink(panel.dataset.address)
  if(!seen.has(id+p.title)){
    seen.add(id+p.title)
    store('stories',JSON.stringify([...seen]))
  }
  const aside=panel.querySelector('aside')
  const continued=!panel.hidden&&aside.classList.contains('expanded')
  panel.hidden=false
  panel.append($('#eras'))
  panel.querySelector('.lens').append($('#lightMode'))
  english.move()
  body.classList.add('reading')
  aside.innerHTML=reading(room,id,readIndex)
  aside.onscroll=()=>{
    const length=aside.scrollHeight-aside.clientHeight
    aside.style.setProperty('--line',clamp(100*aside.scrollTop/Math.max(1,length),0,100)+'%')
  }
  adaptStory(body.classList.contains('ancient'))
  $('#storyScan').onclick=()=>survey.open()
  $('#seeArchive').onclick=()=>{$('#compare').click();$('[data-time="1"]').click()}
  function expand(full){
    aside.classList.toggle('expanded',full)
    $('#continuation').hidden=!full
    $('#continue').setAttribute('aria-expanded',String(full))
    $('#continue span').textContent=full?'Show less':'Read on'
    aside.scrollTop=0
    aside.style.setProperty('--line','0%')
    if(!full)fitIntro(aside)
    project()
  }
  expand(continued)
  $('#continue').onclick=()=>expand(!aside.classList.contains('expanded'))
  if(p.image){
    const button=$('#enlarge')
    button.onclick=()=>showObject(p,button.querySelector('img').src)
  }
  aside.querySelector('.close').onclick=closeReading
  $('#sources').onclick=()=>{
    expand(true)
    const references=$('#references')
    aside.scrollTo({top:aside.scrollTop+references.getBoundingClientRect().top-aside.getBoundingClientRect().top-78,behavior:reduced?'instant':'smooth'})
    references.focus({preventScroll:true})
  }
  $('#contents').onclick=()=>{closeReading();showModal('stories')}
  $('#back').onclick=()=>openReading(readIndex-1)
  $('#forward').onclick=()=>openReading(readIndex+1)
  aside.tabIndex=-1
  aside.focus({preventScroll:true})
  $('#notice').hidden=true
  room.illuminate.point(p)
  setLight(lightMode)
  if(keepZoom)face(camera.position.toArray(),p.at,zoom)
  else reframe()
  room.prioritize?.(()=>[room.detail.source(camera)])
}
function aimLight(event){
  const m=camera.projectionMatrix.elements
  const x=event?event.clientX/innerWidth:.5-.5*m[8]
  const y=event?event.clientY/innerHeight:.5+.5*m[9]
  room.illuminate.aim(x,y)
  lookChanged=true
}
function setLight(n){
  lightMode=n
  const b=$('#lightMode')
  b.innerHTML=icon(n===2?'torch':'sun')+'<span>'+lightNames[n]+'</span>'
  b.setAttribute('aria-label',lightNames[n]+' lighting. Switch to '+lightNames[(n+1)%lightNames.length])
  room.illuminate.setMode(n)
  aimLight()
}
function reframe(){
  const p=room.points[readIndex]
  face(p.view,p.focus??p.at,p.zoom??(innerWidth<720?1.07:1.17))
}
function magnify(factor,stepped=false){
  // Keep 4× as a repeatable inspection stop on the buttons. Wheel and
  // pinch stay continuous. Zoom changes projection without dollying in.
  const requested=zoom*factor
  const next=clamp(stepped?Math.round(requested*10)/10:requested,.85,zoomLimit())
  zoom=stepped&&((zoom<4&&next>4)||(zoom>4&&next<4)) ? 4 : next
  if(factor>1&&english.focus)face(camera.position.toArray(),english.focus.toArray(),zoom)
  else project()
}
function closeReading(updateLink=true){
  if(panel.hidden)return
  if(updateLink)setLink('#'+id)
  $('#photo').close()
  clearInput()
  panel.hidden=true
  sound.reading(false)
  panel.after($('#eras'))
  $('#compare').before($('#lightMode'))
  english.move()
  body.classList.remove('reading')
  $('#notice').hidden=true
  room.illuminate.point(null)
  room.illuminate.aim(.5,.5)
  const v=returnView
  setView(v.at,v.yaw,v.pitch,v.zoom)
  selected=v.selected
  previousFocus?.focus({preventScroll:true})
}
function showModal(kind){
  if(locked())return
  clearInput()
  previousFocus=document.activeElement
  const section=modal.querySelector('section')
  modal.hidden=false
  section.className=kind
  section.innerHTML=kind==='atlas'?atlas(id,camera.position)
    :kind==='stories'?stories(room,id,seen):help(enhanced,air,reduced,showPins)
  if(kind==='atlas')$('#entrance').onclick=()=>visit('valley',false,'entrance')
  if(kind==='stories'){
    const search=$('#searchStories'),unread=$('#unread')
    const fold=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g,'')
    const index=room.points.map(p=>fold([p.label,p.title,p.translation,p.story].join(' ')))
    const buttons=section.querySelectorAll('[data-story]')
    function filter(){
      const terms=fold(search.value.trim()).split(/\s+/)
      const fresh=unread.getAttribute('aria-pressed')==='true'
      let count=0
      buttons.forEach((b,i)=>{
        b.hidden=(fresh&&seen.has(id+room.points[i].title))||!terms.every(term=>index[i].includes(term))
        if(!b.hidden)count++
      })
      $('#noResults').hidden=count>0
    }
    search.oninput=filter
    unread.onclick=()=>{
      unread.setAttribute('aria-pressed',String(unread.getAttribute('aria-pressed')!=='true'))
      filter()
    }
  }
  if(kind==='help'){
    mountDownload(section)
    $('#pins').onchange=e=>{
      showPins=e.target.checked
      store('pins',showPins?'on':'off')
      body.classList.toggle('hide-pins',!showPins)
      lookChanged=true
    }
    $('#enhance').onchange=e=>{
      enhanced=e.target.checked
      store('enhance',enhanced?'on':'off')
      room.detail?.enable(enhanced)
      inspected=false
    }
    $('#air').onchange=e=>{
      air=e.target.checked
      store('air',air?'on':'off')
      lookChanged=true
    }
  }
  section.querySelectorAll('[data-story]').forEach(b=>b.onclick=()=>{
    hideModal()
    openReading(Number(b.dataset.story))
  })
  section.scrollTop=0
  section.querySelector('.close').onclick=hideModal
  section.querySelector('.close').focus({preventScroll:true})
  section.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>visit(b.dataset.go))
}
function hideModal(){
  modal.hidden=true
  previousFocus?.focus({preventScroll:true})
}
modal.onclick=e=>{if(e.target===modal)hideModal()}
function compass(){
  const names=['N','NE','E','SE','S','SW','W','NW']
  for(let i=-18;i<=90;i++){
    const tick=document.createElement('span')
    tick.style.left=i*11+'px'
    if(i%9===0){tick.className='major';tick.textContent=names[(i/9+8)%8]}
    $('#tape').append(tick)
  }
}
function controls(){
  $('#scans').onclick=()=>survey.open()
  $('#nearby').onclick=()=>interact()
  $('#lightMode').onclick=()=>{
    setLight((lightMode+1)%lightNames.length)
    if(panel.hidden)say(['Warm light','Daylight','Torch · Look around to aim'][lightMode])
    else if(lightMode===2)say(touch?'Tap the wall to aim the torch':'Move your pointer to aim the torch')
    else if(touch)say(lightMode===1?'Daylight':'Warm light')
    else $('#notice').hidden=true
  }
  $('#reframe').onclick=reframe
  $('#zoomIn').onclick=()=>magnify(1.36,true)
  $('#zoomOut').onclick=()=>magnify(1/1.36,true)
  $('#stories').onclick=()=>showModal('stories')
  $('#map').onclick=()=>showModal('atlas')
  $('#info').onclick=()=>showModal('help')
  $('#explain').onclick=()=>interact()
  $('#prev').onclick=()=>step(-1)
  $('#next').onclick=()=>step(1)
  // The music belongs to the visit. Browsers stay silent until the first tap
  // or key, so begin there. Whoever mutes it once finds it muted next time.
  // The icon shows what the visitor wants, the label what is really heard.
  let playing=false
  function audible(){
    const b=$('#audio'),heard=playing&&sound.live
    b.innerHTML=icon(music?'sound':'mute')
    b.title=heard?'Mute music and sound':'Play music and sound'
    b.setAttribute('aria-label',b.title)
    b.setAttribute('aria-pressed',String(heard))
  }
  sound.changed=audible
  audible()
  $('#audio').onclick=()=>{
    // Still silent: whoever taps the speaker now wants to hear something.
    if(playing&&sound.blocked)sound.resume()
    else playing=sound.toggle()
    music=playing
    store('sound',music?'on':'off')
    audible()
  }
  // A drag and the thumbstick are no permission on an iPhone, only a tap is.
  // Keep listening: a phone call can silence the page again.
  const wake=e=>{
    if(!music||sound.live||e.target.closest?.('#audio')||navigator.userActivation?.isActive===false)return
    if(playing)sound.resume()
    else playing=sound.toggle(true)
    audible()
  }
  for(const type of ['pointerup','touchend','click','keydown'])addEventListener(type,wake,true)
  if(!document.fullscreenEnabled)$('#full').hidden=true
  $('#full').onclick=async()=>{
    try{
      if(document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{say('Fullscreen is unavailable in this window.')}
  }
  document.addEventListener('fullscreenchange',()=>{
    const full=!!document.fullscreenElement,b=$('#full')
    b.innerHTML=icon(full?'shrink':'full')
    b.title=full?'Exit fullscreen':'Enter fullscreen'
    b.setAttribute('aria-label',b.title)
  })
  addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||loading||$('#photo').open)return
    if(time.open||survey.visible)return
    const k=e.key.toLowerCase()
    if(!isOutside()&&modal.hidden&&!e.repeat){
      if(k==='l'){$('#lightMode').click();return}
      if(k==='v'||(english.active&&k==='escape')){english.toggle(!english.active);return}
    }
    if(k==='g'&&modal.hidden&&!e.repeat){survey.open();return}
    if(k==='t'&&modal.hidden&&!e.repeat){$('#ancient').click();return}
    if(e.target.matches?.('input[type="search"]')&&k!=='escape'&&k!=='tab')return
    if(modal.hidden&&['-','+','='].includes(k)){
      e.preventDefault();magnify(k==='-'?1/1.2:1.2);return
    }
    if(!modal.hidden||!panel.hidden){
      if(k==='escape'||(!modal.hidden&&k==='m')){
        if(!modal.hidden)hideModal();else closeReading()
      }else if(!panel.hidden&&k==='arrowright')openReading(readIndex+1)
      else if(!panel.hidden&&k==='arrowleft')openReading(readIndex-1)
      else if(!panel.hidden&&k==='r')reframe()
      else if(k==='tab'){
        const parent=modal.hidden?panel:modal
        const els=[...parent.querySelectorAll('a,button,input')].filter(el=>el.getClientRects().length&&!el.closest('[inert]'))
        if((e.shiftKey&&(document.activeElement===els[0]||document.activeElement.tagName==='ASIDE'))||(!e.shiftKey&&document.activeElement===els[els.length-1])){
          e.preventDefault();els[e.shiftKey?els.length-1:0].focus()
        }
      }
      return
    }
    if(['w','s','a','d','arrowleft','arrowright','arrowup','arrowdown','shift'].includes(k)){
      held.set(e.code,k);e.preventDefault()
    }
    if(e.repeat)return
    if(k==='e')interact()
    if(k==='m')showModal('atlas')
    if(k==='b'&&!isOutside())showModal('stories')
    if(k==='?'||k==='h')showModal('help')
    if(k==='r')resetView()
    if(k==='f')$('#full').click()
    if(k==='['||k===']')step(k==='['?-1:1)
  })
  // A key can come back up as another letter, with Option down for one, and
  // macOS reports no release at all while Command is held.
  addEventListener('keyup',e=>{
    if(['Meta','Alt','Control'].includes(e.key))held.clear()
    else held.delete(e.code)
  })
  addEventListener('blur',clearInput)
  document.addEventListener('visibilitychange',()=>{
    hidden=document.hidden
    clearInput()
    sound.pause(hidden)
    lastFrame=0
  })
  // Follow every finger over the scene, whatever it lands on. A pinch often
  // starts with one of them on a story dot, a title or a button.
  const onText=t=>t.closest?.('#reading aside,#english')
  const follows=e=>!loading&&modal.hidden&&!time.open&&!survey.visible&&!$('#photo').open&&
    (e.target===canvas||e.pointerType==='touch'&&!e.target.closest?.('#pad,dialog,#modal,input'))
  document.addEventListener('pointerdown',e=>{
    // The first finger on the glass proves that no other is left there. The
    // browser doesn't always report a finger that was lifted.
    if(e.isPrimary)pointers.clear()
    if(!pointers.size)gesture=false
    if(!follows(e)||e.pointerType==='mouse'&&e.button!==0)return
    const point=new T.Vector2(e.clientX,e.clientY)
    point.control=e.target!==canvas
    point.text=!!onText(e.target)
    pointers.set(e.pointerId,point)
    if(pointers.size>1)gesture=true
    if(point.control)return
    guided=false
    if(!panel.hidden&&lightMode===2)aimLight(e)
    if(e.pointerType!=='touch')canvas.setPointerCapture(e.pointerId)
    dragDistance=0
  })
  document.addEventListener('pointermove',e=>{
    if(!panel.hidden&&lightMode===2&&e.pointerType==='mouse'&&e.target===canvas)aimLight(e)
    let prev=pointers.get(e.pointerId)
    if(!prev){
      // A cut to another view lets go of the fingers. One that is still down
      // takes hold again.
      if(e.pointerType==='touch'&&e.target===canvas&&follows(e))pointers.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))
      return
    }
    if(!follows(e))return
    const dx=e.clientX-prev.x,dy=e.clientY-prev.y
    const [a,b]=pointers.values()
    if(b){
      if(prev!==a&&prev!==b)return
      guided=false
      dragDistance=10
      const other=prev===a?b:a
      magnify(Math.hypot(e.clientX-other.x,e.clientY-other.y)/Math.max(1,prev.distanceTo(other)))
    }else{
      if(prev.text)return
      // Leave a tap on a control alone until the finger clearly moves off.
      if(prev.control){
        if(Math.hypot(dx,dy)<10)return
        prev.control=false
        prev.set(e.clientX,e.clientY)
        gesture=true
        guided=false
        dragDistance=10
        return
      }
      dragDistance+=Math.hypot(dx,dy)
      const speed=degToRad(camera.fov)/innerHeight*(e.pointerType==='touch'?1.25:1)
      yaw+=dx*speed
      approach=false
      pitch=clamp(pitch+dy*speed,-1.51,1.51)
      if(dragDistance>2)focusOverride=-1
    }
    prev.set(e.clientX,e.clientY)
  })
  document.addEventListener('pointerup',e=>{
    if(e.target===canvas&&pointers.has(e.pointerId)&&pointers.size===1&&dragDistance<5&&!gesture)english.tap(e.clientX,e.clientY)
    pointers.delete(e.pointerId)
  })
  document.addEventListener('pointercancel',e=>pointers.delete(e.pointerId))
  canvas.onlostpointercapture=e=>{if(e.pointerType!=='touch')pointers.delete(e.pointerId)}
  // Letting go of a pinch or a drag over a button must not press it.
  document.addEventListener('click',e=>{
    if(!gesture||e.detail===0)return
    gesture=false
    e.preventDefault()
    e.stopPropagation()
  },true)
  // Safari zooms the whole page when two fingers meet a button or a title, and
  // the scene fills the screen: there is nothing left to pinch it back with.
  for(const type of ['gesturestart','gesturechange','gestureend'])document.addEventListener(type,e=>e.preventDefault(),{passive:false})
  document.addEventListener('touchmove',e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false})
  canvas.onwheel=e=>{
    if(loading||!modal.hidden)return
    e.preventDefault()
    magnify(Math.exp(-.001*e.deltaY))
  }
  const pad=$('#pad')
  const drag=e=>{
    if(activeTouch!==e.pointerId)return
    const r=pad.getBoundingClientRect(),scale=r.width*.35
    joystick((e.clientX-r.x-r.width/2)/scale,(e.clientY-r.y-r.height/2)/scale)
  }
  pad.onpointerdown=e=>{
    activeTouch=e.pointerId;pad.setPointerCapture(e.pointerId);drag(e)
  }
  pad.onpointermove=drag
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
    if(activeTouch===e.pointerId){activeTouch=undefined;joystick(0,0)}
  }
}
function joystick(x,y){
  stick.set(x,y).clampLength(0,1)
  $('#stick').style.transform='translate('+stick.x*73+'%,'+stick.y*73+'%)'
}
function walk(dt){
  const down=k=>[...held.values()].includes(k)
  let right=stick.x
  let fwd=Number(down('w')||down('arrowup'))-Number(down('s')||down('arrowdown'))-stick.y
  // A and D turn the visitor. Ease in and out of the turn, and slow it with
  // the zoom so that a magnified painting doesn't fly past.
  const steer=Number(down('a')||down('arrowleft'))-Number(down('d')||down('arrowright'))
  spin=T.MathUtils.damp(spin,steer*1.75*(down('shift')?1.5:1)/Math.max(1,zoom),12,dt)
  if(!steer&&Math.abs(spin)<.02)spin=0
  if(spin){yaw+=spin*dt;focusOverride=-1}
  const stair=room.door?.local(camera.position)
  const near=stair&&Math.abs(stair.x)<2.05&&stair.z<room.gate.length+.6&&stair.z>-.4
  if(guided){
    if(steer||right||fwd||!stair)guided=false
    else{
      const d=room.door.yaw-yaw
      yaw+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*9))
      pitch=T.MathUtils.damp(pitch,-.075-.075*T.MathUtils.smoothstep(stair.z,1,6),5,dt)
      fwd=1
      right=clamp(-stair.x*.76,-.3,.3)
    }
  }
  if(approach){
    if(guided||steer||!stair||stair.z<room.gate.length-1)approach=false
    else if(fwd>0){
      const d=room.door.yaw-yaw
      yaw+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*2.6))
      pitch=T.MathUtils.damp(pitch,.02,.8,dt)
      right+=clamp(-stair.x*.4,-.25,.25)
    }
  }
  const pace=near?T.MathUtils.lerp(1.67,2.94,T.MathUtils.smoothstep(stair.z,.95,3.6)):isOutside()?4.7:1.67
  const speed=pace*(down('shift')?1.8:1)/Math.max(1,Math.hypot(right,fwd))
  const targetX=(right*Math.cos(yaw)-fwd*Math.sin(yaw))*speed
  const targetZ=(-right*Math.sin(yaw)-fwd*Math.cos(yaw))*speed
  velocity.x=T.MathUtils.damp(velocity.x,targetX,17,dt)
  velocity.y=T.MathUtils.damp(velocity.y,targetZ,17,dt)
  const c=camera.position
  let dist=0
  if(velocity.lengthSq()>.00045){
    const count=Math.ceil(dt*speed/.063)
    for(let i=0;i<count;i++){
      const step=dt/count*(near?room.door.stride(room.door.local(c).z):1)
      const [x,y,z]=room.move(c.x+velocity.x*step,c.z+velocity.y*step,c.x,c.z)
      dist+=Math.hypot(c.x-x,c.z-z)
      c.x=x;c.z=z;floorY=y
    }
    focusOverride=-1
    travel+=dist
    walked+=dist
    sound.foot(dist)
    if(id==='kv9'&&c.z>=46.09&&velocity.y>.12){
      visit('valley',false,'exit');return
    }
    if(isOutside()&&dist>0){
      const next=room.door.local(c)
      if(next.z<.17&&next.z>-.5&&Math.abs(next.x)<1.34){
        visit('kv9',false,'walk');return
      }
      for(const p of room.points){
        if(p.key!=='kv9'&&Math.hypot(c.x-p.at[0],c.z-p.at[2])<1.28){visit(p.key);return}
      }
    }
    if(travel>1)$('#hints').style.opacity=0
  }
  walking=T.MathUtils.damp(walking,Math.min(1,dist/dt),12,dt)
  const bob=reduced?0:Math.sin(travel*8)*.013*walking
  c.y=T.MathUtils.damp(c.y,floorY+bob,isOutside()&&!near?5.5:20,dt)
  if(Math.abs(c.y-floorY)<.0001&&walking<.001)c.y=floorY
}
// One picture: first whatever shows through the open gate, then this scene
// around it, in a single pass over the screen.
function draw(stillTime){
  const gate=room.door??room.outside,seen=gate?.look(camera)
  picture.valid=false
  if(seen==='full'){gate.paint(camera);return seen}
  room.illuminate?.resize(renderer)
  if(room.contactEra!=='ancient'||canvas.dataset.era==='ancient')room.contact?.update(camera,stillTime)
  if(!seen||!gate.paint(camera)){renderer.render(room.scene,camera);return}
  const {background}=room.scene
  room.scene.background=null
  renderer.autoClear=false
  try{renderer.render(room.scene,camera)}
  finally{
    renderer.autoClear=true
    room.scene.background=background
  }
}
// Nothing but dust and flames moves in a view at rest. Draw the room once
// without them, keep that picture and let them drift over it.
function drift(){
  if(!picture.valid){
    room.dust(totalTime,pixelRatio,zoom,false)
    heavens(false)
    if(room.bowls)room.bowls.flame.visible=false
    try{picture.plain=draw(1)==='full'}
    finally{if(room.bowls)room.bowls.flame.visible=true;heavens(true)}
    // Standing in the gate, KV9 fills the view and has no dust yet.
    if(picture.plain){picture.valid=true;return}
    picture.capture(room,camera,[...(room.heavens||[]),...room.dust.layers,...(room.bowls?.lit?[room.bowls.flame]:[])])
    if(!picture.works){draw(1);return}
  }else if(picture.plain)return
  room.dust(totalTime,pixelRatio,zoom,true)
  room.bowls?.update(totalTime)
  picture.show(camera)
}
// The stars twinkle over the kept picture as well, behind the goddess.
function heavens(on){for(const layer of room.heavens||[])layer.visible=on}
function animate(now){
  // Callbacks run in this order, so an answer from the visibility probe
  // reaches the page planner just ahead of the next frame.
  requestAnimationFrame(collect)
  requestAnimationFrame(animate)
  meter?.begin(now)
  const before=room?.lastDraw
  rate.sample(now,idle)
  if(!compact||!rate.skip(now,lastTick)){
    lastTick=now
    const sent=uploadPhotographs(now)
    tick(now,clean)
    clean=!sent&&performance.now()-changed>300
  }
  idle=room?.lastDraw===before
  meter?.end(!idle)
}
let lastTick=0,idle=true,clean=false
// Bytes of photograph per frame. Behind the loader, or while a distant cut
// holds the last picture, nothing moves and the next view matters more.
let lastCall=0,slow=0
function uploadPhotographs(now){
  const interval=now-lastCall
  lastCall=now
  slow=interval>22?slow+1:0
  if(recovering||hidden)return 0
  const scale=compact?1:2.5
  // On a phone 4 MB took up to half of a frame at 60 Hz, so send two. A phone
  // held at 30, as in low power mode, has half the frames and twice the time:
  // there a whole tile fits, and walls sharpen as fast. One late frame is no
  // sign of that.
  const step=slow>2?4.4e6:2e6
  const budget=loading?64e6:jump?24e6:cameraStationary>.1?10e6*scale:compact?step:10e6
  // A late frame only matters to a moving eye.
  return drain(renderer,budget,!loading&&!jump&&interval>20&&cameraStationary<.1)
}
function tick(now,clean){
  if(loading||recovering||!room||hidden||!modal.hidden||survey.visible)return
  if(!lastFrame)lastFrame=now-16
  const delta=(now-lastFrame)/1000
  if(delta<.001)return
  const dt=Math.min(delta,.10)
  lastFrame=now;totalTime+=dt
  if(panel.hidden&&!time.open)walk(dt)
  if(loading)return
  teach.update(panel.hidden&&!time.open&&!english.active&&!guided&&!pointers.size&&zoom<1.3,walked>.12)
  const {x,y,z}=camera.position
  const aim=[id,yaw,pitch,zoom,panel.hidden].join()
  const key=[x,y,z,aim].join()
  if(interest!==room.interest){room.interest=interest;lookChanged=true}
  room.illuminate?.update(now)
  if(room.scene.userData.refresh){room.scene.userData.refresh=false;lookChanged=true}
  if(key!==viewKey){
    lookChanged=true;viewKey=key;cameraStationary=0
  }
  else cameraStationary+=dt
  govern(now,delta,clean)
  // At 0.18 m/s the damped walk has under a centimetre left to travel.
  // Limit drift for a slow thumbstick, especially when magnified.
  const focusing=aim!==focusKey||(cameraStationary===0&&panel.hidden&&velocity.lengthSq()>.0324)||
    Math.max(Math.abs(x-focusX),Math.abs(z-focusZ))*zoom>.013||isOutside()&&cameraStationary===0
  if(focusing){
    focusKey=aim;focusX=x;focusZ=z;focusTime=0;inspected=false;checkLanding=false
    if(pixelRatio!==motionRatio){pixelRatio=motionRatio;changeResolution()}
  }
  else focusTime+=dt
  // Suppress hover labels as the walls pass under the cursor, keeping
  // each story button projected and tappable throughout the walk.
  $('#markers').classList.toggle('in-motion',!isOutside()&&cameraStationary<.13)
  if(lookChanged){
    camera.rotation.set(pitch,yaw,0,'YXZ')
    camera.updateMatrixWorld()
    if(panel.hidden){
      const bearing=((stops[id].bearing-radToDeg(yaw))%360+360)%360
      $('#tape').style.transform='translateX('+(-bearing*2.2)+'px)'
      const outside=room.door?.local(camera.position)
      const area=outside&&Math.abs(outside.x)<2.5&&outside.z>0&&outside.z<room.gate.length+(night?9:4.7)
        ? 'Entrance to KV 9' : room.where?.(x,z)||room.area
      if($('#area').textContent!==area)$('#area').textContent=area
      placeMarkers()
    }
  }
  // Bind resident levels on the very first frame of a turn or pinch.
  // Depth feedback refines the precomputed walk as the eye moves.
  room.trackViews?.(z)
  room.detail?.track?.(z,zoom,velocity.lengthSq()>.1)
  const studying=!panel.hidden||zoom>1.14
  const landed=velocity.lengthSq()<=.00045||cameraStationary>.04
  // Touch devices may coalesce drag events across several frames.
  const quiet=pointers.size ? .055 : .014
  const live=id==='kv9'&&now-lastProbe>=(compact?96:72)
  if((!inspected&&(live||focusTime>=quiet))||(checkLanding&&landed)){
    lastProbe=now
    inspected=true
    checkLanding=!landed
    const cover=panel.hidden||english.active?null:panel.querySelector('aside').getBoundingClientRect()
    // Once horizontal motion ends we know the final eye height exactly.
    // Probe there even while the rendered eye is finishing its last step.
    let view=camera
    if(room.detail&&panel.hidden&&y!==floorY){
      view=landingCamera.copy(camera,false)
      view.position.y=floorY
      view.updateMatrixWorld()
    }
    room.detail?.inspect(view,studying,cover,zoom)
  }
  // An upsize of a multisampled desktop framebuffer can already take
  // a frame. Schedule it before the main upload burst and reserve that
  // frame for the resize. Allow longer pauses between touch events.
  const still=cameraStationary>.4
  const full=fixedView()||(isOutside()?still:focusTime>=(compact ? .113 : .064))
  const resizeForDetail=full&&pixelRatio!==restRatio
  if(room.detail?.update(dt,focusing||(!compact&&resizeForDetail)))lookChanged=true
  // Walls sharpen over most of a second as their photographs arrive.
  if(room.settleViews?.(dt)|room.detail?.settleFields?.(dt))lookChanged=true
  if(jump){
    const waiting=enhanced&&(jump.probe===canvas.dataset.probe||canvas.classList.contains('refining'))
    if(id==='kv9'&&yaw===jump.angle&&pitch===jump.tilt&&z===jump.z&&zoom===jump.mag&&now-jump.start<1400&&
        (waiting||!room.focusReady()))return
    jump=null
    room.arriveNow?.()
    room.detail?.settleFields?.(1)
    room.contact?.invalidate()
    lookChanged=true
  }
  if(english.active){
    room.update?.(totalTime,camera,panel.hidden?null:room.points[readIndex])
    english.update(now,key+','+innerWidth+','+innerHeight)
  }
  room.refineScenery?.(still&&!guided&&walking<.01)
  room.outside?.refineScenery(still)
  const animated=air&&panel.hidden&&zoom<1.8
  sky.density.value=pixelRatio
  if(night&&isOutside()&&reveal(dt))lookChanged=true
  if(animated)sky.time.value=totalTime
  if(resizeForDetail){pixelRatio=restRatio;changeResolution()}
  const rested=!lookChanged&&!(room.door??room.outside)?.dirty&&still
  if(rested&&(!animated||now-(room.lastDraw||0)<30))return
  if(!full){adaptiveResolution(delta);motionRatio=pixelRatio}
  if(!english.active)room.update?.(totalTime,camera,panel.hidden?null:room.points[readIndex])
  if(fixedView()&&!cameraStationary)room.contact?.invalidate()
  if(rested&&picture.works&&!room.update)drift()
  else{
    picture.release()
    room.dust(totalTime,pixelRatio,zoom,animated)
    room.bowls?.update(animated?totalTime:0)
    draw(fixedView()?1:cameraStationary)
  }
  room.lastDraw=now
  lookChanged=false
}

icons()
compass()
controls()
resize()
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  recovering=true
  contextLost()
  forgetHandles()
  picture.release(true)
  room?.forget?.()
  room?.outside?.forget()
  say('Restoring graphics…')
})
canvas.addEventListener('webglcontextrestored',async()=>{
  try{
    await restorePhotographs(renderer)
    room?.bake?.()
    room?.contact?.invalidate()
  }finally{
    lastFrame=0;lookChanged=true;recovering=false
  }
})
addEventListener('popstate',followLink)
const opened=followLink()
requestAnimationFrame(animate)
if(import.meta.env.VITE_TELEMETRY&&new URLSearchParams(location.search).has('bench'))opened.then(()=>bench({
  renderer,camera,draw,room:()=>room,visit:key=>visit(key,true,key==='valley'?'entrance':undefined),
  look(at,angle,tilt){setView(at,angle,tilt);jump=null},dust(on){room.dust(totalTime,pixelRatio,1,on)},
  hold(on){loading=on;lookChanged=true}
},meter))
