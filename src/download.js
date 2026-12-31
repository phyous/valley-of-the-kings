// The optional pack lives in Cache Storage, never in GPU or JS memory.
// Stream normally until every byte is verified and the worker is installed.
const mb=bytes=>Math.round(bytes/1e6)+' MB'
const interrupted='Download interrupted. Resume when you’re back online.'
const storage='Storage unavailable. Check free space and browser permissions.'
const changed='This version has changed. Reload the page before downloading.'
const failure=message=>Object.assign(Error(message),{notice:message})
async function verify(bytes,expected){
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  const hex=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
  if(hex!==expected)throw failure(changed)
}
function activate(reg,script){
  const worker=reg.installing||reg.waiting||reg.active
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>finish(false),30000)
    function finish(ok){
      clearTimeout(timeout)
      worker?.removeEventListener('statechange',check)
      if(ok)resolve()
      else reject(failure('Reload and resume to finish offline setup.'))
    }
    function check(){
      if(worker?.scriptURL!==script||worker.state==='redundant')finish(false)
      else if(worker.state==='activated')finish(true)
    }
    worker?.addEventListener('statechange',check)
    check()
  })
}

let panel
export function mountDownload(section){
  const pack=document.querySelector('meta[name="kv9-pack"]')
  if(!pack)return // Development servers have no immutable release.
  if(!panel)panel=downloadCard(...pack.content.split(','))
  section.querySelector('h2').after(panel)
}

