// Reconstructed around the modern visitor path, in metres. See notes/kv9.md for
// the measured sections, photographic plates, and limits of the reconstruction.
import * as T from 'three'
import { plates } from './plates.js'

const { abs, max, min, exp, cos, ceil } = Math
const clamp = T.MathUtils.clamp
const mix = T.MathUtils.lerp
const H = 3.68, F = 7.19, G = 10.46, span = 1.56
const url = 'https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi'
const hallH=17.7, hallI=28.02, doorJ=33.29
const floor = z => z > 0 ? min(.2,z*.06) :
  z > -F ? z*2.72/F : z > -G ? -2.72+(z+F)*.51/(G-F) :
  z > -16.35 ? -3.23 : z > -28.8 ? -3.23+(z+16.35)*2.22/12.45 : -5.45
const eye = z => 1.7 + floor(z)
const points = [
  {
    at: [-1.82,2.38,-1.66], view: [-.26,eye(-.21),-.21],
    label: 'First left pillar', title: 'The king’s two names',
    translation: 'Nebmaatre Meryamun · “Lord of Maat like Re, beloved of Amun.”',
    story: 'The two ovals above the offering hand are cartouches. The one on the right gives Ramesses VI’s throne name. Look for the sun disk of Re at its top and the basket sign for “lord” at the base. The other oval gives his birth name with titles. The pair identifies the king who completed a tomb begun for Ramesses V.',
  },
  {
    at: [1.57,1.68,-2.19], view: [-.46,eye(-2.32),-2.32],
    label: 'First right pillar', title: 'Ptah in his shrine',
    translation: 'Ptḥ · “Ptah.” The caption opens with “Words spoken by Ptah …”',
    story: 'The close-fitting cap and shrouded body identify the creator god of Memphis. He holds a staff combining signs for life, stability and power. Look around the corner of this same pillar. There the king lifts an incense cup toward the god. The two faces form one exchange.',
  },
  {
    at: [1.57,1.83,-4.92], view: [-.35,eye(-4.34),-4.34],
    label: 'Second right pillar', title: 'Thoth, lord of Hermopolis',
    translation: 'Ḏd mdw in Ḏḥwty · “Words spoken by Thoth …”',
    story: 'Look to the right of the golden disk. In the outer column, a small ibis writes the god’s name. The same bird supplies his head at human scale. The crescent and disk evoke the moon, whose phases helped mark time. A keeper of the calendar stands among images of the sun’s passage through the hours.',
  },
  {
    at: [-.86,2.32,-7.17], view: [.07,eye(-3.12),-3.12],
    label: 'West wall', title: 'Two images of Osiris',
    translation: 'Ḏd mdw in Wsir · “Words spoken by Osiris …”',
    story: 'At the upper left of the shrine, look for the throne and eye that write the name Osiris. On each side, Ramesses VI makes an offering to the enthroned lord of the dead. The paired crowns, crooks and flails meet above the way down. Anyone following the burial route would have passed directly below this encounter.',
  },
  {
    at: [.68,H-.02,-6.48], view: [0,eye(-2.78),-2.78],
    label: 'Ceiling of the pillared hall', title: 'The sky takes human form',
    translation: 'Nwt · “Nut,” the sky goddess. The figures frame the Books of Day and Night.',
    story: 'Follow the long golden line to the end of the ceiling. It bends into the head and arms of Nut beside the red sun. Egyptians imagined her swallowing the sun at dusk and giving birth to it again at dawn. Painting that journey overhead made the same renewal imaginable for the king below.',
  },
  {
    at: [-1.55,-1.15,-6.64], view: [.12,eye(-6.58),-6.58],
    label: 'South side of the descent', title: 'A crown above the coils',
    translation: 'Nb-mꜣꜥt-Rꜥ mry-Imn · “Lord of Maat like Re, beloved of Amun.”',
    story: 'Two small cartouches sit under the wing. The throne name in the right oval belongs to Ramesses VI. Follow the long coils up the slope and compare the crown on the opposite wall. Paired protective cobras invoke Upper and Lower Egypt on either side of the descending king.',
  },
  {
    at: [2.06,2.21,4.53], view: [-.48,eye(3.7),3.7],
    label: 'Chamber E · north wall', title: 'The Mysterious One',
    translation: '“The Mysterious One” · An epithet of Nut in the fifth division of the Book of Caverns.',
    story: 'Find the tall woman holding a tiny figure and a red disk. Around her are bodies enclosed in ovals. These are caverns of the underworld. The book follows the sun as it reaches the dead in their resting places, bringing life to some and passing judgment on others.',
  },
  {
    at: [-2.06,3.42,3.45], view: [.42,eye(3.24),3.24],
    label: 'Chamber E · south wall', title: 'The voices at the gate',
    translation: 'Bꜣ · “Soul” or “manifestation.” The human-headed birds help visualize this idea.',
    story: 'Look at the raised arms of the birds across the top. These figures can speak and praise, even in the land of the dead. In this part of the Book of Gates the sun must pass another guarded division of the night. The writing around each group tells who can act here and what they do.',
  },
  {
    at: [.47,.48,-9.29], view: [0,eye(-7.79),-7.79],
    label: 'Ceiling of the lower passage', title: 'Under outstretched wings',
    translation: 'Sꜣ Rꜥ · “Son of Re.” This title introduces a royal cartouche.',
    story: 'The small goose and sun disk identify a son of the sun god. Look between the broad wings for the yellow rings enclosing the names of Ramesses VI. The king repeatedly claims his connection to Re just as the path leads into the lower corridors and the story of the night voyage.',
  },
  {
    at: [-1.55,-.07,-11.86], view:[.34,eye(-11.89),-11.89],
    label: 'Corridor G · second hour of the Amduat', title: 'The grain god’s boat',
    translation: '“The boat that carries Neper.” A short reading from a parallel copy of this scene.',
    story: 'Find the two green plants at either end of the boat. Between them, two standing figures flank a kneeling one. Neper personifies grain. His boat travels ahead of the sun god on the waters of the second hour of night. Like a seed buried in the soil, the sun will come back to life.',
    source: 'Book of Am-Tuat · second hour, pp. 26–27',
    url: 'https://archive.org/details/the-egyptian-heaven-and-hell-vol-1/page/26/mode/2up',
  },
  {
    at: [-1.55,-.34,-22.63], view: [.41,eye(-21.74),-21.74],
    label: 'Corridor H · south wall', title: 'A sign for life',
    translation: 'ꜥnḫ · “Life” or “to live.”',
    story: 'Find the two upright cobras beneath a red disk. An ankh hangs from the mouth of the left serpent. The looped cross works both as a word and as an object a god can give. The Amduat follows the sun through the hours of darkness, when a gift of life could allow a being in the underworld to stir again.',
  },
  {
    at: [.22,-.29,-27.42], view: [0,eye(-25.17),-25.17],
    label: 'Corridor H · ceiling', title: 'The sun at the threshold',
    translation: 'Rꜥ · “Sun” or “Re,” the solar god.',
    story: 'A sun disk can stand for the word for sun, for a day, or for Re himself. Here a great painted disk hangs over the end of the descent. The change in ceiling height has a very practical cause. While cutting this passage, the builders broke into the older tomb KV12 just overhead.',
  },
  {
    at: [2.06,-3.13,-30.51], view: [-.2,eye(-30.28),-30.28],
    label: 'Chamber I · north wall', title: 'The king in prayer',
    translation: '“Ramesses, divine ruler of Heliopolis” · Part of the royal name above his hands.',
    story: 'Read the raised hands as a gesture of adoration. Over his striped headdress a sun disk sits between two cobras. The paired cartouches repeat his identity at the threshold of the burial chamber. Look down the passage for a glimpse of his broken stone coffin.',
  },
].map(p => ({source:'Theban Mapping Project · KV 9',url,...p}))

