import { icon } from './icons.js'

// Open each institution's complete, unmodified public viewer. The tour has
// no access to the cross-origin canvas, tiles, depth values or zoom state.
const base='https://www.highres.factum-arte.org/'
const tut='https://highres.factum-arte.org/Tutankhamun_html/shared/viewer.html?p=Tut-'
const seti=(key,name,path,mode='relief')=>({
  key:'seti-'+key,name,mode,url:base+'Seti_'+path+'/shared/viewer.html'
})
const sections=[
  ['3D studies · Movable light',[
    {key:'seti',name:'Seti I · Temple inscription',mode:'local',by:'Daniel Pett',
      url:'https://zenodo.org/records/10224634',
      tip:'Comparison from the British Museum. Seti added two columns between older scenes of Amenhotep II. Double-tap a sign. Select Relief and move the light to follow the cuts.'},
    {key:'canopic',name:'KV 62 · Canopic chest',mode:'local',by:'Mirhan Ayman',
      url:'https://zenodo.org/records/10342487',
      tip:'This chest held Tutankhamun’s organs. Look for the arms of a goddess around each corner. Drag to turn it. Double-tap to zoom, then move the light.'}
  ]],
  ['Seti I · Carved surfaces',[
    {...seti('south','Chamber F · South wall','Tomb_Room_F_South_Wall'),
      tip:'Select Color + 3D Data at the top. Pinch or scroll into the king’s collar beside the doorway. Follow the fine cuts between the rows of beads.'},
    seti('maat','Ma’at · Florence fragment','Tomb_Maat_Fragment'),
    seti('paris','Corridor G · Louvre fragment','Tomb_Corridor_G_Fragment_Paris'),
    seti('florence','Corridor G · Florence fragment','Tomb_Corridor_G_Florence_Fragment'),
    seti('beauties','Hall of Beauties · West wall','Hall_of_Beauties_West_Wall'),
    seti('beauties-south','Hall of Beauties · South wall','Hall_of_Beauties_South_1'),
    seti('cow','The celestial cow','J_e_West_Wall_Cow'),
    seti('west-j','Chamber J · West wall','Tomb_J_West_Wall'),
    seti('berlin','Chamber J · Berlin fragments','Tomb_J_Pillars_East_Wall_Fragments_Berlin')
  ]],
  ['Seti I · Colour records',[
    ...['East','North','West'].map(side=>seti(side.toLowerCase(),'Chamber F · '+side+' wall','Tomb_Room_F_'+side+'_Wall','colour')),
    ...['A','B','C','D'].map((letter,i)=>seti('pillar-'+letter.toLowerCase(),'Chamber F · Pillar '+letter,'Tomb_Room_F_Pillar_'+[1,3,2,4][i],'colour'))
  ]],
  ['Tutankhamun · Painted plaster',['North','East','West','South'].map(side=>({
    key:'tut-'+side.toLowerCase(),name:side+' wall',mode:'plaster',url:tut+side
  }))],
  ['Ramesses V & VI · Photogrammetry',[{
    key:'kv9-pillars',name:'Ptah and Thoth · Pillars 3 & 4',mode:'model',
    url:'https://sketchfab.com/models/6d91adc01197478d894e2e1285197b9f/embed?autostart=1'
  }]]
]
const items=sections.flatMap(([,views])=>views)
const lookup=key=>items.find(item=>item.key===key)
const tips={
  relief:'Choose the combined colour and 3D layer above the image. Pinch or scroll to follow the cut edges of a sign into the stone.',
  colour:'Pinch or scroll to see the painted surface. This record has colour only. Choose the south wall to study carved depth.',
  plaster:'Select 3D above the image, then pinch or scroll. Compare the plaster with the pigment. Look for cracks and brushwork here.',
  model:'Drag to orbit. Pinch or scroll to zoom. This model covers two pillars. Use the list above for Seti’s measured wall relief.'
}
function suggest({id,source,point,wall}){
  if(id==='kv62'){
    if(point?.title==='Four more burials')return 'canopic'
    const side=point?.label.match(/^(North|East|South|West) wall/)?.[1]||source?.split('/')[1]||''
    return 'tut-'+(/^(north|south|east|west)$/i.test(side)?side:wall).toLowerCase()
  }
  if(id==='kv9')return 'kv9-pillars'
  if(id==='kv17'){
    // Match the photographic subject. The model reuses some cropped faces.
    const key=source?.split('/')[1]
    const parts={measures:'east',people:'west',barque:'north',staff:'pillar-a',white:'pillar-a',west:'pillar-a',back:'pillar-a',
      lost:'pillar-c',lost2:'pillar-c',disk:'pillar-b',sun:'pillar-b',nephthys:'pillar-d',isis:'pillar-d',jackal:'pillar-a'}
    return 'seti-'+(parts[key]||'south')
  }
  return 'seti'
}

