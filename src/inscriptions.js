import * as T from 'three'
export {passages} from './passages.js'

// Map photographed passages back to the actual triangle UVs. A passage on a
// rolled ceiling or a repeated panel can occur more than once in the model.
function tiles(mesh){
  const material=mesh.material
  const map=material.map||material.uniforms?.surface?.value||material.uniforms?.pigment?.value
  return map?.wrapS===T.MirroredRepeatWrapping?2:map?.wrapS===T.RepeatWrapping?1:0
}
function span(a,b,tile,wrap){
  return wrap===2&&tile%2?[tile+1-b,tile+1-a]:[tile+a,tile+b]
}
export function placements(mesh,rows){
  const g=mesh.geometry,uv=g.attributes.uv,pos=g.attributes.position
  const wrap=tiles(mesh),candidates=[]
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const count=g.index?.count??pos.count
  const index=i=>g.index?g.index.array[i]:i
  // Skip geometry outside the photographic crop, including end caps on
  // surfaces assembled from several separate strips of the same photograph.
  let minU=0,maxU=0,minV=0,maxV=0
  if(wrap)for(let i=0;i<uv.count;i++){
    minU=Math.min(minU,Math.floor(uv.getX(i)))
    maxU=Math.max(maxU,Math.ceil(uv.getX(i))-1)
    minV=Math.min(minV,Math.floor(uv.getY(i)))
    maxV=Math.max(maxV,Math.ceil(uv.getY(i))-1)
  }
  for(const row of rows){
    for(let x=minU;x<=maxU;x++)for(let y=minV;y<=maxV;y++){
      const [l,r]=span(row[1],row[3],x,wrap)
      const [lo,hi]=span(1-row[4],1-row[2],y,wrap)
      candidates.push({row,mesh,box:new T.Vector4(l,lo,r,hi),u:(l+r)/2,v:(lo+hi)/2})
    }
  }
  const output=[]
  for(let i=0;i<count;i+=3){
    const ia=index(i),ib=index(i+1),ic=index(i+2)
    const u=uv.getX(ia),v=uv.getY(ia)
    const du=uv.getX(ib)-u,dv=uv.getY(ib)-v,eu=uv.getX(ic)-u,ev=uv.getY(ic)-v
    const det=du*ev-eu*dv
    if(Math.abs(det)<1e-12)continue
    const min=Math.min(v,v+dv,v+ev)-1e-6,max=Math.max(v,v+dv,v+ev)+1e-6
    for(const entry of candidates){
      if(entry.v<min||entry.v>max)continue
      const x=entry.u-u,y=entry.v-v
      const s=(x*ev-y*eu)/det,t=(y*du-x*dv)/det
      if(s<-.00001||t<-.00001||s+t>1.00001)continue
      a.fromBufferAttribute(pos,ia)
      b.fromBufferAttribute(pos,ib).sub(a)
      c.fromBufferAttribute(pos,ic).sub(a)
      const at=a.clone().addScaledVector(b,s).addScaledVector(c,t).applyMatrix4(mesh.matrixWorld)
      if(output.some(p=>p.row===entry.row&&p.at.distanceToSquared(at)<.00001))continue
      output.push({...entry,at})
    }
  }
  return output
}