// Terminal visibility uses the physical openings. On the axis of the boardwalk
// all other occluders are beyond the central cut, including the four pillars.
function visible(point, camera) {
  const {x,y,z} = camera.position
  const [tx,ty,tz] = point.at
  // Restrict labels to the immediate room. The first pillar's front panel
  // faces away from a visitor already descending the ramp.
  if (abs(z-tz)>8.25 || (point===points[0] && z<tz+.04)) return false
  for(const [plane,width,h] of [[1.19,1.34,3.49],[0,1.34,3.49],[-F,span,.76],[-7.99,span,.51],[-9.83,1.34,.46],[-G,1.34,.46],
    [-17.7,1.34,.08],[-18.31,1.34,.08],[-25.34,span,-.11],
    [-hallI,1.34,-1.77],[-28.8,1.34,-1.77]]){
    const t=(plane-z)/(tz-z)
    if(t>0 && t<1 && (abs(mix(x,tx,t))>=width || mix(y,ty,t)>h)) return false
  }
  return true
}

const vertexShader = /* glsl */`
  varying vec2 tex;
  varying vec3 wp, irradiance;
  attribute vec3 baked;
  void main(){
    wp=position;
    tex=uv;
    irradiance=baked;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }
`
const fragmentShader = /* glsl */`
  uniform sampler2D surface;
  uniform float varnish;
  varying vec2 tex;
  varying vec3 wp, irradiance;
  void main(){
    vec3 c=texture2D(surface,tex).rgb;
    vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
    vec3 v=cameraPosition-wp;
    float d=length(v);
    v/=max(.001,d);
    // The colour plate retains the fine shadows of the carved relief.
    // Keep view-dependent sheen faint on chalky pigment, stronger on varnish.
    float grazing=pow(1.-clamp(dot(n,v),0.,1.),4.);
    float l=dot(c,vec3(.3,.55,.15));
    float g=clamp(dFdx(l)*.45-dFdy(l),-.35,.35);
    c *= 1.+.34*g;
    c += vec3(1.,.84,.69)*grazing*(.013+varnish*.052);
    c *= irradiance;
    c=mix(c,vec3(.25,.157,.087),.052*(1.-exp(-.007*d*d)));
    if(varnish>.5){
      float grain=dot(c,vec3(.41,.49,.10));
      c=mix(c,vec3(1.48,.81,.43)*grain,.83);
    }
    c*=.99;
    c-=min(c*.16,vec3(.009));
    // Soft shoulder for bright cream plaster next to the uplighters.
    c=min(c,vec3(.72))+.28*(1.-exp(-max(c-.72,0.)/.28));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }
`

