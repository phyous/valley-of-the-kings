// Run after starting Vite on port 5198. Example: node tools/lamps.mjs kv17 kv62
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'

const site = new URL(process.env.SITE || 'http://127.0.0.1:5198/')
const ancient = process.env.ERA === "ancient"
const rooms = process.argv.slice(2)
if (!rooms.length) rooms.push('kv9','kv17','kv62')
for (const id of rooms) if (!/^kv(9|17|62)$/.test(id)) throw Error('Unknown room '+id)
const folder = new URL('../work/light/',import.meta.url)
await mkdir(folder,{recursive:true})
const browser = await chromium.launch()
try {
  for (const id of rooms) {
    const page = await browser.newPage()
    // A blank document at the site root resolves relative texture URLs and
    // avoids booting the application. Intercept binary POSTs inside Playwright.
    await page.route(site.href, route => route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    const chunks = []
    await page.route(new URL('__bake',site).href, route => {
      chunks.push(route.request().postDataBuffer())
      return route.fulfill({status:204})
    })
    await page.goto(site.href)
    const info = await page.evaluate(async ([id,ancient]) => {
      const {createRoom} = await import('/src/'+id+'.js')
      const {bakeKey} = await import('/src/bake-key.js')
      const room = await createRoom()
      room.era?.(ancient)
      room.scene.updateMatrixWorld(true)
      const meshes = [], list = []
      let size = 4
      room.scene.traverseVisible(mesh => {
        if (!mesh.isMesh) return
        for (let p=mesh;p;p=p.parent) if (p.userData.period) return
        const m = mesh.material
        if (!m.visible || m.transparent || m.opacity===0 || m.userData.period) return
        const g = mesh.geometry
        if (!g.attributes.position.array.every(Number.isFinite)) throw Error("Non-finite vertex in "+mesh.name)
        const vertexCount = g.attributes.position.count
        const indexCount = g.index?.count ?? vertexCount
        const map = m.map || m.uniforms?.surface?.value || m.uniforms?.pigment?.value || m.uniforms?.stone?.value
        const plate = map?.name || map?.image?.src?.split('/').pop() || (map && mesh.name.split(' · ')[1]) || ''
        const name = mesh.name || m.name || plate || m.type
        list.push({name,plate,hash:bakeKey(g),vertexCount,indexCount})
        meshes.push(mesh)
        size += 12 + vertexCount*12 + indexCount*4
      })
      const out = new ArrayBuffer(size)
      const view = new DataView(out)
      let offset = 0
      function uint(n) { view.setUint32(offset,n,true); offset+=4 }
      function float(x) { view.setFloat32(offset,x,true); offset+=4 }
      uint(meshes.length)
      meshes.forEach((mesh,i) => {
        const {hash,vertexCount,indexCount} = list[i]
        uint(hash); uint(vertexCount); uint(indexCount)
        const g = mesh.geometry, p = g.attributes.position
        const v = mesh.position.clone()
        for (let j=0; j<vertexCount; j++) {
          v.fromBufferAttribute(p,j).applyMatrix4(mesh.matrixWorld)
          float(v.x); float(v.y); float(v.z)
        }
        for (let j=0; j<indexCount; j++) uint(g.index ? g.index.getX(j) : j)
      })
      const chunk = 2**20
      for (let i=0; i<size; i+=chunk) {
        await fetch('/__bake',{method:'POST',body:out.slice(i,i+chunk)})
      }
      const {lamps} = await import('/src/oil.js')
      return {list,size,sources:ancient ? lamps(room,id) : []}
    },[id,ancient])
    const key = ancient ? id+"-ancient" : id
    if(ancient)await writeFile(new URL(key+'.lamps',folder),info.sources.map(v=>v.join(' ')).join('\n')+'\n')
    const data = Buffer.concat(chunks)
    if (data.length!==info.size) throw Error('Incomplete mesh data for '+id)
    await writeFile(new URL(key+'.bin',folder),data)
    await writeFile(new URL(key+'.json',folder),JSON.stringify(info.list,null,2)+'\n')
    console.log(id,info.list.length,'meshes',info.list.reduce((n,m)=>n+m.vertexCount,0),'vertices',data.length,'bytes')
    await page.close()
  }
} finally {
  await browser.close()
}
