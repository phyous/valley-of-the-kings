// Photographs share one byte budget per frame. Walk through Corridor B at a
// constant speed, count what every frame sends, then prove that a picture
// sent in bands matches one sent whole, including its mipmaps.
import {createServer} from 'vite'
import {webkit} from 'playwright'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
function install(){
  const gl=renderer.getContext(),frames=[]
  let bytes=0,mips=0
  const {texSubImage2D,generateMipmap}=gl
  gl.texSubImage2D=function(...a){bytes+=a.length>=9?a[4]*a[5]*4:(a.at(-1).width*a.at(-1).height*4);return texSubImage2D.apply(gl,a)}
  gl.generateMipmap=function(...a){mips++;return generateMipmap.apply(gl,a)}
  window.uploads={
    async walk(from,to){
      const wait=()=>new Promise(requestAnimationFrame)
      setView(room.move(0,from),0,-.03)
      await wait()
      frames.length=0
      held.set('KeyW','w')
      while(camera.position.z>to){
        bytes=mips=0
        await wait()
        const [here,wanted]=(canvas.dataset.tiles||'0/0').split('/').map(Number)
        frames.push([bytes,mips,wanted?1-here/wanted:0])
      }
      held.delete('KeyW')
      return {frames,tiles:canvas.dataset.tiles,refining:canvas.classList.contains('refining')}
    },
    async bands(url,flip){
      const read=map=>{
        const levels=[],buffer=gl.createFramebuffer(),{width,height}=map.size
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
        renderer.state.bindFramebuffer(gl.FRAMEBUFFER,buffer)
        for(let i=0;width>>i>0&&height>>i>0;i+=3){
          gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,renderer.properties.get(map).__webglTexture,i)
          const out=new Uint8Array((width>>i)*(height>>i)*4)
          gl.readPixels(0,0,width>>i,height>>i,gl.RGBA,gl.UNSIGNED_BYTE,out)
          levels.push(out)
        }
        renderer.state.bindFramebuffer(gl.FRAMEBUFFER,null)
        gl.deleteFramebuffer(buffer)
        return levels
      }
      const load=async()=>{
        const map=await photographs.photograph(url,undefined,flip)
        map.size={width:map.image.width,height:map.image.height}
        map.colorSpace=T.SRGBColorSpace
        return map
      }
      const whole=await load(),parts=await load(),raw=!!parts.image.data
      renderer.initTexture(whole)
      let steps=0,resident
      photographs.enqueue(parts,{rank:()=>-9,done:ok=>{resident=ok}})
      while(resident===undefined&&++steps<60)photographs.drain(renderer,1.5e6)
      const a=read(whole),b=read(parts)
      const different=a.reduce((n,level,i)=>n+level.reduce((m,v,k)=>m+(v!==b[i][k]),0),0)
      const blank=a[0].every(v=>!v)
      whole.dispose();parts.dispose()
      return {steps,resident,raw,levels:a.length,different,blank,error:gl.getError()}
    }
  }
}
// A worktree may link to the node_modules of its neighbour. Serve the fonts.
const server=await createServer({root:resolve('.'),logLevel:'error',server:{host:'127.0.0.1',port:5934,hmr:false,watch:null,fs:{strict:false}},
  plugins:[{name:'uploads',enforce:'pre',transform(code,id){
    if(id.endsWith('/src/main.js'))return "import * as photographs from './photographs.js'\n"+code+'\n;('+install.toString()+')()'
  }}]})
await server.listen()
const browser=await webkit.launch()
try{
  const page=await browser.newPage({viewport:{width:890,height:626},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/Keeping the base|Using the preview/.test(m.text()))errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'#kv9/review-relief')
  await page.waitForFunction(()=>document.querySelector('#load')?.classList.contains('off'),null,{timeout:90000})
  await page.waitForTimeout(1500)
  const {frames}=await page.evaluate(()=>window.uploads.walk(46,18))
  const sent=frames.map(f=>f[0]),most=Math.max(...sent),total=sent.reduce((a,b)=>a+b,0)
  console.log(frames.length,'frames,',(total/1e6).toFixed(0),'MB sent,',sent.filter(Boolean).length,'frames with an upload, most in one frame',(most/1e6).toFixed(1),'MB,',Math.max(...frames.map(f=>f[1])),'mip chains')
  assert(total>50e6)
  await page.waitForFunction(()=>!document.querySelector('#world').classList.contains('refining'),null,{timeout:10000})
  for(const [url,flip] of [['close/kv9/b-left1/0.webp',true],['close/kv9/j-recess/0.webp',true],['grounds/kv9/b-left1.webp',true],['valley/gravelly_sand.webp',false]]){
    const r=await page.evaluate(([url,flip])=>window.uploads.bands(new URL(url,document.baseURI).href,flip),[url,flip])
    console.log(url,JSON.stringify(r))
    assert(r.resident&&r.raw&&!r.different&&!r.blank&&!r.error)
  }
  assert(most<=4.1e6,'A moving frame sent '+most)
  // Low power mode holds a phone at 30 frames a second. Half the frames must
  // not mean half the photographs: walls were soft all along the passage.
  const slow=await browser.newPage({viewport:{width:890,height:626},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  slow.on('pageerror',e=>errors.push(e.message))
  await slow.addInitScript(()=>{
    // Let every second display frame through, each callback in its own task.
    const real=window.requestAnimationFrame.bind(window),stop=window.cancelAnimationFrame.bind(window),live=new Map()
    let last=0,turn=0,id=0
    window.requestAnimationFrame=f=>{
      const me=++id,born=turn
      const go=t=>{
        if(t!==last){last=t;turn++}
        if(turn%2||turn===born)live.set(me,real(go))
        else{live.delete(me);f(t)}
      }
      live.set(me,real(go))
      return me
    }
    window.cancelAnimationFrame=me=>{stop(live.get(me));live.delete(me)}
  })
  await slow.goto(server.resolvedUrls.local[0]+'#kv9/review-relief')
  await slow.waitForFunction(()=>document.querySelector('#load')?.classList.contains('off'),null,{timeout:90000})
  await slow.waitForTimeout(3000)
  const walk=(await slow.evaluate(()=>window.uploads.walk(46,8))).frames.slice(30)
  const missing=walk.reduce((a,f)=>a+f[2],0)/walk.length
  console.log('at 30 fps:',walk.length,'frames,',(100*missing).toFixed(1)+'% of tiles missing, most in one frame',(Math.max(...walk.map(f=>f[0]))/1e6).toFixed(1),'MB')
  assert(missing<.04,'Walls stay soft at 30 frames a second: '+missing)
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