function gaussian(x){ return exp(-x*x) }
function light(x,y,z,type){
  const a=abs(x)
  const entry= z>0, lower=z<-F, offset=floor(z)
  const h= y-offset
  const fade=exp(-max(0,z-5.3)*.10) * (z < -10.46 && z > -28 ? .88 : 1)
  let power=.5
  if (type==='ceiling'){
    if (entry || lower) {
      const edge=entry?(z<1.19?1.35:z<5.7?2.08:1.56):1.56
      power=.52+1.35*gaussian((edge-a)/.41)+.16*gaussian((edge-a)/1.2)
    } else {
      const rim=min(4.2-a,F+z,-z)
      power=.71+1.32*gaussian(rim/.34)+.11*cos(2*z)
      for(const p of [2.22,4.99]){
        const contact=max(a-2.64,1.56-a,abs(z+p)-.54,0)
        power*=1-.56*exp(-contact*6)
      }
    }
  } else if (type==='pillar'){
    const edge=abs(a-2.1)
    const depth=min(abs(z+2.22),abs(z+4.99))
    const u=min(edge,depth)
    power=.235+.08*gaussian((y-3.27)/.44)+.74*gaussian((y-.47)/1.13)*
      (.65+.65*gaussian((u-.13)/(.13+.18*y)))
    power+=.18*gaussian((y-2.4)/1.12)*gaussian((u-.3)/.39)
    power*=1-.55*gaussian((H-y)/.15)
    if(a>2.62)power*=.64
    power*=1-.66*gaussian(y/.26)
    power*=1-.19*gaussian((u-.535)/.035)
  } else if(type==='end'){
    power=.42+.41*gaussian((y-2.84)/.85)+1.14*gaussian((a-1.48)/.35)*gaussian((y-.86)/1.85)
    power+=.78*gaussian((H-y)/.21)
    power*=1-.57*gaussian(a/1.25)*gaussian((.76-y)/.77)
  } else if(type==='floor'){
    power=.27+.44*gaussian((a-1.43)/.24)+.28*gaussian((a-3.87)/.42)
    for(const p of [2.22,4.99]){
      power*=1-.93*exp(-max(abs(a-2.1)-.55,abs(z+p)-.55,0)*7)
    }
    power*=1-.86*gaussian((a-.96)/.31)
    for(const p of [2.22,4.99]){
      power*=1-.83*exp(-max(abs(a-2.1)-.56,abs(z+p)-.73,0)*11)
    }
  } else if(type==='wall'){
    power=.39+.22*gaussian((h-1.65)/1.16)+1.24*gaussian((h-.31)/.75)+.87*gaussian((h-3.62)/.43)
    if(a>4.1 && !entry && !lower)power*=.83
    if(z<0 && z>-F && y<.17)power*=.45
    if(z<-G && z>-28.8)power*=1-.51*gaussian((h-2.3)/1.28)
    power*=.8+.19*cos(z*1.81)
  } else if(type==='ramp'){
    power=.38+.89*gaussian((h-.24)/.43)+.17*gaussian((h-1.46)/.51)
    power*=1-.26*gaussian((h-.021)/.15)
  } else if(type==='rim'){
    power=4.6
  } else if(type==='wood'){
    power=.52+.13*cos(z*1.56)+.09*gaussian((a-.8)/.24)
    if(a>1.02) power*=1.7
  }
  if(type==='wood')power*=1-.62*gaussian(h/.24)*gaussian((a-.9)/.2)
  if(type==='photo')power=1.1
  const p=power*fade*.79
  if(type==='ceiling')return [p*1.01,p*.91,p*.85]
  return [p*1.08,p*.817,p*.595]
}

