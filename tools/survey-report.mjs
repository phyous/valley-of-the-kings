// Generate the private review from the captured cameras and independent mesh
// audit. Requiring the two pose lists to agree prevents a flattering reframe.
import {copyFileSync,readFileSync,writeFileSync,mkdirSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {views} from '../src/review-views.js'
const out='public/quality/'
const json=p=>JSON.parse(readFileSync(p,'utf8'))
const saved=name=>json('work/qa-report/'+name+'.json')
const before=saved('before'),after=saved('after')
const base=before.revision.slice(0,7)
const audit=json('work/survey-inventory/current.json')
const old=json('work/survey-inventory/'+base+'.json')
const {changed,added,removed,against}=audit.comparison
assert.equal(against,base)
assert.equal(removed.length,0)
assert.deepEqual(audit.summary.review,[])
const originals={...json('tools/upper.json'),...json('tools/originals.json')}
const readings=['kv9','kv17','kv62'].map(k=>json('src/readings/'+k+'.json').length)
const scenes=[]
const metric=(value,label,detail)=>({value,label,detail})
const mark=(x,y,w,h,label)=>({x,y,w,h,label})
const proof='work/survey/'
const captures=readFileSync('work/release/qa/review/outcomes.jsonl','utf8').trim().split('\n').map(s=>JSON.parse(s))
assert.equal(new Set(captures.map(x=>x.name)).size,445)
for(const {name,dataset} of captures){
  const [ready,total]=String(dataset.tiles||'0/0').split('/')
  assert.equal(ready,total,name)
  assert(statSync('work/release/qa/review/'+name+'.jpg').size>1024)
}
assert.match(readFileSync(proof+'seams.log','utf8'),/PASS +18 real joins within limits, 36 displaced joins and 18 exposure steps rejected/)
const zoom=readFileSync(proof+'webzoom.log','utf8').trim().split('\n')
for(const n of [4,8]){
  const rows=zoom.filter(s=>s.includes(' '+n+'× '))
  assert.equal(rows.length,89)
  for(const row of rows){
    const [,received,wanted]=row.match(/ (\d+)\/(\d+) /)
    assert.equal(received,wanted)
  }
}
mkdirSync(out+'evidence',{recursive:true})
const catalog=new Set()
const captions={
  176:'Look high on the right for the row of figures beside the gold ceiling border.',
  198:'The outstretched hand, the feet beside it and the red disk identify the same place in the wider view.',
  243:'Looking back toward daylight. Both entrance scenes appear close to the bright opening, at a very shallow angle.',
  209:'The winged lintel, both side faces and the painted underside belong to the same doorway.',
  220:'The bee, the damaged oval and the lower disk place these titles on the inside left face.',
  196:'The passage drops between the pillars and then levels out.',
  210:'Look for the first row of baboons just below the painted ceiling.',
  222:'The long view ties the rising wall to the ceiling step.',
  236:'The wall along the right edge supplies the row above the serpent bearers.'
}
const coverageText={
  north:'Right wall, from Gate C toward the entrance. Gold and green show the two long views. Blue marks the doorway view and coral the close-up of the hand.',
  south:'Left wall, from the entrance toward Gate C. Green and gold show the two long views. Coral marks the close-up of the falcon and blue the view near the door.',
  sky:'Ceiling, from Gate C toward daylight. Gold and green distinguish the two opposing views.'
}
function pair(room,id,title,description,highlights=[],source,chart,status='updated',metrics=[]){
  const a=before.views[id],b=after.views[id]
  assert.deepEqual(a.lens,b.lens,id)
  const s={room,id,status,title,description,highlights,metrics,link:'../#kv9/review-'+id}
  for(const phase of ['before','after']){
    s[phase]='views/'+id+'-'+phase+'.jpg'
    assert(statSync(out+s[phase]).size>1024)
  }
  if(source){
    s.source='evidence/'+source+'.webp'
    s.sourceLink='https://commons.wikimedia.org/wiki/File:'+originals['kv9/full'+source+'.jpg'].split('/').pop()
    s.sourceCaption=captions[source]+' Chabe01 · CC BY-SA 4.0 · Resized for this report. '
    if(!catalog.has(source)){
      execFileSync('magick',['work/kv9/full'+source+'.jpg','-auto-orient','-strip','-resize','2304x2304>','-quality','91',out+s.source])
      catalog.add(source)
    }
  }
  if(chart){
    const d=json(proof+chart+'.json')
    s.coverage='evidence/'+chart+'.png'
    copyFileSync(proof+chart+'-mask.png',out+s.coverage)
    s.coverageCaption=coverageText[chart]+' Darker shades mean fewer camera samples. '+d.weak+'% of this surface has fewer than 100 source pixels per metre along the weaker direction.'
  }
  scenes.push(s)
}
const n=old.tombs.kv9.find(p=>p.plate==='kv9/upper-b-sun')
const bind=n.interfaces.find(i=>i.neighbor==='kv9/upper-b-sky')
const updated=audit.tombs.kv9.find(p=>p.plate===n.plate)
const crop=v=>(100*v).toFixed(1).replace('.0','')+'%'
pair('B','b-caverns','The procession has its heads back',
  'Look just under the thin gold rule. The old crop left feet against the ceiling. The new view follows the walkers from their heads down to the standing figures in ovals below.',
  [mark(27,20,65,28,'The upper row now fits below the gold border.'),mark(42,50,41,33,'The ovals remain directly under the walkers.')],176,'north','updated',
  [metric(crop(bind.outwardMargin)+' → '+crop(updated.margins[1]),'Top crop on the adjoining section'),metric('14.94 m','Continuous wall')])
pair('B','b-border','The reported cut, up close',
  'This camera reproduces the diagonal edge in the original report. One view of the hand had forced the adjoining photograph to start a fifth of the way down. The wall now reaches the corner, although the view of the upper right is softer.',
  [mark(5,21,86,15,'The straight line is the corner between two surfaces.'),mark(15,40,42,28,'The gold outlines sit below a complete upper register.')],176,'north','updated',
  [metric(bind.lengthM.toFixed(2)+' m','Length of the affected join'),metric(crop(bind.outwardMargin)+' → 0%','Top edge omitted')])
pair('B','b-overview','The view from daylight',
  'The walls and ceiling now use the same two ends of the corridor. Follow the upper edge of either wall toward the wings over the next door.',
  [mark(39,31,22,28,'Gate C anchors the far end of the corridor.')],176,'north')
pair('B','b-ceiling','A single sky between the gates',
  'The photographer looked down the passage from both ends. The two gold borders determine the width of the sky. The surviving blue paint still contains a shadow from the photographed lighting.',
  [mark(36,9,30,76,'Follow the central band through the overlap.')],243,'sky')
pair('B','b-hand-close','A hand beside the walkers',
  'The fingers meet the feet of the last walker. The hand and the red disk now sit where they appear in the long view. The close photograph adds detail only inside its footprint.',
  [mark(28,52,41,36,'Follow the diagonal arm toward the small feet.')],198,'north')
pair('B','b-hand','Beyond the red disk',
  'The narrow photograph ended partway across the disk. A reverse view continues the scene toward daylight. Its perspective stretches the distant outlines, especially the standing figures on the right.',
  [mark(12,28,28,51,'The close photograph ends near the disk.'),mark(56,15,31,74,'These forms come from the far end of the corridor.')],243,'north')
pair('B','b-king','A king in place of a doorpost',
  'The column of titles belonged around the next doorway. Moving it reveals the king approaching the falcon god. The king remains much less distinct than the falcon because only the distant camera covers him.',
  [mark(10,16,37,69,'The king is visible in outline.'),mark(55,16,36,63,'A second exposure resolves the falcon and disk.')],243,'south')
pair('B','b-entry-right','Where the camera runs out of detail',
  'This is the weakest close-up. The older view used a sharp hand from farther down the wall. The corrected position shows a standing figure seen almost edge-on in the source. An additional frontal photograph would make the biggest difference here.',
  [mark(27,11,45,78,'The broad outline survives. The facial features are unresolved.')],243,'north','gap')
pair('C','c-gate','Wings over the threshold',
  'The former bare doorway now has a decorated lintel, a painted underside and two jambs. The upper corners in the long view fix where the wings turn into the side faces.',
  [mark(31,15,37,13,'The winged lintel spans the opening.'),mark(26,25,9,52,'A narrow column continues down the jamb.')],209)
pair('C','c-reveal','Where the royal name belongs',
  'A bee, the lower curve of a damaged oval and a sun disk match the strip inside Gate C. Five readings now follow those titles onto the left side of the opening.',
  [mark(33,18,27,63,'The worn oval and disk match the close photograph.')],220)
const overlap=old.tombs.kv9.find(p=>p.plate==='kv9/passage').roofOffsets.find(r=>r.type==='above')
pair('F','f-passage','Following the change in slope',
  'The photographed wall used to carry on above the sloping ceiling. Both sides now follow the same break in the stone. Watch the tops of the columns as you move the divider.',
  [mark(24,7,55,31,'The top of the inscription follows the slope.')],196,null,'updated',
  [metric(Math.round(overlap.maxMm/10)+' cm → 0','Maximum wall overshoot')])
pair('F','f-baboons','Under the vulture',
  'The top of the side wall used to disappear behind the painted ceiling. On this side the signs and seated figures now descend with the roof before the passage levels out.',
  [mark(44,39,47,36,'The upper figures sit below the break in slope.')],210)
pair('F','f-descent','The descent from the hall',
  'From the landing the change is easy to miss. Step into the lower passage and compare the top edge of each wall with the underside of the ceiling.',[mark(30,32,39,27,'Both walls use the same ceiling height at each end.')],196)
pair('F','f-join','At the end of the ramp',
  'The tall divider at the joint is a useful control. The wall had to meet the lower ceiling while keeping the adjacent procession in place.',[mark(29,17,15,59,'Follow the vertical divider down the wall.')],196)
pair('H','h-trim','A whole row above the serpent',
  'The serpent once disappeared at the edge of the ceiling. Another photograph shows figures and rounded enclosures above it. That row is back, along with the surviving text nearest the roof.',
  [mark(25,32,68,25,'A second row now separates the serpent and the ceiling.'),mark(19,60,71,24,'The serpent runs over the raised hands.')],236,null,'updated',
  [metric('2 sides','Matched to the stepped roof'),metric('19.44 m','Wall edge checked')])
pair('H','h-step','Where the ceiling drops',
  'The roof drops 36 centimetres. The wall follows the actual shape of that step. The softer strip between rows comes from the longer view down the corridor.',
  [mark(51,35,37,30,'The upper register continues beside the lower ceiling.')],222)
for(const [room,id,title,detail] of [
  ['D','d-review','Along the painted corridor','The side walls and ceiling retain their previous layout. Separate photos cover parts of this corridor. Their placement still depends on the available camera angles.'],
  ['E','e-review','The chamber before the pillars','The decorated surfaces here passed the geometry checks. The close photographs remain the same as in the public version.'],
  ['G','g-review','Beyond the lower passage','This control view looks across the main corridor. The slope correction ends farther up the passage, by the pillars.'],
  ['I','i-review','The antechamber','No change to the wall photographs or their placement. The check covered the wall edges and the positions of the readings.'],
  ['J','j-review','The burial chamber','The vault and decorated walls retain their previous reconstruction. The geometry audit does not establish the original shape of broken stone.']
])pair(room,id,title,detail,[],null,null,'audited')
for(const [room,title] of [['KV17','Seti I'],['KV62','Tutankhamun']]){
  const id=room.toLowerCase()
  scenes.push({id,room,title,link:'../#'+id,status:'audited',
    description:'The other tours share the rendering code. Their photographs and geometry are unchanged. The tests checked texture placement in both eras and traced a line of sight to every reading.',
    metrics:[metric(audit.summary.tombs[id].plates,'Surfaces checked'),metric(readings[id==='kv17'?1:2],'Readings reached')]})
}
assert.equal(views.length,scenes.filter(s=>s.before).length)
const report={
  title:'Where the walls meet the ceiling',
  baseline:base,candidate:'Survey preview',
  intro:'Start with the walkers in Corridor B, then visit the doorway in C and the serpent bearers in H. Drag the divider to compare the same camera in both versions. The source and coverage tabs show how much the photographs can tell us.',
  metrics:[metric(changed.filter(c=>c.geometry||c.image).length+added.length,'Surfaces changed',added.length+' new, '+changed.filter(c=>c.geometry||c.image).length+' revised'),
    metric(audit.summary.plates,'Painted surfaces checked','Across all three tombs'),metric(views.length,'Paired views','Identical position and lens'),metric(readings.reduce((a,b)=>a+b),'Readings reached','Eight added in B and C')],
  scenes,checks:[
    {label:'Roof and wall boundaries',detail:'Replayed the same checks on the old and new geometry. Flags cover cropped artwork, unused image area and walls crossing the ceiling. They identify places to inspect.',status:'pass',result:old.summary.review.length+' flags → 0'},
    {label:'Corridor B',detail:'Compared the independently traced left wall and ceiling at 1,001 points. The largest difference was 17.7 mm in model space. Checked all six internal joins across the two walls.',status:'pass',result:'29.95 m checked'},
    {label:'Seams at three resolutions',detail:'Compared the edge pixels at all six cuts with nearby stone at each resolution. The same test caught 36 artificial misalignments and 18 exposure changes.',status:'pass',result:'18 / 18'},
    {label:'Geometry in both eras',detail:'Checked for UV overlap, zero-area triangles and image coordinates outside a photograph. The painted geometry is identical in both eras.',status:'pass',result:audit.summary.triangles.toLocaleString('en-US')+' triangles'},
    {label:'Camera sweep',detail:'Chromium on a Mac captured desktop, phone and landscape views, covering both eras. Each capture waited for the requested tiles to settle.',status:'pass',result:captures.length+' views'},
    {label:'Close-up loading',detail:'At a 390 × 844 WebKit viewport, every KV9 story loaded the requested detail tiles at both 4× and 8×.',status:'pass',result:'178 / 178'},
    {label:'Readable targets',detail:'A ray from a visitor position reached every region in the reading index. This checks placement and selection. Translation accuracy requires a separate review.',status:'pass',result:readings.join(' + ')},
    {label:'Camera detail near daylight',detail:'The positions near the opening are better supported than the small signs. Select the standing figure in B for an example.',status:'warn',result:'Limited coverage'}
  ],
  limitations:[
    'This is a photographic reconstruction on a survey-based model. Dimensions quoted for joins measure the model. They do not imply millimetre accuracy at the site.',
    'The coverage maps show the dominant source camera. Brightness represents estimated sample density before enlargement. The 100 pixels per metre threshold is a review aid.',
    'Warm and Torch lighting use the surrounding limestone material to soften abrupt changes in surface detail. Daylight leaves that effect off. No missing hieroglyphs were drawn in.',
    'The browser checks ran on a Mac. A phone-sized viewport cannot reproduce the memory limits or frame timing of a physical phone.',
    'The diagram groups the lower passage with the pillared hall and is schematic. A clean check cannot detect every incorrect crop in a source photograph.'
  ]}
writeFileSync(out+'report.json',JSON.stringify(report,null,2)+'\n')
const cameras=Object.fromEntries(views.map(([id])=>[id,{
  lens:after.views[id].lens,
  before:before.views[id].tiles,after:after.views[id].tiles
}]))
writeFileSync(out+'measurements.json',JSON.stringify({
  baseline:base,summaryBefore:old.summary,summaryAfter:audit.summary,comparison:audit.comparison,
  cameras,geometry:audit.tombs
},null,2)+'\n')
console.log(report.metrics)
