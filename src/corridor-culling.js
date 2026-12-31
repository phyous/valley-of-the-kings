import * as T from 'three'

// All permanent KV9 geometry is in world metres. The original material
// batches span up to 90 m, so a sphere test can admit the entire tomb
// even when the eye faces a wall at arm's length. Keep the shared vertices
// (including baked illumination) and draw one contiguous range per material.
const slices=new WeakMap()
function partition(g){
  if(slices.has(g))return slices.get(g)
  if(!g.boundingBox)g.computeBoundingBox()
  const box=g.boundingBox,idx=g.index.array,xyz=g.attributes.position.array
  const parts=[]
  if(idx.length>6000&&box.max.z-box.min.z>2.5){
    const start=Math.floor(box.min.z)
    const bins=Array.from({length:1+Math.ceil(box.max.z-start)},()=>({
      box:new T.Box3(),first:0,count:0
    }))
    const keys=new Uint16Array(idx.length/3)
    const v=new T.Vector3()
    for(let i=0;i<idx.length;i+=3){
      const key=Math.floor((xyz[3*idx[i]+2]+xyz[3*idx[i+1]+2]+xyz[3*idx[i+2]+2])/3)-start
      const bin=bins[key]
      keys[i/3]=key
      bin.count+=3
      // Use the full extent even for triangles crossing several bins.
      for(let j=i;j<i+3;j++)bin.box.expandByPoint(v.fromArray(xyz,3*idx[j]))
    }
    let offset=0
    for(const bin of bins)if(bin.count){
      bin.cursor=bin.first=offset
      offset+=bin.count
      parts.push(bin)
    }
    const sorted=new idx.constructor(idx.length)
    for(let i=0;i<idx.length;i+=3){
      const bin=bins[keys[i/3]]
      sorted[bin.cursor++]=idx[i]
      sorted[bin.cursor++]=idx[i+1]
      sorted[bin.cursor++]=idx[i+2]
    }
    idx.set(sorted)
    g.index.needsUpdate=true
  }
  const result={box,parts}
  slices.set(g,result)
  return result
}

export function limitCorridor(scene,meshes){
  const groups=[]
  for(const mesh of meshes){
    const g=mesh.geometry
    if(!g.index||g.groups.length)continue
    const {box,parts}=partition(g)
    groups.push({mesh,g,box,parts})
  }
  const frustum=new T.Frustum(),matrix=new T.Matrix4(),eye=new T.Vector3()
  const masked=[],ranged=[]
  const visible=box=>frustum.intersectsBox(box)
  // Applies independently to the live eye, portal, contact depth and
  // speculative detail camera. Restore before any CPU story raycasts.
  scene.onBeforeRender=(_renderer,_scene,camera)=>{
    eye.setFromMatrixPosition(camera.matrixWorld)
    // Through a doorway the picture is only as wide as the opening.
    const lens=camera.cullingLens??camera
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(lens.projectionMatrix,camera.matrixWorldInverse))
    // Leave room for relief displacement at the silhouette and for
    // derivatives in the last quad at the edge of the viewport.
    for(const plane of frustum.planes)plane.constant+=.25
    const limit=scene.userData.maxDepth
    if(limit<camera.far){
      const far=frustum.planes[4]
      far.constant=limit-far.normal.dot(eye)
    }
    for(const item of groups){
      const {mesh,g,box,parts}=item
      if(!mesh.visible)continue
      if(visible(box)){
        if(!parts.length)continue
        let i=0,j=parts.length-1
        while(i<=j&&!visible(parts[i].box))i++
        if(i<=j){
          while(j>i&&!visible(parts[j].box))j--
          const count=parts[j].first+parts[j].count-parts[i].first
          // A view down the entire passage gains little from slicing.
          // Keep the original draw on long, nearly complete sightlines.
          if(count>.92*g.index.count)continue
          g.setDrawRange(parts[i].first,count)
          ranged.push(g)
          continue
        }
      }
      mesh.visible=false
      masked.push(mesh)
    }
  }
  scene.onAfterRender=()=>{
    for(const mesh of masked)mesh.visible=true
    for(const g of ranged)g.setDrawRange(0,Infinity)
    masked.length=ranged.length=0
  }
}
