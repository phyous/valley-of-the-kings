import photos from './photos.json'
import { zoomable } from './object-view.js'
import urls from './archive.json'
import { scan } from './scans.js'

const burton='Harry Burton · 1922'
const pictures={
  'kv9-9':['The entrance to KV 9','Follow the edge of the cut up to the figures on the ridge. A second staircase, down to Tutankhamun, lay buried just below this one.',burton],
  'kv9-12':['Two kings, one hillside','The tomb excavators had to move tons of stone. Spoil from cutting KV 9 helped hide the entrance to KV 62 for over three thousand years.',burton],
  'kv9-10':['Inside the first passage','Look past the crack to the large figure of the king. Behind him the scale changes. A whole journey through the night has to fit along one wall.',burton],
  'kv9-11':['High recesses in the corridor','The shadows high on either side are cut into the rock. The artists turned the corners with their brushes, taking the painted scene into the recesses.',burton],
  'kv9-102':['The underworld in print','Find the small figures under the arch in figure 239. A reader in Brussels could study this scene from KV 9 without ever travelling to Egypt.','Jean Capart · 1925'],
  ink:['Two visitors on one wall','Look for two lines at the upper left. Pamonthes wrote his name here. Below and to the right, Januarius left a verdict in Latin. He had seen the place and marvelled.','Jules Baillet · Plate 23a, 1925'],
  'kv17-5':['The procession in Seti’s tomb','Follow the white kilts across the wall and round the corner. Each belongs to a separate figure. They turn the corner together like a procession passing you.','Lékégian & Co. · Hallwyl collection, 1900–01'],
  'kv17-10':['A view for two eyes','These two views down a gallery in KV 17 were meant to be seen through a stereoscope. Each eye saw a slightly different image, giving the illusion of depth.','Underwood & Underwood · 1904 · CC BY-SA 2.5'],
  'kv62-9':['The antechamber before clearance','Under the high legs of a funerary couch, the team found room for yet more objects. The order of removal mattered. Lifting one piece could bring others down.','Harry Burton · 1920s'],
  'kv62-46':['Looking into the treasury','The jackal faces the doorway. From the burial chamber you would meet his gaze before you saw the gold shrine behind him.','Harry Burton · 1920s'],
  'kv62-10':['Carrying the finds out','The walls were only the first obstacle. Every packed object still had to travel through the rocky valley to reach the river.','Harry Burton · 1920s'],
  bed:['The head of a funerary couch','A head with a long muzzle rises from one end of a couch. In the crowded antechamber, three strange pairs of animals loomed above the chests.','Harry Burton · 1923']
}
const albums={
  valley:['kv9-9','kv9-12','kv62-10'],
  kv9:['kv9-9','kv9-10','kv9-11','kv9-102','ink'],
  kv17:['kv17-5','kv17-10'],
  kv62:['kv62-9','kv62-46','bed','kv62-10']
}
const reconstructions={
  valley:['New Kingdom','The visitor buildings disappear. Tomb entrances stay open so you can explore different reigns in a single walk.'],
  kv9:['c. 1130 BCE','Imagine the paint when Ramesses VI was buried. Colour follows surviving marks. Some losses remain blank, including the space later signed in red.'],
  kv17:['c. 1279 BCE','Seti’s masons have gone. Fresh colours follow the surviving reliefs. Look for the work they left unfinished.'],
  kv62:['c. 1323 BCE','A selection of the burial goods returns. The outer shrine opens away as you approach so you can still see the paintings.']
}
export function timeline(context,apply){
  const $=s=>document.querySelector(s)
  const dialog=$('#timeline'),album=$('#album'),range=$('#epoch'),image=album.querySelector('img')
  const fit=zoomable(album,8)
  const toggle=$('#ancient'),buttons=[...document.querySelectorAll('[data-time]')]
  const fromURL=()=>new URL(location.href).searchParams.get('era')==='ancient'
  const address=key=>import.meta.env.BASE_URL+'archive/'+key+'.webp',ahead=new Map()
  let ancient=fromURL(),list=[],index=0
  function switchTo(on,write=true){
    ancient=on
    toggle.setAttribute('aria-pressed',String(on))
    toggle.title=on?'Return to today (T)':'Show ancient reconstruction (T)'
    document.body.classList.toggle('ancient',on)
    apply(on)
    if(write&&fromURL()!==on){
      const url=new URL(location.href)
      if(on)url.searchParams.set('era','ancient')
      else url.searchParams.delete('era')
      try{history.replaceState(history.state,'',url)}catch{}
    }
  }
  function picture(step=0){
    index=(index+step+list.length)%list.length
    const key=list[index]
    const [name,story,credit]=pictures[key]
    const link=$('#archiveNote a')
    link.href=urls[key]
    link.textContent=credit+' ↗︎'
    $('#archiveNote strong').textContent=(index+1)+' / '+list.length+'   ·   '+name
    $('#archiveNote p').textContent=story
    image.alt=name
    album.classList.add('waiting')
    image.onload=()=>{
      album.classList.remove('waiting')
      fit()
      // Fetch the two photographs that an arrow or a swipe can bring next.
      for(const step of [1,-1]){
        const near=list[(index+step+list.length)%list.length]
        if(near!==key&&!ahead.has(near)){ahead.set(near,new Image());ahead.get(near).src=address(near)}
      }
    }
    image.onerror=()=>{album.classList.remove('waiting');$('#archiveNote p').textContent='Open the original photograph at the link below.'}
    image.src=address(key)
    fit()
  }
  let shown
  function choose(n){
    range.value=n
    range.setAttribute('aria-valuetext',buttons[n].textContent)
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))
    album.hidden=n!==1
    $('#eraNotes').hidden=n===1
    dialog.classList.toggle('archive',n===1)
    if(n===1){if(shown!==1)picture();shown=1;return}
    shown=n
    if(ancient!==(n===2))switchTo(n===2)
    const {id,point,wall,source}=context()
    const [date,description]=reconstructions[id]
    const [label,url]=scan(id,point,wall)
    $('#eraNotes .eyebrow').textContent=ancient?date+' · Reconstruction':'Today · Photographic model'
    $('#eraNotes p').textContent=ancient?description:'Compare this view with historical photographs from the site. The photographer’s position may differ from yours.'
    const originals=$('#originals')
    originals.replaceChildren()
    const files=photos[source]||[]
    if(!ancient&&files.length){
      $('#eraNotes p').textContent=files.length>1?
        'Compare the photographs behind this surface. The archive opens a historical view from the same tomb.':
        'Inspect the original camera view before cropping and colour correction, or select Archive to see the earlier record.'
      for(const [i,file] of files.entries()){
        const sourceLink=document.createElement('a')
        sourceLink.target='_blank'
        sourceLink.rel='noopener noreferrer'
        const tour=file.startsWith('https:')
        sourceLink.href=tour?file:'https://commons.wikimedia.org/wiki/File:'+file
        sourceLink.textContent=tour?'360° tour by Mused ↗︎':'Photo '+(i+1)+' ↗︎'
        originals.append(sourceLink)
      }
    }
    const link=$('#eraNotes > a')
    link.href=url
    link.textContent=label+' ↗︎'
  }
  function open(){
    const {id,point,z}=context()
    list=albums[id]
    const area=point?.label||''
    const depth=point?.at[2]??z
    let first=list[0]
    if(id==='kv9'){
      first=depth>30.74?'kv9-10':depth>6.48?'kv9-11':depth< -10.46&&depth> -17.7?'ink':'kv9-102'
    }else if(id==='kv62'){
      if(/Treasury/.test(area))first='kv62-46'
      if(/Entrance/.test(area))first='kv62-10'
      if(/couch/.test(point?.title))first='bed'
    }else if(id==='kv17'&&/stair|entrance/i.test(area))first='kv17-10'
    index=list.indexOf(first)
    document.body.classList.add('comparing')
    shown=undefined
    dialog.showModal()
    choose(ancient?2:0)
    range.focus({preventScroll:true})
  }
  toggle.onclick=()=>switchTo(!ancient)
  $('#compare').onclick=open
  range.oninput=()=>choose(Number(range.value))
  buttons.forEach((b,i)=>b.onclick=()=>choose(i))
  // Safari sends no click when the finger slips a little, or while the other
  // thumb rests on the glass. Take the end of any touch on an arrow instead.
  for(const [name,step] of [['#older',-1],['#newer',1]]){
    const button=$(name)
    let touched=-Infinity
    button.addEventListener('pointerup',e=>{
      if(e.pointerType!=='touch')return
      const r=button.getBoundingClientRect()
      if(e.clientX<r.left-18||e.clientX>r.right+18||e.clientY<r.top-18||e.clientY>r.bottom+18)return
      touched=performance.now()
      picture(step)
    })
    button.onclick=()=>{if(performance.now()-touched>700)picture(step)}
  }
  // A swipe over the whole photograph turns the page as well.
  const frame=album.querySelector('.object-view'),fingers=new Map()
  let swipe=null
  frame.addEventListener('pointerdown',e=>{
    fingers.set(e.pointerId,1)
    swipe=fingers.size===1&&album.querySelector('.scale').textContent==='1.0×'?{x:e.clientX,y:e.clientY,id:e.pointerId}:null
  })
  for(const type of ['pointerup','pointercancel'])frame.addEventListener(type,e=>{
    fingers.delete(e.pointerId)
    const from=swipe
    swipe=null
    if(!from||from.id!==e.pointerId||type==='pointercancel')return
    const dx=e.clientX-from.x,dy=e.clientY-from.y
    if(Math.abs(dx)>45&&Math.abs(dx)>1.6*Math.abs(dy))picture(dx<0?1:-1)
  })
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  dialog.onclose=()=>{
    document.body.classList.remove('comparing')
    image.removeAttribute('src')
    fit()
  }
  return {
    sync(){switchTo(fromURL(),false)},
    get open(){return dialog.open},
    dismiss(){if(dialog.open)dialog.close()}
  }
}
