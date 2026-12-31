import * as T from 'three'

// Draw the scene beyond an open gate straight onto the screen. It used to
// pass through a texture of three fixed heights, which magnified KV9 up to
// twice on the way down the stairs, changed sharpness at each step and
// needed a second set of shader programs. Now the far scene is painted
// first, inside the rectangle that holds the gate. The gate itself then
// writes only its depth, so nothing behind it can cover the opening while
// posts and rails in front still do. Both sides share one antialiased frame.
const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4()
const crop=new T.Matrix4(),point=new T.Vector4(),area=new T.Vector4(),size=new T.Vector2()
const clearColor=new T.Color()

// The colour multiplies whatever is already on screen. White leaves the
// view alone and black is a closed, unlit gate. Both directions share one
// material, so turning round just inside has no shader left to compile.
const glass=new T.MeshBasicMaterial({
  blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
})

export function doorway(renderer,width,height){
  const hole=new T.Mesh(new T.PlaneGeometry(width,height),glass)
  hole.renderOrder=-1
  const eye=new T.PerspectiveCamera(),lens=new T.PerspectiveCamera()
  eye.cullingLens=lens
  const shade=new T.Scene()
  let veil

  function corners(){
    const out=[]
    hole.updateWorldMatrix(true,false)
    for(const x of [-width/2,width/2])for(const y of [-height/2,height/2])
      out.push(new T.Vector3(x,y,0).applyMatrix4(hole.matrixWorld))
    return out
  }
  // The gate's rectangle in normalized screen coordinates, two pixels proud.
  function bound(camera,edges){
    let x0=1,y0=1,x1=-1,y1=-1
    for(const c of edges){
      point.set(c.x,c.y,c.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
      if(point.w<.05)return area.set(-1,-1,1,1)
      const x=point.x/point.w,y=point.y/point.w
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
    }
    renderer.getDrawingBufferSize(size)
    const px=4/size.x,py=4/size.y
    return area.set(Math.max(-1,x0-px),Math.max(-1,y0-py),Math.min(1,x1+px),Math.min(1,y1+py))
  }
  // Move the near plane onto the gate, whatever the angle of the view, so
  // the ground and masonry on this side of it stay out of the picture.
  // Eric Lengyel, "Oblique View Frustum Depth Projection and Clipping".
  function clipAtGate(at,normal){
    plane.setFromNormalAndCoplanarPoint(normal,at).applyMatrix4(eye.matrixWorldInverse)
    if(plane.constant>-.02)return // The eye has reached the opening.
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    const e=eye.projectionMatrix.elements
    q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14])
    clip.multiplyScalar(2/clip.dot(q))
    e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  }
  return {
    hole,corners,
    // place(eye) puts the visitor's eye into the far scene. The gate there
    // stands at `at` and `normal` points away from the visitor. Returns false
    // with the screen untouched if the gate is just out of the picture.
    paint(camera,{host,scene,edges,at,normal,far,place,full=false}){
      eye.copy(camera,false)
      eye.near=.035;eye.far=far
      eye.updateProjectionMatrix()
      place(eye)
      eye.updateMatrixWorld()
      if(full)area.set(-1,-1,1,1);else bound(camera,edges)
      // Cull against the gate rather than the whole screen. Keep that lens
      // free of the slanted near plane, which has no use for a bounding box.
      const w=area.z-area.x,h=area.w-area.y
      if(w<=0||h<=0)return false
      lens.copy(eye,false)
      crop.set(2/w,0,0,-(area.z+area.x)/w, 0,2/h,0,-(area.w+area.y)/h, 0,0,1,0, 0,0,0,1)
      lens.projectionMatrix.premultiply(crop)
      lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
      lens.updateMatrixWorld()
      clipAtGate(at,normal)

      renderer.getClearColor(clearColor)
      if(host.background)renderer.setClearColor(host.background)
      renderer.clear()
      renderer.setClearColor(clearColor)
      if(!full){
        renderer.getDrawingBufferSize(size)
        const ratio=renderer.getPixelRatio()
        const x=Math.floor((area.x*.5+.5)*size.x),y=Math.floor((area.y*.5+.5)*size.y)
        renderer.setScissor(x/ratio,y/ratio,(Math.ceil((area.z*.5+.5)*size.x)-x)/ratio,(Math.ceil((area.w*.5+.5)*size.y)-y)/ratio)
        renderer.setScissorTest(true)
      }
      try{
        renderer.render(scene,eye)
        renderer.clearDepth()
      }finally{renderer.setScissorTest(false)}
      return true
    },
    // When the opening is wider than the view there is no host to draw.
    // Its shade still has to match the step before.
    shade(camera){
      if(!veil){
        veil=new T.Mesh(hole.geometry,hole.material)
        veil.matrixAutoUpdate=false
        veil.matrix.copy(hole.matrixWorld)
        veil.matrixWorldNeedsUpdate=true
        shade.add(veil)
      }
      renderer.autoClear=false
      try{renderer.render(shade,camera)}finally{renderer.autoClear=true}
    },
    dispose(){
      hole.removeFromParent()
      hole.geometry.dispose()
    }
  }
}
