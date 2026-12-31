// Run against two production previews at equivalent origins, e.g.
// BEFORE=http://127.0.0.1:8875/ SITE=http://127.0.0.1:8876/ ROUNDS=2 WARMUP=1 node tests/refine-perf.mjs
// MOBILE=1 emulates the compact layout on this machine's GPU. MBPS=24 LATENCY=55
// models a network limit after the initial room textures have all arrived. WARMUP
// records the first run on each site separately. EARLY=1 begins during loading
// of distant room textures to stress the overlap between movement and startup.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const env=process.env,compact=!!env.MOBILE
const hosts=[env.BEFORE,env.SITE].filter(Boolean)
assert(hosts.length&&hosts.every(h=>h.endsWith('/')),'Provide at least one URL ending in /')
const viewport=compact?{width:844,height:390}:{width:1440,height:900}
const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu']})
const results=[],warmups=[]
function frameStats(gaps){
  const sorted=gaps.toSorted((a,b)=>a-b)
  return {frames:gaps.length,fps:1000*gaps.length/gaps.reduce((a,b)=>a+b,0),
          p95ms:sorted[Math.floor(gaps.length*.95)],maxMs:sorted.at(-1),over33ms:sorted.filter(g=>g>33.34).length}
}
function summary(site){
  const runs=results.filter(r=>r.site===site),all=runs.flatMap(r=>r.stops)
  const stops=Object.fromEntries(runs[0].stops.map(({name})=>{
    const matching=all.filter(s=>s.name===name)
    const median=key=>{
      const sorted=matching.map(m=>m[key]).sort((a,b)=>a-b)
      const mid=Math.floor(sorted.length/2)
      return (sorted[mid]+sorted[sorted.length-mid-1])/2
    }
    return [name,{...frameStats(matching.flatMap(m=>m.gaps)),
      ...Object.fromEntries(['firstMs','firstTileMs','uploadMs','readyMs','resolutionMs','completeMs','transferMB']
        .map(key=>[key,median(key)]))}]
  }))
  return {site,runs:runs.length,moving:frameStats(all.flatMap(s=>s.gaps)),
          loadMs:runs.reduce((n,r)=>n+r.loadMs,0)/runs.length,
          transferMB:all.reduce((n,s)=>n+s.transferMB,0)/runs.length,stops}
}
async function trial(site){
  const page=await browser.newPage({viewport,deviceScaleFactor:compact?3:2,isMobile:compact,hasTouch:compact})
  try{
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
    page.on('console',m=>{if(m.type()==='error'||/Keeping the base|Using the preview/.test(m.text()))errors.push(m.text())})
    await page.addInitScript(()=>{
      performance.setResourceTimingBufferSize(3000)
      window.addEventListener('pointerdown',e=>window.down={id:e.pointerId,x:e.clientX,y:e.clientY})
    })
    await page.goto(site+'#kv9/review-relief',{waitUntil:'domcontentloaded',timeout:60000})
    await page.waitForSelector('#load',{state:'hidden',timeout:60000})
    const loadMs=await page.evaluate(()=>Math.round(performance.now()))
    await page.waitForFunction(()=>{
      const canvas=document.querySelector('#world')
      const [n,k]=(canvas.dataset.tiles||'0/0').split('/')
      const [l,t]=(canvas.dataset.lit||'0/0').split('/')
      return n>0&&n===k&&l>0&&l===t&&!canvas.classList.contains('refining')
    },null,{timeout:60000})
    // Baked light data arrives independently of the 125 base maps. Those
    // maps are uploaded one per frame. Wait for their resource list to
    // become quiet before throttling and moving the camera.
    if(!env.EARLY)await page.waitForFunction(()=>{
      const maps=performance.getEntriesByType('resource').filter(r=>new URL(r.name).pathname.startsWith('/kv9/')&&r.name.includes('.webp'))
      const {residency,plates}=document.querySelector('#world').dataset
      return (residency?maps.length>0:maps.length>=Number(plates))&&performance.now()-Math.max(...maps.map(r=>r.responseEnd))>350
    })
    await page.waitForTimeout(env.EARLY?550:250)
    if(env.MBPS||env.LATENCY){
      const cdp=await page.context().newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:+env.LATENCY||0,
        uploadThroughput:-1,downloadThroughput:env.MBPS?+env.MBPS*125000:-1})
    }
    const [x,y]=await page.evaluate(()=>{
      const c=document.querySelector('#world')
      for(let i=.32;i<.77;i+=.05){
        const x=Math.round(innerWidth*i),y=Math.round(innerHeight*.53)
        if(document.elementFromPoint(x,y)===c)return [x,y]
      }
      throw Error('Canvas is covered')
    })
    const gl=await page.evaluate(()=>{
      const gl=document.querySelector('#world').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    })
    const stops=[]
    // Fixed camera endpoints with a tapered drag toward each. Use a real
    // pointer for capture, then feed the public event handler from rAF so
    // Playwright itself isn't determining the frame cadence.
    for(const [name,turn,factor,ms] of [['pan',-2.85,1,1720],['zoom',0,3.6,490],
                                      ['back',0,1/3.6,440],['return',2.85,1,1720],
                                      ['walk',0,1,850],['walkLong',0,1,2230]]){
      if(name==='walk'){
        const old=await page.evaluate(()=>{
          location.hash='#kv9/review-relief-gate'
          return document.querySelector('#world').dataset.probe
        })
        await page.waitForFunction(old=>{
          const c=document.querySelector('#world')
          return c.dataset.probe!==old&&!c.classList.contains('refining')
        },old)
        await page.waitForTimeout(700)
      }
      if(turn){
        await page.mouse.move(x,y)
        await page.mouse.down()
      }
      const stop=await page.evaluate(async({name,turn,factor,ms})=>{
        const c=document.querySelector('#world'),tape=document.querySelector('#tape')
        const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())))
        const ready=()=>{
          const [n,k]=(c.dataset.tiles||'0/0').split('/')
          return n>0&&n===k&&!c.classList.contains('refining')&&c.dataset.blending!=='true'
        }
        const initial=c.dataset.probe,heading=tape.style.transform
        const start=await frame(),gaps=[],settling=[],events=[]
        let prev=start,stop,lastEvent=start,lastKey='',fraction=0
        const walk=name.startsWith('walk')
        const key=type=>document.dispatchEvent(new KeyboardEvent(type,{key:'w',code:'KeyW',bubbles:true}))
        const sample=now=>{
          const key=[c.dataset.probe,c.dataset.detail,c.dataset.tiles,c.dataset.medium,c.width,c.className,c.dataset.blending].join(':')
          if(lastKey!==key){
            events.push({at:now,detail:c.dataset.detail,probe:c.dataset.probe,tiles:c.dataset.tiles,
                         medium:c.dataset.medium,width:c.width,ready:ready(),blending:c.dataset.blending})
            lastEvent=now
            lastKey=key
          }
        }
        sample(start)
        if(walk)key('keydown')
        while(fraction<1){
          const now=await frame(),p=Math.min((now-start)/ms,1),f=p*p*(3-2*p)
          if(turn)c.dispatchEvent(new PointerEvent('pointermove',{pointerId:down.id,pointerType:'mouse',buttons:1,
            clientX:down.x+innerHeight*turn*f/(65*Math.PI/180),clientY:down.y,bubbles:true}))
          else if(!walk)c.dispatchEvent(new WheelEvent('wheel',{deltaY:-1000*Math.log(factor)*(f-fraction),cancelable:true}))
          gaps.push(now-prev)
          fraction=f;prev=now
          sample(now)
        }
        stop=prev
        if(walk)key('keyup')
        while(true){
          const now=await frame()
          settling.push(now-prev);prev=now
          sample(now)
          if(now-stop>(walk?1400:750)&&now-lastEvent>250&&c.dataset.probe!==initial&&ready())break
          if(now-stop>20000)throw Error(name+' failed to settle '+JSON.stringify(c.dataset))
        }
        // Positive offsets mean after input stopped. firstMs is meaningful
        // when changing to a new wall, since already visible plates can stay
        // on screen during a zoom. The firstTileMs proxy uses the count for
        // the new probe instead. These are rAF observations of renderer state,
        // not a claim about when the change is perceptible to a person.
        const final=events.at(-1),plate=final.detail.split(' ')[0]
        const first=events[events.findLastIndex(e=>!e.detail.split(' ').includes(plate))+1]
        const tile=events.find(e=>e.probe!==initial&&parseInt(e.tiles)>0)
        const upload=events[events.findLastIndex(e=>e.tiles!==final.tiles||e.detail!==final.detail||e.medium!==final.medium)+1]
        const all=events[events.findLastIndex(e=>!e.ready||e.tiles!==final.tiles||e.detail!==final.detail)+1]
        const settled=events[events.findLastIndex(e=>e.width!==final.width)+1]
        const requests=performance.getEntriesByType('resource')
          .filter(r=>r.startTime>=start&&r.name.includes('/close/'))
          .map(r=>({url:r.name.split('/close/')[1].split('?')[0],at:Math.round(r.startTime-stop),
                   transfer:r.transferSize,bytes:r.encodedBodySize}))
        const maps=performance.getEntriesByType('resource').filter(r=>new URL(r.name).pathname.startsWith('/kv9/')&&r.name.includes('.webp'))
        const startup={maps:maps.length,lastResponseMs:Math.round(Math.max(...maps.map(r=>r.responseEnd))-start),
          duringSweep:maps.filter(r=>r.responseEnd>=start).map(r=>new URL(r.name).pathname)}
        return {name,gaps,settling,heading,finalHeading:tape.style.transform,zoom:document.querySelector('#reframe').textContent,startup,
          plate,tiles:final.tiles,medium:final.medium,firstMs:Math.round(first.at-stop),readyMs:Math.round(all.at-stop),
          firstTileMs:Math.round(tile.at-stop),uploadMs:Math.round(upload.at-stop),
          completeMs:Math.max(0,Math.round(Math.max(all.at,settled.at)-stop)),
          transferMB:requests.reduce((sum,r)=>sum+r.transfer,0)/1e6,
          resolutionMs:Math.round(settled.at-stop),requests,events:events.map(e=>({...e,at:Math.round(e.at-stop)}))}
      },{name,turn,factor,ms})
      if(turn){
        await page.mouse.up()
        assert.notEqual(stop.heading,stop.finalHeading)
      }
      assert(stop.plate&&stop.tiles)
      stops.push(stop)
      const stats=frameStats(stop.gaps)
      console.error(site,name,stop.plate,stop.tiles,stop.zoom,stop.firstTileMs,stop.uploadMs,stop.readyMs,stop.completeMs,
                    stop.requests.length,stop.transferMB.toFixed(2),'p95',stats.p95ms.toFixed(1),'max',stats.maxMs.toFixed(1))
    }
    assert.equal(stops[0].heading,stops[3].finalHeading)
    assert.deepEqual(errors,[])
    const transferMB=await page.evaluate(()=>performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0)/1e6)
    console.error(site,'loader hidden',loadMs,'ms, resource transfer',transferMB.toFixed(2),'MB')
    return {site,gl,loadMs,transferMB,stops}
  }finally{await page.close()}
}
try{
  if(env.WARMUP){
    console.error('Warm-up, recorded separately')
    for(const h of hosts)warmups.push(await trial(h))
    console.error('Measured runs')
  }
  for(let i=0;i<(+env.ROUNDS||1);i++)for(const h of (i%2?hosts.toReversed():hosts))results.push(await trial(h))
  console.log(JSON.stringify({viewport,compact,latency:+env.LATENCY||0,mbps:+env.MBPS||null,
                              early:!!env.EARLY,summary:hosts.map(summary),results,warmups}))
}finally{await browser.close()}
