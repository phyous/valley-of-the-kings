// See notes/kv9-visual-method.md. This script never serves or builds the app.
import {chromium} from 'playwright'
import {mkdirSync, readFileSync, existsSync, appendFileSync, writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {parseArgs} from 'node:util'
import {createHash} from 'node:crypto'

const qa=fileURLToPath(new URL('../work/release/qa/',import.meta.url))
const {values:opt}=parseArgs({options:Object.fromEntries([
  ...['capture','compare','site','filter','reference'].map(k=>[k,{type:'string'}]),
  ...['list','resume','natural','extended','ui','native'].map(k=>[k,{type:'boolean'}])
])})
const select=new RegExp(opt.filter||'.','i')
const ports={baseline:5241,current:5242,next:5240}
const profiles={desktop:[1200,704,1],phone:[390,844,2],landscape:[844,390,2]}
const poses=[]
function view(id,z,yaw=0,pitch=0,zoom=1,x=0,light=0){
  return {id,z,x,yaw,pitch,zoom,light}
}
const pi=Math.PI
const checks=[
  ['f-descent',-3.85,.03,-.26],['f-bench',-3.58,-1.56,.045],['f-join',-7.15,-1.52,.04,1,.65],
  ['h-south',-22.89,1.50,.09],['h-north',-21.83,-1.57,.18],
  // Historical screenshot reproductions from the v8 walk.
  ['sun',39.29,-1.61,.30,1.55,.44],['wall',9.36,-1.46,.45,1,.18],
  ['roof',8.98,-.65,1.18,1,.5],['stripe',23.97,0,1.27],['roof2',14.2,0,1.36],
  ['first',39.01,-1.57,.137],['door',-31.85,0,-.15],['gate',-32.92,0,-.17],
  ['left',-32.92,-.11,-.17,1,-.78],['right',-32.92,.11,-.17,1,.78],
  ['center',-32.94,0,-.02],['coffin',-32.94,0,-.254,2.55],['above',-32.94,0,.71],
  ['cross',-32.94,-.75,.14],['other',-32.94,.75,.14],['reverse',-32.94,pi,0],
  ['vault',-32.94,0,.5,1.35],['side',-32.94,-1.1,.12]
].map(args=>view(...args))
const detail=[
  ['seam',43.18,-pi/2,.09,1.6,.22],['rail',42.93,-1.31,-.73,1,.6],
  ['jamb',45.89,2.1,.3,1,-.72],['portal',46,pi,-.09],
  ['sun-4x',39.29,-1.61,.3,4,.44],['sun-day',39.29,-1.61,.3,1.55,.44,1],
  ['steps',31.49,.12,-.66,1,-.73],['b-cap',31,-1.3,.94,1,.77],
  ['c-edge',28.6,1.4,-.26,1,.72],['c-base',22.34,-1.18,-.55,1,.41],
  ['c-gate',18.4,.65,.39,1,.76],['d-south',16.39,-2.41,.41,1,.77],
  ['wall-day',9.36,-1.46,.45,1,.18,1],['wall-4x',9.36,-1.46,.45,4,.18],
  ['wall-lamp',9.36,-1.46,.45,1.6,.18,2],['d-band',8.54,-1.57,-.6,1,.73],
  ['e-edge',4.51,1.15,-.47,1,-.73],['e-base',2.16,-.93,-.58,1,.78],
  ['landing',.12,0,-.08],['f-wood',-.2,.38,-.86,1,-.74],
  ['f-pillars',-2.95,-1.45,.32,1,.72],['f-return',-7.75,pi,.41],
  ['g-passage',-8.45,.85,-.47,1,.71],['ink',-15.11,pi/2,-.003,1.45,.11],
  ['ink-4x',-15.11,pi/2,-.003,4,.11],['ink-lamp',-15.11,pi/2,-.003,2.55,.11,2],
  ['h-gate',-17.71,1.6,.44,1,-.68],['h-base',-20.3,-1.57,-.59,1,.71],
  ['h-lower',-26.31,-1.46,.22,2,.31],['i-lintel',-27.37,.04,.61,1,-.51],
  ['i-side',-29.1,1.78,-.14,1,.74],['i-paving',-31.12,-.16,-.81,1,-.73],
  ['i-day',-32.85,0,-.05,1,0,1],['i-lamp',-32.85,0,-.05,1,0,2]
].map(args=>view(...args))
const out=[
  ['approach',19],['lip',18.02],['top',15.93,-.13,-.39],['cliffs',13,0,.27],
  ['mid',10],['floor',9,0,-.57],['east',7.13,-1.34,-.35,1,.54],
  ['west',6.08,1.11,.06,1,-.53],['near',4],['threshold',2.5],['inside',.82],
  ['exit',1,pi,.04],['reverse',9.36,pi,.2],['valley',17,pi,.05]
].map(([id,z,yaw,pitch=-.13,...rest])=>view('day-'+id,z,yaw,pitch,...rest))
// Offset the return transect by half a metre to expose otherwise unseen joins.
const walk=['in','back'].flatMap((dir,d)=>Array.from({length:79},(_,i)=>{
  const z=d?i-32.62:45.88-i
  const incline=z<0&&z>-8?.30:z< -17&&z>-28?.15:.065
  return view(dir+'-'+('0'+i).slice(-2),z,d?pi:0,d?incline:-incline,1,d?-.16:.11)
}))
const sky=[45.65,43.5,40.92,37.27,32.68,30.32,27.81,23.06,20.16,17.21,16.22,12.99,8.1,6.1,3.48,.61,-2.7,-5.82,-8.23,-11.6,-14.51,-17.45,-20.33,-25.11,-27.92,-30.91,-32.21]
  .map((z,i)=>view('up-'+('0'+i).slice(-2),z,[0,pi,-.56,.51][i%4],i%3===0?1.13:1.38,1,i%2?.52:-.52))
const extra=[
  ['entry',-33.23,0,-.12],['step',-33.86,0,-.22],['pillars',-34.52,-.34,.08,1,.67],
  ['center',-35.2,0,-.02],['coffin',-35.48,0,-.254,2.55],['above',-35.58,0,.71],
  ['cross',-35.59,-.75,.14],['other',-35.59,.75,.14],['reverse',-35.55,pi,0],
  ['vault',-35.64,0,.5,1.35],['side',-35.64,-1.1,.12],['corner',-35.6,1.4,-.28,1,-.7],
  ['right',-35.64,0,-.04,1,.75],['left',-35.64,0,-.04,1,-.75],
  ['descent',-36.1,-.13,-.38],['stairs',-36.8,.22,-.64,1,-.58],
  ['pit',-37.26,0,-.28],['pit-return',-37.26,pi,.14],
  ['pit-floor',-37.85,0,-.91],['pit-vault',-37.85,.23,1.2],
  ['pit-coffin',-37.78,0,-.44,1.55],['pit-head',-37.78,0,.09,1.76],
  ['pit-east',-37.85,1.15,-.28,1,2.66],['pit-west',-37.85,-1.15,-.28,1,-2.66],
  ['pit-e-edge',-37.26,-1.66,-.04,1,2.66],['pit-w-edge',-37.26,1.66,-.04,1,-2.66],
  ['pit-e-back',-37.47,2.47,.16,1,2.64],['pit-w-back',-37.47,-2.47,.16,1,-2.64],
  ['pit-day',-37.85,-.06,-.13,1,0,1],['pit-lamp',-37.85,-.06,-.13,1,0,2]
].map(([name,...args])=>({...view('extra-'+name,...args),extension:true}))
const interiors=[...checks,...detail,...walk,...sky,...extra]
for(const era of ['today','ancient']){
  for(const profile of Object.keys(profiles)){
    for(const scene of ['kv9','valley']){
      const plans=scene==='kv9'?interiors:out
      for(const p of plans){
        const inspect=/^(f-descent|f-bench|f-join|h-south|h-north|sun|wall|roof|stripe|roof2|gate|rail|seam|landing|ink-4x|coffin|extra-center|extra-vault|extra-pit|extra-pit-coffin|extra-pit-west|day-floor|day-near|day-inside)$/.test(p.id)
        if(profile!=='desktop'&&!inspect)continue
        if(profile==='landscape'&&era==='ancient')continue
        if(profile==='desktop'&&era==='ancient'&&scene==='kv9'&&!inspect&&!p.extension&&!/^(in|back|up)-.0$|^f-|^i-/.test(p.id))continue
        const name=[era,profile,p.id].join('-')
        if(select.test(name))poses.push({...p,name,scene,era,profile})
      }
    }
  }
}
if(!poses.length)throw Error('Empty selection. See --list')
if(new Set(poses.map(p=>p.name)).size!==poses.length)throw Error('Duplicate view ID')

// Playwright extends only its own response to the application's main module.
// Wait for a real rest frame with resident detail pages and two clean frames.
// --natural leaves the dwell timer intact, for equivalence checks.
function installProbe(){
  const frame=()=>new Promise(requestAnimationFrame)
  window.qaInfo=async()=>{
    const gl=renderer.getContext()
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    if(room.ready)await room.ready
    if(room.door)await room.door.prepare()
    return {gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),id,era:canvas.dataset.era,air,enhanced}
  }
  window.qaView=async({p,reference,natural})=>{
    const local=room.door?.outside(p.x,p.z)
    const walked=local?room.move(local.x,local.z,local.x,local.z):room.move(p.x,p.z)
    const at=reference?.at??walked
    if(id!==p.scene||canvas.dataset.era!==p.era)throw Error('Wrong scene or era')
    if(!local&&Math.abs(walked[2]-p.z)>.001)throw Error(p.name+' unreachable z='+walked[2])
    if(p.extension&&Math.abs(walked[0]-p.x)>.001)throw Error(p.name+' unreachable x='+walked[0])
    // inspected flips at submission. Do not mistake the previous
    // view's complete tile count for this camera's GPU readback.
    const prior=canvas.dataset.probe
    setView(at,reference?.yaw??((room.door?.yaw??0)+p.yaw),p.pitch,p.zoom)
    if(!local)setLight(p.light)
    await frame()
    if(!natural){
      cameraStationary=.55
      lookChanged=true
    }
    const deadline=performance.now()+10000
    const opening=room.outside&&p.z>30.5
      ?room.scene.children.find(m=>m.material?.map?.isRenderTargetTexture&&m.position.z>46):null
    const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const exit=opening&&frustum.intersectsBox(new T.Box3().setFromObject(opening))?opening:null
    let stable=0
    while(stable<3){
      await frame()
      const [ready,count]=(canvas.dataset.tiles||'0/0').split('/')
      const settled=inspected&&(local||canvas.dataset.probe!==prior)&&(!exit||exit.visible)&&ready===count&&cameraStationary>.4&&pixelRatio===restRatio
        &&!lookChanged&&!room.scene.userData.refresh&&!room.door?.dirty
      stable=settled?stable+1:0
      if(performance.now()>deadline)throw Error(p.name+' did not settle '+JSON.stringify(canvas.dataset))
    }
    const actual=camera.position.toArray()
    if(actual.some((v,i)=>Math.abs(v-at[i])>1e-6))throw Error('Drifting camera '+p.name)
    return {at:actual,walked,yaw,pitch,zoom,fov:camera.fov,area:document.querySelector('#area').textContent,
      size:[canvas.width,canvas.height],source:room.detail?.source(camera),dataset:{...canvas.dataset}}
  }
}
const split=v=>(v||'').split(',').filter(Boolean)
function directory(label){
  if(!/^[a-z0-9][a-z0-9_-]*$/i.test(label))throw Error('Invalid label '+label)
  return join(qa,label)
}
function load(label){
  const path=join(directory(label),'outcomes.jsonl')
  const rows=existsSync(path)?readFileSync(path,'utf8').trim().split('\n').filter(Boolean).map(s=>JSON.parse(s)):[]
  return new Map(rows.map(r=>[r.name,r]))
}
const sameCamera=(a,b)=>['at','yaw','pitch','zoom','fov'].every(k=>JSON.stringify(a[k])===JSON.stringify(b[k]))
async function capture(browser,label){
  const root=directory(label)
  mkdirSync(root,{recursive:true})
  const site=opt.site||'http://127.0.0.1:'+(ports[label]??5240)+'/'
  const existing=load(label)
  const ref=opt.native?null:(opt.reference||(label==='baseline'?null:'baseline'))
  const reference=ref?load(ref):null
  const queue=poses.filter(p=>(!p.extension||opt.extended||label==='next')&&
    !(opt.resume&&existing.has(p.name)&&existsSync(join(root,p.name+'.jpg'))))
  let page,lastGroup,gpu,count=0
  const errors=[]
  const start=Date.now()
  console.log(label,site,queue.length,'poses',ref?'matched to '+ref:'native')
  try{
    for(const p of queue){
      const group=[p.era,p.profile,p.scene].join(' ')
      if(group!==lastGroup){
        await page?.close()
        const [width,height,deviceScaleFactor]=profiles[p.profile]
        const mobile=p.profile!=='desktop'
        page=await browser.newPage({viewport:{width,height},deviceScaleFactor,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
        page.on('pageerror',e=>errors.push(e.message))
        page.on('console',m=>{if(m.type()==='error'||m.text().includes('Keeping the base'))errors.push(m.text().slice(0,240))})
        page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
        await page.route('**/src/main.js*',async route=>{
          const response=await route.fetch()
          await route.fulfill({response,body:await response.text()+'\n;('+installProbe.toString()+')();\n'})
        })
        const url=new URL(site)
        if(p.era==='ancient')url.searchParams.set('era','ancient')
        if(p.scene==='kv9')url.hash='kv9'
        await page.goto(String(url))
        await page.waitForSelector('#load',{state:'hidden',timeout:30000})
        const info=await page.evaluate(()=>window.qaInfo())
        gpu=info.gpu
        console.log(group,gpu)
        if(!/metal/i.test(info.gpu)||/swiftshader|llvmpipe/i.test(info.gpu)||info.air||!info.enhanced)throw Error(JSON.stringify(info))
        if(!opt.ui)await page.addStyleTag({content:'main > *:not(#world):not(.vignette){visibility:hidden!important}'})
        await page.waitForTimeout(1100)
        lastGroup=group
      }
      const target=reference?.get(p.name)
      if(reference&&!target&&!p.extension)throw Error('Capture '+ref+' for '+p.name+' first')
      const t=Date.now()
      const result=await page.evaluate(options=>window.qaView(options),{p,reference:target,natural:opt.natural})
      if(target&&!sameCamera(target,result))throw Error(p.name+' projection differs from '+ref)
      const bytes=await page.screenshot({path:join(root,p.name+'.jpg'),quality:87,scale:'css'})
      if(errors.length)throw Error(errors.join('\n'))
      const record={name:p.name,scene:p.scene,era:p.era,profile:p.profile,light:p.light,site,gpu,browser:browser.version(),...result,
        ms:Date.now()-t,bytes:bytes.length,hash:createHash('sha256').update(bytes).digest('hex')}
      appendFileSync(join(root,'outcomes.jsonl'),JSON.stringify(record)+'\n')
      count++
      if(count===1||count%20===0||count===queue.length)console.log(label,count+'/'+queue.length,p.id,Math.round((Date.now()-start)/1000)+'s',result.dataset.tiles)
    }
  }finally{await page?.close()}
}
if(opt.list){
  for(const p of poses)console.log(p.name,p.scene,'x',p.x,'z',p.z,'yaw',p.yaw,'pitch',p.pitch,'zoom',p.zoom,'light',p.light)
  console.log(poses.length,'views,',new Set(poses.map(p=>[p.scene,p.x,p.z].join())).size,'positions')
}else if(opt.capture||opt.compare){
  const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu']})
  try{
    for(const label of split(opt.capture))await capture(browser,label)
    if(opt.compare)await compare(browser,split(opt.compare))
  }finally{await browser.close()}
}else console.log('Use --list, --capture baseline,current or --compare baseline,current,next. See notes/kv9-visual-method.md')

// Use the browser's JPEG codec for the review sheets as well. The numerical
// deltas are a sorting aid for a reviewer, never a quality score.
async function sheet({labels,rows}){
  const w=labels.length===3?422:496,h=258
  const page=document.createElement('canvas')
  page.width=w*labels.length
  page.height=34+h*rows.length
  const g=page.getContext('2d')
  g.fillStyle='#101113';g.fillRect(0,0,page.width,page.height)
  g.font='bold 15px system-ui';g.fillStyle='#f7cc91'
  labels.forEach((label,i)=>g.fillText(label,i*w+10,23))
  const summaries=[]
  for(const [index,{name,record,images}] of rows.entries()){
    const y=34+h*index
    const stats={},delta={},samples=[]
    for(const [col,data] of images.entries()){
      const x=col*w,label=labels[col]
      g.font='13px monospace';g.fillStyle='#f4eee6'
      if(!data){g.fillStyle='#777';g.fillText('Outside walking limit',x+12,y+h/2);continue}
      const img=new Image()
      img.src='data:image/jpeg;base64,'+data
      await img.decode()
      const ratio=Math.min((w-10)/img.width,(h-28)/img.height)
      const dw=Math.floor(img.width*ratio),dh=Math.floor(img.height*ratio)
      g.fillText(name+'   '+record.area+'   '+record.zoom+'×',x+8,y+16)
      const left=x+Math.floor((w-dw)/2),top=y+22+Math.floor((h-22-dh)/2)
      g.drawImage(img,left,top,dw,dh)
      const pixels=g.getImageData(left,top,dw,dh).data
      let avg=0,dark=0,light=0
      for(let i=0;i<pixels.length;i+=4){
        const Y=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2]
        avg+=Y
        dark+=Y<12
        light+=Y>245
      }
      const n=dw*dh
      stats[label]={luma:+(avg/n).toFixed(2),dark:+(dark/n).toFixed(4),bright:+(light/n).toFixed(4)}
      for(const [other,previous] of samples){
        if(pixels.length!==previous.length)throw Error('Dimension mismatch '+name)
        let total=0
        for(let i=0;i<pixels.length;i++)total+=Math.abs(pixels[i]-previous[i])
        delta[other+'-'+label]=+(total/(3*n)).toFixed(3)
      }
      samples.push([label,pixels])
    }
    summaries.push({name,area:record.area,stats,delta})
  }
  return {bytes:page.toDataURL('image/jpeg',.82).split(',')[1],summaries}
}
async function compare(browser,labels){
  if(!labels.length||labels.length>3)throw Error('Provide 1 to 3 capture labels')
  const captures=labels.map(load)
  const suffix=opt.filter?'-'+createHash('sha256').update(opt.filter).digest('hex').slice(0,8):''
  const folder=directory((opt.native?'local-':'compare-')+labels.join('-')+suffix)
  mkdirSync(folder,{recursive:true})
  const page=await browser.newPage()
  const results=[]
  try{
    let number=0
    for(let i=0;i<poses.length;i+=6){
      const rows=[]
      for(const {name,extension} of poses.slice(i,i+6)){
        const records=captures.map(c=>c.get(name))
        if(!records.some(Boolean)&&extension)continue
        const record=records.find(Boolean)
        const images=records.map((r,j)=>{
          if(!r&&extension)return null
          if(!r)throw Error('Missing '+labels[j]+'/'+name+' (match --filter to capture or resume)')
          if((!opt.native&&!sameCamera(record,r))||r.light!==record.light)throw Error('Camera or light mismatch '+name)
          return readFileSync(join(directory(labels[j]),name+'.jpg'),'base64')
        })
        rows.push({name,record,images})
      }
      if(!rows.length)continue
      const filename='sheet-'+String(++number).padStart(3,'0')+'.jpg'
      const {bytes,summaries}=await page.evaluate(sheet,{labels,rows})
      writeFileSync(join(folder,filename),Buffer.from(bytes,'base64'))
      for(const summary of summaries)results.push({...summary,sheet:filename})
    }
  }finally{await page.close()}
  if(!results.length)throw Error('No common views')
  writeFileSync(join(folder,'summary.json'),JSON.stringify({labels,filter:opt.filter,results},null,2))
  writeFileSync(join(folder,'index.html'),reviewPage(labels,results))
  console.log(results.length,'views in',join(folder,'index.html'))
  const pairs=new Set(results.flatMap(row=>Object.keys(row.delta)))
  for(const pair of pairs){
    const ordered=results.filter(row=>pair in row.delta).sort((a,b)=>b.delta[pair]-a.delta[pair])
    console.log(pair,ordered.length,'matched, largest mean RGB changes (0–255)')
    console.table(ordered.slice(0,10).map(row=>({name:row.name,delta:row.delta[pair],sheet:row.sheet})))
  }
}
function reviewPage(labels,results){
  return `<!doctype html><meta charset="utf-8"><title>KV9 · ${labels.join(' / ')}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#171719;color:#ede6dd;font:15px system-ui}
header{position:sticky;top:0;background:#29282b;padding:12px;z-index:1}
h1{font-size:16px;display:inline}input,button,select{font:inherit;padding:5px 9px;margin:3px}
.grid{display:grid;grid-template-columns:repeat(${labels.length},minmax(0,1fr));gap:5px;text-align:center}
figure{margin:14px 10px 24px}figcaption{color:#fff3d9;margin:8px 3px}
a{color:#e7c694;text-decoration:none}img{display:block;width:100%;object-fit:contain;max-height:72vh}
dialog{padding:5px;background:#111;border:0;max-width:100vw}dialog::backdrop{background:#000e}
dialog img{width:auto;max-width:98vw;max-height:87vh}dialog p{margin:0}
.on{background:#f8d495}
</style>
<header><h1>KV9 ${opt.native?'· Local walk':'· Matched cameras'}</h1> <input placeholder="Filter poses or areas" id="search" type="search">
<select id="sort"><option value="">Walk order</option></select> <span id="count"></span>
<div class="grid">${labels.map(v=>'<b>'+v+'</b>').join('')}</div></header><main></main>
<dialog><p></p><a target="_blank"><img></a></dialog>
<script>
const labels=${JSON.stringify(labels)},rows=${JSON.stringify(results)}
const el=s=>document.querySelector(s),search=el('#search'),sort=el('#sort'),dialog=el('dialog')
const src=(r,label)=>'../'+label+'/'+r.name+'.jpg'
for(const pair of new Set(rows.flatMap(r=>Object.keys(r.delta))))sort.add(new Option('Largest changes '+pair,pair))
let shown=[],index=0,column=0
function show(i,j){
  index=(i+shown.length)%shown.length
  const row=shown[index]
  column=row.stats[labels[j]]?j:labels.findIndex(l=>row.stats[l])
  const label=labels[column]
  el('dialog img').src=el('dialog a').href=src(row,label)
  el('dialog p').innerHTML='<button onclick="dialog.close()">Close</button>'+
    labels.map((l,k)=>'<button class="'+(column===k?'on':'')+'" onclick="show(index,'+k+')">'+(k+1)+' '+l+'</button>').join('')+
    '<button onclick="show(index-1,column)">←</button><button onclick="show(index+1,column)">→</button> '+row.name
  el('dialog p').style.color='#eee'
  if(!dialog.open)dialog.showModal()
}
function render(){
  const filter=search.value.toLowerCase()
  shown=rows.filter(r=>(r.name+' '+r.area).toLowerCase().includes(filter))
  if(sort.value)shown.sort((a,b)=>(b.delta[sort.value]??-1)-(a.delta[sort.value]??-1))
  el('#count').textContent=shown.length+' views · click image then 1–3 to switch, ← → to move'
  el('main').innerHTML=shown.map((r,i)=>'<figure><figcaption>'+r.name+' · '+r.area+
    ' · <a href="'+r.sheet+'">'+r.sheet+'</a> · '+Object.entries(r.delta).map(([k,v])=>k+' Δ '+v).join(' · ')+
    '</figcaption><div class="grid">'+labels.map((l,j)=>r.stats[l]?'<a href="'+src(r,l)+'" onclick="show('+i+','+j+');return false"><img loading="lazy" style="aspect-ratio:'+
    (r.name.includes('-phone-')?'390/844':r.name.includes('-landscape-')?'844/390':'1200/704')+'" src="'+src(r,l)+'"></a>':'<p>Outside walking limit</p>').join('')+'</div></figure>').join('')
}
document.onkeydown=e=>{
  if(!dialog.open)return
  if(+e.key>0&&+e.key<=labels.length)show(index,+e.key-1)
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')show(index+(e.key==='ArrowLeft'?-1:1),column)
}
search.oninput=sort.onchange=render
render()
</script>`
}
