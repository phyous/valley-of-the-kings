import { icon } from './icons.js'
import entries from './entries.json'

export const stops = {
  valley:{code:'Luxor',time:'Egypt',name:'East Valley',title:'Valley of the Kings',bearing:0},
  kv9:{code:'KV 9',time:'20th Dynasty',name:'Ramesses V & VI',title:'Tomb of Ramesses VI',bearing:290},
  kv17:{code:'KV 17',time:'19th Dynasty',name:'Seti I',title:'Tomb of Seti I',bearing:222},
  kv62:{code:'KV 62',time:'18th Dynasty',name:'Tutankhamun',title:'Tomb of Tutankhamun',bearing:0}
}
const repo='https://github.com/phyous/valley-of-the-kings/blob/main/'
const osm='https://www.openstreetmap.org/copyright'
const link=(text,url)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${text}${icon('up')}</a>`
const close=`<button class="circle glass close" aria-label="Close">${icon('close')}</button>`
export function stories(room,id,seen){
  const n=room.points.filter(p=>seen.has(id+p.title)).length
  return `<div class="split"><div class="eyebrow">${stops[id].code} <b class="diamond"></b> ${n} of ${room.points.length} visited</div>${close}</div>
    <h2 id="dialog-title">${stops[id].title}</h2>
    <div class="story-list">${room.points.map((p,i)=>`
      <button data-story="${i}">
        <span>${String(i+1).padStart(2,'0')}</span>
        <div><strong>${p.title}</strong><small>${p.label}</small></div>
        ${seen.has(id+p.title)?'<i aria-label="Visited">'+icon('check')+'</i>':icon('right')}
      </button>`).join('')}</div>`
}

export function reading(room,id,index){
  const p=room.points[index]
  return `<div class="split">
    <button class="eyebrow" id="contents" title="Browse all stories">${icon('book')} ${stops[id].code} <b class="diamond"></b> ${index+1} of ${room.points.length}</button>
    ${close}</div>
    <h2>${p.title}</h2>
    <p class="reading-label">${p.label}</p>
    ${p.image?`<figure><button id="enlarge" aria-label="Enlarge photograph">
      <img alt="${p.caption}" src="${import.meta.env.BASE_URL}finds/${p.image}.webp">${icon('full')}
    </button><figcaption>${p.caption}</figcaption></figure>`:''}
    ${p.story.split(/\n+/).map(part=>'<p class="story">'+part+'</p>').join('')}
    <div class="translation"><div class="eyebrow">${p.kind||'Inscription'}</div><p>${p.translation}</p></div>
    ${link(p.source,p.url)}
    <div class="turn split">
    <button class="circle glass" aria-label="Previous reading" id="back">${icon('left')}</button>
    <button class="pill gold" id="forward">Next scene ${icon('arrow')}</button>
    </div>`
}
const xy=(x,z,offset=0)=>`left:${(x+155)*100/190}%;top:calc(${(z+13.75)*100/157.5}% + ${offset}px)`
export function atlas(id,position){
  return `<div class="split"><div class="eyebrow">Theban necropolis <b class="diamond"></b> Egypt</div>${close}</div>
  <h2 id="dialog-title">Valley map</h2>
  <div class="choices">
    <div id="terrain">
      <span class="north">N</span>
      ${id==='valley'?'<i id="locator" title="Your location" style="'+xy(Math.min(30,Math.max(position.x,-150)),Math.min(139,Math.max(position.z,-9)))+'"></i>':''}
      ${entries.filter(e=>e[0]).map(([key,k,x,z])=>{
        const below=k===9
        return `<button class="pin ${key===id?'selected':''} ${below?'below':''}" data-go="${key}" style="${xy(x,z,below?24:-24)}">KV ${k}</button>`
      }).join('')}
      <small>Copernicus DEM · <a href="${osm}" target="_blank" rel="noopener">© OpenStreetMap contributors</a></small>
    </div>
    <div class="stops">
      ${Object.entries(stops).map(([key,stop])=>`
        <button class="stop ${key===id?'selected':''}" data-go="${key}" ${key===id?'aria-current="location"':''}>
          <img src="${import.meta.env.BASE_URL}${key}/thumb.webp" alt="">
          <div><span>${key==='valley'?'OVERLOOK':stop.code}${key===id?' · HERE':''}</span><strong>${stop.name}</strong></div>
          ${icon(key===id?'reset':'right')}
        </button>`).join('')}
    </div>
  </div>`
}

export function help(enhanced,air,reduced){
  return `<div class="split"><span class="eyebrow">Visitor guide</span>${close}</div>
    <h2 id="dialog-title">Valley of the Kings</h2>
    <p>Look for gold diamonds on the paintings. Select one or press <b>Explain</b> to read a name, phrase or symbol and see how it fits the scene. Choose <b>Stories</b> to jump to any detail in the tomb. Drag, pinch or zoom on the painting while you read. Tap the zoom level to reframe it.</p>
    <div class="controls">
      <div><b>Drag</b> Look around</div>
      <div><b>WASD / ↑ ↓ ← →</b> Walk</div>
      <div><b>Thumbstick</b> Walk on touchscreens</div>
      <div><b>Wheel / pinch</b> Zoom</div>
      <div><b>E</b> Explain or enter</div>
      <div><b>M</b> Open the valley map</div>
      <div><b>R</b> Reset the view</div>
      <div><b>Esc</b> Close a panel</div>
    </div>
    <p>Start at the overlook on the valley map to walk the paths. Three entrances lead to reconstructed sections of the tombs. Select a tomb directly on the map to skip the walk.</p>
    <h3>Picture settings</h3>
    <label class="setting"><input type="checkbox" id="enhance" ${enhanced?'checked':''}> Enhanced close-ups</label>
    <p>Neural upscaling estimates fine detail from photographs. Switch it off to check the original texture before interpreting a mark.</p>
    <label class="setting"><input type="checkbox" id="air" ${air?'checked':''} ${reduced?'disabled':''}> Drifting dust ${reduced?'(off for reduced motion)':''}</label>
    <h3>About the reconstruction</h3>
    <p>The East Valley combines Copernicus GLO-30 elevation data with OpenStreetMap routes and entrances. Local cliffs, stairs, visitor shelters and lighting are interpretations. Bearings are approximate. The rooms use measured plans and photographs, with some damaged or unseen surfaces filled in or repeated. The readings cover selected details, with interpretation in the accompanying text.</p>
    <div class="sources">${link('Field notes, photographs and credits',repo+'README.md#sources')}</div>`
}
