// iOS can take the graphics context away in the background. Lose it at rest
// and in mid-stride, in KV9 and on the stairs, and expect the same picture,
// complete tiles, drifting dust and no stale handles afterwards.
import {createServer} from 'vite'
import {webkit} from 'playwright'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
function install(){
  const wait=()=>new Promise(requestAnimationFrame),pause=ms=>new Promise(r=>setTimeout(r,ms))
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_lose_context')
  const small=new OffscreenCanvas(223,157).getContext('2d',{willReadFrequently:true})
  async function snap(){
    lookChanged=true
    await wait()
    await new Promise(done=>requestAnimationFrame(()=>{lookChanged=true;requestAnimationFrame(()=>{small.drawImage(canvas,0,0,223,157);done()})}))
    return small.getImageData(0,0,223,157).data.slice()
  }
  async function lose(){
    ext.loseContext();await pause(300);held.clear();ext.restoreContext()
    const start=performance.now()
    do await wait();while(recovering&&performance.now()-start<20000)
    await pause(2500)
  }
  window.recover=async()=>{
    await pause(2000)
    // By night the goddess has to have arrived.
    while(id==='valley'&&night&&sky.shown.value<1)await pause(200)
    air=false
    const before=await snap()
    await lose()
    const after=await snap()
    let difference=0,lit=0
    for(let i=0;i<before.length;i+=4){difference+=Math.abs(before[i]-after[i]);lit+=Math.max(after[i],after[i+1],after[i+2])>8}
    held.set('KeyW','w');await pause(600);await lose()
    const [ready,wanted]=canvas.dataset.tiles.split('/')
    air=true
    await pause(900)
    const last=room.lastDraw
    await pause(400)
    return {difference:4*difference/before.length,lit:4*lit/before.length,tiles:ready===wanted,drifting:room.lastDraw!==last&&picture.valid,recovering}
  }
}
// A worktree may link to the node_modules of its neighbour. Serve the fonts.
const server=await createServer({root:resolve('.'),logLevel:'error',server:{host:'127.0.0.1',port:5943,hmr:false,watch:null,fs:{strict:false}},
  plugins:[{name:'context-loss',enforce:'pre',transform(code,id){if(id.endsWith('/src/main.js'))return code+'\n;('+install.toString()+')()'}}]})
await server.listen()
const browser=await webkit.launch()
try{
  for(const hash of ['#kv9/review-relief','#valley/entrance']){
    const page=await browser.newPage({viewport:{width:890,height:626},deviceScaleFactor:3,isMobile:true,hasTouch:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    // Canvas previews are disposed through their old handle, which is ignored.
    page.on('console',m=>{if(m.type()==='error'&&!/delete: object does not belong/.test(m.text()))errors.push(m.text())})
    await page.goto(server.resolvedUrls.local[0]+hash)
    await page.waitForFunction(()=>document.querySelector('#load')?.classList.contains('off'),null,{timeout:90000})
    const r=await page.evaluate(()=>window.recover())
    console.log(hash,JSON.stringify(r),errors.length,'errors')
    assert(r.difference<.05&&r.lit>.9&&r.tiles&&r.drifting&&!r.recovering)
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close();await server.close()}
