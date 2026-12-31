// Two fingers always zoom the painting. They never zoom the page around it,
// wherever they land: on a story dot, a title, a button or an open story. A
// finger the browser forgot to report as lifted must not jam the next pinch.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({logLevel:'error',define:{'import.meta.env.VITE_DATASET':'""'},server:{host:'127.0.0.1',port:5383,hmr:false,watch:null,fs:{strict:false}}})
await server.listen()
const browser=await chromium.launch({args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']})
const failures=[]
try{
  for(const [name,viewport] of [['folded',{width:594,height:368}],['unfolded',{width:466,height:498}],['portrait',{width:390,height:844}]]){
    const page=await browser.newPage({viewport,deviceScaleFactor:2,isMobile:true,hasTouch:true})
    const errors=[];page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/src/main.js*',async r=>{const res=await r.fetch();await r.fulfill({response:res,body:await res.text()+`
;window.lens=()=>({zoom,yaw,pitch,pointers:pointers.size,scale:visualViewport.scale,drawn:room.lastDraw})
window.reset=()=>{zoom=1;project()};window.at=i=>openReading(i);window.shut=()=>closeReading();window.pose=()=>[camera.position.z,yaw,pitch];window.look=(z,a,p)=>{setView(room.move(.1,z),a,p);jump=null}
`})})
    const cdp=await page.context().newCDPSession(page)
    const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
    const lens=()=>page.evaluate(()=>window.lens())
    // Spread two fingers around a point to twice their distance and back.
    async function pinch(label,[ax,ay],[bx,by],k=2){
      await page.evaluate(()=>window.reset())
      const before=await lens(),cx=(ax+bx)/2,cy=(ay+by)/2
      const inside=([x,y])=>[Math.max(2,Math.min(viewport.width-2,x)),Math.max(2,Math.min(viewport.height-2,y))]
      const at=s=>[inside([cx+(ax-cx)*s,cy+(ay-cy)*s]),inside([cx+(bx-cx)*s,cy+(by-cy)*s])]
      const span=([p,q])=>Math.hypot(p[0]-q[0],p[1]-q[1])
      await touch('touchStart',[at(1)[0]]);await page.waitForTimeout(40);await touch('touchStart',at(1))
      for(let i=1;i<=8;i++){await touch('touchMove',at(1+(k-1)*i/8));await page.waitForTimeout(16)}
      const open=await lens();await touch('touchEnd',[]);await page.waitForTimeout(60)
      const after=await lens(),want=span(at(k))/span(at(1))
      const bad=[]
      if(Math.abs(open.zoom/before.zoom/want-1)>.15)bad.push('zoomed '+(open.zoom/before.zoom).toFixed(2)+'x instead of '+want.toFixed(2)+'x')
      if(Math.abs(after.scale-1)>.01)bad.push('the page itself is zoomed to '+after.scale.toFixed(2))
      if(after.pointers)bad.push(after.pointers+' fingers left behind')
      console.log(bad.length?'FAIL':'ok  ',name,'·',label,bad.join(', '));if(bad.length)failures.push(name+' '+label)
      if(after.scale!==1){await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1}).catch(()=>{});await page.waitForTimeout(100)}
    }
    // Look around until a story dot stands clear of the controls.
    async function dotted(){
      for(const [z,a] of [[24,1.1],[24,-1.1],[12,1.1],[12,-1.1],[36,.9],[36,-.9],[4,.6],[-14,1],[-14,-1],[24,.5]]){
        await page.evaluate(([z,a])=>{window.reset();window.look(z,a,.02)},[z,a]);await page.waitForTimeout(500)
        const at=await page.evaluate(()=>{for(const e of document.querySelectorAll('#markers .mark')){const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(r.width&&x>30&&x<innerWidth-100&&y>60&&y<innerHeight-60&&document.elementFromPoint(x,y)?.closest('.mark')===e)return [x,y]}})
        if(at)return at
      }
    }
    const {width:w,height:h}=viewport,mid=[w*.5,h*.45]
    for(const [place,hash] of [['valley','#valley/entrance'],['tomb','#kv9']]){
      await page.goto('about:blank');await page.goto(server.resolvedUrls.local[0]+hash)
      await page.waitForFunction(()=>document.querySelector('#load')?.classList.contains('off')||getComputedStyle(document.querySelector('#load')).visibility==='hidden',null,{timeout:90000});await page.waitForTimeout(900)
      const wide=await page.evaluate(()=>[document.scrollingElement.scrollWidth,innerWidth]);if(wide[0]>wide[1]){failures.push('overflow');console.log('FAIL',name,place,'content is',wide[0],'wide in',wide[1])}
      const box=s=>page.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(e=>{const r=e.getBoundingClientRect();return r.width&&r.x>0&&r.right<innerWidth&&r.y>0&&r.bottom<innerHeight&&getComputedStyle(e).visibility!=='hidden'});if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},s)
      await pinch(place+', on the scene',[mid[0]-40,mid[1]],[mid[0]+40,mid[1]+10])
      for(const [what,sel] of [['the title','#place'],['the map button','#map'],['the Explain button','#explain'],['the era switch','#ancient']]){
        const p=await box(sel);if(!p){console.log('     ',name,place,'no',what);continue}
        await pinch(place+', one finger on '+what,p,[p[0]>w/2?p[0]-70:p[0]+70,p[1]>h/2?p[1]-50:p[1]+50],1.6)
      }
      if(place==='valley')continue
      const spot=await dotted()
      assert(spot,'No story dot anywhere')
      await pinch('tomb, one finger on a story dot',spot,[spot[0]+60,spot[1]+30],1.6)
      assert(await page.evaluate(()=>document.querySelector('#reading').hidden),'A pinch opened a story')
      await page.evaluate(()=>window.at(3));await page.waitForTimeout(300)
      const card=await page.evaluate(()=>{const r=document.querySelector('#reading aside').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})
      const free=card[2]>w*.9?[w*.5,card[1]*.6]:[card[0]*.5,h*.62]
      await pinch('a story, on the painting',[free[0]-30,free[1]],[free[0]+30,free[1]+8],1.7)
      await pinch('a story, one finger on the text',[card[0]+card[2]*.5,card[1]+card[3]*.5],free,1.3)
      await page.evaluate(()=>window.shut());await page.waitForTimeout(400)
      // The browser never told us that this finger was lifted.
      await page.evaluate(()=>{const c=document.querySelector('#world'),e=(t,id,x,primary)=>c.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:150,isPrimary:primary,pointerType:'touch',bubbles:true}));c.setPointerCapture=()=>{};e('pointerdown',901,100,true)})
      await pinch('after a lost finger',[mid[0]-40,mid[1]],[mid[0]+40,mid[1]+10])
    }
    // A tap on a dot is still a tap, a drag that starts on one looks around.
    const dot=await dotted(),pose=await page.evaluate(()=>window.pose())
    if(dot){
      const a=await lens();await touch('touchStart',[dot]);for(let i=1;i<=6;i++){await touch('touchMove',[[dot[0]+12*i,dot[1]]]);await page.waitForTimeout(16)}
      await touch('touchEnd',[]);await page.waitForTimeout(200)
      const b=await lens(),open=await page.evaluate(()=>!document.querySelector('#reading').hidden)
      const ok=Math.abs(b.yaw-a.yaw)>.05&&!open;console.log(ok?'ok  ':'FAIL',name,'· drag from a dot looks around');if(!ok)failures.push('drag from a dot')
      await page.evaluate(p=>window.look(...p),pose);await page.waitForTimeout(700)
      await touch('touchStart',[dot]);await page.waitForTimeout(50);await touch('touchEnd',[]);await page.waitForTimeout(500)
      const read=await page.evaluate(()=>!document.querySelector('#reading').hidden);console.log(read?'ok  ':'FAIL',name,'· tap on a dot opens its story');if(!read)failures.push('tap on a dot')
    }else failures.push('no dot to tap')
    assert.deepEqual(errors,[]);await page.close()
  }
  assert.deepEqual(failures,[],'Pinching gets stuck')
}finally{await browser.close();await server.close()}
