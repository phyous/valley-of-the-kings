// Someone who has not taken a step after five seconds may not know how. Show
// the movement control at work: a thumb pushes the stick, or the keys go
// down one after the other. Twice at most, and never again after a step.
const wait=5.8,again=22,length=5600

export function coach(reduced){
  const pad=document.querySelector('#pad'),hud=document.querySelector('#hud')
  let waited=0,last=0,shown=0,done=false,timer,card
  const touch=()=>getComputedStyle(pad).display!=='none'
  function build(){
    card=document.createElement('div')
    card.id='coach'
    card.setAttribute('aria-hidden','true')
    if(touch()){
      card.className='thumb'
      card.innerHTML='<p>Drag to walk</p><b class="n"></b><b class="e"></b><b class="s"></b><b class="w"></b><i></i>'
      pad.append(card)
    }else{
      card.className='keyboard'
      card.innerHTML='<div class="cluster"><kbd class="w">W</kbd><kbd class="a">A</kbd><kbd class="s">S</kbd><kbd class="d">D</kbd></div>'+
        '<p><span class="walk">Walk</span><span class="steer">Turn</span></p>'
      hud.append(card)
    }
    document.body.classList.add('coaching')
    if(reduced)card.classList.add('calm')
    timer=setTimeout(hide,length)
  }
  function hide(){
    clearTimeout(timer)
    if(!card)return
    const old=card
    card=null
    document.body.classList.remove('coaching')
    old.classList.add('gone')
    setTimeout(()=>old.remove(),320)
  }
  pad.addEventListener('pointerdown',hide)
  return {
    // `free` while nothing covers the scene and no finger is on it.
    update(free,moved){
      // Seconds on the clock, however slowly this device draws.
      const now=performance.now(),dt=Math.min(1,(now-last)/1000)
      last=now
      if(done)return
      if(moved){done=true;hide();return}
      if(card){if(!free)hide();return}
      if(!free)return
      waited+=dt
      if(waited>=(shown?again:wait)){
        waited=0
        build()
        if(++shown===2)done=true
      }
    }
  }
}
