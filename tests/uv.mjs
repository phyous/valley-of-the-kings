// Run with node tests/uv.mjs. Audit the UVs actually submitted by the room
// generators, including separate meshes and non-indexed geometry. Disjoint
// crops of the same photograph are fine. Repainting a crop elsewhere isn't.
import {chromium} from 'playwright'
import {MirroredRepeatWrapping} from 'three'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const server=await createServer({server:{host:'127.0.0.1',port:5194,hmr:false}})
await server.listen()
const site=server.resolvedUrls.local[0]
const browser=await chromium.launch()
const failures=[]
try{
  for(const id of ['kv9','kv17','kv62']){
    const page=await browser.newPage()
    await page.route(site,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><canvas id="world"></canvas>'}))
    await page.goto(site)
    const results=await page.evaluate(async ([id,mirrored])=>{
      const {createRoom}=await import('/src/'+id+'.js')
      const {detailLayer}=await import('/src/detail.js')
      const sizes=(await import('/src/detail.json')).default
      const room=await createRoom()
      await room.ready
      const detail=detailLayer(room,id,{domElement:document.querySelector('#world')},false)
      const excluded=/\/(limestone|floor|wood|stair|rock|planks|cedar)$/
      const expected=Object.keys(sizes).filter(k=>k.startsWith(id+'/')&&!excluded.test(k))

      // Two float32 ULPs near 1.0. A shared edge has zero interior area.
      // Test both triangles' separating axes so thin slivers, containment
      // and identical faces are all caught independently of image resolution.
      const eps=2**-22
      const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
      function outside(a,b,t){
        const tolerance=eps*(Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]))
        return cross(a,b,t.a)<=tolerance&&cross(a,b,t.b)<=tolerance&&cross(a,b,t.c)<=tolerance
      }
      const separated=(s,t)=>outside(s.a,s.b,t)||outside(s.b,s.c,t)||outside(s.c,s.a,t)
      function audit(meshes){
        const triangles=[]
        let invalid=0,flat=0,overlaps=0,first
        let minU=Infinity,minV=Infinity,maxU=-Infinity,maxV=-Infinity
        for(const mesh of meshes){
          const {index,attributes:{uv}}=mesh.geometry
          const point=i=>{
            const k=index?index.getX(i):i
            return [uv.getX(k),uv.getY(k)]
          }
          for(let i=0;i<(index?.count??uv.count);i+=3){
            const a=point(i),b=point(i+1),c=point(i+2)
            const det=cross(a,b,c)
            if(!Number.isFinite(det)){invalid++;continue}
            const x=Math.min(a[0],b[0],c[0]),r=Math.max(a[0],b[0],c[0])
            const y=Math.min(a[1],b[1],c[1]),t=Math.max(a[1],b[1],c[1])
            minU=Math.min(minU,x);minV=Math.min(minV,y)
            maxU=Math.max(maxU,r);maxV=Math.max(maxV,t)
            if(!det){flat++;continue}
            triangles.push({a,b:det>0?b:c,c:det>0?c:b,x,r,y,t,face:triangles.length})
          }
        }
        // Only pairs overlapping along both UV axes require edge tests.
        triangles.sort((s,t)=>s.x-t.x)
        for(let i=0;i<triangles.length;i++){
          const s=triangles[i]
          for(let j=i+1;j<triangles.length&&triangles[j].x<s.r-eps;j++){
            const t=triangles[j]
            if(t.y>=s.t-eps||t.t<=s.y+eps||separated(s,t)||separated(t,s))continue
            overlaps++
            first??=[s.face,t.face]
          }
        }
        const bounds=[minU,minV,maxU,maxV]
        const out=minU< -eps||minV< -eps||maxU>1+eps||maxV>1+eps
        return {faces:triangles.length,invalid,flat,out,bounds,overlaps,first}
      }
      return [false,true].map(ancient=>{
        room.era(ancient)
        detail.era(ancient)
        const groups=new Map(),issues=[]
        let floors=0
        room.scene.traverseVisible(mesh=>{
          if(mesh.isMesh)for(const [name,attr] of Object.entries(mesh.geometry.attributes)){
            if(!attr.array.every(Number.isFinite))throw Error(mesh.name+' invalid '+name)
          }
          const key=mesh.userData.plate
          if(id==='kv9'&&mesh.isMesh){
            const d=mesh.material.defines
            if(d.FRAGMENT||d.LUMINAIRE){
              if(key||mesh.userData.detailKey!==null)issues.push({key,unexpectedTile:mesh.name})
            }else if(key==='kv9/rock'){
              floors++
              const map=mesh.material.uniforms.surface.value
              if(!d.BEDROCK||map.wrapS!==map.wrapT||map.wrapS!==mirrored)issues.push({key,wrongWrap:true})
            }
          }
          if(!key||excluded.test(key))return
          if(!groups.has(key))groups.set(key,[])
          groups.get(key).push(mesh)
        })
        if(id==='kv9'&&floors!==1)issues.push({floors})
        let faces=0
        for(const key of expected){
          if(!groups.has(key)){issues.push({key,missing:true});continue}
          const info=audit(groups.get(key))
          faces+=info.faces
          if(!info.faces||info.invalid||info.flat||info.out||info.overlaps)issues.push({key,...info})
        }
        return {era:ancient?'ancient':'today',plates:groups.size,faces,issues}
      })
    },[id,MirroredRepeatWrapping])
    for(const {era,plates,faces,issues} of results){
      assert(plates>0,id+' '+era+' has no painted plates')
      console.log(id,era,plates,'painted plates,',faces,'triangles')
      for(const item of issues)failures.push({id,era,...item})
    }
    await page.close()
  }
  assert.deepEqual(failures,[])
}finally{
  await browser.close()
  await server.close()
}
