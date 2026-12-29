// Exercise real tile fetch and decode at full indoor zoom for every story.
// Run with ZOOM=4 for the intermediate stop, or ZOOM=4,8 to compare both.
import { webkit, chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const levels=(process.env.ZOOM||'8').split(',').map(Number)
assert(['4','8','4,8'].includes(levels.join(',')),'Use ZOOM=4, 8 or 4,8')
const local=process.env.SITE?null:await preview({preview:{port:4191,host:'127.0.0.1'}})
const url=process.env.SITE || local.resolvedUrls.local[0]
const engine=process.env.ENGINE==='chromium'?chromium:webkit
const b=await engine.launch(engine===chromium?{args:process.platform==='darwin'&&!process.env.SOFTWARE?['--use-angle=metal','--enable-gpu']:['--enable-unsafe-swiftshader']}:{})
const mobile=!!process.env.MOBILE_ONLY
const errors=[]
try{
  for(const [id,n] of [['kv9',73],['kv17',46],['kv62',50]]){
    if(process.env.TOMB&&process.env.TOMB!==id)continue
    const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:760},
      hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',e=>{if(e.type()==='error'||e.text().includes('Keeping the base'))errors.push(e.text())})
    p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
    await p.goto(url+'#'+id)
    await p.waitForSelector('#load',{state:'hidden'})
    await p.click('#stories')
    await p.click('[data-story="0"]')
    const done=new Set()
    for(let i=0;i<n;i++){
      for(const level of levels){
        const before=await p.evaluate(({advance,level})=>{
          if(advance)document.querySelector('#forward').click()
          const lens=document.querySelector('#reframe')
          // A few stories open above 4×. Approach from either side.
          for(let j=0;j<10;j++){
            const current=parseFloat(lens.textContent)
            if(current===level)break
            document.querySelector(current>level?'#zoomOut':'#zoomIn').click()
          }
          return +(document.querySelector('#world').dataset.probe||0)
        },{advance:i>0&&level===levels[0],level})
        await p.waitForFunction(previous=>{
          const c=document.querySelector('#world')
          return +c.dataset.probe>previous&&!c.classList.contains('refining')
        },before)
        await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
        const [title,zoom,tiles,keys]=await p.evaluate(()=>{
          const c=document.querySelector('#world')
          return [document.querySelector('aside h2').innerText,parseFloat(document.querySelector('#reframe').innerText),
            c.dataset.tiles,c.dataset.detail]
        })
        assert.equal(zoom,level)
        const [received,requested]=tiles.split('/').map(Number)
        assert.equal(received,requested,title)
        // Close views of the stone chest can fill the entire screen with the permanently
        // resident double-resolution sarcophagus relief maps.
        if(requested===0){
          assert.equal(id,'kv62',title)
          assert.equal(await p.locator('#world').getAttribute('data-relief'),'true',title)
        }
        assert.equal(await p.locator('#world').getAttribute('data-medium'),'0')
        console.log(id,i+1,level+'×',title,tiles,keys)
        done.add(title)
        if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'/'+id+'-'+i+(levels.length>1?'-'+level+'x':'')+'.jpg',quality:92})
      }
    }
    assert.equal(done.size,n)
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{
  await b.close()
  await local?.close()
}
