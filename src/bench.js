// Private preview only: open the page with ?bench=1. About a minute of
// fixed views, each drawn with one ingredient removed at a time. Every draw
// is followed by a one-pixel readback, which gives the true GPU cost even
// though the display hides it behind its refresh rate. The rows travel in
// the same record as the ordinary measurements.
const views=[
  ['stairs 10 m','valley',10],['stairs 3 m','valley',3],
  ['entrance relief','kv9',44.643,.1353,1.2933,.253],['corridor C gate','kv9',34,0,0,-.032],
  ['pillared hall','kv9',2.58,-.23,.32,.14],['burial chamber','kv9',-32.42,.02,.16,.07]
]
export async function bench(app,meter){
  const {renderer,camera}=app,gl=renderer.getContext()
  const frame=()=>new Promise(requestAnimationFrame)
  const label=document.createElement('div')
  label.id='kv9-bench'
  label.style.cssText='position:fixed;z-index:9999;left:50%;top:18px;transform:translateX(-50%);padding:12px 20px;border-radius:12px;background:#17110cee;color:#f3e6cf;font:15px/1.5 system-ui;text-align:center;white-space:pre-line'
  document.body.append(label)
  const say=text=>{label.textContent=text}
  const pixel=new Uint8Array(4)
  const finish=()=>{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)}
  // Safari's clock ticks in milliseconds, so time many draws at once.
  async function time(draw,n=24){
    let best=Infinity,calls=0,triangles=0
    const count=renderer.render
    renderer.render=function(...a){const r=count.apply(this,a);calls+=this.info.render.calls;triangles+=this.info.render.triangles;return r}
    try{draw();finish()}finally{renderer.render=count}
    for(let g=0;g<3;g++){
      await frame()
      const start=performance.now()
      for(let i=0;i<n;i++){draw();finish()}
      best=Math.min(best,(performance.now()-start)/n)
    }
    return {ms:+best.toFixed(2),draws:calls,ktris:Math.round(triangles/1e3)}
  }
  // The interface can only be judged by what the display shows.
  async function pace(draw,n=90){
    const gaps=[]
    let last=await frame()
    for(let i=0;i<n;i++){draw();const now=await frame();gaps.push(now-last);last=now}
    gaps.sort((a,b)=>a-b)
    return {p50:gaps[n>>1],p95:gaps[Math.floor(n*.95)]}
  }
  const rows=[],intervals=[]
  let place
  for(const [i,[name,where,at,x=0,angle=0,tilt=0]] of views.entries()){
    say('Measuring '+(i+1)+' of '+views.length+'\nPlease keep this page open.')
    if(place!==where){await app.visit(where);place=where}
    const room=app.room()
    if(where==='valley'){
      const p=room.door.outside(0,at)
      app.look(room.move(p.x,p.z,p.x,p.z),room.door.yaw,-.12)
    }else app.look(room.move(x,at),angle,tilt)
    const begun=performance.now()
    do await frame()
    while(performance.now()-begun<1200||renderer.domElement.classList.contains('refining')&&performance.now()-begun<7000)
    app.hold(true)
    const still=()=>{room.contact?.invalidate();app.draw(1)}
    const row={view:name}
    const add=async(key,draw)=>{const r=await time(draw);row[key]=r.ms;if(key==='all')Object.assign(row,{draws:r.draws,ktris:r.ktris})}
    app.dust(true)
    await add('all',still)
    if(room.contact)await add('no contact',()=>app.draw(1))
    app.dust(false)
    await add('no dust',still)
    const gate=room.door??room.outside
    if(where==='valley'){
      const look=gate.look
      gate.look=()=>undefined
      try{await add('gate empty',still)}finally{gate.look=look}
    }
    const ratio=renderer.getPixelRatio()
    for(const r of [2,1.5]){
      renderer.setPixelRatio(r)
      await add('at '+r+'x',still)
    }
    renderer.setPixelRatio(ratio)
    if(i%2===0){
      const shown=await pace(still)
      const hidden=[...document.body.children].filter(el=>el!==renderer.domElement&&el!==label&&!el.contains(renderer.domElement)&&getComputedStyle(el).display!=='none')
      const before=hidden.map(el=>el.style.visibility)
      hidden.forEach(el=>{el.style.visibility='hidden'})
      const bare=await pace(still)
      hidden.forEach((el,k)=>{el.style.visibility=before[k]})
      intervals.push({view:name,...shown,'p50 bare':bare.p50,'p95 bare':bare.p95})
    }
    app.hold(false)
    rows.push(row)
    meter.note('bench',rows)
    meter.note('interface',intervals)
  }
  meter.post(false)
  say('Finished. Thank you.\n'+rows.map(r=>r.view+'  '+r.all+' ms').join('\n'))
}
