import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Local frame in metres. East = +X and north = -Z. Chamber floor is at Y=0.
// The footprint follows the published KV62 plan. See notes/kv62.md for limits.
const S = -.43, Z = -.09 // sarcophagus centre
const clamp = THREE.MathUtils.clamp
const sat = v => clamp(v, 0, 1)
const fall = (x,width) => Math.exp(-((x/width)**2))
const step = (v,a,b) => sat((v-a)/(b-a))

// x-min, x-max, z-min, z-max, floor, ceiling, name
const rooms = [
  [-3.2, 3.2, -2, 2, 0, 3.59, 'Burial chamber'],
  [-.4, 3.2, 2.65, 10.55, .9, 3.58, 'Antechamber'],
  [3.7, 7.5, -2.85, 1.85, 0, 2.39, 'Treasury'],
  [-5.4, -1, 7.95, 10.55, 0, 2.34, 'Annex']
]
const portals = [
  [-.4, 3.2, 1, 3.1, 'Burial chamber'],
  [3, 3.9, -1.72, -.67, 'Treasury'],
  [-1.3, -.1, 9.27, 10.34, 'Annex'],
  [3, 11.2, 5.8, 7.5, 'Entrance passage']
]
const inRect = (r, x, z, m = 0) => x >= r[0]+m && x <= r[1]-m && z >= r[2]+m && z <= r[3]-m
const where = (x,z) => (rooms.find(r => inRect(r,x,z)) || portals.find(r => inRect(r,x,z)))?.at(-1) || 'Burial chamber'
function free(x, z) {
  if (Math.abs(x-S) < 1.56 && Math.abs(z-Z) < .94) return false
  if (x > -.54 && x < -.255 && z > 1.23 && z < 2) return false
  if (rooms.some(r => inRect(r,x,z,.16))) return true
  return portals.some((r,i) => inRect(r,x,z) && (i === 0 ? x > -.24 && x < 3.04 : z > r[2]+.16 && z < r[3]-.16 && x < 11))
}
function eye(x, z) {
  // Lower the eye before passing beneath the two low-cut lintels.
  if (z > 8.9 && x < .1) {
    const gate=step(z,8.94,9.29)*step(z,10.55,10.34)
    return 1.60 + .9*step(x,-2.05,-1) - .61*step(x,-2,-1.0)*step(x,.12,-.39)*gate
  }
  if (x > 2.4 && z < 0) return 1.60 - .62*step(x,2.52,3.15)*step(x,4.34,3.7)*step(z,-.18,-.68)*step(z,-2.17,-1.72)
  if (z > 4 && x > 3.2) return 2.5 + (x-3.2)*.235
  return 1.60 + .9*step(z,1,2) * step(x,-.62,-.4)
}
function move(x, z, oldX, oldZ) {
  if (!free(x,z)) {
    if (free(oldX,z)) x = oldX
    else if (free(x,oldZ)) z = oldZ
    else { x = oldX; z = oldZ }
  }
  return [x,eye(x,z),z]
}
// Test the sight line against the chamber walls, low doorways and the
// stepped outline of the stone chest. The ray can pass through an opening.
function visible(point,camera) {
  const p = camera.position
  const [tx,ty,tz] = point.at
  const dx=tx-p.x, dy=ty-p.y, dz=tz-p.z
  const samples=Math.ceil(Math.hypot(dx,dy,dz)/.06)
  for(let i=1;i<samples;i++){
    const t=i/samples, x=p.x+dx*t, y=p.y+dy*t, z=p.z+dz*t
    if(inRect(rooms[0],x,z)) {
      const a=Math.abs(x-S), b=Math.abs(z-Z)
      if(y<1.25 && a<1.279 && b<.665) return false
      if(y>=1.25 && y<1.478 && a<1.37 && b<.736) return false
      if(y>=1.478 && y<1.58-.011*(x-S) && a<1.25 && b<.613) return false
      if(x>-.4 && z>1 && y<.9*(Math.floor((z-1)*5)+1)/5) return false
    } else if(inRect(rooms[1],x,z) || inRect(rooms[2],x,z) || inRect(rooms[3],x,z)) {
      continue
    } else if(inRect(portals[0],x,z) && y>=.90 && y<3.47) {
      continue
    } else if(inRect(portals[1],x,z) && y<1.14) {
      continue
    } else if(inRect(portals[2],x,z) && y>=.9 && y<2.12) {
      continue
    } else if(inRect(portals[3],x,z) && y<3.2+(x-3.2)*.235) {
      continue
    } else return false
  }
  return true
}

