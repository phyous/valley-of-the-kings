import * as T from 'three'
import {icon} from './icons.js'
const books=import.meta.glob('./readings/*.json',{import:'default'})
const labels={text:'Translation',name:'Name',sign:'Sign',parallel:'From another copy',scene:'Scene guide',uncertain:'Uncertain reading'}
const literal=row=>row[5]==='text'||row[5]==='name'
// The two visitors are catalogued in Baillet. Re-registering the wall can move their UVs.
const late=row=>row[8]?.includes('/MIFAO42-2/')
const $=s=>document.querySelector(s)
const point=new T.Vector3(),screen=new T.Vector3()
const ray=new T.Raycaster()

export function translator(camera,refresh,frame){
  const button=$('#translate'),layer=$('#lettering'),card=$('#english')
  const aim=$('#aim'),more=$('#readingMore'),detail=$('#readingDetail')
  const back=$('#prevPhrase'),next=$('#nextPhrase'),source=$('#readingSource'),panel=$('#reading')
  const pins=Array.from({length:5},()=>{
    const el=document.createElement('button')
    el.className='phrase'
    el.hidden=true
    layer.append(el)
    el.onclick=()=>{pinned=el.anchor;dirty=true;refresh()}
    return el
  })
  let room,key,active=false,pinned,current,dirty=true,rayAt=null,last='',ancient=false
  let options=[],settleAt=0,failed=false,followPassage=false
  const allowed=row=>!ancient||!late(row)
  const selected=()=>room?.letters
  const requested=()=>new URL(location.href).searchParams.get('translate')==='1'
  function explain(open){
    more.setAttribute('aria-expanded',String(open))
    detail.hidden=!open
    card.classList.toggle('open',open)
  }
  more.onclick=()=>explain(detail.hidden)
  async function toggle(on,write=true){
    if(on&&!books['./readings/'+key+'.json'])return
    active=on
    button.setAttribute('aria-pressed',String(on))
    document.body.classList.toggle('translating',on)
    panel.querySelector('aside').inert=on
    layer.hidden=!on
    pinned=current=rayAt=null
    last=''
    settleAt=0
    layer.classList.remove('in-motion')
    for(const el of pins)el.hidden=true
    followPassage=false
    selected()?.mark(null)
    dirty=true
    explain(false)
    if(write&&requested()!==on){
      const url=new URL(location.href)
      if(on)url.searchParams.set('translate','1')
      else url.searchParams.delete('translate')
      try{history.replaceState(history.state,'',url)}catch{}
    }
    refresh(true)
    if(!on)return
    failed=false
    if(!selected()){
      const target=room
      try{
        const [rows,{brackets,inscriptions,passages}]=await Promise.all([
          books['./readings/'+key+'.json'](),import('./inscriptions.js')
        ])
        if(room!==target||!active||target.letters)return
        target.letters={rows,linked:passages(key,rows),...inscriptions(target.scene,rows),mark:brackets(target.scene)}
      }catch(error){
        console.warn('Could not load the English readings',error)
        failed=true
      }
    }
    dirty=true
    refresh()
  }
  button.onclick=()=>toggle(!active)
  $('#backToStory').onclick=()=>toggle(false)
  function display(entry){
    const row=entry?.row
    const changed=current?.row!==row
    if(changed){
      explain(followPassage&&!!row)
      followPassage=false
      card.scrollTop=0
    }
    current=entry
    selected()?.mark(entry)
    more.hidden=!row
    $('#noText').hidden=!!row
    if(row){
      if(changed){
        card.dataset.kind=row[5]
        card.dataset.plate=row[0]
        $('#meaning').textContent=row[6]
        $('#readingKind').textContent=labels[row[5]]
        $('#readingNote').textContent=row[7]
        const line=selected().linked.get(row),sentence=$('#passage')
        sentence.hidden=!line
        sentence.replaceChildren()
        if(line){
          const focus=document.createElement('mark')
          focus.textContent=line.parts[line.i]
          sentence.append(line.parts.slice(0,line.i).join(' ')+(line.i?' ':''),
            focus,' '+line.parts.slice(line.i+1).join(' '))
        }
        source.href=row[8]
        source.textContent='View source ↗︎'
      }
      aim.classList.add('found')
    }else{
      delete card.dataset.kind
      delete card.dataset.plate
      $('#noText').textContent=failed?'Could not load the readings':!selected()?'Loading readings…':
        options.length?'Aim or tap a gold dot':'No verified reading here'
      aim.classList.remove('found')
    }
    back.hidden=!row
    next.hidden=!selected()
    next.innerHTML=row?icon('right'):'Find text '+icon('right')
    next.setAttribute('aria-label',row?'Next reading':'Find a translation')
  }
  function find(step=1){
    const index=selected()
    if(!index)return
    // Follow the documented reading order, even for right-to-left
    // inscriptions. Keep repeated photographs on the same physical face.
    if(current){
      const rows=index.rows.filter(r=>r[0]===current.row[0]&&allowed(r))
      const line=index.linked.get(current.row)
      const adjacent=line?.chain[line.i+step]
      const i=rows.indexOf(current.row)
      for(let j=adjacent?0:1;j<rows.length;j++){
        const row=j===0?adjacent:rows[(i+step*j+rows.length)%rows.length]
        const sequence=index.targets.filter(o=>o.row===row&&o.mesh===current.mesh)
          .sort((a,b)=>a.at.distanceToSquared(current.at)-b.at.distanceToSquared(current.at))
        const o=sequence.find(o=>o.at.distanceToSquared(current.at)<16&&index.visible(camera.position,o))
        if(o){followPassage=j===0&&!detail.hidden;frame(null,o.at);return}
      }
    }
    const nearby=options.find(o=>o.row!==current?.row&&literal(o.row))||
      options.find(o=>o.row!==current?.row)
    if(nearby){frame(null,nearby.at);return}
    // On a bare stretch of rock, turn first. If necessary use an existing
    // story viewpoint from which a named inscription is actually visible.
    const list=index.targets.filter(o=>allowed(o.row)&&literal(o.row)&&o.row!==current?.row)
    for(const target of list.sort((a,b)=>camera.position.distanceToSquared(a.at)-camera.position.distanceToSquared(b.at)).slice(0,30)){
      const dist=camera.position.distanceTo(target.at)
      if(dist>.45&&dist<6&&index.visible(camera.position,target)){
        frame(null,target.at,Math.min(3.4,1.4+dist*.28))
        return
      }
    }
    const choices=[]
    for(const o of list){
      for(const p of room.points){
        point.fromArray(p.at)
        const d=point.distanceTo(o.at)
        if(d<1.75)choices.push({p,o,score:d+.14*camera.position.distanceTo(o.at)})
      }
    }
    for(const {p,o} of choices.sort((a,b)=>a.score-b.score).slice(0,70)){
      if(index.visible(point.fromArray(p.view),o)){
        frame(p.view,o.at,2.25)
        return
      }
    }
  }
  next.onclick=()=>find()
  back.onclick=()=>find(-1)
  function update(now,view){
    if(!active)return
    const past=document.body.classList.contains('ancient')
    // Never cycle a fixed pool of visible buttons through different
    // inscriptions while the camera moves. A single reticle stays centred.
    if(last&&last!==view){
      settleAt=now+135
      if(!layer.classList.contains('in-motion')){
        layer.classList.add('in-motion')
        selected()?.mark(null)
        aim.classList.remove('found')
        aim.style.left=aim.style.top='50%'
        options=[]
        current=null
        explain(false)
        for(const el of pins)el.hidden=true
      }
    }
    if(last!==view||past!==ancient){
      last=view
      ancient=past
      pinned=rayAt=null
      dirty=true
    }
    if(!dirty||now<settleAt)return
    dirty=false
    const w=innerWidth,h=innerHeight
    const cx=w*.5,cy=h*.5
    const x=rayAt?.x??cx,y=rayAt?.y??cy
    const book=selected()
    options=[]
    let match
    if(book){
      ray.setFromCamera({x:x*2/w-1,y:1-y*2/h},camera)
      const hit=book.pick(ray.ray)
      match=pinned||book.identify(hit,allowed)
      const near=[]
      for(const candidate of book.targets){
        if(!allowed(candidate.row))continue
        screen.copy(candidate.at).project(camera)
        const u=(1+screen.x)*cx,v=(1-screen.y)*cy
        if(screen.z<0||screen.z>1||u<16||u>w-16||v<34||v>h-46)continue
        const dist=camera.position.distanceTo(candidate.at)
        if(dist>9)continue
        const gap=Math.hypot(x-u,y-v)
        near.push({...candidate,x:u,y:v,gap,score:gap+6*dist})
      }
      for(const o of near.sort((a,b)=>a.score-b.score).slice(0,23)){
        if(options.some(k=>Math.hypot(o.x-k.x,o.y-k.y)<43))continue
        if(!book.visible(camera.position,o))continue
        options.push(o)
        if(options.length===pins.length)break
      }
      const best=options[0]
      if(!match&&best&&best.gap<(rayAt?26:Math.min(102,Math.min(w,h)*.18)))match=best
      if(!match&&rayAt)rayAt=null
    }
    for(const [i,el] of pins.entries()){
      const item=options[i]
      el.hidden=!item||item.row===match?.row
      if(el.hidden)continue
      el.anchor=item
      el.setAttribute('aria-label',labels[item.row[5]]+' · '+item.row[6])
      el.style.transform='translate('+item.x.toFixed(1)+'px,'+item.y.toFixed(1)+'px)'
    }
    // Auto discovery may select the closest word, but must never pull
    // the crosshair sideways as a new candidate comes into range.
    const ax=pinned?.x??(rayAt?x:cx),ay=pinned?.y??(rayAt?y:cy)
    aim.style.left=ax+'px';aim.style.top=ay+'px'
    card.style.setProperty('--aim-y',ay+'px')
    card.classList.toggle('above',ay>h*.53)
    card.classList.toggle('left',ax>w*.5+1)
    display(match)
    layer.classList.remove('in-motion')
    room.scene.userData.refresh=true
    refresh()
  }
  return {
    get active(){return active},
    get focus(){return active&&current?.at},
    toggle,update,
    attach(target,id){
      if(active)toggle(false,false)
      room=target;key=id
      button.hidden=id==='valley'
      if(requested()&&!button.hidden)toggle(true,false)
    },
    move(){
      if(panel.hidden)panel.after(layer)
      else panel.append(layer)
      pinned=rayAt=null;dirty=true
    },
    tap(x,y){
      if(!active)return
      settleAt=0; pinned=null;rayAt={x,y}
      dirty=true;refresh()
    }
  }
}
