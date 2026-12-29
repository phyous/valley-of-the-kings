import * as T from 'three'

// Retain the proportions of the opening and allocate enough pixels
// for a view from the end of the ramp. Reuse one target in each direction.
function fitPortal(target,distance){
  const h=distance>7?448:distance>2.8?768:innerWidth<700?1280:1536
  target.setSize(h*.78125,h)
}

// Frame an actual view into KV9 on the plane of the open gate. The asymmetric
// frustum has its near plane at the jambs. Looking through the door from the
// side reveals the opposite wall and obeys the slope into Gate B.
export function threshold(room,renderer,load,dispose,setup,inside=null){
  const {origin,width,height,yaw}=room.gate
  const eye=new T.PerspectiveCamera()
  const target=new T.WebGLRenderTarget(8,8)
  const door=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:target.texture}))
  door.name='threshold'
  door.position.fromArray(origin)
  door.rotation.y=yaw
  door.updateMatrixWorld()
  const inverse=door.matrixWorld.clone().invert()
  // The axis-aligned box of this oblique doorway extends a metre
  // behind a departing visitor. Test the four real corners instead.
  const corners=[]
  for(const x of [-width/2,width/2])for(const y of [-height/2,height/2])
    corners.push(new T.Vector3(x,y,0).applyMatrix4(door.matrixWorld))
  const frustum=new T.Frustum(),matrix=new T.Matrix4()
  let inView=true
  room.scene.add(door)
  const last=new T.Vector3(Infinity,0,0)
  const local=position=>position.clone().applyMatrix4(inverse)
  const direct=new T.PerspectiveCamera()
  const corner=new T.Vector3(),rotation=new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP,-yaw)
  // When even the corners of the view fit inside the jambs, a portal
  // texture would stretch a tiny crop across the final steps. Draw KV9
  // once to the actual screen, retaining the visitor's pitch and zoom.
  function fillsFrame(camera,p){
    if(p.z>2.8)return false
    for(const u of [-1,1])for(const v of [-1,1]){
      corner.set(u,v,0).unproject(camera).applyMatrix4(inverse).sub(p)
      if(corner.z>=0)return false
      const t=-p.z/corner.z
      if(Math.abs(p.x+corner.x*t)>width*.5-.12||Math.abs(p.y+corner.y*t)>height*.5-.08)return false
    }
    return true
  }
  let ancient=false,prepared=inside&&Promise.resolve(inside),disposed=false,claimed=false
  function light(hall){
    hall.era(ancient)
    hall.bowls.era(ancient)
    hall.illuminate.era(ancient)
    hall.detail.era(ancient)
  }
  function prepare(){
    if(!prepared){
      prepared=Promise.all([load().then(m=>m.createRoom(true)),import('./reading-light.js')]).then(async ([hall,lights])=>{
        if(disposed){dispose(hall);return}
        setup(hall,'kv9',lights)
        light(hall)
        const startEra=ancient
        // Warm the screen programs as well as the linear portal variant.
        await renderer.compileAsync(hall.scene,eye)
        if(ancient!==startEra)light(hall)
        if(disposed&&!claimed){dispose(hall);return}
        inside=hall
        room.scene.userData.refresh=true
        return hall
      }).catch(error=>{
        prepared=null
        console.warn('Entrance will load on arrival',error.message)
      })
    }
    return prepared
  }
  const stop=room.dispose
  room.dispose=()=>{
    disposed=true
    if(inside&&!claimed)dispose(inside)
    target.dispose()
    stop?.()
  }
  return {
    yaw,local,prepare,
    // A render target uses linear output, so the screen's valley shaders
    // do not cover the reverse view. Draw once before the opening fade
    // lifts, borrowing the same small target that will hold Corridor B.
    // Hide the gate so it cannot sample its own framebuffer.
    primeExit(camera){
      const previous=renderer.getRenderTarget()
      door.visible=false
      try{
        renderer.setRenderTarget(target)
        renderer.render(room.scene,camera)
        renderer.clear() // Leave the gate dark if the hall takes longer to load.
      }finally{
        renderer.setRenderTarget(previous)
        door.visible=true
      }
    },
    // The incoming portal cannot remain in the scene used by the
    // outgoing portal. Restore the original disposer before hand-off.
    detach(){
      disposed=true
      door.removeFromParent()
      door.geometry.dispose()
      door.material.dispose()
      target.dispose()
      room.dispose=stop
      room.door=null
      room.contact.invalidate()
      inside=prepared=null
    },
    get dirty(){return inView&&inside?.scene.userData.refresh},
    outside(x,z){return new T.Vector3(x,0,z).applyMatrix4(door.matrixWorld)},
    era(on){
      ancient=on
      if(inside)light(inside)
      room.scene.userData.refresh=true
    },
    async take(){
      const hall=await prepare()
      if(hall){
        claimed=true
        hall.upgrade()
      }
      return hall
    },
    render(camera){
      const p=local(camera.position)
      if(p.z<.04||p.z>36||Math.abs(p.x)>12){
        if(inside&&!claimed){
          dispose(inside)
          inside=prepared=null
          last.setScalar(Infinity)
        }
        return
      }
      // A visitor walking out faces away from the opening. Avoid an
      // invisible full-resolution draw of the entire tomb on the swap.
      camera.updateMatrixWorld()
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      inView=frustum.planes.every(plane=>corners.some(c=>plane.distanceToPoint(c)>=0))
      if(!inView)return
      if(!inside){prepare();return}
      const distance=p.z
      if(distance<11)inside.upgrade()
      inside.illuminate.update(performance.now())
      if(fillsFrame(camera,p)){
        const blend=1-T.MathUtils.smoothstep(distance,.14,.94)
        direct.copy(camera,false)
        direct.quaternion.premultiply(rotation)
        direct.position.set(T.MathUtils.lerp(p.x,T.MathUtils.clamp(p.x,-.79,.79),blend),
          T.MathUtils.lerp(p.y+1.64+height/2,3.37,blend),46.42+distance-.49*blend)
        inside.illuminate.resize(renderer)
        inside.scene.userData.refresh=false
        last.setScalar(Infinity)
        renderer.render(inside.scene,direct)
        return true
      }
      if(last.distanceToSquared(p)<.00002&&!inside.scene.userData.refresh)return
      last.copy(p)
      inside.scene.userData.refresh=false
      fitPortal(target,distance)
      eye.position.set(p.x,p.y+1.64+height/2,46.42+distance)
      eye.projectionMatrix.makePerspective(-width/2-p.x,width/2-p.x,height/2-p.y,-height/2-p.y,distance,125)
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
      const previous=renderer.getRenderTarget()
      renderer.setRenderTarget(target)
      inside.illuminate.resize(renderer,target)
      renderer.render(inside.scene,eye)
      renderer.setRenderTarget(previous)
      door.material.color.setScalar(.52+.48*(1-T.MathUtils.smoothstep(distance,.15,8)))
    }
  }
}

