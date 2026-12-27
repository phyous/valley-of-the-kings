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
export function reading(room,id,index){
  const p=room.points[index]
  return `<div class="split">
    <div class="eyebrow">${stops[id].code} <b class="diamond"></b> Scene ${index+1} of ${room.points.length}</div>
    ${close}</div>
    <h2>${p.title}</h2>
    <p class="reading-label">${p.label}</p>
    <div class="translation"><div class="eyebrow">Inscription</div><p>${p.translation}</p></div>
    <p>${p.story}</p>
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

export function help(){
  return `<div class="split"><span class="eyebrow">Visitor guide</span>${close}</div>
    <h2 id="dialog-title">Valley of the Kings</h2>
    <p>Look for gold diamonds on the paintings. Select one or press <b>Explain</b> to read a name, phrase or symbol and see how it fits the scene. Use the arrows to visit other details.</p>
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
    <h3>About the reconstruction</h3>
    <p>The East Valley combines Copernicus GLO-30 elevation data with OpenStreetMap routes and entrances. Local cliffs, stairs, visitor shelters and lighting are interpretations. Bearings are approximate. The rooms use measured plans and photographs, with some damaged or unseen surfaces filled in or repeated. The readings cover selected details, with interpretation in the accompanying text.</p>
    <div class="sources">${link('Field notes, photographs and credits',repo+'README.md#sources')}</div>`
}
