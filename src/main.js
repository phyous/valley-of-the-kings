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
import { bowls } from './bowls.js'
import { dust } from './particles.js'
import { contactLight } from './contact.js'
import { setProgress, finishLoading, resetLoading, failLoading } from './loading.js'
import { forgetHandles, restorePhotographs } from './photographs.js'

const $=s=>document.querySelector(s)
const body=document.body, canvas=$('#world'), modal=$('#modal'), panel=$('#reading'), veil=$('#load')
const {clamp,degToRad,radToDeg}=T.MathUtils
const camera=new T.PerspectiveCamera(65,1,.035,2400)
camera.rotation.order='YXZ'
const renderer=initRenderer()
const sound=soundscape()
const showObject=objectView($('#photo'))
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const touch=matchMedia('(pointer:coarse)').matches
const compact=touch||navigator.deviceMemory<=4
const seen=new Set()
const lightNames=['Warm','Daylight','Torch']
let enhanced=true,air=!reduced,lightMode=lightNames.indexOf('Warm'),showPins=true
try{
  for(const key of JSON.parse(localStorage.getItem('kings-stories')||'[]'))seen.add(key)
  showPins=localStorage.getItem('kings-pins')!=='off'
  enhanced=localStorage.getItem('kings-enhance')!=='off'
  air=!reduced&&localStorage.getItem('kings-air')!=='off'
}catch{}
function store(key,value){
  try{localStorage.setItem('kings-'+key,value)}catch{}
}
const held=new Set(), pointers=new Map()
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
let yaw=0,pitch=0,zoom=1,floorY=0,travel=0,walking=0
let motionRatio=1,restRatio=1,inspected=false,pixelRatio=1,lastFrame=0,totalTime=0,slowCount=0,fastCount=0,changed=0,noticeTimeout
let activeTouch, dragDistance=0, focusOverride=-1, interest=-1
let guided=false,inView=false
let hidden=false, recovering=false, lookChanged=true, viewKey='', cameraStationary=0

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
  room.illuminate?.era(ancient)
  room.detail?.era(ancient)
  room.door?.era(ancient)
  room.outside?.era(ancient)
  room.scene.userData.refresh=true
  canvas.dataset.era=ancient?'ancient':'today'
  inspected=false
  lookChanged=true
})
$('#compare').addEventListener('click',clearInput)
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
  const max=Math.min(devicePixelRatio,2.25,Math.sqrt(budget/(innerWidth*innerHeight)))
  motionRatio=pixelRatio=clamp(max,.7,2.25)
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
  velocity.set(0,0);joystick(0,0);walking=0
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
    setView(p.view,Math.atan2(p.view[0]-p.focus[0],p.view[2]-p.focus[2]),-.064)
  }else setView(room.spawn,room.yaw,room.pitch)
  focusOverride=room.points.findIndex(p=>p.preferred);selected=0
  updateScene()
  if(!loading){
    camera.updateMatrixWorld()
    placeMarkers()
  }
}
function updateScene(){
  const stop=stops[id]
  body.classList.toggle('exterior',isOutside())
  body.classList.toggle('hide-pins',!showPins)
  $('#period').innerHTML=stop.code+'<b class="diamond"></b>'+stop.time
  $('#place').textContent=stop.title
  $('#area').textContent=room.area
  $('#stories').hidden=isOutside()
  $('#stories').innerHTML=icon('book')+'Stories'
  $('#explain').removeAttribute('aria-label')
  $('#explain').innerHTML=icon(isOutside()?'walk':'eye')+(isOutside()?' Enter tomb':' Explain')+'<kbd>E</kbd>'
  $('#hints').style.opacity=1
}
function slug(p){
  return p.slug||p.title.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')
}
function openLink(name){
  if(!name||isOutside())return
  const i=room.points.findIndex(p=>slug(p)===name)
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
  visit(Object.hasOwn(loaders,key)?key:home,true,key?name:'entrance')
}
function setupTomb(target,key,lights){
  target.illuminate=lights.readingLight(target.scene,key)
  // The doorway renders the interior before the lighting button is shown.
  target.illuminate.setMode(lightMode)
  target.detail=detailLayer(target,key,renderer,compact)
  target.detail.enable(enhanced)
  target.contact=contactLight(renderer,target.scene,target.illuminate,compact,false)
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
    if(!entering&&!leaving){
      resetResolution()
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
    // Finish both output variants behind the loader. A timeout here used
    // to move the most expensive first draw onto the moving camera.
    if(entrance){
      const opening=room.door.prepare(first?n=>{interior=n;report()}:undefined)
      room.door.primeExit(camera)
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
    }else if(first){
      if(isOutside())await room.ready
      else{
        setProgress(60)
        await renderer.compileAsync(room.scene,camera)
      }
    }
    if(first)setProgress(92)
    room.door?.render(camera)
    renderer.render(room.scene,camera)
    if(first)await finishLoading()
    lastFrame=performance.now();loading=false
    veil.classList.add('off')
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
  const box=$('#markers')
  box.replaceChildren()
  markers=room.points.map((point,i)=>{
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
        if(e.pointerType==='touch'&&!e.isPrimary&&el.hasPointerCapture(e.pointerId))interact(i)
      }
    }
    el.onpointerenter=e=>{if(e.pointerType==='mouse')interest=i}
    el.onpointerleave=()=>interest=-1
    box.append(el)
    return {el,point,index:i,at:new T.Vector3(...point.at)}
  })
  interest=-1;lookChanged=true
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
      el.hidden=true
      el.classList.remove("active")
      continue
    }
    const score=Math.hypot(screen.x*.84,screen.y)+Math.min(.28,distance/(isOutside()?390:30))
      +(point.secondary&&zoom<1.4 ? .08 : 0)
    // Break near ties in favour of dots already on the wall. Keep their
    // projected positions exact and drop them as soon as they leave view.
    const rank=score-(!isOutside()&&!el.hidden ? .06 : 0)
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
    const {el,index,x,y}=marker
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
    if(!guided&&p.key==='kv9'&&!reduced&&Math.abs(local.x)<1.6&&local.z>.3&&local.z<19){
      clearInput()
      guided=true
      focusOverride=i
      zoom=1;project()
      return
    }
    if(p.key==='kv9'&&Math.abs(local.x)<1.6&&local.z>.3&&local.z<19){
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
  panel.dataset.address='#'+id+'/'+slug(p)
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
  $('#audio').onclick=()=>{
    const on=sound.toggle(),b=$('#audio')
    b.innerHTML=icon(on?'sound':'mute')
    b.title=on?'Mute music and sound':'Play music and sound'
    b.setAttribute('aria-label',b.title)
    b.setAttribute('aria-pressed',String(on))
  }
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
      held.add(k);e.preventDefault()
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
  addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
  addEventListener('blur',clearInput)
  document.addEventListener('visibilitychange',()=>{
    hidden=document.hidden
    clearInput()
    sound.pause(hidden)
    lastFrame=0
  })
  canvas.onpointerdown=e=>{
    if(loading||!modal.hidden)return
    guided=false
    if(!panel.hidden&&lightMode===2)aimLight(e)
    canvas.setPointerCapture(e.pointerId)
    dragDistance=0
    pointers.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))
  }
  canvas.onpointermove=e=>{
    if(!panel.hidden&&lightMode===2&&e.pointerType==='mouse')aimLight(e)
    const prev=pointers.get(e.pointerId)
    if(!prev||loading||!modal.hidden)return
    const dx=e.clientX-prev.x,dy=e.clientY-prev.y
    dragDistance+=Math.hypot(dx,dy)
    if(pointers.size===1){
      const speed=degToRad(camera.fov)/innerHeight*(e.pointerType==='touch'?1.25:1)
      yaw+=dx*speed
      pitch=clamp(pitch+dy*speed,-1.51,1.51)
      if(dragDistance>2)focusOverride=-1
    }else if(pointers.size===2){
      dragDistance=10
      const other=[...pointers.values()].find(v=>v!==prev)
      magnify(Math.hypot(e.clientX-other.x,e.clientY-other.y)/Math.max(1,prev.distanceTo(other)))
    }
    prev.set(e.clientX,e.clientY)
  }
  canvas.onpointerup=e=>{
    if(pointers.size===1&&dragDistance<5)english.tap(e.clientX,e.clientY)
    pointers.delete(e.pointerId)
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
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
  let right=Number(held.has('d')||held.has('arrowright'))-Number(held.has('a')||held.has('arrowleft'))+stick.x
  let fwd=Number(held.has('w')||held.has('arrowup'))-Number(held.has('s')||held.has('arrowdown'))-stick.y
  const stair=room.door?.local(camera.position)
  const near=stair&&Math.abs(stair.x)<2.05&&stair.z<room.gate.length+.6&&stair.z>-.4
  if(guided){
    if(right||fwd||!stair)guided=false
    else{
      const d=room.door.yaw-yaw
      yaw+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*9))
      pitch=T.MathUtils.damp(pitch,-.075-.075*T.MathUtils.smoothstep(stair.z,1,6),5,dt)
      fwd=1
      right=clamp(-stair.x*.76,-.3,.3)
    }
  }
  const pace=near?T.MathUtils.lerp(1.67,2.94,T.MathUtils.smoothstep(stair.z,.95,3.6)):isOutside()?4.7:1.67
  const speed=pace*(held.has('shift')?1.8:1)/Math.max(1,Math.hypot(right,fwd))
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
function animate(now){
  requestAnimationFrame(animate)
  if(loading||recovering||!room||hidden||!modal.hidden||survey.visible)return
  if(!lastFrame)lastFrame=now-16
  const delta=(now-lastFrame)/1000
  if(delta<.001)return
  const dt=Math.min(delta,.10)
  lastFrame=now;totalTime+=dt
  if(panel.hidden&&!time.open)walk(dt)
  if(loading)return
  const {x,y,z}=camera.position
  const key=[x,y,z,yaw,pitch,zoom,panel.hidden].join()
  if(interest!==room.interest){room.interest=interest;lookChanged=true}
  room.illuminate?.update(now)
  if(room.scene.userData.refresh){room.scene.userData.refresh=false;lookChanged=true}
  if(key!==viewKey){
    lookChanged=true;viewKey=key;cameraStationary=0;inspected=false
    if(pixelRatio!==motionRatio){pixelRatio=motionRatio;changeResolution()}
  }
  else cameraStationary+=dt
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
      const area=outside&&Math.abs(outside.x)<2.5&&outside.z>0&&outside.z<room.gate.length+4.7
        ? 'Entrance to KV 9' : room.where?.(x,z)||room.area
      if($('#area').textContent!==area)$('#area').textContent=area
      placeMarkers()
    }
  }
  // Refine once the eye settles. Slow GPUs keep their adaptive walking
  // resolution and only pay for the sharpest frame while looking closely.
  const studying=!panel.hidden||zoom>1.14
  if(!inspected&&cameraStationary>(studying ? .10 : .16)){
    inspected=true
    const cover=panel.hidden||english.active?null:panel.querySelector('aside').getBoundingClientRect()
    room.detail?.inspect(camera,studying,cover,zoom)
  }
  if(english.active){
    room.update?.(totalTime,camera,panel.hidden?null:room.points[readIndex])
    english.update(now,key+','+innerWidth+','+innerHeight)
  }
  const still=cameraStationary>.4
  const animated=air&&panel.hidden&&zoom<1.8
  if(still&&pixelRatio!==restRatio){pixelRatio=restRatio;changeResolution()}
  if(!lookChanged&&!room.door?.dirty&&still&&(!animated||now-(room.lastDraw||0)<39))return
  if(!still){adaptiveResolution(delta);motionRatio=pixelRatio}
  if(room.door?.render(camera)){
    room.lastDraw=now
    lookChanged=false
    return
  }
  room.outside?.render(camera)
  room.illuminate?.resize(renderer)
  if(!english.active)room.update?.(totalTime,camera,panel.hidden?null:room.points[readIndex])
  room.contact.update(camera,cameraStationary)
  room.dust(totalTime,pixelRatio,zoom,animated)
  room.bowls?.update(animated?totalTime:0)
  renderer.render(room.scene,camera)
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
  forgetHandles()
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
followLink()
requestAnimationFrame(animate)
