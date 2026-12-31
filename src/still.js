import * as T from 'three'
import {sceneDepth} from './contact.js'

// Dust drifts through a room that is otherwise at rest. Redrawing all of it
// twenty times a second kept a phone in the hand as busy as one on the move,
// and that heat came back as dropped frames later. Keep the finished picture
// and draw only the drifting layers over it.
//
// The layers still have to pass behind rails and pillars. The canvas cannot
// lend its own depth, so they compare themselves with one depth pass of the
// same camera while `covered` is set.
export const cover={covered:{value:0},depths:{value:null},canvasSize:{value:new T.Vector2(1,1)}}
export const coverTest=`
  uniform float covered;
  uniform sampler2D depths;
  uniform vec2 canvasSize;
  void hideBehindScene(){
    if(covered>.5&&gl_FragCoord.z>texture2D(depths,gl_FragCoord.xy/canvasSize).r)discard;
  }
`
export function stillFrame(renderer){
  const size=new T.Vector2(),picture={value:null}
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{picture},depthTest:false,depthWrite:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D picture;void main(){gl_FragColor=texelFetch(picture,ivec2(gl_FragCoord.xy),0);}'
  }))
  quad.frustumCulled=false
  quad.renderOrder=-1
  const layers=new T.Scene()
  let copy,depth,shown=0,checked=false
  // One row through the middle of the screen, for a single check that this
  // browser can really copy its canvas. Failing that, keep redrawing.
  const row=()=>{
    const gl=renderer.getContext(),out=new Uint8Array(size.x*4)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
    gl.readPixels(0,size.y>>1,size.x,1,gl.RGBA,gl.UNSIGNED_BYTE,out)
    return out
  }
  return {
    valid:false,works:true,
    // Call directly after drawing the scene without its drifting layers.
    capture(room,camera,drifting){
      renderer.getDrawingBufferSize(size)
      if(copy?.image.width!==size.x||copy.image.height!==size.y){
        copy?.dispose()
        copy=new T.FramebufferTexture(size.x,size.y)
        // The canvas has no alpha channel to copy from.
        copy.format=T.RGBFormat
        copy.internalFormat='RGB8'
        copy.minFilter=copy.magFilter=T.NearestFilter
        copy.generateMipmaps=false
        picture.value=copy
      }
      const before=checked?null:row()
      renderer.copyFramebufferToTexture(copy)
      layers.clear()
      layers.add(quad)
      if(before){
        checked=true
        renderer.render(layers,camera)
        const after=row()
        this.works=before.every((v,i)=>Math.abs(v-after[i])<3)
        if(!this.works){console.warn('This browser cannot keep a still picture');return}
      }
      for(const layer of drifting){
        // Shares its geometry and material with the one in the room.
        const twin=layer.clone(false)
        twin.visible=true
        layers.add(twin)
      }
      depth??=sceneDepth(renderer,()=>1)
      cover.depths.value=depth.render(room.scene,camera)
      this.valid=true
    },
    show(camera){
      cover.canvasSize.value.copy(size)
      cover.covered.value=1
      shown=performance.now()
      try{renderer.render(layers,camera)}finally{cover.covered.value=0}
    },
    // A longer walk needs the 31 MB for the walls ahead.
    release(force=false){
      if(!copy||!force&&performance.now()-shown<1500)return
      this.valid=false
      copy.dispose()
      depth?.dispose()
      copy=depth=cover.depths.value=picture.value=null
    }
  }
}
