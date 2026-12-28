import * as T from 'three'

// Retain the proportions of the opening and allocate enough pixels
// for a view from the bottom step. Reuse one target in each direction.
function fitPortal(target,distance){
  const h=distance>7?640:distance>2.8?1024:innerWidth<700?1536:1920
  target.setSize(h*.78125,h)
}

// Frame an actual view into KV9 on the plane of the open gate. The asymmetric
// frustum has its near plane at the jambs. Looking through the door from the
// side reveals the opposite wall and obeys the stair descent into Gate B.
export function threshold(room,renderer,load,dispose){
  const {origin,width,height,yaw}=room.gate
  const eye=new T.PerspectiveCamera()
  const target=new T.WebGLRenderTarget(512,512)
  const door=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:target.texture}))
  door.name='threshold'
  door.position.fromArray(origin)
  door.rotation.y=yaw
  door.updateMatrixWorld()
  const inverse=door.matrixWorld.clone().invert()
  room.scene.add(door)
  const last=new T.Vector3(Infinity,0,0)
  const local=position=>position.clone().applyMatrix4(inverse)
  let ancient=false,prepared,inside,disposed=false,claimed=false
  function prepare(){
    if(!prepared){
      prepared=load().then(m=>m.createRoom(true)).then(hall=>{
        if(disposed&&!claimed){dispose(hall);return}
        inside=hall
        hall.era(ancient)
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
    yaw,local,
    outside(x,z){return new T.Vector3(x,0,z).applyMatrix4(door.matrixWorld)},
    era(on){
      ancient=on
      inside?.era(on)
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
      if(p.z<.04||p.z>36||Math.abs(p.x)>12)return
      if(!inside){prepare();return}
      const distance=p.z
      if(distance<6)inside.upgrade()
      if(last.distanceToSquared(p)<.00002&&!inside.scene.userData.refresh)return
      last.copy(p)
      inside.scene.userData.refresh=false
      fitPortal(target,distance)
      eye.position.set(p.x,p.y+1.64+height/2,46.42+distance)
      eye.projectionMatrix.makePerspective(-width/2-p.x,width/2-p.x,height/2-p.y,-height/2-p.y,distance,125)
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
      const previous=renderer.getRenderTarget()
      renderer.setRenderTarget(target)
      renderer.render(inside.scene,eye)
      renderer.setRenderTarget(previous)
      door.material.color.setScalar(.52+.48*(1-T.MathUtils.smoothstep(distance,.15,8)))
    }
  }
}

// Reverse the projection for the view up the entry steps. Only allocate
// the outdoor scene when the visitor looks back towards the entrance.
export function outward(room,renderer,load,dispose){
  const eye=new T.PerspectiveCamera()
  const target=new T.WebGLRenderTarget(512,512)
  const opening=new T.Mesh(new T.PlaneGeometry(2.76,3.6),
    new T.MeshBasicMaterial({map:target.texture}))
  opening.position.set(0,3.47,46.418)
  opening.rotation.y=Math.PI
  opening.visible=false
  room.scene.add(opening)
  const direction=new T.Vector3()
  const last=new T.Vector3()
  let view,request,ancient=false,closed=false
  function release(){
    if(view)dispose(view)
    view=null
    opening.visible=false
  }
  const stop=room.dispose
  room.dispose=()=>{
    closed=true
    release()
    target.dispose()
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
    era(on){
      ancient=on
      view?.era(on)
      last.setScalar(0)
    },
    async take(){
      if(request)await request
      const valley=view
      view=null
      return valley
    },
    render(camera){
      const p=camera.position
      const d=opening.position.z-p.z
      if(d>19){if(view)release();return}
      if(camera.getWorldDirection(direction).z<-.12||d>16)return
      if(!view){prepare();return}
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
