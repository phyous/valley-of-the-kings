// Run against a production build. Uses an isolated browser profile and
// localhost server so the real 800+ MB cache is removed at browser close.
// ENGINE=webkit node tests/hd-tour.mjs [output dir]
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFileSync,readdirSync,existsSync,createReadStream} from 'node:fs'
import {join,extname} from 'node:path'

const dir=process.argv[2]||'dist'
const version=readFileSync(join(dir,'index.html'),'utf8').match(/name="kv9-pack" content="([a-f\d]+),/)[1]
const manifest='kv9-pack-'+version+'.json'
const {files}=JSON.parse(readFileSync(join(dir,manifest)))
const names=new Set(files.map(([path])=>path))
for(const path of ['index.html','kv62/limestone.webp','kv9/thumb.webp','light/kv9-ancient.bin','archive/ink.webp'])assert(names.has(path),path)
for(const path of readdirSync(join(dir,'close/kv9'),{recursive:true})){
  if(path.endsWith('.webp'))assert(names.has('close/kv9/'+path),path)
}
assert(![...names].some(path=>/^(records|audit|close\/kv17|close\/kv62)\//.test(path)))
const mime={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.json':'application/json','.mp3':'audio/mpeg'}
let fault='',offline=false,versionChanged=false
const counts=new Map()
const server=createServer((req,res)=>{
  const path=req.url.split('?')[0].slice('/tour/'.length)||'index.html'
  if(!req.url.startsWith('/tour/')||path.includes('..')||!existsSync(join(dir,path))){
    res.writeHead(404).end()
    return
  }
  if(offline){res.writeHead(503).end();return}
  const packRequest=!req.url.includes('?')&&path.startsWith('close/kv9/')
  if(packRequest){
    counts.set(path,1+(counts.get(path)||0))
    if(fault==='http'){res.writeHead(503).end();return}
    if(fault==='corrupt'){
      const bytes=readFileSync(join(dir,path))
      bytes[4]^=1
      res.writeHead(200).end(bytes)
      return
    }
  }
  res.writeHead(200,{'Cache-Control':'no-store','Content-Type':mime[extname(path)]||'application/octet-stream'})
  if(path==='index.html'&&versionChanged)res.end('<title>New release</title>')
  else createReadStream(join(dir,path)).pipe(res)
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const site='http://127.0.0.1:'+server.address().port+'/tour/'
const engine=process.env.ENGINE==='webkit'?webkit:chromium
// WebKit private contexts discard Cache Storage when navigating away.
const context=await engine.launchPersistentContext('',{
  viewport:{width:820,height:720},
  args:engine===webkit?[]:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']
})
const page=await context.newPage()
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
const open=async()=>{
  await page.waitForSelector('#load.off',{state:'attached',timeout:90000})
  await page.locator('#info').click()
  await page.waitForSelector('.hd-pack')
}
const action=page.locator('.hd-pack button').first()
const remove=page.locator('.hd-pack button').last()
const status=page.locator('.hd-pack small')
const expectStatus=async(text,timeout=20000)=>{
  await status.filter({hasText:text}).waitFor({timeout})
  console.log(await status.textContent())
}
try{
  await page.goto(site+'#kv9')
  await open()
  await expectStatus('Save the valley')
  const registered=()=>page.evaluate(async()=>!!await navigator.serviceWorker.getRegistration())
  assert.equal(await registered(),false)
  await action.click()
  await page.waitForFunction(()=>document.querySelector('.hd-pack progress').value>8e6)
  await action.click()
  await expectStatus('Paused')
  assert.equal(await registered(),false)
  await remove.click()
  await expectStatus('Download removed')
  assert.deepEqual(await page.evaluate(()=>caches.keys()),[])
  if(await page.evaluate(()=>Boolean(navigator.storage?.estimate))){
    await page.evaluate(()=>{navigator.storage.estimate=async()=>({usage:0,quota:42})})
    await action.click()
    await expectStatus('Free some space')
    await page.evaluate(()=>{delete navigator.storage.estimate})
  }
  fault='http'
  await action.click()
  await expectStatus('interrupted')
  fault='corrupt'
  await action.click()
  await expectStatus('version has changed')
  assert.equal(await registered(),false)
  fault=''
  counts.clear()
  const start=Date.now()
  await action.click()
  await page.waitForFunction(()=>document.querySelector('.hd-pack progress').value>18e6)
  await action.click()
  await expectStatus('Paused')
  const first=[...counts.keys()][0]
  await page.reload()
  await open()
  await expectStatus('Resume to finish')
  await action.click()
  await expectStatus('Ready offline',300000)
  assert.equal(counts.get(first),1,'Resume fetched a saved tile again')
  console.log(files.length,'files;',((Date.now()-start)/1000).toFixed(1),'seconds with pause + refresh')
  versionChanged=true
  await page.reload()
  await open()
  await expectStatus('Ready offline')
  offline=true
  await context.setOffline(true)
  const failures=[]
  page.on('requestfailed',req=>{
    const reason=req.failure().errorText
    if(!/abort|cancel/i.test(reason))failures.push([req.url(),reason])
  })
  page.on('response',res=>{if(!res.ok())failures.push([res.url(),res.status()])})
  await page.goto(site+'?offline',{waitUntil:'domcontentloaded'})
  await open()
  await expectStatus('Ready offline')
  await page.waitForLoadState('networkidle')
  await page.goto(site+'?era=ancient#kv9',{waitUntil:'domcontentloaded'})
  await open()
  await expectStatus('Ready offline')
  await page.waitForLoadState('networkidle')
  assert.equal(await page.evaluate(async tile=>{
    const response=await fetch(tile)
    return response.ok&&(await response.blob()).size
  },first),files.find(([path])=>path===first)[1])
  assert.deepEqual(failures,[])
  await context.setOffline(false)
  offline=false
  await remove.click()
  await expectStatus('Download removed')
  assert.deepEqual(await page.evaluate(()=>caches.keys()),[])
  assert.equal(await registered(),false)
  await page.reload()
  assert.equal(await page.title(),'New release')
  assert.deepEqual(errors,[])
  console.log('Passed pause, remove, HTTP failure, wrong bytes, resume, offline reload, release isolation and update')
}catch(e){
  console.warn(await status.textContent({timeout:1000}).catch(()=>''),await page.title())
  throw e
}finally{
  await context.close()
  server.close()
}
