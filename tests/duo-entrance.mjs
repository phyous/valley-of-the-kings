// Capture the actual valley-to-KV9 handoff at the Duo's inner or outer aspect.
// Run from this checkout, optionally setting APP to a baseline worktree.
import {createServer} from 'vite'
import {webkit} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const root=resolve(process.env.APP||'.')
const out='work/duo/'+(process.env.LABEL||'after')+'/'
mkdirSync(out,{recursive:true})
function setup(){
  window.inspectGate=async([z,a,b,m=1,x=0])=>{
    const frame=()=>new Promise(requestAnimationFrame)
    let start=performance.now()
    setView(room.move(x,z),a,b,m)
    const stamp=canvas.dataset.probe
    lookChanged=true
    await frame()
    let tiles
    do{
      await frame()
      tiles=canvas.dataset.tiles
      if(performance.now()-start>13000)throw Error('timeout '+tiles)
    }while(jump||!inspected||stamp===canvas.dataset.probe||cameraStationary<.35||canvas.classList.contains('refining')||canvas.dataset.blending==='true')
    const target=room.detail.source(camera)
    const face=room.scene.children.find(m=>m.userData.plate===target)
    const u=face?.material.uniforms
    const source=u?.surface.value?.isCanvasTexture?'preview':'full'
    const pages=Array.from(u?.tileIds?.value||[]).filter(x=>x>=0)
    const report={target,source,tiles,pages,screen:[canvas.width,canvas.height]}
    lookChanged=true
    await frame()
    return {...report,png:canvas.toDataURL('image/png').split(',')[1]}
  }
}
const server=await createServer({root,server:{host:'127.0.0.1',port:5447,hmr:false,watch:null},plugins:[{
  name:'poses',enforce:'pre',transform(src,id){if(id.endsWith('/src/main.js'))return src+'\n;('+setup.toString()+')()'}}]})
await server.listen()
const browser=await webkit.launch()
const errors=[]
try{
  const p=await browser.newPage({viewport:process.env.OUTER?{width:466,height:678}:{width:890,height:626},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',m=>{if(m.type()==='error'||/Keeping the base|Using the preview/.test(m.text()))errors.push(m.text().slice(0,300))})
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForSelector('#load',{state:'hidden'})
  await p.tap('#explain')
  await p.waitForURL(/#kv9$/,{timeout:60000})
  const views={gate:[46,0,.02],inward:[45.25,0,.07],king:[45.06,1.57,.23],guide:[44.52,-1.57,.25],overhead:[44.18,0,1.51],disk:[44.2,1.41,.3],figure:[43.6,-1.31,.06],reverse:[43.1,2.53,.23],close:[45.04,1.59,.45,2.4],sky:[41.8,-.08,1.36,2],corridor:[37.4,-1.57,.17],hall:[-2,-.18,.1],burial:[-37.8,.15,-.08]}
  for(const [name,pose] of Object.entries(views)){
    const {png,...result}=await p.evaluate(a=>window.inspectGate(a),pose)
    writeFileSync(out+name+'.png',Buffer.from(png,'base64'))
    console.log(name,JSON.stringify(result))
    if(result.target&&!process.env.APP&&name!=='gate')assert.equal(result.source,'full',name)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
