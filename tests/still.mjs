// A room at rest is drawn once and only its dust and flames keep moving.
// The kept picture must equal the room, and the dust must hide behind the
// same rails as it does in a complete redraw.
import {createServer} from 'vite'
import {chromium,webkit} from 'playwright'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
function install(){
  const real=window.requestAnimationFrame.bind(window),wait=()=>new Promise(real)
  let held,frozen=false,triangles=0,passes=0
  window.requestAnimationFrame=fn=>frozen?(held=fn,0):real(fn)
  const render=renderer.render
  renderer.render=function(...a){const r=render.apply(this,a);triangles+=this.info.render.triangles;passes++;return r}
  window.rest=async([name,z,angle,tilt,x=0])=>{
    if(id==='valley'){const p=room.door.outside(x,z);setView(room.move(p.x,p.z,p.x,p.z),room.door.yaw+angle,tilt)}
    else setView(room.move(x,z),angle,tilt)
    jump=null
    const begun=performance.now()
    let since=begun
    // A plate for the next corridor can still arrive and earn a redraw.
    while(performance.now()-begun<1600||performance.now()-since<800){
      await wait()
      if(canvas.classList.contains('refining')||lookChanged||!picture.valid)since=performance.now()
      if(performance.now()-begun>20000)throw Error(name+' never came to rest')
    }
    const drawn=room.lastDraw
    triangles=passes=0
    const start=performance.now()
    while(performance.now()-start<1000)await wait()
    const second={triangles,passes,moving:room.lastDraw!==drawn}
    frozen=true;await wait()
    const {width,height}=canvas,ctx=new OffscreenCanvas(width,height).getContext('2d',{willReadFrequently:true})
    const grab=()=>{ctx.drawImage(canvas,0,0);return ctx.getImageData(0,0,width,height).data.slice()}
    const compare=(a,b)=>{
      let n=0,most=0,far=0
      for(let i=0;i<a.length;i+=4){
        const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
        if(d){n++;most=Math.max(most,d);if(d>12)far++}
      }
      return [n,most,far]
    }
    const flame=room.bowls?.flame,lit=room.bowls?.lit
    // The bare room, once from the kept picture and once from scratch.
    room.dust(totalTime,pixelRatio,2,true);if(flame)flame.visible=false
    drift();room.dust(totalTime,pixelRatio,2,true)
    const seconds=totalTime
    if(flame)flame.visible=false
    draw(1);const bare=grab()
    picture.capture(room,camera,[]);picture.show(camera);const kept=grab()
    if(flame)flame.visible=true
    // With everything adrift at one moment in time.
    picture.valid=false;drift();const over=grab()
    room.dust(seconds,pixelRatio,zoom,true);room.bowls?.update(seconds)
    draw(1);const whole=grab()
    frozen=false;lookChanged=true;real(held)
    const [differ,most]=compare(bare,kept),[edge,edgeMost,edgeFar]=compare(over,whole),[dusty,dustMost]=compare(whole,bare)
    return {name,...second,lit,'room differs':differ,most,'dust covers':dusty,dustMost,'dust differs':edge,edgeMost,edgeFar}
  }
}
// A worktree may link to the node_modules of its neighbour. Serve the fonts.
const server=await createServer({root:resolve('.'),logLevel:'error',server:{host:'127.0.0.1',port:5939,hmr:false,watch:null,fs:{strict:false}},
  plugins:[{name:'still',enforce:'pre',transform(code,id){if(id.endsWith('/src/main.js'))return code+'\n;('+install.toString()+')()'}}]})
await server.listen()
const browser=await (process.env.ENGINE==='chromium'?chromium.launch({args:['--use-angle=metal','--enable-gpu']}):webkit.launch())
try{
  const rows=[]
  for(const [hash,ancient,poses] of [['#kv9/review-relief',false,[['relief',44.643,1.2933,.253,.1353],['corridor B',43,0,-.1],['hall',2.58,.32,.14,-.23],['burial',-32.42,.16,-.1,.02]]],
    ['#kv9/review-relief',true,[['lamps in B',42,0,-.2],['lamps in the hall',2.58,.32,0,-.23]]],
    ['#valley/entrance',false,[['stairs',10,0,-.14],['at the gate',1,0,0]]],['#kv17',false,[['kv17',1,.2,0]]]]){
    const page=await browser.newPage({viewport:{width:890,height:626},deviceScaleFactor:3,isMobile:true,hasTouch:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(server.resolvedUrls.local[0]+(ancient?'?era=ancient':'')+hash)
    await page.waitForFunction(()=>document.querySelector('#load')?.classList.contains('off'),null,{timeout:90000})
    for(const pose of poses)rows.push(await page.evaluate(p=>window.rest(p),pose))
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.table(rows)
  for(const r of rows){
    if(r.name==='at the gate'){assert.equal(r.passes,0);continue}
    assert.equal(r['room differs'],0,r.name)
    assert(r.passes>=15&&r.triangles<100000&&r.moving,r.name+' still redraws the room')
    if(/relief|corridor|hall|lamps/.test(r.name))assert(r['dust covers']>0,r.name)
    // Only antialiased silhouettes in front of the haze.
    assert(r['dust differs']<=r['dust covers']*.01,r.name)
    // How bright a mote is on the edge of a rail depends on where it drifts.
    if(!r.lit)assert(r.edgeFar<=60,r.name)
  }
}finally{await browser.close();await server.close()}
