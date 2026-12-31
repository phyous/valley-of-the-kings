// A and D turn on the spot. W and S walk. The full story waits behind one
// clear button, which stays on a single line and inside its card everywhere.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({logLevel:'error',define:{'import.meta.env.VITE_DATASET':'""'},server:{host:'127.0.0.1',port:5379,hmr:false,watch:null,fs:{strict:false}}})
await server.listen()
const browser=await chromium.launch({args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']})
try{
  for(const [name,view] of Object.entries({
    desktop:{viewport:{width:1440,height:860},deviceScaleFactor:1},
    'large phone':{viewport:{width:594,height:368},deviceScaleFactor:2,hasTouch:true,isMobile:true},
    portrait:{viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true},
    'small phone':{viewport:{width:568,height:320},deviceScaleFactor:2,hasTouch:true,isMobile:true}
  })){
    const page=await browser.newPage(view)
    const errors=[];page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/src/main.js*',async r=>{const res=await r.fetch();await r.fulfill({response:res,body:await res.text()+'\n;window.eye=()=>[...camera.position.toArray(),yaw,zoom];window.zoomTo=z=>magnify(z/zoom);window.at=i=>openReading(i)\n'})})
    await page.goto(server.resolvedUrls.local[0]+'#kv9')
    await page.waitForSelector('#load',{state:'hidden',timeout:90000})
    const eye=()=>page.evaluate(()=>window.eye())
    const hold=async(keys,ms)=>{
      const a=await eye()
      for(const k of keys)await page.keyboard.down(k)
      await page.waitForTimeout(ms)
      for(const k of keys)await page.keyboard.up(k)
      await page.waitForTimeout(500)
      const b=await eye()
      return {turn:b[3]-a[3],moved:Math.hypot(b[0]-a[0],b[2]-a[2]),b}
    }
    if(name==='desktop'){
      for(const [key,sign] of [['a',1],['d',-1],['ArrowLeft',1],['ArrowRight',-1]]){
        const r=await hold([key],600)
        assert.ok(r.turn*sign>.6&&r.turn*sign<1.8,key+' turned '+r.turn.toFixed(2))
        assert.ok(r.moved<.01,key+' moved the visitor by '+r.moved)
        const rest=await eye();await page.waitForTimeout(200)
        assert.equal((await eye())[3],rest[3],'The view keeps turning after '+key)
      }
      const curve=await hold(['w','d'],700)
      assert.ok(curve.turn<-.6&&curve.moved>.5,'Walk and turn together')
      const both=await hold(['a','d'],400)
      assert.ok(Math.abs(both.turn)<.12,'Opposite keys cancel')
      // Option turns A into another letter by the time it comes back up.
      await page.evaluate(()=>{const f=(t,key,code)=>document.body.dispatchEvent(new KeyboardEvent(t,{key,code,bubbles:true}));f('keydown','a','KeyA');f('keydown','Alt','AltLeft');f('keyup','å','KeyA');f('keyup','Alt','AltLeft')})
      await page.waitForTimeout(700)
      const freed=await eye();await page.waitForTimeout(300)
      assert.equal((await eye())[3],freed[3],'A stays down after Option')
      await page.evaluate(()=>window.zoomTo(3))
      const close=await hold(['a'],600)
      assert.ok(close.turn>.1&&close.turn<.6,'Turning slows with the zoom, '+close.turn.toFixed(2))
      await page.evaluate(()=>window.zoomTo(1))
      assert.match(await page.locator('#hints').innerText(),/Walk[\s\S]*Turn/)
    }
    for(const i of [0,12,40]){
      await page.evaluate(i=>window.at(i),i)
      const box=await page.evaluate(()=>{
        const q=s=>document.querySelector(s).getBoundingClientRect(),b=q('#continue'),t=q('#continue span'),a=q('#reading aside'),row=['#continue','#storyScan','#back','#forward'].map(q)
        const g=getComputedStyle(document.querySelector('#continue'),':before')
        return {h:b.height,line:t.height,inside:row.every(r=>r.left>=a.left-1&&r.right<=a.right+1&&r.bottom<=a.bottom+1),overlap:row.some((r,i)=>i&&r.left<row[i-1].right-.5),glint:g.animationName,text:document.querySelector('#continue').innerText.trim()}
      })
      assert.ok(box.h>=37&&box.line<24&&box.inside&&!box.overlap,name+' button layout '+JSON.stringify(box))
      assert.equal(box.glint,'glint');assert.equal(box.text,'Read on')
      if(process.env.SHOTS)for(const t of [0,400,800])await page.waitForTimeout(400),await page.screenshot({path:process.env.SHOTS+'/'+name.replace(' ','-')+'-'+i+'-'+t+'.png'})
    }
    await page.click('#continue')
    assert.equal(await page.locator('#continue').innerText(),'Show less')
    assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#continue'),':before').display),'none')
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+name.replace(' ','-')+'-open.png'})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.click('#continue')
    assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#continue'),':before').animationName),'none')
    assert.deepEqual(errors,[])
    await page.close()
    console.log('Controls: '+name)
  }
}finally{await browser.close();await server.close()}
