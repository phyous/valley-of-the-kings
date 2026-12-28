import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {icon} from './icons.js'

// Only original indexed triangles and the supplied texture. In particular
// the raking view does not estimate surface normals from pigment.
export async function specimen(stage,item,signal){
  const chest=item.key==='canopic'
  const status=stage.querySelector('[role=status]')
  const resource=await fetch(import.meta.env.BASE_URL+'records/'+item.key+'.glb',{signal})
  if(!resource.ok)throw Error('Model unavailable')
  const file=await resource.arrayBuffer()
  const {scene:model}=await new GLTFLoader().parseAsync(file,'')
  const materials=new Set(),textures=new Map()
  function release(){
    model.traverse(obj=>obj.geometry?.dispose())
    for(const mat of materials)mat.dispose()
    for(const tex of new Set(textures.values())){
      tex?.image?.close?.()
      tex?.dispose()
    }
  }
  model.traverse(obj=>{
    if(!obj.isMesh)return
    const mat=obj.material
    materials.add(mat)
    textures.set(mat,mat.map)
    mat.roughness=.88
    mat.metalness=0
    if(mat.map)mat.map.anisotropy=8
    obj.castShadow=obj.receiveShadow=true
  })
  if(signal.aborted){release();return}
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const screen=renderer.domElement
  screen.setAttribute('aria-label',item.name+'. Drag to rotate. Double tap to approach a detail.')
  stage.append(screen)
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(31,1,.002,50)
  const controls=new OrbitControls(camera,screen)
  controls.screenSpacePanning=true
  controls.zoomToCursor=true
  controls.rotateSpeed=.54
  controls.zoomSpeed=1.16
  controls.maxPolarAngle=Math.PI-.03
  const extent=new T.Box3().setFromObject(model,true)
  const size=extent.getSize(new T.Vector3())
  const factor=2/Math.max(size.x,size.y,size.z)
  model.position.sub(extent.getCenter(new T.Vector3()))
  const pivot=new T.Group()
  pivot.scale.setScalar(factor)
  pivot.add(model)
  scene.add(pivot)
  const sky=new T.HemisphereLight(0xe2efff,0xffdda9,1.32)
  const lamp=new T.DirectionalLight(0xffefe1,3.4)
  const rim=new T.DirectionalLight(0xffd2a2,1.6)
  rim.position.set(.7,1,-1.6)
  lamp.castShadow=true
  lamp.shadow.mapSize.set(2048,2048)
  Object.assign(lamp.shadow.camera,{left:-1.52,right:1.52,bottom:-1.52,top:1.52,near:.1,far:9})
  lamp.shadow.normalBias=.0016
  lamp.shadow.bias=-.00011
  scene.add(sky,lamp,rim)
  const bar=document.createElement('div')
  bar.className='raking glass'
  bar.innerHTML=`
    <button title="Zoom out" aria-label="Zoom out" data-scale="1.6">${icon('minus')}</button>
    <button title="Fit whole surface" aria-label="Fit whole surface" id="fitStone">${icon('reset')}</button>
    <button title="Zoom in" aria-label="Zoom in" data-scale=".625">${icon('plus')}</button>
    <label title="Move light across the stone">${icon('sun')}<input aria-label="Light angle" type="range" min="-90" max="90" value="-54"></label>
    <button id="bareStone" aria-pressed="false">Relief</button>`
  stage.append(bar)
  const slider=bar.querySelector('input')
  const bare=bar.querySelector('#bareStone')
  let pending=0,distance
  function draw(){
    if(!pending)pending=requestAnimationFrame(()=>{
      pending=0
      renderer.render(scene,camera)
      screen.dataset.zoom=(distance/controls.getDistance()).toFixed(1)
    })
  }
  function light(){
    const a=T.MathUtils.degToRad(+slider.value)
    lamp.position.set(3.7*Math.sin(a),1.12,3.7*Math.cos(a))
    const tracing=bare.ariaPressed==='true'
    lamp.intensity=tracing?4.1:3.16
    sky.intensity=tracing?.64:1.51
    renderer.shadowMap.needsUpdate=true
    draw()
  }
  function fit(){
    controls.target.set(0,0,0)
    camera.position.set(...(chest?[.63,.53,1]:[0,0,1]))
    camera.position.setLength(distance)
    controls.update()
    draw()
  }
  const measure=()=>{
    const width=stage.clientWidth,height=stage.clientHeight
    if(!width||!height)return
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,3,Math.sqrt(4400000/(width*height))))
    renderer.setSize(width,height,false)
    const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2))
    distance=chest?Math.max(1.48,1.42/camera.aspect)/tan+.68:
      Math.max(1.07/camera.aspect,.71)/tan+.13
    controls.maxDistance=distance*2.25
    controls.minDistance=.048
    fit()
  }
  const observer=new ResizeObserver(measure)
  observer.observe(stage)
  const zoom=(scale,target=controls.target)=>{
    const delta=camera.position.clone().sub(controls.target)
    const d=T.MathUtils.clamp(delta.length()*scale,controls.minDistance,controls.maxDistance)
    controls.target.copy(target)
    camera.position.copy(target).add(delta.setLength(d))
    controls.update()
    draw()
  }
  // Double-tap picks an actual point on the mesh. This also lets a touch
  // user stay over one stroke while orbiting or magnifying the surface.
  let lastTap=null,down
  screen.onpointerdown=e=>{down={x:e.clientX,y:e.clientY}}
  screen.onpointerup=e=>{
    if(!down||Math.hypot(down.x-e.clientX,down.y-e.clientY)>8||!e.isPrimary)return
    const now=performance.now()
    if(!lastTap||now-lastTap.time>370||Math.hypot(lastTap.x-e.clientX,lastTap.y-e.clientY)>26){
      lastTap={...down,time:now}
      return
    }
    lastTap=null
    const rect=screen.getBoundingClientRect()
    const uv=new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
    const ray=new T.Raycaster()
    ray.setFromCamera(uv,camera)
    const hit=ray.intersectObject(model,true)[0]
    if(hit)zoom(.43,hit.point)
  }
  for(const btn of bar.querySelectorAll('[data-scale]'))btn.onclick=()=>zoom(+btn.dataset.scale)
  bar.querySelector('#fitStone').onclick=fit
  slider.oninput=light
  bare.onclick=()=>{
    const tracing=bare.ariaPressed!=='true'
    bare.ariaPressed=String(tracing)
    for(const mat of materials){
      mat.map=tracing?null:textures.get(mat)
      mat.color.set(tracing?0xc1b9aa:0xffffff)
      mat.needsUpdate=true
    }
    light()
  }
  controls.addEventListener('change',draw)
  measure()
  light()
  status.textContent=''
  stage.dataset.state='ready'
  signal.addEventListener('abort',()=>{
    observer.disconnect()
    controls.dispose()
    cancelAnimationFrame(pending)
    lamp.dispose()
    release()
    renderer.dispose()
    renderer.forceContextLoss()
    screen.remove()
    bar.remove()
  },{once:true})
}
