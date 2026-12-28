// Object photographs use separate full-size files so reading a story costs
// only the preview. Keep the detail under the pointer fixed as scale changes.
export function zoomable(dialog,limit=4){
  const viewport=dialog.querySelector('.object-view')
  const image=dialog.querySelector('img')
  const reset=dialog.querySelector('.scale')
  const fingers=new Map()
  const clamp=(v,max)=>Math.min(max,Math.max(-max,v))
  let scale=1,x=0,y=0
  function draw(){
    x=clamp(x,Math.max(0,(image.offsetWidth*scale-viewport.offsetWidth)/2))
    y=clamp(y,Math.max(0,(image.offsetHeight*scale-viewport.offsetHeight)/2))
    image.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')'
    reset.textContent=scale.toFixed(1)+'×'
    viewport.style.cursor=scale>1?'grab':'zoom-in'
  }
  function zoom(to,clientX,clientY){
    const rect=viewport.getBoundingClientRect()
    const u=clientX==null?0:clientX-rect.left-rect.width/2
    const v=clientY==null?0:clientY-rect.top-rect.height/2
    const next=Math.max(1,Math.min(limit,to))
    x=u+(x-u)*next/scale
    y=v+(y-v)*next/scale
    scale=next
    draw()
  }
  function gesture(){
    const [a,b]=fingers.values()
    return b?[(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)]:[a.x,a.y,0]
  }
  viewport.onpointerdown=e=>{
    viewport.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,e)
  }
  viewport.onpointermove=e=>{
    if(!fingers.has(e.pointerId))return
    const [u,v,d]=gesture()
    fingers.set(e.pointerId,e)
    const [a,b,len]=gesture()
    x+=a-u;y+=b-v
    zoom(d>0?scale*len/d:scale,a,b)
  }
  viewport.onlostpointercapture=viewport.onpointerup=viewport.onpointercancel=e=>fingers.delete(e.pointerId)
  viewport.ondblclick=e=>zoom(scale>1?1:2.5,e.clientX,e.clientY)
  viewport.onwheel=e=>{e.preventDefault();zoom(scale*Math.exp(-.002*e.deltaY),e.clientX,e.clientY)}
  dialog.querySelector('.less').onclick=()=>zoom(scale/1.5)
  dialog.querySelector('.more').onclick=()=>zoom(scale*1.5)
  reset.onclick=()=>zoom(1)
  dialog.onkeydown=e=>{
    if(e.key==='+'||e.key==='=')zoom(scale*1.5)
    else if(e.key==='-')zoom(scale/1.5)
    else if(e.key==='ArrowLeft')x+=50
    else if(e.key==='ArrowRight')x-=50
    else if(e.key==='ArrowUp')y+=50
    else if(e.key==='ArrowDown')y-=50
    else return
    e.preventDefault()
    draw()
  }
  new ResizeObserver(draw).observe(viewport)
  return ()=>{
    fingers.clear()
    zoom(1)
  }
}

export function objectView(dialog){
  const fit=zoomable(dialog)
  const image=dialog.querySelector('img')
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  dialog.onclose=()=>{fit();image.removeAttribute('src')}
  return (point,preview)=>{
    image.alt=point.caption
    image.onload=fit
    image.onerror=()=>{image.onerror=null;image.src=preview}
    image.src=import.meta.env.BASE_URL+'objects/'+point.image+'.webp'
    dialog.querySelector('p').textContent=point.caption
    dialog.showModal()
    fit()
  }
}