// The valley has already been built on a walk in. Keep the geometry
// with this visit and page its textures back in before a backwards
// crossing. A direct arrival still loads the exterior on demand.
export function outward(room,renderer,load,dispose,view=null){
  const eye=new T.PerspectiveCamera()
  const target=new T.WebGLRenderTarget(512,512)
  const opening=new T.Mesh(new T.PlaneGeometry(2.76,3.6),
    new T.MeshBasicMaterial({map:target.texture}))
  opening.position.set(0,3.47,46.418)
  opening.rotation.y=Math.PI
  opening.visible=false
  room.scene.add(opening)
  const frustum=new T.Frustum(),matrix=new T.Matrix4()
  const bounds=new T.Box3().setFromObject(opening)
  const last=new T.Vector3()
  let request,ancient=false,closed=false,prior=0
  function release(){
    if(view)dispose(view)
    view=null
    opening.visible=false
    target.dispose()
  }
  const stop=room.dispose
  room.dispose=()=>{
    closed=true
    release()
    stop?.()
  }
  function prepare(){
    if(!request){
      request=load().then(m=>m.createValley(renderer)).then(valley=>{
        if(closed){dispose(valley);return}
        view=valley
        view.era(ancient)
        room.scene.userData.refresh=true
      }).catch(error=>console.warn('Loading the valley on exit',error.message))
        .finally(()=>{request=null})
    }
    return request
  }
  return {
    detach(){
      closed=true
      opening.removeFromParent()
      opening.geometry.dispose()
      opening.material.dispose()
      target.dispose()
      room.dispose=stop
      room.outside=null
      room.contact.invalidate()
      room.detail.enable(false)
    },
    era(on){
      ancient=on
      view?.era(on)
      last.setScalar(0)
    },
    async take(){
      if(request)await request
      const valley=view
      valley?.resume()
      view=null
      return valley
    },
    render(camera){
      const p=camera.position
      const d=opening.position.z-p.z
      const returning=d<prior-.0001
      prior=d
      if(d>19){
        if(view&&opening.visible)target.dispose()
        opening.visible=false
        view?.suspend()
        return
      }
      if(d>16)return
      // A visitor backing out never sees the doorway in the frustum.
      // Use the last eight metres to prepare its reverse side as well.
      if(d<8&&returning){
        if(view)view.resume()
        else prepare()
      }
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      if(!frustum.intersectsBox(bounds))return
      if(!view){prepare();return}
      view.resume()
      if(last.distanceToSquared(p)<.00002&&opening.visible&&!view.scene.userData.refresh)return
      view.scene.userData.refresh=false
      const {yaw,origin,width,height}=view.gate
      last.copy(p)
      opening.visible=true
      fitPortal(target,d)
      const dy=p.y-opening.position.y
      eye.position.set(p.x,dy,-d).applyAxisAngle(T.Object3D.DEFAULT_UP,yaw)
      eye.position.add(new T.Vector3(...origin))
      eye.rotation.y=yaw+Math.PI
      eye.projectionMatrix.makePerspective(-width/2+p.x,width/2+p.x,height/2-dy,-height/2-dy,d,2450)
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
      const previous=renderer.getRenderTarget()
      renderer.setRenderTarget(target)
      renderer.render(view.scene,eye)
      renderer.setRenderTarget(previous)
    }
  }
}
