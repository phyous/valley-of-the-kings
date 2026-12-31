// Deterministic culling regression. Compare two complete renders of the
// same frozen state. The comparison disables just the per-view culler.
// Run with node tests/duo-culling.mjs, or FULL=1 for the larger buffer.
import {webkit} from 'playwright'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'

function install(){
  window.checkCorridor=async step=>{
    const {scene}=room
    const cull=scene.onBeforeRender
    const {width,height}=canvas
    const ctx=new OffscreenCanvas(width,height).getContext('2d',{willReadFrequently:true})
    const eye=camera.clone(),poses=[...reviewViews]
    for(const backward of [false,true]){
      for(let i=0;i<=84;i+=step){
        const z=backward?-37.8+i:46-i
        poses.push(['walk-'+(backward?'out-':'in-')+i,z,backward?Math.PI:0,backward?.06:-.06,1,0])
        poses.push(['side-'+(backward?'out-':'in-')+i,z,
          (backward?1:-1)*(1.24+.51*Math.sin(i)),.48*Math.cos(i*.51),1,backward?.64:-.64])
      }
    }
    // Use the off-axis projection in threshold.js with the near plane
    // at the gate. Move the eye to both sides of the stair and back.
    for(const d of [17,11,6,3,1,.38])for(const x of [-.64,0,.64])
      poses.push(['portal-'+d+'-'+x,46.42+d,0,0,1,x,d])
    const rows=[]
    const frame=()=>new Promise(requestAnimationFrame)
    function capture(){
      renderer.render(scene,eye)
      ctx.drawImage(canvas,0,0)
      return ctx.getImageData(0,0,width,height).data
    }
    for(const [name,z,angle,tilt,mag,x,portal] of poses){
      if(portal){
        const y=.13*portal-.07
        eye.position.set(x,y+3.44,z)
        eye.projectionMatrix.makePerspective(-1.38-x,1.38-x,1.8-y,-1.8-y,portal,125)
        eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
      }else{
        eye.position.fromArray(room.move(x,z))
        eye.fov=baseFov()/mag
        eye.updateProjectionMatrix()
      }
      eye.rotation.set(tilt,angle,0,'YXZ')
      eye.updateMatrixWorld()
      // A readback after changing the viewpoint can include transient
      // one-frame highlights even for two identical Ancient draws.
      // Prime the camera and readback path before the measured pair.
      capture()
      let full
      scene.onBeforeRender=()=>{}
      try{full=capture()}finally{scene.onBeforeRender=cull}
      const before=renderer.info.render.triangles
      const pixels=capture(),after=renderer.info.render.triangles
      let different=0,threshold=0,max=0,lit=false
      for(let i=0;i<full.length;i+=4){
        const distance=Math.max(Math.abs(full[i]-pixels[i]),Math.abs(full[i+1]-pixels[i+1]),Math.abs(full[i+2]-pixels[i+2]))
        if(distance)different++
        if(distance>=8)threshold++
        if(distance>max)max=distance
        if(full[i]||full[i+1]||full[i+2])lit=true
      }
      rows.push({name,before,after,different,threshold,max,lit})
      if(different)console.warn('Changed '+JSON.stringify(rows.at(-1)))
      if(rows.length%8===0)await frame()
    }
    return {width,height,rows}
  }
}
const {STEP='2',FULL,ERA='both'}=process.env
const step=Number(STEP)
assert(Number.isInteger(step)&&step>0)
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:5892,hmr:false,watch:null},
  plugins:[{name:'corridor-check',enforce:'pre',transform(code,id){
    if(id.endsWith('/src/main.js'))return code+'\n;('+install.toString()+')()'
  }}]})
await server.listen()
const browser=await webkit.launch()
try{
  mkdirSync('work/duo/perf',{recursive:true})
  const failures=[]
  for(const era of ERA==='both'?['today','ancient']:[ERA]){
    const page=await browser.newPage({viewport:{width:890,height:626},deviceScaleFactor:FULL?3:1,hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    page.on('pageerror',e=>{console.error(e.message);failures.push(e.message)})
    page.on('console',m=>{
      if(m.type()==='error'){console.error(m.text());failures.push(m.text())}
      if(m.text().startsWith('Changed '))console.log(era,m.text())
    })
    await page.goto(server.resolvedUrls.local[0]+(era==='ancient'?'?era=ancient':'')+'#kv9/review-relief')
    await page.waitForSelector('#load',{state:'hidden',timeout:90000})
    await page.waitForSelector('#world[data-lit]:not(.refining)')
    const results=await page.evaluate(step=>window.checkCorridor(step),step)
    await page.close()
    const {rows,width,height}=results
    writeFileSync('work/duo/perf/corridor-'+era+'-'+width+'.json',JSON.stringify(results))
    const changes=rows.filter(r=>r.different||!r.lit||r.after>r.before)
    failures.push(...changes)
    const mean=key=>Math.round(rows.reduce((a,r)=>a+r[key],0)/rows.length)
    console.log(era,width,height,rows.length,'pairs',changes.length,'failures',mean('before'),'to',mean('after'),'triangles')
    assert(rows.length>100&&mean('before')>mean('after'))
  }
  assert.deepEqual(failures,[])
}finally{
  await browser.close()
  await server.close()
}