export function scanRoom(context,pause,resume){
  const dialog=document.getElementById('survey')
  dialog.innerHTML=`
    <div class="scan-head">
      <div class="survey-title">${icon('scan')} Surface scans</div>
      <div class="record">
        <button class="circle" id="scanPrev" aria-label="Previous record">${icon('left')}</button>
        <label><span id="recordName"></span>${icon('down')}<select id="scanList" aria-label="Choose a recorded surface"></select></label>
        <button class="circle" id="scanNext" aria-label="Next record">${icon('right')}</button>
      </div>
      <button class="glass circle close" aria-label="Return to tour" autofocus>${icon('close')}</button>
    </div>
    <div id="scanStage"><span role="status">Loading the original viewer…</span></div>
    <div class="scan-foot">
      <div><span id="scanKind"></span><a target="_blank" rel="noopener noreferrer" title="Open the original viewer"></a><a class="license" hidden target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></div>
      <p id="scanTip"></p>
      <button id="toRelief"></button>
    </div>`
  const $=sel=>dialog.querySelector(sel)
  const select=$('select'),stage=$('#scanStage')
  let current,frame,timer,returnTo,active
  // WebKit suppresses the document path for third-party image requests.
  // Factum refuses those images (403), even though the frame itself loads.
  const separate=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|Android/.test(navigator.userAgent)
  for(const [title,entries] of sections){
    const group=document.createElement('optgroup')
    group.label=title
    for(const item of entries)group.append(new Option(item.name,item.key))
    select.append(group)
  }
  function address(key){
    const url=new URL(location.href)
    if(key)url.searchParams.set('scan',key)
    else url.searchParams.delete('scan')
    try{history.replaceState(history.state,'',url)}catch{}
  }
  function clear(){
    active?.abort()
    active=null
    frame?.remove()
    frame=null
    stage.querySelector('.standalone')?.remove()
    clearTimeout(timer)
  }
  function show(item){
    clear()
    current=item
    select.value=item.key
    address(item.key)
    const model=item.mode==='model',tutankhamun=item.mode==='plaster'
    const local=item.mode==='local', hosted=!model&&!local
    $('#recordName').textContent=local?item.name:(model?'KV 9':tutankhamun?'KV 62':'KV 17')+'  ·  '+item.name
    $('#scanKind').textContent=({local:'3D · Photogrammetry',relief:'Measured relief',colour:'Colour photograph',model:'Photogrammetry',plaster:'Measured plaster'})[item.mode]
    $('#scanTip').textContent=item.tip||tips[item.mode]
    const jump=$('#toRelief')
    const sameRoom=item.mode==='colour'&&!separate
    const target=local?(item.key==='seti'?'seti-south':'tut-north'):sameRoom?'seti-south':tutankhamun?'canopic':'seti'
    jump.innerHTML=(local?'Wall scans':sameRoom?'South wall':tutankhamun?'3D chest':'Seti in 3D')+' '+icon('arrow')
    jump.onclick=()=>show(lookup(target))
    const credits=$('.scan-foot a')
    credits.href=item.url
    credits.innerHTML=(item.by||(model?'danderson4 · Sketchfab':'Factum Foundation'))+icon('up')
    $('.scan-foot .license').hidden=!local
    stage.dataset.state='loading'
    stage.classList.toggle('native',local)
    const status=stage.querySelector('[role=status]')
    jump.hidden=hosted&&separate
    if(local){
      status.textContent='Loading the recorded surface…'
      active=new AbortController()
      const {signal}=active
      import('./specimen.js').then(({specimen})=>{
        if(!signal.aborted)return specimen(stage,item,signal)
      }).catch(error=>{
        if(signal.aborted)return
        console.warn(error)
        status.textContent='Could not load this model. '
        const retry=document.createElement('button')
        retry.textContent='Retry'
        retry.onclick=()=>show(item)
        status.append(retry)
      })
      return
    }
    if(hosted&&separate){
      const info=document.createElement('div')
      info.className='standalone'
      info.innerHTML=`<h2>${item.name}</h2>
        <p>This browser can show Factum’s fine detail in a separate tab. Close that tab to return to this spot.</p>
        <a class="pill gold" target="_blank" rel="noopener noreferrer" href="${item.url}">Open this record ${icon('up')}</a>
        <button>Stay here and explore ${tutankhamun?'the canopic chest':'Seti’s temple inscription'} in 3D ${icon('arrow')}</button>`
      info.querySelector('button').onclick=jump.onclick
      stage.dataset.state='standalone'
      status.textContent=''
      stage.append(info)
      return
    }
    frame=document.createElement('iframe')
    frame.allow='fullscreen; autoplay; xr-spatial-tracking'
    frame.allowFullscreen=true
    frame.referrerPolicy='strict-origin-when-cross-origin'
    frame.title=$('#recordName').textContent+' · '+$('#scanKind').textContent
    frame.src=item.url
    status.textContent='Loading the original viewer…'
    timer=setTimeout(()=>{status.textContent='Still loading. Check your connection or open the source below.'},12000)
    frame.onload=event=>{
      if(event.target!==frame)return
      clearTimeout(timer)
      stage.dataset.state='ready'
    }
    stage.append(frame)
  }
  function open(key){
    if(!dialog.open){
      returnTo=document.activeElement
      pause()
      dialog.showModal()
    }
    show(lookup(key)||lookup(suggest(context()))||items[0])
  }
  const advance=step=>show(items[(items.indexOf(current)+items.length+step)%items.length])
  select.onchange=()=>show(lookup(select.value))
  $('#scanNext').onclick=()=>advance(1)
  $('#scanPrev').onclick=()=>advance(-1)
  $('.close').onclick=()=>dialog.close()
  dialog.onclose=()=>{
    clear()
    address(null)
    returnTo?.focus({preventScroll:true})
    resume()
  }
  return {
    open,
    get visible(){return dialog.open},
    follow(){
      const key=new URL(location.href).searchParams.get('scan')
      if(lookup(key))open(key)
      else if(dialog.open)dialog.close()
    }
  }
}