function downloadCard(version,bytes){
  const base=new URL('./',location.href).href
  const prefix='kv9-hd:'+base+':'
  const cacheName=prefix+version
  const script=base+'kv9-worker-'+version+'.js'
  const manifest=base+'kv9-pack-'+version+'.json'
  const card=document.createElement('div')
  card.className='hd-pack'
  card.innerHTML=`
    <div><strong>KV 9 · Offline tour</strong><span></span></div>
    <small role="status"></small>
    <progress aria-label="HD download" value="0" hidden></progress>
    <div><button type="button" disabled>Download HD tour</button><button type="button" hidden>Remove</button></div>`
  const [action,remove]=card.querySelectorAll('button')
  const status=card.querySelector('small'),progress=card.querySelector('progress')
  card.querySelector('span').textContent=mb(bytes)
  const idle='Save the valley and Ramesses VI in full detail. Use a regular browser tab. Other tombs and scans need internet.'
  const ready='Ready offline. Open this same address to explore. Remove the download to stream a newer version.'
  let controller,done=0,last=0
  function update(force=false){
    if(!force&&performance.now()-last<200)return
    last=performance.now()
    progress.value=done
    status.textContent=mb(done)+' of '+mb(progress.max)+' · Keep this tab open.'
  }
  function show(message,started=false,complete=false){
    status.textContent=message
    action.hidden=complete
    action.disabled=false
    action.textContent=started?'Resume':'Download HD tour'
    remove.hidden=!started
    remove.disabled=false
    progress.hidden=!started||complete||!done
    progress.value=done
  }
  async function inspect(cache,files){
    const saved=new Set((await cache.keys()).map(req=>req.url))
    const remaining=files.filter(([name])=>!saved.has(base+name))
    progress.max=files.reduce((n,[,size])=>n+size,0)
    done=progress.max-remaining.reduce((n,[,size])=>n+size,0)
    return remaining
  }
  async function registration(){
    const reg=await navigator.serviceWorker.getRegistration(base)
    if(reg?.scope!==base)return null
    const worker=reg.installing||reg.waiting||reg.active
    if(worker&&!worker.scriptURL.startsWith(base+'kv9-worker-'))
      throw failure('Another offline app already uses this address.')
    return reg
  }
  async function refresh(){
    const cached=await caches.match(manifest,{cacheName})
    if(!cached){
      const keys=await caches.keys()
      if(keys.some(key=>key.startsWith(prefix)&&key!==cacheName)){
        show('Remove the older download before saving this version.',true)
        action.hidden=true
      }else if(keys.includes(cacheName)){
        show('Your browser cleared the saved files. Use a regular tab to download again.',true)
        action.textContent='Download HD tour'
      }else show(idle)
      return
    }
    const {files}=await cached.json()
    const pending=await inspect(await caches.open(cacheName),files)
    const complete=!pending.length&&(await registration())?.active?.scriptURL===script
    show(complete?ready:mb(done)+' saved. Resume to finish.',true,complete)
  }
  async function save(){
    controller=new AbortController()
    const {signal}=controller
    action.textContent='Pause'
    remove.hidden=true
    status.textContent='Checking the download…'
    let started=false
    try{
      const reg=await registration()
      if(reg?.active&&reg.active.scriptURL!==script)throw failure(changed)
      const settings={signal,cache:'no-store'}
      const saved=await caches.match(manifest,{cacheName})
      const response=saved||await fetch(manifest,settings)
      if(!response.ok)throw failure(response.status===404?changed:interrupted)
      const pack=await response.json()
      if(pack.version!==version||!pack.files?.length)throw failure(changed)
      const cache=await caches.open(cacheName)
      started=true
      if(!saved)await cache.put(manifest,new Response(JSON.stringify(pack),{headers:{'Content-Type':'application/json'}}))
      const pending=await inspect(cache,pack.files)
      const budget=await navigator.storage?.estimate?.().catch(()=>null)
      if(budget&&budget.quota-budget.usage<progress.max-done)
        throw failure('You need '+mb(progress.max-done)+' available. Free some space and resume.')
      progress.hidden=false
      update(true)
      // Small bounded queue. No cloning responses or accumulating a full
      // archive in memory. Interrupted writes are omitted on the next resume.
      async function drain(){
        while(pending.length&&!signal.aborted){
          const [path,size,hash]=pending.shift()
          const url=base+path
          const res=await fetch(url,settings)
          if(!res.ok)throw failure(res.status===404?changed:interrupted)
          const data=await res.arrayBuffer()
          if(data.byteLength!==size)throw failure(changed)
          await verify(data,hash)
          if(signal.aborted)return
          // The body is already decompressed. Do not copy Content-Encoding.
          const headers={'Content-Type':res.headers.get('Content-Type')||'application/octet-stream'}
          await cache.put(url,new Response(data,{headers}))
          done+=size
          update()
        }
      }
      let error
      await Promise.all(Array.from({length:4},()=>drain().catch(e=>{
        if(!signal.aborted){error=e;controller.abort()}
      })))
      if(error)throw error
      if(signal.aborted){show('Paused. '+mb(done)+' saved.',true);return}
      action.disabled=true
      status.textContent='Checking saved files…'
      if((await inspect(cache,pack.files)).length)throw failure(storage)
      progress.value=done
      await activate(await navigator.serviceWorker.register(script,{scope:base,updateViaCache:'none'}),script)
      show(ready,true,true)
    }catch(error){
      const message=error.name==='AbortError'?'Paused.':error.name==='TypeError'?interrupted:storage
      show(error.notice||message,started)
    }finally{controller=null}
  }
  async function clear(){
    action.disabled=remove.disabled=true
    status.textContent='Removing saved files…'
    const reg=await registration()
    if(reg)await reg.unregister()
    for(const key of await caches.keys())if(key.startsWith(prefix))await caches.delete(key)
    done=0
    show('Download removed. Reload online to get the latest version.')
  }
  function run(task){
    const work=navigator.locks?navigator.locks.request(prefix,{ifAvailable:true},lock=>
      lock?task():show('A download is running in another tab.')):task()
    work.catch(error=>show(error.notice||storage,true))
  }
  action.onclick=()=>{
    if(controller){controller.abort();action.disabled=true}
    else run(save)
  }
  remove.onclick=()=>run(clear)
  if(!isSecureContext||!('caches' in window)||!('serviceWorker' in navigator)||!crypto.subtle){
    action.hidden=true
    status.textContent='Use HTTPS and a browser with offline storage to save a tour.'
  }else refresh().catch(error=>show(error.notice||storage))
  return card
}
