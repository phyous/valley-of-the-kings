// Through time under a real finger. The slider must not move away while it is
// dragged, and the arrows must not move between two taps in the same place.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const server=await createServer({root:resolve('.'),logLevel:'error',server:{host:'127.0.0.1',port:5944,hmr:false,watch:null,fs:{strict:false}}})
await server.listen()
const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu']})
try{
  for(const [width,height] of [[951,537],[678,400],[890,626],[390,780],[440,796]]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(server.resolvedUrls.local[0]+'#kv9')
    await page.waitForSelector('#load.off',{state:'attached',timeout:90000})
    await page.waitForTimeout(900)
    const cdp=await page.context().newCDPSession(page)
    const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
    const box=async sel=>{const b=await page.locator(sel).boundingBox();return {...b,cx:b.x+b.width/2,cy:b.y+b.height/2}}
    await page.tap('#compare')
    await page.evaluate(()=>{window.seen=[];const r=document.querySelector('#epoch');r.addEventListener('input',()=>seen.push(+r.value))})
    const at=await box('#epoch')
    await touch('touchStart',[[at.x+10,at.cy]])
    for(let i=1;i<=50;i++){await touch('touchMove',[[at.x+10+(at.width-20)*i/50,at.cy]]);await page.waitForTimeout(12)}
    for(let i=1;i<=25;i++){await touch('touchMove',[[at.x+at.width-10-(at.width/2-10)*i/25,at.cy]]);await page.waitForTimeout(12)}
    await touch('touchEnd',[])
    await page.waitForTimeout(250)
    assert.deepEqual(await page.evaluate(()=>seen),[1,2,1],'The slider flips back at '+width)
    const after=await box('#epoch')
    assert(['x','y','width'].every(k=>Math.abs(after[k]-at[k])<1),'The slider moved at '+width+': '+JSON.stringify([at,after]))
    const state=()=>page.evaluate(()=>[+document.querySelector('#archiveNote strong').textContent[0],document.querySelector('#album img').src.split('/').pop()])
    // Five taps in one place go once round the album.
    const next=await box('#newer'),[first]=await state(),files=new Set()
    for(let i=1;i<=5;i++){
      await touch('touchStart',[[next.cx,next.cy]]);await page.waitForTimeout(40);await touch('touchEnd',[]);await page.waitForTimeout(350)
      const [n,file]=await state()
      assert.equal(n,(first-1+i)%5+1,'Tap '+i+' at '+width)
      files.add(file)
      const now=await box('#newer')
      assert(Math.hypot(now.cx-next.cx,now.cy-next.cy)<1,'The arrow moved at '+width)
    }
    assert.equal(files.size,5)
    // A finger that slips, and one while the other thumb rests on the glass.
    await touch('touchStart',[[next.cx-6,next.cy]]);await touch('touchMove',[[next.cx+6,next.cy+9]]);await touch('touchEnd',[]);await page.waitForTimeout(350)
    assert.equal((await state())[0],first%5+1,'A slip at '+width)
    const frame=await box('#album .object-view')
    // Swipe the photograph on, and back again.
    for(const [dir,want] of [[-1,(first+1)%5+1],[1,first%5+1]]){
      await touch('touchStart',[[frame.cx-dir*50,frame.cy]])
      for(let i=1;i<=8;i++)await touch('touchMove',[[frame.cx-dir*50+dir*100*i/8,frame.cy+i]])
      await touch('touchEnd',[]);await page.waitForTimeout(350)
      assert.equal((await state())[0],want,'Swipe at '+width)
    }
    assert(!await page.locator('#album').evaluate(e=>e.classList.contains('waiting')))
    if(process.env.CAPTURE){
      await page.screenshot({path:`${process.env.CAPTURE}/arch-${width}-1.png`})
      await page.tap('[data-time="0"]');await page.waitForTimeout(400);await page.screenshot({path:`${process.env.CAPTURE}/arch-${width}-0.png`})
      await page.tap('[data-time="2"]');await page.waitForTimeout(900);await page.screenshot({path:`${process.env.CAPTURE}/arch-${width}-2.png`})
    }
    assert.deepEqual(errors,[])
    console.log(width+'x'+height,'slider, arrows and swipes hold still')
    await page.close()
  }
}finally{await browser.close();await server.close()}
