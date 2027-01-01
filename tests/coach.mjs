// The walking hint: after five seconds without a step, never after one, and
// out of the way as soon as the visitor touches the control. By night, the
// goddess has come out of the galaxy by then.
import {createServer} from 'vite'
import {chromium,webkit} from 'playwright'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const server=await createServer({root:resolve('.'),logLevel:'error',server:{host:'127.0.0.1',port:5941,hmr:false,watch:null,fs:{strict:false}},plugins:[{name:'peek',enforce:'pre',transform(code,id){
  if(id.endsWith('/src/main.js'))return code+'\n;window.peek=()=>({x:camera.position.x,z:camera.position.z,shown:sky.shown.value,layers:room.heavens?.map(l=>l.name)})\n;window.overhead=()=>{const gl=renderer.getContext(),o=new Uint8Array(4);draw(0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.readPixels(canvas.width>>1,Math.floor(canvas.height*.98),1,1,gl.RGBA,gl.UNSIGNED_BYTE,o);return [...o]}'
}}]})
await server.listen()
const site=server.resolvedUrls.local[0]
for(const [name,engine,opt] of [['phone',webkit,{viewport:{width:678,height:400},deviceScaleFactor:1,isMobile:true,hasTouch:true}],['desktop',chromium,{viewport:{width:1280,height:760}}]]){
  const browser=await engine.launch(engine===chromium?{args:['--use-angle=metal','--enable-gpu']}:{})
  try{
    const page=await browser.newPage(opt),errors=[]
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    const open=async()=>{await page.goto('about:blank');await page.goto(site);await page.waitForSelector('#load',{state:'hidden',timeout:90000})}
    await open()
    const start=Date.now(),before=await page.evaluate(()=>peek())
    assert.equal(await page.locator('#coach').count(),0)
    assert.deepEqual(before.layers,['stars','goddess'])
    await page.waitForSelector('#coach',{timeout:20000})
    const waited=(Date.now()-start)/1000
    assert(waited>3.5&&waited<11,'Hint after '+waited)
    assert.equal(await page.locator('#coach').getAttribute('class'),name==='phone'?'thumb':'keyboard')
    // The hint shows how. It does not walk for the visitor.
    await page.waitForTimeout(1500)
    const during=await page.evaluate(()=>peek())
    assert(Math.hypot(during.x-before.x,during.z-before.z)<.01)
    await page.waitForSelector('#coach',{state:'detached',timeout:12000})
    assert.equal((await page.evaluate(()=>peek())).shown,1)
    // The title has greeted the visitor and gone.
    const opacity=sel=>page.evaluate(sel=>+getComputedStyle(document.querySelector(sel)).opacity,sel)
    assert.equal(await opacity('#place'),0)
    assert.equal(await opacity('#location .room'),0)
    // In a tomb it returns with the new name, then leaves the stories button.
    await page.evaluate(()=>{location.hash='#kv9'})
    await page.waitForFunction(()=>document.querySelector('#place').textContent.includes('Ramesses'),null,{timeout:60000})
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('#place')).opacity==='1',null,{timeout:20000})
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('#place')).opacity==='0',null,{timeout:20000})
    assert.equal(await opacity('#location .room'),1)
    assert(await page.locator('#stories').isVisible())
    // Whoever walks at once never sees it.
    await open()
    if(name==='desktop'){await page.keyboard.down('s');await page.waitForTimeout(900);await page.keyboard.up('s')}
    else{
      const b=await page.locator('#pad').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2
      const send=(type,dy)=>page.evaluate(([type,x,y])=>document.querySelector('#pad').dispatchEvent(new PointerEvent(type,{pointerId:7,pointerType:'touch',clientX:x,clientY:y,bubbles:true})),[type,x,y+dy])
      await page.evaluate(()=>{Element.prototype.setPointerCapture=()=>{}})
      await send('pointerdown',0);await send('pointermove',28);await page.waitForTimeout(900);await send('pointerup',28)
    }
    const after=await page.evaluate(()=>peek())
    assert(Math.hypot(after.x-before.x,after.z-before.z)>.3,'No step taken')
    await page.waitForTimeout(7500)
    assert.equal(await page.locator('#coach').count(),0,'Hint after a step')
    // An open panel is not standing still.
    await open()
    await page.locator('#map').click()
    await page.waitForTimeout(7000)
    assert.equal(await page.locator('#coach').count(),0,'Hint over a panel')
    // The valley by day keeps its own blue sky, and every shader compiles.
    await page.goto('about:blank');await page.goto(site+'?day');await page.waitForSelector('#load',{state:'hidden',timeout:90000})
    const blue=await page.evaluate(()=>window.overhead())
    assert(blue[2]>120&&blue[2]>blue[0],'The sky by day is '+blue)
    assert.deepEqual(errors,[])
    console.log(name,'hint after',waited.toFixed(1),'s')
  }finally{await browser.close()}
}
await server.close()