// A ray can pass through a modern railing or meet the edge of the cutaway
// shrine. Test opaque geometry in spatially coherent runs of triangles, with
// no depth-buffer readback and no changes to the renderer's draw ranges.
function blocks(g){
  const out=[],p=g.attributes.position.array,ix=g.index?.array
  const count=ix?.length??p.length/3
  const point=new T.Vector3()
  for(let start=0;start<count;start+=384){
    const end=Math.min(start+384,count),box=new T.Box3()
    for(let j=start;j<end;j++)box.expandByPoint(point.fromArray(p,3*(ix?ix[j]:j)))
    out.push({box,start,end})
  }
  return out
}
export function inscriptions(scene,rows){
  const byPlate=new Map(),targets=[],occluders=[],parts=new WeakMap()
  for(const row of rows){
    if(!byPlate.has(row[0]))byPlate.set(row[0],[])
    byPlate.get(row[0]).push(row)
  }
  scene.updateMatrixWorld()
  scene.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material.transparent||mesh.isInstancedMesh)return
    occluders.push(mesh)
    const group=byPlate.get(mesh.userData.plate?.split('/')[1])
    if(group)targets.push(...placements(mesh,group))
  })
  const ray=new T.Ray(),inv=new T.Matrix4()
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),point=new T.Vector3(),bc=new T.Vector3()
  const uv=new T.Vector2()
  function pick(worldRay,far=14){
    let result
    meshes:for(const mesh of occluders){
      for(let node=mesh;node;node=node.parent)if(!node.visible)continue meshes
      ray.copy(worldRay).applyMatrix4(inv.copy(mesh.matrixWorld).invert())
      const g=mesh.geometry,p=g.attributes.position.array,ix=g.index?.array
      if(!g.boundingBox)g.computeBoundingBox()
      if(!ray.intersectsBox(g.boundingBox))continue
      if(!parts.has(g))parts.set(g,blocks(g))
      for(const {box,start,end} of parts.get(g)){
        if(!ray.intersectsBox(box))continue
        for(let j=start;j<end;j+=3){
          const i0=ix?ix[j]:j,i1=ix?ix[j+1]:j+1,i2=ix?ix[j+2]:j+2
          a.fromArray(p,i0*3);b.fromArray(p,i1*3);c.fromArray(p,i2*3)
          if(!ray.intersectTriangle(a,b,c,false,point))continue
          T.Triangle.getBarycoord(point,a,b,c,bc)
          point.applyMatrix4(mesh.matrixWorld)
          const distance=point.distanceTo(worldRay.origin)
          if(distance<.035||distance>=far)continue
          const cut=mesh.material.uniforms?.cutaway
          if(cut&&point.x<1.4&&point.z<1&&point.y>cut.value)continue
          far=distance
          result={mesh,point:point.clone()}
          const src=g.attributes.uv
          if(!src||!mesh.userData.plate)continue
          uv.set(src.getX(i0)*bc.x+src.getX(i1)*bc.y+src.getX(i2)*bc.z,
            src.getY(i0)*bc.x+src.getY(i1)*bc.y+src.getY(i2)*bc.z)
          result.uv=uv.clone()
        }
      }
    }
    return result
  }
  function identify(hit,allowed){
    if(!hit?.uv)return
    const plate=hit.mesh.userData.plate.split('/')[1]
    const wrap=tiles(hit.mesh)
    const x=wrap?Math.floor(hit.uv.x):0,y=wrap?Math.floor(hit.uv.y):0
    let best,score=Infinity
    for(const row of byPlate.get(plate)||[]){
      if(!allowed(row))continue
      const [l,r]=span(row[1],row[3],x,wrap)
      const [lo,hi]=span(1-row[4],1-row[2],y,wrap)
      if(hit.uv.x<l||hit.uv.x>r||hit.uv.y<lo||hit.uv.y>hi)continue
      const rank=(r-l)*(hi-lo)+(row[5]==='scene'?2:row[5]==='parallel'?1:0)
      if(rank>=score)continue
      score=rank
      best={row,mesh:hit.mesh,box:new T.Vector4(l,lo,r,hi),at:hit.point}
    }
    return best
  }
  const test=new T.Ray()
  function visible(origin,target){
    test.set(origin,test.direction.subVectors(target.at,origin).normalize())
    const length=origin.distanceTo(target.at)
    const hit=pick(test,length+.025)
    return hit?.mesh===target.mesh&&hit.point.distanceToSquared(target.at)<.0004
  }
  return {targets,pick,identify,visible}
}

// Draw the brackets on the wall itself. They follow the sampled texture
// around recesses and cannot appear on top of a nearer pillar.
export function brackets(scene){
  const bounds={value:new T.Vector4()},centre={value:new T.Vector3()}
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:{bounds,centre},
    vertexShader:`varying vec2 st;
      varying vec3 world;
      void main(){
        st=uv;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`uniform vec4 bounds;
      uniform vec3 centre;
      varying vec2 st;
      varying vec3 world;
      void main(){
        vec2 edge=min(st-bounds.xy,bounds.zw-st)/max(fwidth(st),vec2(.000001));
        float d=min(edge.x,edge.y);
        if(d< -3.3 || distance(centre,world)>4.)discard;
        float corners=1.-smoothstep(13.,18.,max(edge.x,edge.y));
        float line=1.-smoothstep(.67,2.,abs(d));
        float shadow=1.-smoothstep(1.85,3.3,abs(d));
        vec3 stroke=mix(vec3(.18,.08,.028),vec3(1.,.88,.53),line);
        gl_FragColor=vec4(stroke,max(.035,shadow*(.46+.52*corners)));
      }`
  })
  let mark
  return target=>{
    if(!target){if(mark)mark.visible=false;return}
    if(!mark){
      mark=new T.Mesh(target.mesh.geometry,material)
      mark.matrixAutoUpdate=false
      mark.renderOrder=3
      scene.add(mark)
    }
    mark.visible=true
    mark.geometry=target.mesh.geometry
    mark.matrix.copy(target.mesh.matrixWorld)
    mark.matrixWorldNeedsUpdate=true
    bounds.value.copy(target.box)
    centre.value.copy(target.at)
  }
}