const file = n => 'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_'+n+'.jpg'
const archive = (card,number) => ({
  source:'Griffith Institute · Carter '+(number || card.split('-')[0]),
  url:'https://www.griffith.ox.ac.uk/gri/carter/'+card+'.html'
})
const diary = (season,date,day) => ({
  source:'Carter’s journal · '+day,
  url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-'+season+'/journal.html#entry-of-'+date
})
const points = [
  {
    title:'The funeral procession', label:'East wall · Royal sledge', kind:'Scene',
    at:[3.17,2.42,1.30], focus:[3.17,2.27,0.12], view:[-2.9,1.6,1.8],
    translation:'Twelve men pull one man west.',
    story:'Count the eyes in the crowd. Some of these men share almost the same outline, but each has his own eye and white headband. Follow the rope in their hands to the curved red runner. Under a canopy fringed with cobras, the king lies on his back. This is the only royal tomb in the valley where the painters let us join the funeral procession.',
    source:'Diego Delso · East wall', url:file(77)
  },
  {
    title:'A name you can read', label:'East wall · Above the bearers', kind:'Royal name',
    at:[3.17,3.24,-.96], focus:[3.17,3.05,-.99], view:[1.32,1.6,-1.16],
    translation:'Nebkheperure means “Lord of the manifestations of Re.”',
    story:'You can pick out the same name twice inside two upright ovals. Start at the bottom with the basket, neb. Above it comes the scarab, kheper, with three strokes marking a plural. Save the sun disk for last. It stands for Re. The painter gave the god pride of place at the top, even though you say his name last.',
    source:'Diego Delso · The two cartouches', url:file(77)
  },
  {
    title:'Opening of the Mouth', label:'North wall · The curved adze', kind:'Ritual',
    at:[1.91,3.40,-1.97], focus:[1.92,2.62,-1.97], view:[1.80,1.6,.94],
    translation:'Tutankhamun means “living image of Amun.”',
    story:'On the little table lies an adze with a crooked black handle. Raise your eyes to the king’s mouth and there is another, poised at his lips. In a carpenter’s hand it shapes wood. In this ceremony it gives a dead man back his senses. All the food placed in the tomb depended on that small gesture. What use was a feast to a king who could no longer eat?',
    source:'Diego Delso · North wall', url:file(75)
  },
  {
    title:'Who wears the crown?', label:'North wall · The man in leopard skin', kind:'Royal name',
    at:[2.52,2.34,-1.97], focus:[2.47,2.69,-1.97], view:[2.35,1.6,-0.54],
    translation:'The ovals above the priest give the royal names of Ay.',
    story:'A spotted pelt marks the man on the right as a priest. Its head dangles just below his arm. Now follow the slope of his forehead up to the blue crown. He is already dressed as pharaoh. By showing Ay tending to his predecessor at the very moment of burial, this painting quietly makes his claim to the throne.',
    source:'Ay · Succession and the tomb painting', url:'https://en.wikipedia.org/wiki/Ay_(pharaoh)'
  },
  {
    title:'A welcome from Nut', label:'North wall · The open palms', kind:'Translation',
    at:[-0.35,3.45,-1.97], focus:[0,2.55,-1.97], view:[0.26,1.843,1.27],
    translation:'“Words spoken by Nut, mistress of the sky …”',
    story:'A moment ago, at the right end of this wall, Tutankhamun was wrapped up to the chin. Here he walks, carries a staff and has a free hand for the sign of life. The sky goddess Nut holds out both palms. The little black zigzags above them are water, painted in midair. The king has arrived for his purification.',
    source:'Diego Delso · Nut and the king', url:file(75)
  },
  {
    title:'The embrace of Osiris', label:'North wall · The white crown', kind:'Scene',
    at:[-2.48,2.45,-1.97], focus:[-2.18,2.54,-1.97], view:[-2.26,1.6,.80],
    translation:'Osiris, ruler of the dead, receives the king.',
    story:'The white crown should look familiar. Tutankhamun wore one just like it when he stood wrapped as a mummy at the far end of this wall. Now he wears a striped headdress and the crown belongs to the green-faced god in his arms. The painters have let us see the king in two roles, first in the likeness of Osiris, then meeting him face to face.',
    source:'Diego Delso · The two white crowns', url:file(75)
  },
  {
    title:'His own companion', label:'North wall · Behind the king', kind:'Symbol',
    at:[-1.29,3.39,-1.97], focus:[-1.43,2.85,-1.97], view:[-1.95,1.6,0.94],
    translation:'Two raised arms spell ka, the life force.',
    story:'The young man following Tutankhamun has the king’s face. A tiny falcon perches above his dark wig, over a bull framed by two upraised arms. Those arms give him away. This is the king’s own ka. The artist had to show something invisible, the part of a person that could go on receiving offerings after death. He gave it a body of its own.',
    source:'Diego Delso · Detail above the ka', url:file(75)
  },
  {
    title:'A face left uncovered', label:'North wall · Beside Osiris', kind:'Excavation find',
    at:[-2.98,1.56,-1.97], focus:[-2.82,1.69,-1.97], view:[-2.51,1.60,-.73],
    translation:'A wooden figure stood inside this recess.',
    story:'At the feet of Osiris the yellow paint gives way to a little square of shadow. Behind two slivers of limestone the excavators found a figure only thirteen centimetres tall. Someone had wound fine linen round its body, taking care to leave the face free. Its hands and face were painted lemon yellow. The builders sealed the recess and painted over the join.',
    ...archive('259-c259')
  },
  {
    title:'The first hour of night', label:'West wall · The solar boat', kind:'Symbol',
    at:[-3.17,3.21,1.04], focus:[-3.17,2.37,.12], view:[1.90,2.32,1.80],
    translation:'The scarab reads kheper, “to become.”',
    story:'Why put a sign of sunrise on the wall where the sun sets? High in the boat a black beetle stands between two kneeling figures. This is Khepri, the sun in its morning form. The twelve baboons below belong to a scene from the first hour of the Amduat, a guide to the sun’s passage underground. Here at dusk the painters have already put dawn aboard.',
    source:'Diego Delso · West wall', url:file(76)
  },
  {
    title:'The jackal in the wall', label:'West wall · Bottom row', kind:'Excavation find',
    at:[-3.17,1.53,.16], focus:[-3.17,1.59,0.41], view:[-1.99,1.6,0.65],
    translation:'This hidden guardian was small enough to rest in one hand.',
    story:'Beside the second baboon from the left, the empty pocket once held a jackal made of unbaked clay. Its eyes and eyebrows were picked out in yellow. Then someone wound linen over the entire animal and hid it behind three pieces of limestone. The god Anubis faced north in the dark, guarding the head of the king’s sarcophagus.',
    ...archive('258-c258-1')
  },
  {
    title:'The breath of life', label:'South wall · Modern facsimile', kind:'Translation',
    at:[-2.16,3.38,1.97], focus:[-2.06,2.53,1.97], view:[-2.09,1.60,-1.32],
    translation:'Ankh means “life.”',
    story:'There are three looped crosses in this painted copy. Anubis carries one low at his side. Hathor lets a second hang from her fingers. What matters is the third. She turns it sideways and lifts the loop to the king’s nostrils, close enough for him to draw breath. In the space between two faces, a written word becomes an action.',
    source:'Sat Ra · South wall reconstruction', url:'https://commons.wikimedia.org/wiki/File:Replikat_der_Südwand_der_Grabkammer_Tutanchamuns_(KV62)_(repairandskew)_(cropped).jpg'
  },
  {
    title:'The missing goddess', label:'South wall · Edge of the opening', kind:'Lost painting',
    image:'kv62-isis', caption:'Reconstruction with Isis on the missing partition',
    at:[-.47,2.23,1.97], focus:[-0.44,2.39,1.97], view:[-0.72,1.6,-1.65],
    translation:'Isis once stood across the way out.',
    story:'Follow the painted wall past the jackal’s ears. You reach an opening where the scene once continued across a plastered partition. The goddess Isis stood there with three seated figures behind her. To take the great burial shrines out of this room, the excavation team dismantled the partition. The very space you walk through to see the paintings cost part of a painting.',
    source:'KV62 · Decoration and the lost partition', url:'https://en.wikipedia.org/wiki/Tomb_of_Tutankhamun#Decoration'
  },
  {
    title:'A crack across the lid', label:'Sarcophagus · Granite lid', kind:'Excavation record',
    at:[-0.32,1.606,0.035], focus:[-0.3,1.606,0.03], view:[.23,2.50,2.14],
    translation:'The granite was already in two pieces.',
    story:'That line across the lid was there when the last wooden shrine came apart on 3 February 1924. Howard Carter admired the workmanship of the yellow stone chest. The granite lid disappointed him. He wondered if it was a last-minute substitute. Three days later he was taking measurements for the lifting tackle. How do you hoist two pieces of granite over the very thing you came to save?',
    ...diary(2,'3-2-1924','3 February 1924')
  },
  {
    title:'An embrace in stone', label:'Sarcophagus · Corner guardians', kind:'Carved protection',
    at:[0.885,1.04,0.435], focus:[0.86,0.91,0.43], view:[2.5,2.05,1.5],
    translation:'Isis, Nephthys, Neith and Selket protect the four corners.',
    story:'Stand at a corner and the reason for putting a goddess there becomes clear. She can spread one wing along the side of the chest and the other across the end. Four figures can wrap the whole stone box in their arms. The carving here is simplified. Harry Burton’s excavation photograph shows the fine overlapping rows of feathers on the original.',
    source:'Griffith Institute · Burton photograph 0646f', url:'https://www.griffith.ox.ac.uk/gri/carter/240-p0646f.html'
  },
  {
    title:'The spots that stayed', label:'East wall · Painted plaster', kind:'Conservation',
    at:[3.17,2.76,.28], focus:[3.17,2.68,0.24], view:[2.19,1.6,-0.16],
    translation:'The dark speckles reach into the paint itself.',
    story:'The patch of yellow between the mourners and the shrine is dotted with brown flecks. Were visitors’ breaths feeding a growth on the walls? Conservators compared photographs taken in the 1920s with new ones. The spots had stayed put. DNA and chemical tests showed that the microbes were dead. Cleaning away the marks would have taken some of the ancient paint with them.',
    source:'Getty Conservation Institute · Wall studies', url:'https://www.getty.edu/news/getty-conservation-institute-completes-work-at-tomb-king-tutankhamen-egypt'
  },
  {
    title:'A flame at the threshold', label:'Treasury entrance · Recorded find', kind:'Translated excerpt',
    image:'kv62-threshold', caption:'Anubis in the treasury during excavation',
    at:[3.85,0.018,-1.14], focus:[3.9,0.023,-1.11], view:[1.63,1.6,-0.45],
    translation:'“I keep the sand from choking the secret chamber.”',
    story:'Just inside this low opening, excavators found a little reed torch fixed to a mud brick scarcely longer than a finger. Someone had squeezed five lines of hieroglyphs onto the clay. The voice of the spell promises to confuse an intruder’s path. One detail in the catalogue brings the whole thing down to earth. A few grains of charcoal lay beside it.',
    ...diary(5,'29-10-1926','29 October 1926')
  },
  {
    title:'Eyes of black glass', label:'Treasury · Looking back to the door', kind:'Excavation find',
    image:'kv62-anubis', caption:'The jackal on the gilded shrine',
    at:[4.09,0.02,-1.34], focus:[3.735,0.76,-1.75], view:[6.97,1.6,-1.81],
    translation:'Anubis faced the king across this doorway.',
    story:'A black jackal on a gilded shrine once blocked part of this opening. Its carrying poles reached right into the burial chamber. The sculptor gave Anubis silver claws, pupils of volcanic glass and a touch of red in the corners of his eyes. Between the front paws lay an ivory writing palette. The whole animal slid out with the lid of the shrine.',
    ...archive('261-c261-2')
  },
  {
    title:'Four more burials', label:'Treasury · East wall', kind:'Excavation find',
    image:'kv62-coffin', caption:'A stopper and a miniature gold coffin',
    at:[7.47,1.01,-0.41], focus:[7.47,0.55,-0.25], view:[3.06,1.06857,-0.95],
    translation:'Four gold coffins held the king’s internal organs.',
    story:'Against this wall stood a canopy on a sledge. Under it, four goddesses guarded a stone box with four hollows. Each held a tiny gold coffin. One was just thirty-nine centimetres long, its neck and ankles tied with twisted linen. The figure on the lid wears a king’s headdress and carries his sceptres. Even a single part of Tutankhamun had been laid to rest as a pharaoh.',
    ...archive('266-c266-01','266')
  },
  {
    title:'A plait of hair', label:'Treasury · Northeast corner', kind:'Excavation find',
    at:[6.79,0.285,-2.81], focus:[6.94,0.85,-2.81], view:[4.39,1.6,0.85],
    translation:'Twelve centimetres of hair lay inside four coffins.',
    story:'On top of a group of small shrines in this corner lay a coffin just seventy-eight centimetres long. Three smaller coffins lay inside it, one within another. At the heart of the set was a plait of hair wrapped in linen and soaked in ointment. An inscription suggested it belonged to Queen Tiye, probably Tutankhamun’s grandmother. We have no record of who chose to send it with him.',
    ...archive('320e-c320e','320e')
  },
  {
    title:'Where did the room go?', label:'Antechamber · Looking into the burial chamber', kind:'Reconstruction',
    image:'kv62-shrines', caption:'Replicas of four shrines and the sarcophagus',
    at:[1.64,3.49,2.68], focus:[0.38,2.42,-1.97], view:[1.35,2.5,7],
    translation:'The outer shrine left less than forty centimetres to spare.',
    story:'Picture a gilded wooden building so large that its roof almost brushes both long walls. The room is four metres across. The projecting rim of the shrine measured 3.63 metres. That left thirty-seven centimetres between the two sides combined. Inside it were three more shrines. From this threshold, almost everything you can see of the king’s stone chest would have been hidden.',
    ...archive('207-c207-01','207')
  },
  {
    title:'A throne under a couch', label:'Antechamber · Southwest corner', kind:'Excavation find',
    image:'kv62-throne', caption:'The throne and footstool on display',
    at:[-.37,1.48,8.87], focus:[-.36,1.72,8.86], view:[2.66,2.5,6.51],
    translation:'The king’s footstool occupied his seat.',
    story:'Under the head of an animal-shaped couch, the excavators found a gold-covered throne tipped backwards. Someone had put its footstool on the seat. On the back right leg two patches of gold had been torn away. Beside the bare patches were black ink marks and notes in red. Three thousand years before Carter sat down to record the damage, someone else had taken stock.',
    ...archive('091-c091-02','91')
  },
  {
    title:'Thirty-three seals', label:'Annex · Low doorway', kind:'Evidence of entry',
    at:[-0.373,2.173,9.8], focus:[-1.035,0.928,9.75], view:[2.81,2.5,9.68],
    translation:'The top of the doorway was still sealed. The bottom was open.',
    story:'Carter and Lord Carnarvon had to crawl under a gilded couch to see into this room. Ancient intruders had smashed through the lower part of the blocking. Above the hole, thirty-three seal impressions survived. Beyond it, the very stones knocked in by the break-in still lay on top of the things they had crushed.',
    ...archive('171-c171-1','171')
  },
  {
    title:'A bed with eight legs', label:'Annex · South end', kind:'Excavation find',
    at:[-1.72,0.51,10.49], focus:[-1.055,0.9,10.33], view:[-4.39,1.6,8.31],
    translation:'The bed folded into thirds.',
    story:'Getting a full-length bed through that little door sounds like a puzzle. One bed found at this end of the annex came with an ingenious solution. Four extra legs took the strain off the joints in its frame. Two of those legs would have fouled the frame as it folded, so the maker fitted hinges to the legs themselves.',
    ...archive('586-c586-2','586')
  },
  {
    title:'A flicker in the dark', label:'Entrance passage · The inner doorway', kind:'26 November 1922',
    image:'kv62-antechamber', caption:'The antechamber before clearance in 1922',
    at:[3.315,2.916,5.822], focus:[-0.15,2.3,-1.97], view:[3.68,2.6128,7.14],
    translation:'A testing rod reached empty space.',
    story:'At this end of the passage, the team made a hole near the top of a sealed door. Carter tried a rod through it, then a candle to test the air. Hot air from inside set the flame dancing. Only as his eyes adjusted could he make out two black figures of the king, each wearing gold sandals. They stood guard over yet another sealed door.',
    ...diary(1,'26-11-1922','26 November 1922')
  },
  {
    title:'A tunnel inside a tunnel', label:'Entrance passage · Looking uphill', kind:'Evidence of entry',
    at:[8.3,3.84,5.819], focus:[11.065,4.11,6.63], view:[4.63,2.83605,7.19],
    translation:'Two colours of stone betrayed an earlier visit.',
    story:'This passage was packed to the ceiling when the excavation team arrived. Most of the fill was white stone chippings. High along one side, a darker streak of flint and chert ran through it. Someone had tunnelled through the pale rubble. Someone else had filled the hole again. A day before Carter could peer into the tomb, these stones had already given away the robbery.',
    ...diary(1,'25-11-1922','25 November 1922')
  }
]

