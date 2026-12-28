// Exercise the production room generators with a blank document. For every
// English reading, trace a ray from a known visitor viewpoint to the actual
// UV-mapped location, including the rails, cut stone and piers in the test.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const server=await createServer({server:{host:'127.0.0.1',port:5184,hmr:false}})
await server.listen()
const site=server.resolvedUrls.local[0]
const browser=await chromium.launch()
try{
  for(const id of ['kv9','kv17','kv62']){
    const page=await browser.newPage()
    await page.route(site,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><canvas id="world"></canvas>'}))
    await page.goto(site)
    const stats=await page.evaluate(async id=>{
      const {createRoom}=await import('/src/'+id+'.js')
      const {detailLayer}=await import('/src/detail.js')
      const {inscriptions}=await import('/src/inscriptions.js')
      const rows=(await import('/src/readings/'+id+'.json')).default
      const room=await createRoom()
      detailLayer(room,id,{domElement:document.querySelector('#world')},false)
      const book=inscriptions(room.scene,rows)
      const seen=new Set(),read=new Set()
      const vec=room.scene.position.clone()
      const ray={origin:vec,direction:vec.clone()}
      for(const item of book.targets){
        if(read.has(item.row))continue
        const points=room.points.slice().sort((a,b)=>item.at.distanceToSquared(vec.fromArray(a.at))-item.at.distanceToSquared(vec.fromArray(b.at)))
        for(const p of points.slice(0,14)){
          vec.fromArray(p.view)
          ray.direction.subVectors(item.at,vec).normalize()
          const hit=book.pick(ray)
          if(hit?.mesh!==item.mesh||hit.point.distanceToSquared(item.at)>.0004)continue
          seen.add(item.row)
          if(book.identify(hit,()=>true)?.row===item.row)read.add(item.row)
          break
        }
      }
      return {placements:book.targets.length,reachable:seen.size,total:rows.length,
        unreachable:rows.filter(row=>!seen.has(row)).map(row=>[row[0],row[6]]),
        nested:rows.filter(row=>seen.has(row)&&!read.has(row)).map(row=>[row[0],row[6]])}
    },id)
    console.log(id,stats)
    assert.deepEqual(stats.unreachable,[])
    assert.deepEqual(stats.nested,[])
    assert.equal(stats.placements,stats.total,id+" should map every reading exactly once")
    await page.close()
  }
}finally{
  await browser.close()
  await server.close()
}
