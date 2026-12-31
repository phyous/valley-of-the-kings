import * as T from 'three'

// The terrain and rocks span the entire valley, so their bounding spheres
// almost always pass Three's frustum test, even inside the entrance cut.
// Sort large opaque batches once by two planes facing KV 9. At draw time
// shift both planes to contain the whole frustum and reject only a suffix.
// All cameras, including portal and depth cameras, keep their own bounds.
// No extra draws, buffer updates, reduced meshes or camera-specific copies.
export function valleyCull(scene,gate){
  const [x,,z]=gate.origin
  const a=-Math.sin(gate.yaw),b=-Math.cos(gate.yaw)
  const left=(u,v)=>(u-x)*(a+b*.58)+(v-z)*(b-a*.58)
  const right=(u,v)=>(u-x)*(a-b*.58)+(v-z)*(b+a*.58)
  const bin=d=>Math.max(0,Math.min(127,Math.floor(40-d*.5)))
  const batches=[]
  for(const obj of scene.children){
    const g=obj.geometry,rocks=obj.isInstancedMesh
    const count=rocks?obj.count:(g.index?.count||0)/3
    if(count<(rocks?100:30000))continue
    const bucket=new Uint8Array(count),ends=new Uint32Array(128)
    const add=(i,d)=>{const j=bin(d);bucket[i]=j;ends[j]++}
    if(rocks){
      // A transformed sphere encloses every face, including tilted edges.
      // The plane normals have length 1.156, rounded up here.
      const m=new T.Matrix4(),s=new T.Sphere()
      g.computeBoundingSphere()
      for(let i=0;i<count;i++){
        obj.getMatrixAt(i,m)
        s.copy(g.boundingSphere).applyMatrix4(m)
        const {x,z}=s.center
        add(i,Math.min(left(x,z),right(x,z))+1.16*s.radius)
      }
    }else{
      // The maximum on each plane can occur at a different vertex.
      const p=g.attributes.position.array,indices=g.index.array
      for(let i=0;i<count;i++){
        const j=indices[i*3]*3,k=indices[i*3+1]*3,l=indices[i*3+2]*3
        add(i,Math.min(
          Math.max(left(p[j],p[j+2]),left(p[k],p[k+2]),left(p[l],p[l+2])),
          Math.max(right(p[j],p[j+2]),right(p[k],p[k+2]),right(p[l],p[l+2]))))
      }
    }
    for(let i=1;i<ends.length;i++)ends[i]+=ends[i-1]
    // Stable counting sort keeps adjacent faces together within a band.
    function sort(array,stride){
      const head=new Uint32Array(128),source=array.slice()
      head.set(ends.subarray(0,127),1)
      for(let i=0;i<count;i++){
        const start=head[bucket[i]]++*stride
        for(let j=0;j<stride;j++)array[start+j]=source[i*stride+j]
      }
    }
    if(rocks){
      sort(obj.instanceMatrix.array,16)
      sort(obj.instanceColor.array,3)
      obj.computeBoundingSphere()
    }else sort(g.index.array,3)
    batches.push({obj,rocks,ends})
  }
  const p=new T.Vector3()
  scene.onBeforeRender=(_renderer,_scene,camera)=>{
    let distance=Infinity
    // Each plane reaches its minimum on a corner. Include a safety
    // margin and retain all geometry for both baked shadow maps.
    if(camera.isOrthographicCamera)distance=-Infinity
    else for(let i=0;i<8;i++){
      p.set(i&1?1:-1,i&2?1:-1,i&4?1:-1).unproject(camera.cullingLens??camera)
      distance=Math.min(distance,left(p.x,p.z),right(p.x,p.z))
    }
    const n=bin(distance-.05)
    for(const {obj,rocks,ends} of batches){
      if(rocks)obj.count=ends[n]
      else obj.geometry.setDrawRange(0,ends[n]*3)
    }
  }
}