// Bake virtual uplights, warm interreflection and contact shading into vertex colours.
// The small-scale plaster and stone response is evaluated per fragment.
const pools = [
  [-2.21,-1.69],[-.14,-1.69],[2.02,-1.69],
  [-2.89,-.77],[-2.89,1.07],[2.89,-.25],[2.89,1.12],[-1.78,1.69]
]
const washers=[...pools,[1.1,3.3,.9],[-.14,8.12,.9],[6.85,.9,0],[-2.5,9.65,0]]
function chamberLight(x,y,z) {
  const d = Math.min(3.2-Math.abs(x),2-Math.abs(z))
  const corners = Math.max(3.2-Math.abs(x),2-Math.abs(z))
  const casket = Math.hypot(Math.max(Math.abs(x-S)-1.28,0),Math.max(Math.abs(z-Z)-.666,0))
  let ir = .074 + .025*y
  for (const [a,b] of pools) {
    const r = Math.hypot(x-a,z-b)
    ir += (3.77-.9*y)*fall(r,.40+.16*y)
  }
  ir += .32*fall(z-1.8,1.40)*fall(x-1.7,1.6)
  ir *= (.42+.58*step(corners,0,.65)) * (.24+.76*step(corners,0,.19))
  ir *= (.4+.6*step(Math.max(y,d),0,.33))*(.38+.62*step(Math.max(3.59-y,d),0,.36))
  ir *= 1-.58*fall(casket,.51)*fall(y,.51)
  ir *= 1-.88*fall(casket,.075)*fall(y,.16)
  return ir
}
const lights = [[1.1,3.3,2.0,1.64],[2.8,6.7,2.2,1.25],[-.14,8.12,1.44,1.85],[4,-1.16,1.45,1.4],[6.85,.9,1.08,1.11],[-2.5,9.65,1.52,1.12],[10.4,6.66,4.32,3.4]]
function outerLight(x,y,z) {
  let ir = .052
  for (const [a,b,h,w] of lights) ir += w / (1+1.14*((a-x)**2+(b-z)**2+(h-y)**2))
  for (const [l,r,f,b,d,t] of rooms.slice(1)) {
    if (x >= l-.01 && x <= r+.01 && z >= f-.01 && z <= b+.01) {
      const edge = Math.min(x-l,r-x), depth = Math.min(z-f,b-z), height = Math.min(y-d,t-y)
      const corner = Math.min(Math.max(edge,depth),Math.max(depth,height),Math.max(height,edge))
      ir *= .31+.69*step(corner,0,.46)
      ir *= 1-.35*fall(height,.093)
    }
  }
  return ir
}

