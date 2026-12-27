import * as T from 'three'

// Frame an actual view into KV9 on the plane of the open gate. The asymmetric
// frustum has its near plane at the jambs. Looking through the door from the
// side reveals the opposite wall and obeys the stair descent. This is a
// spatial shortcut to E, omitting the unmodelled upper corridors.
export function threshold(room,renderer,load,dispose){
  const {origin,width,height,yaw}=room.gate
  const eye=new T.PerspectiveCamera()
  const target=new T.WebGLRenderTarget(512,512)
  const door=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:target.texture}))
  door.position.fromArray(origin)
  door.rotation.y=yaw
  door.updateMatrixWorld()
  const inverse=door.matrixWorld.clone().invert()
  room.scene.add(door)
  const last=new T.Vector3(Infinity,0,0)
  const local=position=>position.clone().applyMatrix4(inverse)
  let prepared,inside,disposed=false,claimed=false
  function prepare(){
    if(!prepared){
      prepared=load().then(m=>m.createRoom(true)).then(hall=>{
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
    yaw,local,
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
      const resolution=distance>6?512:1024
      target.setSize(resolution,resolution)
      eye.position.set(p.x,p.y+.27+height/2,5.26+distance)
      eye.projectionMatrix.makePerspective(-width/2-p.x,width/2-p.x,height/2-p.y,-height/2-p.y,distance,92)
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
      const previous=renderer.getRenderTarget()
      renderer.setRenderTarget(target)
      renderer.render(inside.scene,eye)
      renderer.setRenderTarget(previous)
      door.material.color.setScalar(.52+.48*(1-T.MathUtils.smoothstep(distance,.15,8)))
    }
  }
}
