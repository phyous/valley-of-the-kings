import { scan } from './scans.js'
import { icon } from './icons.js'
import entries from './entries.json'

export const stops = {
  valley:{code:'Luxor',time:'Egypt',name:'East Valley',title:'Valley of the Kings',bearing:0},
  kv9:{code:'KV 9',time:'20th Dynasty',name:'Ramesses V & VI',title:'Tomb of Ramesses VI',bearing:290.33},
  kv17:{code:'KV 17',time:'19th Dynasty',name:'Seti I',title:'Tomb of Seti I',bearing:217.68},
  kv62:{code:'KV 62',time:'18th Dynasty',name:'Tutankhamun',title:'Tomb of Tutankhamun',bearing:1.68}
}
const repo='https://github.com/phyous/valley-of-the-kings/blob/main/'
const osm='https://www.openstreetmap.org/copyright'
const link=(text,url)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${text}${icon('up')}</a>`
const close=`<button class="circle glass close" aria-label="Close">${icon('close')}</button>`
export function stories(room,id,seen){
  const n=room.points.filter(p=>seen.has(id+p.title)).length
  return `<div class="split"><div class="eyebrow">${stops[id].code} <b class="diamond"></b> ${n} of ${room.points.length} visited</div>${close}</div>
    <h2 id="dialog-title">${stops[id].title}</h2>
    <div class="story-tools">
      <input type="search" id="searchStories" aria-label="Search stories" placeholder="Search names, places or stories" autocomplete="off">
      <button class="pill glass" aria-pressed="false" id="unread">Unvisited</button>
    </div>
    <p id="noResults" hidden>No matching stories in this tomb.</p>
    <div class="story-list">${room.points.map((p,i)=>`
      <button data-story="${i}">
        <span>${String(i+1).padStart(2,'0')}</span>
        <div><strong>${p.title}</strong><small>${p.label}</small></div>
        ${seen.has(id+p.title)?'<i aria-label="Visited">'+icon('check')+'</i>':icon('right')}
      </button>`).join('')}</div>`
}

export function reading(room,id,index){
  const p=room.points[index]
  const [lead,...rest]=p.story.split(/\n+/)
  return `<div class="split">
    <button class="eyebrow" id="contents" title="Browse all stories">${icon('book')} ${stops[id].code} <b class="diamond"></b> ${index+1} of ${room.points.length}</button>
    <button id="sources" title="Jump to sources and related material">Sources ${icon('right')}</button>
    ${close}</div>
    <h2>${p.title}</h2>
    <p class="reading-label">${p.label}</p>
    ${p.image?`<figure><button id="enlarge" aria-label="Enlarge photograph">
      <img alt="${p.caption}" src="${import.meta.env.BASE_URL}finds/${p.image}.webp">${icon('full')}
    </button><figcaption>${p.caption}</figcaption></figure>`:''}
    <p class="story">${lead}</p>
    <div id="continuation">
    ${rest.map(part=>'<p class="story">'+part+'</p>').join('')}
    <div class="translation"><div class="eyebrow">${p.kind||'Inscription'}</div><p>${p.translation}</p></div>
    <div id="references" tabindex="-1">
      <div class="eyebrow">Source</div>
      ${link(p.source,p.url)}
      <div class="eyebrow">Explore further</div>
      ${p.related.map(([text,url])=>link(text,url)).join('')}
      ${link(...scan(id,p))}
      <button id="seeArchive">Browse historical photographs ${icon('time')}</button>
    </div>
    </div>
    <div class="turn">
    <button id="continue" aria-controls="continuation"><span></span>${icon('right')}</button>
    <button id="storyScan" aria-haspopup="dialog" title="Inspect the original records (G)">${icon('scan')} Scans</button>
    <button class="circle glass" aria-label="Previous reading" id="back">${icon('left')}</button>
    <button class="circle glass" aria-label="Next reading" id="forward">${icon('right')}</button>
    </div>`
}
const xy=(x,z,offset=0)=>`left:${(x+155)*100/190}%;top:calc(${(z+13.75)*100/157.5}% + ${offset}px)`
export function atlas(id,position){
  return `<div class="split"><div class="eyebrow">Theban necropolis <b class="diamond"></b> Egypt</div>${close}</div>
  <div class="split map-heading"><h2 id="dialog-title">Valley map</h2>
    <button id="entrance" class="pill glass">${icon('walk')} Desert entrance</button></div>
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