const vertexShader = `
  attribute float shade;
  varying vec2 st;
  varying vec3 pos;
  varying float light;
  void main(){
    st=uv;
    pos=position;
    light=shade;
    gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`
const fragmentShader = `
  varying vec2 st;
  varying vec3 pos;
  varying float light;
  uniform sampler2D pigment;
  uniform sampler2D rock;
  uniform sampler2D grit;
  uniform vec3 tint;
  uniform float kind;
  void main(){
    vec3 p=pos;
    vec2 uv=vec2(p.x+.68*p.y,p.z+.84*p.y);
    float weather=texture2D(rock,uv*.23).r;
    float grain=texture2D(rock,uv*.97).r;
    float wear=texture2D(rock,uv*1.71).r;
    float vein=texture2D(rock,uv*.56+grain*.011).r;
    float sand=texture2D(grit,uv*.42).r;
    vec3 base=texture2D(pigment,st).rgb*tint;
    if(kind==1.){
      base*=.82+.15*weather+.20*grain;
      if(p.z>1.96)base*=.74+wear*.49;
      base*=.69+.79*smoothstep(1.62,3.1,p.y);
    } else if(kind==2.){
      base*=.46+.45*weather+.23*grain+.15*sand;
    } else {
      base*=.44+.43*weather+.36*grain+.37*sand;
      base*=.92+.24*wear;
      float seam=abs(p.z-p.x*.424-.12+.079*vein+.12*sin(p.x*1.35));
      float chip=abs(p.z+p.x*1.09+.58+.08*weather+.05*sin(p.x*4.4));
      float crack=min(seam,chip);
      float broken=1.-smoothstep(.018+grain*.012,.044+vein*.12,crack);
      float above=smoothstep(3.34,3.59,p.y)*step(p.z,2.02);
      base*=1.-above*broken*(.26+.38*grain);
      base*=1.-above*(1.-smoothstep(.001,.013,crack))*.59;
      base*=1.-.38*smoothstep(.46,.74,vein)*smoothstep(.3,.7,grain);
    }
    vec3 lamp=mix(vec3(.65,.61,.59),vec3(1.,.77,.49),smoothstep(.10,.78,light));
    vec3 c=base*lamp*light;
    if(p.z>3.2 || p.x>3.3){
        float dg=abs(p.z-6.65);
        float rays=smoothstep(6.,11.1,p.x)*(1.-smoothstep(.83,.86,dg));
        float stripe=.4+.6*smoothstep(-.21,.07,sin(p.z*24.5-.31*p.x+1.86*p.y));
        c+=rays*stripe*base*vec3(.7,.52,.39);
    }
    // Compress the bright grazes without hard clipping the yellow channel.
    c=c/(.81+.34*c);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`