// Build indexed grids in world coordinates. Static illumination, falloff and
// contact shadows sit on vertices so a phone can render each plate in one draw.
async function model(scene) {
  const batches = new Map()
  let seed=107
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647
  function grid(name,type,L,R,top,bottom,options={}){
    const {uv=[0,0,1,1],base=1,steps=8,rotate=false,heights}=options
    const [x0,z0]=L,[x1,z1]=R
    const [t0,t1]=Array.isArray(top)?top:[top,top]
    const [b0,b1]=Array.isArray(bottom)?bottom:[bottom,bottom]
    const length=Math.hypot(x1-x0,z1-z0)
    const nx=max(1,ceil(length*steps))
    const ny=max(1,ceil(max(abs(t0-b0),abs(t1-b1))*steps))
    const b=batches.get(name) || {pos:[],uv:[],rgb:[],ix:[]}
    batches.set(name,b)
    const start=b.pos.length/3
    for(let iy=0;iy<=ny;iy++){
      const v=iy/ny
      for(let ix=0;ix<=nx;ix++){
        const u=ix/nx
        const x=mix(x0,x1,u)
        const along=mix(mix(t0,t1,u),mix(b0,b1,u),v)
        const z=heights?along:mix(z0,z1,u)
        const y=heights?mix(heights[0],heights[1],v):along
        b.pos.push(x,y,z)
        b.uv.push(mix(uv[0],uv[2],rotate?v:u),1-mix(uv[1],uv[3],rotate?u:v))
        const c=light(x,y,z,type)
        const f=base*(type==='wood'?1:.977+.05*rnd())
        b.rgb.push(c[0]*f,c[1]*f,c[2]*f)
        if(ix<nx && iy<ny){
          const i=start+iy*(nx+1)+ix
          b.ix.push(i,i+nx+1,i+1,i+1,i+nx+1,i+nx+2)
        }
      }
    }
  }
  function lid(name,x0,x1,z0,z1,y0,y1=y0,type='ceiling',o={}){
    grid(name,type,[x0,z0],[x1,z0],z0,z1,{...o,heights:[y0,y1]})
  }
  const wall=(n,x,z0,z1,t,b=0,type='wall',o={})=>{
    // Keep the photographed texts legible when a strip of wall is authored
    // backwards along the axis of the corridor.
    if (type!=='wood' && x*(z1-z0)<0) {
      const [u,v,r,w]=o.uv??[0,0,1,1]
      o={...o,uv:[r,v,u,w]}
    }
    grid(n,type,[x,z0],[x,z1],t,b,o)
  }
  const front=(n,z,x0,x1,t,b=0,type='wall',o)=>grid(n,type,[x0,z],[x1,z],t,b,o)
  // Well chamber E and the winged disk of gate F.
  wall('gates',-2.08,5.7,1.19,3.87,1.07)
  wall('caverns',2.08,1.19,5.7,3.87,1.07)
  for(const s of [-1,1]){
    wall('columns',2.08*s,5.7,1.19,1.07,.1,'wall',{uv:[0,.69,1,1]})
    front(s<0?'jamb-l':'jamb-r',1.19,s<0?-2.08:1.34,s<0?-1.34:2.08,3.87,0)
    front('columns',0,s<0?-1.34:4.2,s<0?-4.2:1.34,H)
    wall('columns',1.34*s,1.19,0,3.49,-.15)
  }
  front('crown',1.19,-1.34,1.34,3.87,3.49)
  front('crown',0,1.34,-1.34,H,3.49)
  lid('frontal',-1.34,1.34,1.19,0,3.49)
  lid('night',-2.08,2.08,5.7,1.19,3.87)
  // The painted sky extends from the doorway to the top of the Osiris shrine.
  lid('nut',-span,span,0,-F,H)
  for(const s of [-1,1]){
    lid('stars',s*span,s*4.2,0,-F,H,H,'ceiling',{uv:[0,0,2,3]})
    lid('rock',s*span,s*4.2,0,-F,0,0,'floor',{uv:[0,0,2,17]})
    front('columns',-F,s<0?-4.2:2.59,s<0?-2.59:4.2,H)
    wall('columns',s*4.2,0,-F,H,s<0?2.07:0,'wall',{uv:[0,0,3,s<0?.45:1],base:.77})
  }
  wall('guardians',-4.2,0,-F,2.07,0,'wall',{uv:[0,0,2,1]})
  // The four piers stand on rock benches along the ramp.
  for (const s of [-1,1]) for (const row of [0,1]){
    const z=row?-4.99:-2.22
    const x=s*2.1
    const a=z+.54,b=z-.54
    front((row?['praise','litany']:['king','incense'])[s<0?0:1],a,x-.54,x+.54,H,.23,'pillar')
    front((row?['after','litany']:['rear','horus'])[s<0?0:1],b,x+.54,x-.54,H,.23,'pillar')
    wall('columns',2.64*s,a,b,H,.23,'pillar',{base:.65})
    if(row){
      wall(s<0?'back':'thoth',s*span,s<0?a:b,s<0?b:a,H,.23,'pillar')
    } else {
      wall('frieze',s*span,s<0?a:b,s<0?b:a,H,2.61,'pillar')
      wall(s<0?'blue':'ptah',s*span,s<0?a:b,s<0?b:a,2.61,.23,'pillar')
    }
    // Raised timber enclosures around the low-mounted strip lights.
    wall('cedar',x-.56*s,z+.72,z-.72,.145,0,'wood',{base:.65})
    wall('cedar',x+.56*s,z+.72,z-.72,.145,0,'wood')
    for(const side of [-1,1]){
      const Z=z+.72*side
      front('cedar',Z,x-.56,x+.56,.145,0,'wood',{base:.62})
      lid('cedar',x-.56,x+.56,Z,Z-side*.032,.145,.145,'wood',{steps:3})
      lid('rock',x-.51,x+.51,Z-side*.044,Z-side*.105,.109,.109,'rim',{steps:3,base:2.3})
      front('rock',z+side*.54,x-.54,x+.54,.23,0,'pillar')
      wall('rock',x+side*.54,a,b,.23,0,'pillar')
    }
  }
  front('osiris',-F,-span,span,H,.77,'end')
  front('offer',-F,-2.59,-span,H,0,'end')
  front('libate',-F,span,2.59,H,0,'end')
  for(const s of [-1,1]){
    wall('rock',s*span,0,-F,0,[-.04,-2.78],'ramp',{uv:[0,0,2,5]})
    const c=s*(span-.003)
    const start=-1.11, stop=-4.73
    wall('coils',c,start,stop,[0,-.25],[floor(start),floor(stop)],'ramp',{uv:[0,0,5,1]})
    if(s<0)wall('cobra',c,stop,-F,[-.25,-.11],[floor(stop),floor(-F)],'ramp')
    else wall('snake-b',c,-F,stop,[-.11,-.25],[floor(-F),floor(stop)],'ramp')
    wall(s<0?'passage':'rites',s*span,s<0?-F:-9.83,s<0?-9.83:-F,[.77,.77],-3.26,'ramp')
    front(s<0?'jamb-l':'jamb-r',-9.83,s*span,s*1.34,.51,-3.3,'wall',{uv:[.1,0,.48,1]})
    front('columns',-G,s*span,s*1.34,.5,-3.3)
    wall('columns',1.34*s,-9.83,-G,.45,-3.3)
    wall(s<0?'boats':'rites',s*span,s<0?-G:-17.7,s<0?-17.7:-G,.5,-3.4,'wall',{uv:[0,0,1.5,1]})
    front('columns',5.7,s<0?-1.34:2.08,s<0?-2.08:1.34,3.87)
    wall('columns',1.34*s,5.7,6.46,3.61)
    front('jamb-l',6.46,1.34*s,span*s,3.87)
    wall(s<0?'guardians':'columns',s*span,6.46,15.8,3.87,0,'wall',{uv:[0,0,2,1]})
  }
  front('frontal',-9.83,-1.34,1.34,.51,.45)
  front('frontal',-G,-1.34,1.34,.5,.45)
  lid('vulture',-span,span,-F,-7.99,.77,.51,'ceiling',{uv:[0,.82,1,1]})
  lid('vulture',-span,span,-7.99,-9.83,.51,.51,'ceiling',{uv:[1,.82,0,0]})
  lid('crown',-1.34,1.34,-9.83,-G,.45)
  lid('g-sky',span,-span,-17.7,-G,.5)
  front('crown',5.7,1.34,-1.34,3.87,3.61)
  front('crown',6.46,-1.34,1.34,3.87,3.61)
  lid('frontal',-1.34,1.34,5.7,6.46,3.61)
  lid('night',-span,span,6.46,15.8,3.87,3.87,'ceiling',{uv:[0,0,1,2]})
  front('daylight',15.8,span,-span,3.87,0,'photo')
  // Gate H and the pitched second descent. The step in the ceiling below
  // KV12 follows the longitudinal section in sheet 1 of the TMP survey.
  front('gate-h',-hallH,-span,span,.5,.08)
  front('crown',-18.31,span,-span,.25,.08)
  lid('frontal',-1.34,1.34,-hallH,-18.31,.08)
  lid('h-sky',-span,span,-18.31,-25.34,.25)
  front('gate-h',-25.34,-span,span,.25,-.11)
  lid('sun-disc',-span,span,-25.34,-hallI,-.11,-.35)
  front('crossing',-hallI,-span,span,-.35,-1.77)
  lid('frontal',-1.34,1.34,-hallI,-28.8,-1.77)
  lid('rock',-2.08,2.08,-28.8,-doorJ,-1.77,-1.77,'ceiling',{uv:[0,0,2,8]})
  for(const s of [-1,1]){
    front('columns',-hallH,s*span,s*1.34,.08,-3.59,'wall',{uv:[.17,0,.25,1]})
    front('columns',-18.31,s*span,s*1.34,.08,-3.59,'wall',{uv:[.27,0,.35,1]})
    wall('columns',s*1.34,-hallH,-18.31,.08,-3.68)
    wall(s<0?'amduat':'boats',s*span,s<0?-18.31:-23,s<0?-23:-18.31,.25, s<0?[floor(-18.31),floor(-23)]:[floor(-23),floor(-18.31)],'wall')
    wall(s<0?'rites':'amduat',s*span,s<0?-23:-hallI,s<0?-hallI:-23,.25,-5.47,'wall')
    front('columns',-hallI,s*span,s*1.34,-1.77,-5.47,'wall',{uv:[.2,0,.28,1]})
    wall('words',s*1.34,-hallI,-28.8,-1.77,-5.47)
    front('columns',-28.8,s*2.08,s*1.34,-1.77,-5.47)
    wall('words',s*2.08,-28.8,-doorJ,-1.77,-5.47,'wall',{uv:[.1,0,3,1]})
    front('columns',-doorJ,s*2.08,s*1.31,-1.77,-5.47)
    wall('columns',s*1.31,-doorJ,-33.84,-2.17,-5.47)
  }
  wall('spell',2.073,-31.69,-29.41,-2.28,-4.65,'wall',{base:1.31})
  front('gate-h',-doorJ,-1.31,1.31,-1.77,-2.17)
  lid('rock',-1.31,1.31,-doorJ,-33.84,-2.17)
  // Photographic sightline beyond the end of the walkable model.
  front('threshold',-33.84,-1.31,1.31,-2.17,-5.47,'photo',{uv:[.108,0,.892,1]})

  // The timber ramp stays on the measured gradient. Battens and the balustrade
  // form separate geometry so close passes and oblique views keep their depth.
  const sections=[15.8,5.7,0,-F,-G,-16.35,-28.8,-33.84]
  for(let j=0;j<sections.length-1;j++){
    const start=sections[j],end=sections[j+1],length=start-end
    const n=ceil(length/.33), nPosts=ceil(length/.43)
    const y0=floor(start),y1=floor(end)
    lid('rock',-2.08,2.08,start,end,y0-.055,y1-.055,'floor',{uv:[0,0,2,16]})
    for(let i=0;i<10;i++){
      const x=-1+.2*i, t=rnd()
      lid('planks',x,x+.198,start,end,y0+.073,y1+.073,'wood',{uv:[i/10,t/9,(i+1)/10,length/3.9+t/9],base:.94+.12*rnd(),steps:7})
    }
    if(j===2 || j===5)for(let i=0;i<n;i++){
      const z=mix(start,end,(i+.45)/n), y=floor(z)
      front('planks',z,-1,1,y+.102,y+.072,'wood',{base:.34,steps:2})
      lid('planks',-1,1,z,z-.065,y+.102,y+.102-.065*(y0-y1)/length,'wood',{base:1.33,steps:2,uv:[0,.48,1,.499]})
      front('planks',z-.065,-1,1,y+.102-.065*(y0-y1)/length,y+.07-.065*(y0-y1)/length,'wood',{base:.44,steps:2})
    }
    for(const s of [-1,1]){
      const x=s*.975
      for(let i=0;i<nPosts;i++){
        const z=mix(start,end,i/nPosts), y=floor(z)
        for(const d of [-1,1]){
          front('cedar',z+.026*d,x-.025,x+.025,y+1.05,y+.065,'wood',{rotate:true,base:.64,steps:2})
          wall('cedar',x+.025*d,z+.026,z-.026,y+1.05,y+.065,'wood',{rotate:true,base:.87,steps:2})
        }
      }
      for(const y of [.092,1.06]){
        for(const d of [-1,1]){
          wall('cedar',x+d*.042,start,end,[y0+y,y1+y],[y0+y-.061,y1+y-.061],'wood',{base:.83,steps:4,uv:[0,0,length/2,1]})
          lid('cedar',x+d*.042,x+d*.033,start,end,y0+y+.005,y1+y+.005,'wood',{base:1.88,steps:3,rotate:true,uv:[0,.2,length/2,.4]})
        }
        lid('cedar',x-.033,x+.033,start,end,y0+y+.007,y1+y+.007,'wood',{rotate:true,uv:[0,0,length/2,1],base:1.26,steps:5})
        lid('cedar',x-.042,x+.042,start,end,y0+y-.061,y1+y-.061,'wood',{rotate:true,uv:[0,0,length/2,1],base:.3,steps:3})
      }
      lid('rock',s*1.22,s*1.27,start,end,y0+.025,y1+.025,'rim',{steps:1,base:2})
    }
  }
  // Visitor barriers terminate the walk beside the two photographic views.
  for(const z of [5.92,-33.47]){
      const y=floor(z)
      front('cedar',z,-1,1,y+1.06,y+1,'wood')
      lid('cedar',-1,1,z-.043,z+.043,y+1.06,y+1.06,'wood')
      for(let i=-3;i<4;i++){
        const v=i*.25
        front('cedar',z,v-.022,v+.022,y+1.06,y,'wood',{rotate:true})
      }
  }
  const textures=await plates(scene)
  await Promise.all([...batches].map(async ([key,b])=>{
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
    geometry.setAttribute('baked',new T.Float32BufferAttribute(b.rgb,3))
    geometry.setIndex(b.ix)
    const map=await textures.create(key)
    const material=new T.ShaderMaterial({
      uniforms:{surface:{value:map},varnish:{value:key==='cedar'?1:0}},
      vertexShader,fragmentShader, side:T.DoubleSide
    })
    const mesh=new T.Mesh(geometry,material)
    mesh.name='KV9 · '+key
    scene.add(mesh)
    textures.defer(key,material.uniforms.surface)
  }))
  return textures.finish()
}

export async function createRoom(){
  const scene=new T.Scene()
  scene.background=new T.Color(0x160f0a)
  const textures=await model(scene)
  return {
    ...textures,
    scene,points,spawn:[0,eye(.12),.12],yaw:0,pitch:-.08,area:'Pillared hall',visible,
    move(x,z){
      z=clamp(z,-32.94,5.3)
      return [clamp(x,-.79,.79),eye(z),z]
    },
    where(x,z){return z>1.19?'Chamber E':z<-hallI?'Chamber I':z<-hallH?'Corridor H':z<-G?'Corridor G':z<-F?'Lower passage':'Pillared hall'}
  }
}