export function help(enhanced,air,reduced,showPins){
  return `<div class="split"><span class="eyebrow">Visitor guide</span>${close}</div>
    <h2 id="dialog-title">Valley of the Kings</h2>
    <p>Look for gold diamonds on the paintings. Select one or press <b>Explain</b> to read a name, phrase or symbol and see how it fits the scene. Tap <b>Read on</b> for the full story and inscription. Choose <b>Stories</b> to search the tomb or find details you haven’t visited yet. Drag, pinch or zoom on the painting while you read. Tap the zoom level to reframe it. When you zoom in while walking, a title tells you which story is in view or nearby. You enter in warm light. Use the light button or press <b>L</b> to switch to daylight or a torch. Look around to aim the torch as you walk. Music plays from your first tap. The speaker button mutes it. In a story, point or tap to light a detail. Each story links to its sources and other objects, photographs or accounts. Tap an object photograph to open a larger view, then pinch or scroll to look closer.</p>
    <div class="controls">
      <div><b>Drag</b> Look around</div>
      <div><b>W S / ↑ ↓</b> Walk</div>
      <div><b>A D / ← →</b> Turn left or right</div>
      <div><b>Thumbstick</b> Walk on touchscreens</div>
      <div><b>Wheel / pinch</b> Zoom</div>
      <div><b>E</b> Explain or enter</div>
      <div><b>M</b> Open the valley map</div>
      <div><b>R</b> Reset the view</div>
      <div><b>Esc</b> Close a panel</div>
    </div>
    <p>Start on the path above KV 9. Walk down the ramp or select the label at the gate to follow the path automatically. The open gate leads into Corridor B. Follow the three passages through to Chamber E or turn around to walk back out under the stars. Use the map to reach the overlook or jump to a tomb.</p>
    <h3>Read a wall in English</h3>
    <p>Choose <b>Translate</b> or press <b>V</b> inside a tomb. Aim at an inscription or tap a gold dot. The gold outline follows the part you’re reading. Select the English to see how the reading was made and open the source. To return, press <b>V</b> or <b>Esc</b>.</p>
    <p>A name or sign may be all we can identify. “From another copy” gives words preserved in a related version of the same scene. A “Scene guide” explains a picture. Where the evidence runs out you can choose <b>Find text</b> to visit a nearby passage.</p>
    <h3>Surface scans</h3>
    <p>Choose <b>Scans</b> or press <b>G</b>. On Seti’s south wall, look for <b>Color + 3D Data</b> in the original viewer. Zoom into a carved edge and compare the shadows with the paint. The other three walls of this hall and its four pillars have colour records only. Tutankhamun’s walls show painted plaster. For KV9 the available 3D model covers two pillars.</p>
    <p>Use the list at the top to switch records. Some stops open a related object or a different part of the tomb. On Safari, Factum’s walls open in their own tab. Close it to return to the tour.</p>
    <p>Try the two <b>3D studies</b> for a movable light. Seti’s inscription is a comparison from a temple. Tutankhamun’s canopic chest comes from KV 62. Double-tap to approach a detail, choose <b>Relief</b> to hide the photograph and move the slider. A groove that changes from dark to light has depth in the model. The size of a particular tool mark may be too small for the recording to resolve.</p>
    <h3>Through time</h3>
    <p>Choose <b>Ancient</b> or press <b>T</b> to see an interpretation of the tomb around the time of burial. Tap again to return to the present. The clock opens a timeline with historical photographs. Select <b>Archive</b> and pinch to inspect the prints.</p>
    <p>The clay lamps and the way their light falls are an interpretation. Colours are estimates from surviving paint. Some damage and later marks remain. For reading an inscription, use Today and check the linked record. In Tutankhamun’s tomb the four wall scans open in Factum’s viewer. Choose 3D there to see measured relief.</p>
    <h3>Follow the grain</h3>
    <p>Why would someone plant barley in a tomb? Start with <a href="#kv9/the-grain-gods-boat">two plants on a boat</a> in KV9. Compare <a href="#kv17/a-body-made-of-barley">the face of Osiris</a> in Seti’s tomb. Then read what the excavators found when they <a href="#kv62/a-mummy-that-sprouted">unwrapped a figure</a> in Tutankhamun’s treasury.</p>
    <h3>Picture settings</h3>
    <label class="setting"><input type="checkbox" id="pins" ${showPins?'checked':''}> Show story markers on the walls</label>
    <label class="setting"><input type="checkbox" id="enhance" ${enhanced?'checked':''}> Enhanced close-ups</label>
    <p>Close-ups combine higher-resolution photographs with neural upscaling. Switch them off to see the standard textures. Some fine detail is estimated. Check the linked records before identifying a letter or sign.</p>
    <label class="setting"><input type="checkbox" id="air" ${air?'checked':''} ${reduced?'disabled':''}> Drifting dust ${reduced?'(off for reduced motion)':''}</label>
    <h3>About the reconstruction</h3>
    <p>The East Valley combines Copernicus GLO-30 elevation data with OpenStreetMap routes and entrances. Local cliffs, stairs, visitor shelters and lighting are interpretations. Bearings are approximate. The rooms use measured plans and photographs, with plain stone where photographs are missing. Some fragments are repositioned and the star pattern in Seti’s tomb is reconstructed. The readings cover selected details, with interpretation in the accompanying text.</p>
    <p>KV9 is rebuilt from 61 registered 360° photographs of the tomb by Mused, taken in November 2023. The same photographs measured the rooms, so each scene sits where it is painted. Sharper detail comes from photographs on Wikimedia Commons wherever their picture matches the wall. Neural upscaling estimates the finest grain. Narrow bands behind today’s handrail were hidden from every camera and are filled in.</p>
    <div class="sources">${link('Walk through the original 360° tour','https://mused.com/tours/924/tomb-of-ramesses-v-and-vi-valley-of-the-kings/')}
      ${link('Field notes, photographs and credits',repo+'README.md#sources')}</div>`
}