export async function createRoom() {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x100b07)
  const loader = new THREE.TextureLoader()
  const textures = {}
  await Promise.all(['north','east','west','south','rock','floor','limestone','front','end','frieze'].map(async name => {
    const texture = await loader.loadAsync(import.meta.env.BASE_URL+'kv62/'+name+'.webp')
    texture.colorSpace = ['rock','front','end'].includes(name) ? THREE.NoColorSpace : THREE.SRGBColorSpace
    texture.anisotropy = 4
    if (['limestone','rock','floor'].includes(name)) texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.name = name
    textures[name] = texture
  }))
  const materials = {}
  const material = (name, color) => materials[name+color] ||= new THREE.ShaderMaterial({
    side:THREE.DoubleSide, vertexShader, fragmentShader,
    uniforms:{
      pigment:{value:textures[name]}, rock:{value:textures.rock}, grit:{value:textures.floor},
      tint:{value:new THREE.Color(color)}, kind:{value:name==='floor'?2:name==='limestone'?0:1}
    }
  })
  const batches = new Map()
  const sand = 0xfff1d8, floor = 0xffecd5
  function surface(a,b,c,name='limestone',tint=sand,light=outerLight,scale=1) {
    const u = b.map((v,i)=>v-a[i]), v = c.map((s,i)=>s-a[i])
    const w = Math.hypot(...u), h = Math.hypot(...v)
    const grid = new THREE.PlaneGeometry(1,1,Math.ceil(11*w),Math.ceil(11*h))
    const {position,uv} = grid.attributes
    const values = new Float32Array(position.count)
    for (let i=0; i<position.count; i++) {
      const s=uv.getX(i), t=uv.getY(i)
      const [x,y,z]=a.map((k,j)=>k+s*u[j]+t*v[j])
      let depth = Math.sin(4*x+2*y+z)*Math.sin(y*8-z*5) + .27*Math.cos(x*19-y*8+z*12)
      if (name==='limestone' && light===outerLight) depth *= 2.55
      depth *= .012 * sat(Math.min(s*w,t*h,(1-s)*w,(1-t)*h)/.12)
      position.setXYZ(i,x+(u[0]===0&&v[0]===0?depth:0),y+(u[1]===0&&v[1]===0?depth:0),z+(u[2]===0&&v[2]===0?depth:0))
      values[i] = light(x,y,z) * scale
      if(name==='limestone' && light===outerLight) values[i] *= 1+depth*7
      if (name==='floor' || name==='limestone') uv.setXY(i,s*w/2.81,t*h/2.81)
      if (name==='north') {
        // Trim the occluding lid along the lower edge of the photograph.
        const border = step(s,.059,.134)*step(s,.449,.18)*.062
        uv.setY(i,t+border*(1-step(t,0,.32)))
      }
    }
    grid.setAttribute('shade',new THREE.BufferAttribute(values,1))
    // Batch adjoining surfaces by room and finish. This keeps the small
    // bevels and dark joints while avoiding a draw call for every tread.
    const zone = light===chamberLight ? 'J' : a[0]>3.2 ? 'E' : a[2]>7 ? 'S' : 'I'
    const key = zone+name+tint
    if(!batches.has(key)) batches.set(key,{mat:material(name,tint),parts:[]})
    batches.get(key).parts.push(grid)
  }
  const X = (x,from,to,bottom,top,...m) => surface([x,bottom,from],[x,bottom,to],[x,top,from],...m)
  const Y = (y,from,to,near,far,...m) => surface([from,y,near],[to,y,near],[from,y,far],...m)
  const W = (z,from,to,bottom,top,...m) => surface([from,bottom,z],[to,bottom,z],[from,top,z],...m)

  const H=3.59, low=1.17, high=3.48
  const plaster = ['limestone',sand,chamberLight,.76]
  const strip = ['limestone',0xffc560,chamberLight,.83]
  const ink = ['limestone',0x3e2617,chamberLight]
  const north = (a,b,...m) => W(-2,-3.2,3.2,a,b,...m)
  const west = (a,b,...m) => X(-3.2,2,-2,a,b,...m)
  const east = (a,b,...m) => X(3.2,-2,2,a,b,...m)
  const south = (a,b,...m) => W(2,-.4,-3.2,a,b,...m)
  north(low,high,'north',0xfffcf5,chamberLight)
  west(low,high-.175,'west',0xfff9f6,chamberLight)
  west(high-.175,high+.049,'frieze',0xfff9f6,chamberLight,1.25)
  east(low,high,'east',0xfff9f6,chamberLight)
  south(low,high,'south',0xfffaed,chamberLight,.83)
  for (const wall of [north,west,east,south]) {
    wall(low-.029,low,...ink)
    if (wall!==east) wall(0,low-.029,...plaster)
    if (wall===east || wall===west) {
      if (wall===east) wall(high,high+.049,...ink)
      wall(high+.049,H,...strip)
    } else wall(high,H,...strip)
  }
  W(2,-.4,3.2,3.47,H,...plaster)
  X(3.2,-2,-1.72,0,low-.029,...plaster)
  X(3.2,-.67,2,0,low-.029,...plaster)
  Y(H,-3.2,3.2,-2,2,'limestone',0xfff1dc,chamberLight,.84)
  Y(0,-3.2,3.2,-2,2,'floor',floor,chamberLight)
  // Steps descend from the unpainted antechamber.
  function stair(l,r,start,end,treads,light) {
    for(let i=0;i<treads;i++){
      const x0=start+(end-start)*i/treads, x1=start+(end-start)*(i+1)/treads
      const y=.9*(i+1)/treads
      W(x0,l,r,y-.9/treads,y,'limestone',sand,light,.64)
      Y(y,l,r,x0,x1,'floor',floor,light)
      X(l,x0,x1,0,y,'limestone',sand,light,.63)
    }
  }
  stair(-.4,3.2,1,2,5,chamberLight)
  Y(.9,-.4,3.2,2,2.65,'floor',floor)
  Y(3.47,-.4,3.2,2,2.65)
  for (const x of [-.4,3.2]) X(x,2,2.65,.9,3.47)
  for (const [l,r,f,b,d,t] of rooms.slice(1)) {
    Y(d,l,r,f,b,'floor',floor)
    Y(t,l,r,f,b)
    W(b,l,r,d,t)
  }
  W(2.65,-.4,3.2,3.47,3.58)
  X(-.4,2.65,9.27,.9,3.58)
  X(-.4,10.34,10.55,.9,3.58)
  X(-.4,9.27,10.34,2.12,3.58)
  X(3.2,2.65,5.8,.9,3.58)
  X(3.2,7.5,10.55,.9,3.58)
  X(3.2,5.8,7.5,3.2,3.58)
  // Two small, low doorways to the treasury and annex.
  const gate = low-.029
  X(3.7,-2.85,-1.72,0,2.39)
  X(3.7,-.67,1.85,0,2.39)
  X(3.7,-1.72,-.67,gate,2.39)
  W(-2.85,3.7,7.5,0,2.39)
  X(7.5,-2.85,1.85,0,2.39)
  for(const z of [-1.72,-.67]) W(z,3.2,3.7,0,gate)
  Y(0,3.2,3.7,-1.72,-.67,'floor',floor)
  Y(gate,3.2,3.7,-1.72,-.67)
  W(7.95,-5.4,-1,0,2.34)
  X(-5.4,7.95,10.55,0,2.34)
  X(-1,7.95,9.27,0,2.34)
  X(-1,10.34,10.55,0,2.34)
  X(-1,9.27,10.34,2.12,2.34)
  X(-1,9.27,10.34,0,.9)
  for(const z of [9.27,10.34]) W(z,-1,-.4,.9,2.12)
  Y(.9,-1,-.4,9.27,10.34,'floor',floor)
  Y(2.12,-1,-.4,9.27,10.34)
  for(let i=0;i<5;i++){
    const x=-2.05+i*.21, y=.18*(i+1)
    X(x,9.27,10.34,y-.18,y)
    Y(y,x,x+.21,9.27,10.34,'floor',floor)
    for (const z of [9.27,10.34]) W(z,x,x+.21,0,y)
  }
  for (const z of [5.8,7.5]) surface([3.2,.9,z],[11.2,2.78,z],[3.2,3.2,z])
  for (const y of [.9,3.2]) surface([3.2,y,5.8],[11.2,y+1.88,5.8],[3.2,y,7.5],y<1?'floor':'limestone',floor)
  X(11.2,5.8,7.5,2.78,5.08,'limestone',0xfff4da,outerLight,5.5)
  for(const {mat,parts} of batches.values()) {
    scene.add(new THREE.Mesh(parts.length===1?parts[0]:mergeGeometries(parts),mat))
  }
  buildCasket(scene, textures)
  fitLights(scene)
  return {scene,lights:washers,spawn:[1.32,2.5,2.34],yaw:.355,pitch:-.14,area:'Burial chamber',move,where,points,visible}
}

