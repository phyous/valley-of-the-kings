import * as T from 'three'
import {doorway} from './doorway.js'
import {night} from './night.js'

// The exterior gate and the walkable deck overlap by 49 cm. Correct
// the stride by the derivative of the same blend used by the camera.
// Otherwise the last half metre appears to move nearly twice as fast.
const seam=.49,from=.14,to=.94
function stride(distance){
  const t=T.MathUtils.clamp((distance-from)/(to-from),0,1)
  return 1/(1+seam*6*t*(1-t)/(to-from))
}

// Frame an actual view into KV9 in the open gate. Looking through the door
// from the side reveals the opposite wall and obeys the slope into Gate B.
export function threshold(room,renderer,load,dispose,setup,inside=null){
  const {origin,width,height,yaw}=room.gate
  const door=doorway(renderer,width,height),{hole}=door
  hole.name='threshold'
  hole.position.fromArray(origin)
  hole.rotation.y=yaw
  // Leave the gate dark until the hall has loaded.
  hole.material.color.setScalar(inside?1:0)
  inside?.detail.rest?.()
  room.scene.add(hole)
  // The axis-aligned box of this oblique doorway extends a metre
  // behind a departing visitor. Test the four real corners instead.
  const corners=door.corners()
  const inverse=hole.matrixWorld.clone().invert()
  const frustum=new T.Frustum(),matrix=new T.Matrix4()
  const local=position=>position.clone().applyMatrix4(inverse)
  const corner=new T.Vector3(),rotation=new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP,-yaw)
  const gate=new T.Vector3(0,3.47,46.42),inward=new T.Vector3(0,0,-1)
  let inView=true,full=false,looked=0
  // When even the corners of the view fit inside the jambs, nothing of the
  // valley is left to draw.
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
  // The visitor's own eye in the hall, with the same pitch and zoom. The
  // last step settles onto the walkable deck.
  function place(eye){
    const p=local(eye.position),distance=p.z
    const blend=1-T.MathUtils.smoothstep(distance,from,to)
    eye.quaternion.premultiply(rotation)
    eye.position.set(T.MathUtils.lerp(p.x,T.MathUtils.clamp(p.x,-.79,.79),blend),
      T.MathUtils.lerp(p.y+1.64+height/2,3.37,blend),46.42+distance-seam*blend)
  }
  let ancient=false,prepared=inside&&Promise.resolve(inside),disposed=false,claimed=false
  function light(hall){
    hall.era(ancient)
    hall.bowls.era(ancient)
    hall.detail.era(ancient)
    return hall.illuminate.era(ancient)
  }
  function prepare(progress){
    if(!prepared){
      const options={preview:true,renderer,progress:n=>progress?.(.3*n)}
      prepared=Promise.all([load().then(m=>m.createRoom(options)),import('./reading-light.js')]).then(async ([hall,lights])=>{
        if(disposed){dispose(hall);return}
        setup(hall,'kv9',lights)
        const startEra=ancient
        // Decode the approach while the driver builds the screen programs.
        // Don't start a full tomb upgrade on the visitor's first steps.
        let ready=.3,pictures=0,detail=0
        const report=()=>progress?.(ready+.18*pictures+.24*detail)
        // Probe from just beyond the reveal. From the seam itself a
        // sideways look only sees the bare sides of the door frame.
        const entry=new T.PerspectiveCamera(innerHeight>innerWidth*1.2?82:65,innerWidth/innerHeight,.035,92)
        entry.rotation.order='YXZ'
        entry.position.fromArray(hall.move(0,44.7))
        entry.rotation.x=.13
        entry.updateMatrixWorld()
        await Promise.all([
          light(hall).then(()=>{ready+=.1;report()}),
          hall.prepareEntrance(f=>{pictures=f;report()}),
          hall.detail.prepare(46.1,f=>{detail=f;report()},entry,1),
          renderer.compileAsync(hall.scene,entry).then(()=>{ready+=.18;report()})
        ])
        if(ancient!==startEra)await light(hall)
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
    door.dispose()
    stop?.()
  }
  return {
    yaw,local,prepare,stride,
    // The hall must leave this scene before the valley moves behind the
    // outgoing gate. Restore the original disposer before hand-off.
    detach(){
      disposed=true
      door.dispose()
      room.dispose=stop
      room.door=null
      room.contact?.invalidate()
      inside=prepared=null
    },
    get dirty(){return inView&&inside?.scene.userData.refresh},
    outside(x,z){return new T.Vector3(x,0,z).applyMatrix4(hole.matrixWorld)},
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
    // What this camera sees of the hall: nothing, 'part' or the 'full' frame.
    look(camera){
      const p=local(camera.position)
      if(p.z<.04||p.z>36||Math.abs(p.x)>12){
        if(inside&&!claimed){
          dispose(inside)
          inside=prepared=null
          hole.material.color.setScalar(0)
        }
        return
      }
      // A visitor walking out faces away from the opening. Avoid an
      // invisible draw of the entire tomb on the swap.
      camera.updateMatrixWorld()
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      inView=frustum.planes.every(plane=>corners.some(c=>plane.distanceToPoint(c)>=0))
      if(!inView)return
      if(!inside){prepare();return}
      // Lamps that are still fading ask for the next frame here.
      inside.scene.userData.refresh=false
      inside.illuminate.update(performance.now())
      // Its walls keep coming into focus while the visitor stands outside.
      const now=performance.now(),dt=Math.min(.05,(now-looked)/1000)
      looked=now
      if(inside.settleViews?.(dt)|inside.detail?.settleFields?.(dt))inside.scene.userData.refresh=true
      const k=T.MathUtils.smoothstep(p.z,.15,8)
      // Against the glare of day the passage is dim. By night it is gold.
      if(night)hole.material.color.setRGB(1,1-.15*k,1-.43*k)
      else hole.material.color.setScalar(1-.48*k)
      full=fillsFrame(camera,p)
      return full?'full':'part'
    },
    paint(camera){
      inside.illuminate.resize(renderer)
      const painted=door.paint(camera,{host:room.scene,scene:inside.scene,edges:corners,at:gate,normal:inward,far:125,place,full})
      if(full)door.shade(camera)
      return painted
    }
  }
}

// The valley has already been built on a walk in. Keep the geometry
// with this visit and page its textures back in before a backwards
// crossing. A direct arrival still loads the exterior on demand.
export function outward(room,renderer,load,dispose,view=null){
  const door=doorway(renderer,2.76,3.6),opening=door.hole
  opening.position.set(0,3.47,46.418)
  opening.rotation.y=Math.PI
  opening.name='daylight'
  opening.visible=false
  room.scene.add(opening)
  // Eyes used to lamplight see the gate as a white blaze, with a halo that
  // creeps over the jambs. Close to it the valley takes its colours back.
  const blaze=new T.Mesh(new T.PlaneGeometry(2.76,3.6),new T.MeshBasicMaterial({color:night?0x0a1120:0xf7faff,transparent:true,toneMapped:false,side:T.DoubleSide}))
  const halo=new T.Mesh(new T.PlaneGeometry(9,9),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{power:{value:0}},
    vertexShader:'varying vec2 p;void main(){p=(uv-.5)*9.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float power;
      void main(){
        float d=length(max(abs(p)-vec2(1.2,1.6),0.));
        gl_FragColor=vec4(vec3(.80,.88,1.)*power*exp(-d*1.9)*(1.-smoothstep(2.6,4.4,length(p))),1.);
      }`
  }))
  blaze.position.set(0,3.47,46.40)
  halo.position.set(0,3.47,45.2)
  halo.renderOrder=5
  for(const mesh of [blaze,halo]){mesh.name='daylight';mesh.raycast=()=>{};mesh.frustumCulled=true;room.scene.add(mesh)}
  function expose(d,open){
    blaze.visible=d>.5&&(!open||d>7)
    blaze.material.opacity=open?T.MathUtils.smoothstep(d,7,17):1
    halo.visible=!night&&d>3
    halo.material.uniforms.power.value=.42*T.MathUtils.smoothstep(d,3,14)
  }
  const corners=door.corners()
  const frustum=new T.Frustum(),matrix=new T.Matrix4()
  const bounds=new T.Box3().setFromObject(opening)
  const turn=new T.Quaternion(),gate=new T.Vector3(),outside=new T.Vector3()
  let request,ancient=false,closed=false,prior=0,inView=false,leaving=false,near=true
  function release(){
    if(view)dispose(view)
    view=null
    opening.visible=false
  }
  const stop=room.dispose
  room.dispose=()=>{
    closed=true
    release()
    door.dispose()
    for(const mesh of [blaze,halo]){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose()}
    stop?.()
  }
  function place(eye){
    const {yaw}=view.gate,p=eye.position
    turn.setFromAxisAngle(T.Object3D.DEFAULT_UP,yaw)
    eye.quaternion.premultiply(turn)
    p.set(p.x,p.y-opening.position.y,p.z-opening.position.z).applyQuaternion(turn).add(gate)
  }
  function prepare(progress){
    if(!request){
      request=load().then(m=>m.createValley(renderer,progress,false)).then(valley=>{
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
    // A deep link near Gate B can expose the valley on the very first
    // turn. Build and draw that view behind the loader, just as we warm
    // the opposite direction when walking in. Deeper starts stay lazy.
    async primeExit(camera,progress){
      if(view||opening.position.z-camera.position.z>=8)return
      await prepare(progress)
      if(closed||!view)return
      await view.ready
      if(closed||!view)return
      const exit=camera.clone()
      exit.rotation.set(0,Math.PI,0)
      exit.clearViewOffset()
      exit.updateMatrixWorld()
      if(this.look(exit))this.paint(exit)
    },
    refineScenery(still){
      if(!view||!inView)return
      view.refineScenery(still)
      if(still&&view.scene.userData.refresh)room.scene.userData.refresh=true
    },
    detach(){
      closed=true
      door.dispose()
      room.dispose=stop
      room.outside=null
      room.contact?.invalidate()
    },
    era(on){
      ancient=on
      view?.era(on)
    },
    // After a lost context the valley starts again from its small maps, and
    // the next look at the gate bakes its shadows.
    forget(){view?.suspend()},
    async take(){
      if(request)await request
      const valley=view
      valley?.resume()
      view=null
      return valley
    },
    get dirty(){return inView&&view?.scene.userData.refresh},
    look(camera){
      const p=camera.position
      const d=opening.position.z-p.z
      inView=false
      if(Math.abs(d-prior)>.0001)leaving=d<prior
      prior=d
      expose(d,!!view&&d<=16)
      if(d>19){
        opening.visible=false
        if(leaving&&d<24)view?.wake()
        else view?.suspend()
        return
      }
      // A visitor backing out never sees the doorway in the frustum.
      // Use the last eight metres to prepare its reverse side as well.
      if(leaving&&d<8&&!view)prepare()
      // The outdoor pictures need their full size only from the last steps.
      if(d<4)near=true
      else if(d>4.6)near=false
      if(!near)view?.recede()
      else if(leaving)view?.resume()
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      if(!frustum.intersectsBox(bounds))return
      if(!view){if(d<=16)prepare();return}
      if(d>16&&view.dormant)return
      inView=true
      view.resume(near)
      opening.visible=true
      opening.material.color.setScalar(1)
      return 'part'
    },
    paint(camera){
      const {yaw,origin}=view.gate
      view.scene.userData.refresh=false
      gate.fromArray(origin)
      outside.set(Math.sin(yaw),0,Math.cos(yaw))
      // From the dark passage the open air is overexposed.
      view.contactInputs.glare.value=1
      try{
        return door.paint(camera,{host:room.scene,scene:view.scene,edges:corners,at:gate,normal:outside,far:2450,place})
      }finally{view.contactInputs.glare.value=0}
    }
  }
}
