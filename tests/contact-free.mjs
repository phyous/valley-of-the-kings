// createRoom() can return contact:false when its photographs already hold
// the contact shadows. Walk in, stand still and walk out with that flag set,
// and check that the pass is gone rather than merely faded to nothing.
// contact:'ancient' keeps it for that era alone.
import {createServer} from 'vite'
import {webkit} from 'playwright'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
function install(){
  const wait=()=>new Promise(requestAnimationFrame),passes=[]
  const render=renderer.render
  renderer.render=function(...a){
    const t=this.getRenderTarget()
    passes.push([id,!t?'screen':t.width===92?'probe':t.texture.format===T.RedFormat?(t.depthTexture?'depth':'shade'):'other',a[0]===room?.scene])
    return render.apply(this,a)
  }
  window.contactEra=async()=>{
    const shades=[]
    for(const ancient of [false,true,false]){
      if(ancient!==(canvas.dataset.era==='ancient'))document.querySelector('#ancient').click()
      while((canvas.dataset.era==='ancient')!==ancient)await wait()
      await wait();passes.length=0
      held.set('KeyW','w');for(let i=0;i<20;i++)await wait();held.clear()
      shades.push(passes.filter(p=>p[1]==='shade').length)
      for(let i=0;i<20;i++)await wait()
      shades.push(room.illuminate.contact.value.z)
    }
    return shades
  }
  window.contactFree=async()=>{
    const count=(name,list)=>list.filter(p=>p[1]===name).length
    async function walk(until){
      held.set('KeyW','w');passes.length=0
      let frames=0
      while(!until()){await wait();if(++frames>3000)throw Error('Stuck in '+id)}
      held.clear()
      return [...passes]
    }
    const at=room.door.outside(0,2)
    setView(room.move(at.x,at.z,at.x,at.z),room.door.yaw,0)
    await walk(()=>id==='kv9'&&!loading)
    const inside=await walk(()=>camera.position.z<41)
    const uniform=room.illuminate.contact.value.z,own=room.contact
    const start=performance.now();while(performance.now()-start<2500)await wait()
    passes.length=0
    while(performance.now()-start<3500)await wait()
    const resting=[...passes]
    yaw=Math.PI
    await walk(()=>id==='valley'&&!loading)
    const outside=await walk(()=>room.door.local(camera.position).z>3)
    return {own,uniform,inside:{shade:count('shade',inside),depth:count('depth',inside),screen:count('screen',inside)},
      resting:{shade:count('shade',resting),depth:count('depth',resting),screen:count('screen',resting),room:resting.filter(p=>p[1]==='screen'&&p[2]).length},
      outside:{shade:count('shade',outside),screen:count('screen',outside)}}
  }
}
let flag='false'
// A worktree may link to the node_modules of its neighbour. Serve the fonts.
const server=await createServer({root:resolve('.'),logLevel:'error',server:{host:'127.0.0.1',port:5940,hmr:false,watch:null,fs:{strict:false}},
  plugins:[{name:'contact-free',enforce:'pre',transform(code,id){
    if(id.endsWith('/src/main.js'))return code+'\n;('+install.toString()+')()'
    if(id.endsWith('/src/kv9.js')){
      const changed=code.replace('    scene,points,spawn:','    contact:'+flag+',scene,points,spawn:')
      assert.notEqual(changed,code)
      return changed
    }
  }}]})
await server.listen()
const browser=await webkit.launch()
try{
  const page=await browser.newPage({viewport:{width:890,height:626},deviceScaleFactor:3,isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'#valley/entrance')
  await page.waitForFunction(()=>document.querySelector('#load')?.classList.contains('off'),null,{timeout:90000}).catch(e=>{throw Error(errors.join(' | ')||e.message)})
  const r=await page.evaluate(()=>window.contactFree())
  console.log(JSON.stringify(r))
  assert.equal(r.own,null)
  assert.equal(r.uniform,0)
  assert(r.inside.screen>100&&r.inside.shade===0&&r.inside.depth===0)
  assert(r.resting.screen>10&&r.resting.shade===0&&r.resting.room<=1)
  assert(r.outside.shade>50,'The valley keeps its contact shadows')
  flag="'ancient'"
  server.moduleGraph.invalidateAll()
  await page.goto('about:blank')
  await page.goto(server.resolvedUrls.local[0]+'#kv9/review-relief')
  await page.waitForFunction(()=>document.querySelector('#load')?.classList.contains('off'),null,{timeout:90000})
  const eras=await page.evaluate(()=>window.contactEra())
  console.log('today, ancient, today:',JSON.stringify(eras))
  assert(eras[0]===0&&eras[1]===0&&eras[2]>=15&&eras[3]>.9&&eras[4]===0&&eras[5]===0)
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