function buildCasket(scene, textures) {
  // Approximate the surviving quartzite chest, cavetto cornice and cracked
  // red-granite lid. The two relief maps are schematic drawings of the wings.
  const material = new THREE.ShaderMaterial({
    uniforms:{
      stone:{value:textures.rock}, grain:{value:textures.floor},
      front:{value:textures.front}, side:{value:textures.end}
    },
    vertexShader:`
      varying vec3 p, n;
      varying vec2 st;
      attribute float section;
      varying float k;
      void main(){
        p=position;
        n=normal;
        st=uv;
        k=section;
        gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 p,n;
      varying vec2 st;
      varying float k;
      uniform sampler2D front,side,stone,grain;
      void main(){
        vec3 b=normalize(n);
        vec3 pos = p+vec3(-.43,0.,-.09);
        vec2 uv=vec2(p.x+.64*p.z,.67*p.z+p.y)+.76;
        vec3 pigment = vec3(.52,.313,.154);
        float gr=texture2D(grain,uv*1.6).r;
        float fleck = texture2D(stone,uv*3.2).r;
        float mineral = texture2D(stone,uv*.61).r;
        float ao=.89+.42*(mineral-.50)+.45*(fleck-.5)+.48*(gr-.25);
        float height=.00084*fleck+.0016*gr;
        float reflectance=.10;
        if(k<.5){
          float relief=mix(texture2D(front,st).r,texture2D(side,st).r,step(.65,abs(b.x)));
          ao*=clamp(.985+(relief-.47)*2.25,.30,1.35);
          height+=.0095*relief;
          ao*=.13+.87*smoothstep(0.,.15,p.y);
          ao*=1.-.72*smoothstep(1.13,1.26,p.y);
          ao*=.72+.28*smoothstep(0.,.22,abs(abs(p.x)-1.276)+abs(abs(p.z)-.66));
        }else if(k<1.5){
          // Flutes below the projecting lip.
          float ridge=.5+.5*cos(6.283*floor(mix(91.,49.,step(.65,abs(b.x))))*st.x);
          ao*=.48+.51*ridge;
          height+=.0035*ridge;
          ao*=.57+.43*smoothstep(1.30,1.37,p.y);
          ao*=1.-.47*smoothstep(1.40,1.45,p.y);
        }else if(k<2.5){
          float d=max(abs(p.x)-1.25,abs(p.z)-.613);
          if(p.y>1.47) ao*=.10+.9*smoothstep(-.01,.05,d);
        }else if(k<3.5){
          pigment=vec3(.399,.223,.122);
          height+=.00122*fleck;
          ao*=.49+.45*smoothstep(1.483,1.535,p.y);
          float crack=abs(p.x-.14+.026*sin(4.2*p.z)+.006*cos(37.*p.z)+.002*sin(83.*p.z)+.003*mineral);
          float cut=1.-smoothstep(.002,.009,crack);
          ao*=1.-.91*cut;
          height-=.009*cut;
          ao*=.67+.35*texture2D(stone,p.xz*.77).r+.27*texture2D(stone,p.xz*3.14).r;
          float trace=abs(max(abs(p.x)-1.15,abs(p.z)-.493));
          float groove=1.-smoothstep(.002,.005,trace);
          ao*=1.-.45*groove;
          height-=groove*.0045;
          reflectance=.062;
        }else if(k<4.5){
          ao*=.48+.35*smoothstep(0.,.21,p.y);
        }else{
          ao*=.31;
        }
        vec3 du=dFdx(p),dv=dFdy(p);
        vec3 R1=cross(dv,b),R2=cross(b,du);
        float det=dot(du,R1);
        vec3 normal=normalize(abs(det)*b-sign(det)*(dFdx(height)*R1+dFdy(height)*R2));
        vec3 view=normalize(cameraPosition-pos);
        vec3 lit=vec3(.129,.100,.088)+b.y*.053;
        vec3 spec=vec3(0.);
        vec3 source[4]=vec3[4](vec3(1.97,2.80,1.42),vec3(-2.91,1.36,1.18),vec3(-.14,1.1,-1.75),vec3(2.9,.86,-.27));
        for(int i=0;i<4;i++){
          vec3 d=source[i]-pos;
          vec3 light=normalize(d);
          vec3 halfVec=normalize(view+light);
          float intensity=(i==0?2.13:1.52)/(.8+dot(d,d));
          vec3 rgb=vec3(1.,.71,.47)*intensity;
          lit+=rgb*max(0.,dot(normal,light));
          spec+=rgb*reflectance*pow(max(0.,dot(halfVec,normal)),12.);
        }
        float fresnel=pow(max(0.,1.-abs(dot(view,normal))),4.);
        vec3 color=(lit*pigment+spec+fresnel*reflectance*.56)*ao;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  })
  const parts = []
  function part(geo,k) {
    const g=geo.index ? geo.toNonIndexed() : geo
    g.setAttribute('section',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k),1))
    parts.push(g)
  }
  const box = (w,h,d,y,r,k) => part(new RoundedBoxGeometry(w,h,d,3,r).translate(0,y,0),k)
  box(2.557,1.25,1.33,.625,.012,0)
  box(2.615,.054,1.364,1.275,.026,2)
  const cavetto = new THREE.BoxGeometry(2.60,.151,1.35,9,16,9)
  const a = cavetto.attributes.position
  for(let i=0;i<a.count;i++) {
    const t = (a.getY(i)+.0755)/.151
    const curve = 1-Math.sqrt(1-.988*t*t)
    a.setXYZ(i,a.getX(i)*(1+curve*.051),a.getY(i)+1.375,a.getZ(i)*(1+curve*.085))
  }
  cavetto.computeVertexNormals()
  part(cavetto,1)
  box(2.742,.032,1.475,1.462,.005,2)
  const lid = new RoundedBoxGeometry(2.507,.172,1.227,9,.029)
  const p = lid.attributes.position
  for(let i=0;i<p.count;i++) {
    const t=step(p.getY(i),-.069,.06)
    const y=1.565+p.getY(i) + t*(.059-.129*(p.getZ(i)/.613)**2-.011*p.getX(i))
    p.setY(i,y)
  }
  lid.computeVertexNormals()
  part(lid,3)

  // Each projecting corner has a stylised, robed guardian. The arms and
  // feathers run continuously on to the two neighbouring sides of the chest.
  for(const sx of [-1,1]) for(const sz of [-1,1]) {
    function corner(geo,section=4) {
      geo.rotateY(Math.atan2(sx,sz)).translate(1.26*sx,.014,.649*sz)
      part(geo,section)
    }
    function oval(x,y,z,w,h,d,k=4) {
      corner(new THREE.SphereGeometry(1,12,8).scale(w,h,d).translate(x,y,z),k)
    }
    const profile = [[.052,.01],[.044,.072],[.071,.283],[.087,.454],[.076,.546],[.055,.642],
        [.065,.717],[.078,.78],[.107,.822],[.103,.866],[.056,.891],[.031,.913],[.036,.979]]
      .map(v=>new THREE.Vector2(...v))
    corner(new THREE.LatheGeometry(profile,19).scale(1,1,.92))
    oval(0,.031,.054,.053,.018,.082)
    oval(0,.976,.002,.077,.122,.078)
    oval(0,1.056,.006,.054,.046,.064)
    oval(0,.983,.032,.058,.083,.066)
    oval(0,.98,.087,.012,.025,.014)
    oval(0,.957,.09,.021,.005,.007,5)
    for(const s of [-1,1]) {
      oval(.024*s,1,.086,.015,.003,.006,5)
      oval(.061*s,.989,.028,.012,.021,.011)
    }
    for(let i=0;i<5;i++) {
      const radius = .055+i*.011
      corner(new THREE.TorusGeometry(radius,.003,5,24).rotateX(1.15).translate(0,.887-.009*i,0),i%2?4:5)
    }
  }
  const chest = new THREE.Mesh(mergeGeometries(parts),material)
  chest.position.set(S,0,Z)
  scene.add(chest)
}

// Small modern floor washers give the pools of light a visible source.
// Each bar has a tight core and a restrained, depth-tested halo.
function fitLights(scene) {
  const pieces=[], halos=[]
  const glow=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
      void main(){
        float d=length(vec2(max(abs(v.x-.5)-.087,0.)*1.9,abs(v.y-.5)));
        float g=.34*exp(-d*14.)+.085*exp(-d*6.);
        gl_FragColor=vec4(1.,.68,.33,g);
      }`
  })
  function part(x,y,z,w,h,d,color) {
    const geo=new THREE.BoxGeometry(w,h,d).toNonIndexed().translate(x,y,z)
    const values = new Float32Array(geo.attributes.position.count*3)
    const rgb = new THREE.Color(color)
    for(let i=0;i<values.length/3;i++){
      const f=.66+.34*geo.attributes.normal.getY(i)
      values.set([rgb.r*f,rgb.g*f,rgb.b*f],i*3)
    }
    geo.setAttribute('color',new THREE.BufferAttribute(values,3))
    pieces.push(geo)
  }
  for(const [x,z,y=0] of washers) {
    const across = Math.abs(z)>1.61 && z<1.83
    function piece(w,d,h,offset,c) {
      part(x,y+offset,z,across?w:d,h,across?d:w,c)
    }
    piece(.43,.128,.036,.022,0x3a3029)
    piece(.416,.114,.026,.049,0x72604e)
    piece(.393,.095,.014,.065,0xb68951)
    piece(.379,.080,.013,.073,0xffedbc)
    piece(.352,.052,.007,.083,0xfffff2)
    halos.push(new THREE.PlaneGeometry(1.58,.84).rotateX(-Math.PI*.5)
      .rotateY(across?0:Math.PI*.5).translate(x,y+.085,z))
  }
  // Lattice at the upper end of the passage.
  for(let i=0;i<=6;i++)part(11.11,3.935,5.877+.255*i,.059,2.336,.038,0x4b3526)
  for(let i=0;i<3;i++)part(11.087,3.02+.89*i,6.65,.05,.048,1.7,0x412e23)
  const fittings=new THREE.Mesh(mergeGeometries(pieces),new THREE.MeshBasicMaterial({vertexColors:true}))
  scene.add(fittings,new THREE.Mesh(mergeGeometries(halos),glow))
}
