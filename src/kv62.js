import * as THREE from 'three'
import { furnishings } from './kv62-furnishings.js'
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

const points = [
  {
    title:'The funeral procession', label:'East wall · Royal sledge', kind:'Scene',
    at:[3.17,2.42,1.30], focus:[3.17,2.27,0.12], view:[-2.9,1.6,1.8],
    translation:'Twelve mourners pull Tutankhamun’s coffin toward the western cemetery.',
    story:'Tutankhamun was still in his teens when he died, more than 3,300 years ago. In this painting his funeral is under way. Start on the right, under the rows of tiny cobras. The king lies inside a shrine on a wooden sledge. The curved red runner below him leads to a rope in the hands of twelve men.\n\nTry counting them. The painter squeezed several men into the space of one, giving each a separate eye and a white band around his forehead. Together they pull the king west, toward the setting sun and the tombs on the far bank of the Nile.\n\nA wealthy Egyptian might have just such a scene painted in a family tomb. Here in the Valley of the Kings, Tutankhamun is the only ruler whose tomb shows us the people who brought him to his grave.',
    source:'The funeral on the east wall, photographed by Diego Delso',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_77.jpg',
    related:[
      ['See a collar made of real flowers from the king’s funeral','https://www.metmuseum.org/art/collection/search/548832'],
      ['Follow an Egyptian funeral from the procession to the feast','https://www.spurlock.illinois.edu/exhibits/online/mummification/rituals2.html']
    ]
  },
  {
    secondary:true, title:'A roof of cobras', label:'East wall · Above the canopy', kind:'Protective symbol',
    at:[3.17,3.23,1.23], focus:[3.17,3.084,1.23], view:[1.08,2.086,1.54], zoom:2.32,
    translation:'A rearing cobra like this is called a uraeus.',
    story:'Imagine approaching the king’s coffin at eye level. Above you, an entire row of cobras has risen to strike. Each has spread its hood, and a little red sun rests on its head.\n\nEgyptians turned a snake’s warning display into a promise of protection. A single cobra on a pharaoh’s brow could defend him against enemies. The painters here repeated that warning right across the roof.\n\nReal shrines had rows of cobras too. A small fitting in the Met’s collection lets you see one of these guards on its own, down to the curve of its neck.',
    source:'The two ranks of cobras in the east wall photograph',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_77.jpg',
    related:[
      ['Study a cobra made for the upper edge of a shrine','https://www.metmuseum.org/art/collection/search/560929'],
      ['Meet Wadjet, the goddess behind the royal cobra','https://thebanmappingproject.com/glossary/uraeus']
    ]
  },
  {
    secondary:true, title:'A garland for the journey', label:'East wall · Hanging garlands', kind:'Funeral customs',
    at:[3.17,2.47,1.609], focus:[3.17,2.431,1.452], view:[1.83,1.816,1.24], zoom:1.52,
    translation:'Funeral flowers could be sewn into elaborate collars.',
    story:'Two bands hang in shallow curves above the coffin. Each contains dozens of little shapes repeated in neat rows. A discovery just outside the tomb shows how a craftsperson could make such a pattern from real flowers.\n\nIn a nearby pit, archaeologists found storage jars holding objects left over from Tutankhamun’s funeral. Among the broken dishes and linen were actual collars of flowers. Their makers had stitched petals, leaves and berries onto a backing of papyrus.\n\nWe cannot tell exactly what these painted bands were made of. On the surviving collars you can still pick out olive leaves, blue cornflowers and poppies gathered for a single funeral.',
    source:'The Met’s account of how a surviving collar was made',
    url:'https://www.metmuseum.org/art/collection/search/548832',
    related:[
      ['Compare the hanging bands above the painted coffin','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_77.jpg'],
      ['Explore the pit where the funeral materials were buried','https://thebanmappingproject.com/tombs/kv-54-tutankhamen-cache']
    ]
  },
  {
    title:'A name you can read', label:'East wall · Above the bearers', kind:'Royal name',
    at:[3.17,3.24,-.96], focus:[3.17,3.05,-.99], view:[1.32,1.6,-1.16],
    translation:'Nebkheperure means “Lord of the manifestations of Re.”',
    story:'The people walking in this procession knew their king by a name most of us have never heard. When he took the throne, Tutankhamun also became Nebkheperure.\n\nAbove the mourners, two upright ovals enclose that name. An oval around a royal name is called a cartouche. Start at the bottom of either one. The basket reads neb, “lord.” The beetle stands for kheper, a form or manifestation, and three strokes make it plural. The circle is Re, the sun god. His name comes last when spoken, but the scribe put it first out of respect.\n\nA gold ring at the Met bears the same name. Its surface shows the wear of someone pressing it into seals again and again.',
    source:'Close view of the royal names above the mourners',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_77.jpg',
    related:[
      ['Find the same name on a gold signet ring at the Met','https://www.metmuseum.org/art/collection/search/549200'],
      ['Compare a seal impression bearing Tutankhamun’s name','https://www.metmuseum.org/art/collection/search/567747']
    ]
  },
  {
    secondary:true, title:'Which way do you read?', label:'East wall · Birds in the inscription', kind:'Reading direction',
    at:[3.17,3.14,-1.62], focus:[3.17,3.116,-1.32], view:[1.17,1.6,-1.225], zoom:1.92,
    translation:'Read from the side the people and birds are facing.',
    story:'A scribe could write Egyptian in either direction. Above the men pulling the funeral sledge, a few tiny birds tell you where to begin.\n\nFind a beak in the inscription. The birds here face left, toward the front of the procession. Approach them face to face, starting at the left edge. Read down each short column before moving to the next one on the right.\n\nTry the same trick when you reach the next wall. The dead king and the priest face one another. Over their heads, even the birds in their names turn to face each other.',
    source:'The direction of writing in Egyptian hieroglyphs',
    url:'https://en.wikipedia.org/wiki/Egyptian_hieroglyphs',
    related:[
      ['Check the beaks above the procession at full size','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_77.jpg'],
      ['Compare the opposing columns above the priest and king','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg']
    ]
  },
  {
    secondary:true, title:'A patch of fresh plaster', label:'East wall · Lower right corner', kind:'Archaeological evidence',
    at:[3.17,1.39,1.76], focus:[3.17,1.58,1.49], view:[1.78,1.6,0.75], zoom:1.43,
    translation:'A small figure of Osiris lay behind the plaster near this corner.',
    story:'How could excavators tell whether the builders had hidden objects in the walls before or after the painters finished? Their best evidence was a few stray drops of yellow.\n\nNear the bottom of this wall, the team found a little clay figure of Osiris wrapped in linen. The recess had been closed with limestone and painted over. Some of the hidden compartments still had splashes of yellow paint inside.\n\nThat suggested a sequence. The hollows were open while the artists worked. Only afterwards did someone install the guardians, seal the openings and try to match the surrounding colour.',
    source:'The paint splashes recorded inside the recesses',
    url:'https://www.griffith.ox.ac.uk/gri/carter/257-c257-2.html',
    related:[
      ['Read the measurements of the clay Osiris','https://www.griffith.ox.ac.uk/gri/carter/257-c257-1.html'],
      ['Peer into the opened recess in Burton’s photograph','https://www.griffith.ox.ac.uk/gri/carter/257-p0884a.html']
    ]
  },
  {
    title:'Opening of the Mouth', label:'North wall · The curved adze', kind:'Ritual',
    at:[1.91,3.40,-1.97], focus:[1.92,2.62,-1.97], view:[1.80,1.6,.94],
    translation:'Tutankhamun means “living image of Amun,” a god worshipped at Thebes.',
    story:'The funeral party has brought Tutankhamun to his tomb. Here he stands upright, wrapped from his shoulders to his feet. His hands hold the emblems of a king, but he still needs help to do something as ordinary as take a drink.\n\nOn the table below his beard is a tool with a crooked black handle. It is an adze, the kind of blade a carpenter used to shape wood. Ay, the new king, wears the leopard skin of a priest. He raises a second adze toward Tutankhamun’s lips.\n\nEgyptians called this ceremony the Opening of the Mouth. They believed that touching the body with ritual tools could restore the senses lost at death. Now the king could breathe, hear prayers spoken on his behalf and taste the food his people brought him.',
    source:'The Opening of the Mouth on the north wall',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg',
    related:[
      ['Examine a real set of miniature tools made for this rite','https://www.metmuseum.org/art/collection/search/543920'],
      ['Learn when the priest performed the ceremony','https://www.spurlock.illinois.edu/exhibits/online/mummification/rituals2.html']
    ]
  },
  {
    secondary:true, title:'The boy who changed his name', label:'North wall · Above the white crown', kind:'Royal name',
    at:[1.494,3.17,-1.97], focus:[1.55,3.08,-1.97], view:[1.482,1.6,-0.071], zoom:2.21,
    translation:'Tutankhaten, “living image of the Aten,” became Tutankhamun, “living image of Amun.”',
    story:'The boy buried here had to change his name. The final part of his childhood name honoured the Aten, the sun disk that had dominated worship under the previous ruler Akhenaten.\n\nThe young king’s government reopened temples to Egypt’s traditional gods. Even the royal name changed to honour Amun, a great god of Thebes. In the left oval above the mummy, the reed and the little checkerboard near the top help spell Amun.\n\nThe change reached into the palace furniture. When the excavators inspected Tutankhamun’s golden throne, they found that someone had altered some of the names on it too.',
    source:'Theban Mapping Project on the boy king’s change of name',
    url:'https://thebanmappingproject.com/glossary/tutankhamen',
    related:[
      ['Read the excavation note on names altered on the throne','https://www.griffith.ox.ac.uk/gri/carter/091-c091-03.html'],
      ['See a monumental head of Amun from this period','https://www.metmuseum.org/art/collection/search/544691']
    ]
  },
  {
    secondary:true, title:'Two little cups', label:'North wall · The priest’s table', kind:'Ritual equipment',
    at:[1.9,2.02,-1.97], focus:[1.839,1.963,-1.97], view:[1.55,1.6,-0.59], zoom:1.49,
    translation:'Small vessels provided drinks and cleansing liquids during the ceremony.',
    story:'A priest could restore a man’s ability to drink. Someone still had to bring the drink. Between the king and the priest, the artist has balanced two small white vessels above the dark tools on the table.\n\nAn older Egyptian burial gives us a rare chance to unpack a priest’s equipment. On a miniature stone tray, a forked blade lies beside tiny vessels for fresh water, salt water and milk.\n\nThe painting leaves the contents of these two cups a mystery. Milk makes particular sense in a ceremony of rebirth. It was the first food a baby received.',
    source:'The two vessels beside the ritual tools',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg',
    related:[
      ['See the miniature tray and learn what each vessel held','https://www.metmuseum.org/art/collection/search/543920'],
      ['Watch a family bring offerings in a painting from Ipuy’s tomb','https://www.metmuseum.org/art/collection/search/548567']
    ]
  },
  {
    title:'Who wears the crown?', label:'North wall · The man in leopard skin', kind:'Royal name',
    at:[2.52,2.34,-1.97], focus:[2.47,2.69,-1.97], view:[2.35,1.6,-0.54],
    translation:'One oval names “Ay, Father of the God.” The other gives his throne name, Kheperkheperure.',
    story:'Beneath the man’s raised arm dangles the head of a leopard. The spotted skin marks him as a priest. He is lifting a ritual blade to the lips of the dead Tutankhamun to give him back his senses. But the priest himself wears the blue crown of a pharaoh.\n\nThis is Ay, a senior official who succeeded Tutankhamun. In an Egyptian story, the god Horus performed this service for his dead father Osiris and inherited his kingdom. By taking the devoted son’s part at the funeral, Ay could show why he deserved to rule.\n\nTwo ovals above the blue crown give Ay’s royal names. The two beetles help spell his throne name. In Ay’s own tomb across the hills someone later erased his names, but here you can still read them.',
    source:'Theban Mapping Project on Ay’s role at the funeral',
    url:'https://thebanmappingproject.com/tombs/kv-62-tutankhamen#chamber--6040',
    related:[
      ['Visit Ay’s burial chamber and see where his names were erased','https://thebanmappingproject.com/tombs/kv-23-ay#chamber--6092'],
      ['Read the story of Horus and his father Osiris','https://www.spurlock.illinois.edu/exhibits/online/mummification/rituals.html']
    ]
  },
  {
    secondary:true, title:'A bee and a plant', label:'North wall · Above Ay’s royal names', kind:'Royal title',
    at:[2.171,3.32,-1.97], focus:[2.208,3.23,-1.97], view:[2.205,1.6,-0.15], zoom:2.63,
    translation:'The sedge and bee introduce “King of Upper and Lower Egypt.”',
    story:'Just above the oval with two beetles is a much smaller insect. Follow its striped body to the long wings above it. Beside the bee grows a tall plant called a sedge.\n\nTogether they announce the title usually translated as “King of Upper and Lower Egypt.” Upper Egypt lay upstream along the narrow Nile valley in the south. Lower Egypt lay downstream, where the river spread into the northern delta.\n\nBy putting those two small signs over Ay’s name, the scribe gave the priest at this funeral authority over the whole length of Egypt.',
    source:'How a pharaoh’s five royal names and titles worked',
    url:'https://en.wikipedia.org/wiki/Ancient_Egyptian_royal_titulary',
    related:[
      ['Find the same title on a scarab from Hatshepsut’s reign','https://www.metmuseum.org/art/collection/search/559857'],
      ['Compare a surviving fragment of the royal title from Amarna','https://www.metmuseum.org/art/collection/search/549865']
    ]
  },
  {
    secondary:true, title:'A beetle over the heart', label:'North wall · Beneath the crossed hands', kind:'Funerary belief',
    at:[1.224,2.355,-1.97], focus:[1.22,2.49,-1.97], view:[1.48,1.6,-0.52], zoom:2.02,
    translation:'A heart scarab could ask the heart to keep silent at judgment.',
    story:'Of all the witnesses who might speak against you after death, Egyptians feared one who knew everything you had done. It was your own heart.\n\nThe dark beetle just below the king’s fists recalls a particular kind of amulet worn on the chest. A spell often carved on a heart scarab asks the heart to stay quiet when the dead person comes before the gods for judgment.\n\nThe words could matter more than the shape. An earlier queen, Manhata, received the same protection on a pendant shaped like a heart instead of a beetle.',
    source:'The Met on the heart spell and Manhata’s pendant',
    url:'https://www.metmuseum.org/art/collection/search/547646',
    related:[
      ['Examine the carved underside of Khay’s heart scarab','https://www.metmuseum.org/art/collection/search/550601'],
      ['Find the painted beetle between the king’s hands','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg']
    ]
  },
  {
    title:'A welcome from Nut', label:'North wall · The open palms', kind:'Translation',
    at:[-0.35,3.45,-1.97], focus:[0,2.55,-1.97], view:[0.26,1.843,1.27],
    translation:'“Words spoken by Nut, mistress of the sky …”',
    story:'At the right end of this wall, Tutankhamun stands bound in the white wrappings of a mummy. Follow him a few steps to the left. Here he can walk again. He holds a staff in one hand and the looped sign for life in the other.\n\nA woman in white welcomes him. The writing above her gives her a voice and a name, Nut, goddess of the sky. The little ripples above her palms stand for water. She offers the king a ritual washing as he enters the world of the gods.\n\nEgyptians believed Nut made a fresh start possible every morning. She swallowed the sun at dusk, carried it through the night and gave birth to it at dawn. Now the king, too, could begin again.',
    source:'Nut and the king on the north wall',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg',
    related:[
      ['Meet the sky goddess who gave birth to the morning sun','https://thebanmappingproject.com/glossary/nut'],
      ['See Nut stretched across the ceiling in the tomb of Ramesses VI','https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi#chamber--5404']
    ]
  },
  {
    secondary:true, title:'A staff for the road', label:'North wall · The tall walking stick', kind:'Burial equipment',
    at:[-0.153,2.17,-1.97], focus:[-0.016,2.33,-1.97], view:[0.28,1.987,1.43], zoom:1.83,
    translation:'Two gold-covered sticks stood ready beside the doors of a shrine.',
    story:'Tutankhamun has barely begun his walk among the gods and already he has a stick in his hand. The artist made it so thin that you can follow its straight line almost from the king’s chin to the ground.\n\nInside the actual burial chamber, the people who packed the king’s belongings left him a choice. Two straight sticks stood together just inside the largest shrine. Each was nearly a metre and sixty centimetres long.\n\nBoth were covered from end to end in gold. Someone had torn strips from a piece of coarse linen and bound the pair together in three places.',
    source:'The excavation record of the two gold-covered sticks',
    url:'https://www.griffith.ox.ac.uk/gri/carter/231-c231.html',
    related:[
      ['See what stood on either side of the inner doors','https://www.griffith.ox.ac.uk/gri/carter/212-c212-1.html'],
      ['Follow the staff down the north wall photograph','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg']
    ]
  },
  {
    title:'The embrace of Osiris', label:'North wall · The white crown', kind:'Scene',
    at:[-2.48,2.45,-1.97], focus:[-2.18,2.54,-1.97], view:[-2.26,1.6,.80],
    translation:'Osiris, ruler of the dead, welcomes Tutankhamun.',
    story:'There was a king in Egypt’s stories whose family had every reason to think they had lost him forever. His brother Seth killed him and cut his body apart. His wife Isis gathered the pieces together, and with the help of their son Horus, Osiris lived again. His new kingdom was the world of the dead.\n\nThat story gave Tutankhamun’s mourners grounds for hope. At the far right of this wall, they dressed their dead king in the tall white crown and wrappings of Osiris. Here on the left you can see what they hoped would happen next.\n\nThe man in the striped headdress has recovered the use of his arms. He reaches out to embrace the very god whose crown he wore at his funeral.',
    source:'Compare the matching crowns in the north wall painting',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg',
    related:[
      ['Read the Osiris story that shaped Egyptian burials','https://www.spurlock.illinois.edu/exhibits/online/mummification/rituals.html'],
      ['Recognize Osiris by his feathered crown','https://thebanmappingproject.com/glossary/osiris']
    ]
  },
  {
    secondary:true, title:'The face beneath the stripes', label:'North wall · The striped headdress', kind:'Royal dress',
    at:[-1.87,2.948,-1.97], focus:[-1.901,2.882,-1.97], view:[-2.26,1.6,-0.26], zoom:1.96,
    translation:'The striped cloth is called a nemes and identifies the wearer as a king.',
    story:'A piece of cloth gives Tutankhamun the same unmistakable outline here and on his famous gold mask. It spreads out behind his ears and falls forward in two broad striped panels over his shoulders.\n\nEgyptians called this royal headdress a nemes. The goldsmith who made the burial mask gave hard metal the same folds the painter drew here.\n\nThe mask preserves a detail that almost disappears in a frontal view. Its ears had been pierced. The excavators noticed that someone later covered the holes with thin gold foil. A side photograph lets you inspect the ears for yourself.',
    source:'The excavation team’s inspection of the gold mask',
    url:'https://www.griffith.ox.ac.uk/gri/carter/256a-c256a-1.html',
    related:[
      ['See the headdress and ear in Burton’s side view','https://www.griffith.ox.ac.uk/gri/carter/256a-p0749.html'],
      ['Recognize a later king by his nemes even after his name was lost','https://www.metmuseum.org/art/collection/search/329872']
    ]
  },
  {
    title:'His own companion', label:'North wall · Behind the king', kind:'Symbol',
    at:[-1.29,3.39,-1.97], focus:[-1.43,2.85,-1.97], view:[-1.95,1.6,0.94],
    translation:'The two upraised arms read ka, the life force of a person.',
    story:'Even as Tutankhamun embraces the god Osiris, another young man reaches out to touch him from behind. He has the king’s profile. The clue to his identity sits on his wig. Beneath a tiny falcon, a pair of arms rises around the image of a bull.\n\nThose raised arms write the word ka. Egyptians believed that each person came into the world with a life force that survived the body. Faced with the problem of painting something nobody could see, the artist gave Tutankhamun’s ka a face and let it walk alongside him.\n\nThis belief gave the living a way to keep caring for someone they had lost. Food and drink offered at a tomb could nourish that person’s ka long after the funeral.',
    source:'The king and his ka in the north wall painting',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg',
    related:[
      ['See a stone dish carved in the shape of the ka and life signs','https://www.metmuseum.org/art/collection/search/543866'],
      ['Learn how the ka received offerings at a tomb','https://thebanmappingproject.com/glossary/ka']
    ]
  },
  {
    secondary:true, title:'Drawing a king to scale', label:'North wall · The king’s proportions', kind:'Painting technique',
    at:[-1.255,2.01,-1.97], focus:[-1.33,2.291,-1.97], view:[-1.41,1.6,1.63], zoom:1.48,
    translation:'The north wall follows a twenty-square system. The south comes closer to eighteen.',
    story:'Before a painter could draw a nose or a fingernail, someone had to decide where a man’s knees and shoulders belonged. Egyptian artists solved that problem by dividing a figure into squares.\n\nStudy the long torso of the young man following the king. Researchers comparing the figures around this room found that three walls use proportions associated with the royal court at Amarna. The south wall follows a different convention.\n\nA surviving sketch of an official named Senenmut shows how useful a grid could be. Each curve of his face crosses a line at a point another artist could copy, even at a much larger scale.',
    source:'The chamber survey comparing the two systems of proportion',
    url:'https://thebanmappingproject.com/tombs/kv-62-tutankhamen#chamber--6040',
    related:[
      ['See the grid still visible on an artist’s sketch of Senenmut','https://www.metmuseum.org/art/collection/search/547684'],
      ['Compare the figures in the south wall reconstruction','https://commons.wikimedia.org/wiki/File:Replikat_der_Südwand_der_Grabkammer_Tutanchamuns_(KV62)_(repairandskew)_(cropped).jpg']
    ]
  },
  {
    title:'A face left uncovered', label:'North wall · Beside Osiris', kind:'Excavation find',
    at:[-2.98,1.56,-1.97], focus:[-2.82,1.69,-1.97], view:[-2.51,1.60,-.73],
    translation:'A wooden guardian stood here, facing south toward the king.',
    story:'At the feet of Osiris, a small recess interrupts the yellow paint. The people who buried Tutankhamun took pains to hide what lay inside. Two slivers of limestone closed the hole, and the painters carried the colour straight across the join.\n\nWhen the excavation team opened it, they found a wooden figure standing on a clay brick. Its maker had painted the hands and face lemon yellow and picked out the eyes in black. Fine linen covered the little body but left the face free.\n\nThe Book of the Dead, a collection of spells to help people after death, calls for a guardian exactly seven finger widths tall, facing south from the north wall. The little man faced the right way. He measured just over thirteen centimetres, almost exactly seven ancient Egyptian finger widths.',
    source:'Carter’s measurements beside the instructions in the spell',
    url:'https://www.griffith.ox.ac.uk/gri/carter/259-c259.html',
    related:[
      ['See Harry Burton’s photograph of the figure inside the wall','https://www.griffith.ox.ac.uk/gri/carter/259-p0884b.html'],
      ['Explore the four guardians placed around an Egyptian coffin','https://thebanmappingproject.com/articles/funerary-equipment']
    ]
  },
  {
    title:'The first hour of night', label:'West wall · The solar boat', kind:'Symbol',
    at:[-3.17,3.21,1.04], focus:[-3.17,2.37,.12], view:[1.90,2.32,1.80],
    translation:'Kheper, the beetle sign, means “to become.” Here it shows the sun taking a new form.',
    story:'Each evening the sun disappeared behind the western hills, on the same side of the Nile where Egyptians had buried their king. Both the sun and Tutankhamun now faced a journey through the dark.\n\nOn this west wall the painters borrowed a scene from a book called the Amduat, “What is in the underworld.” It follows the sun god by boat through twelve hours of night. The twelve baboons in their tidy rows all belong to the opening hour of the voyage.\n\nBetween the two kneeling figures in the boat sits a black beetle. This is Khepri, the form the sun takes when it rises. The first scene already shows the ending the king’s family wanted for him, a safe return to life at dawn.',
    source:'The solar boat and its twelve baboons on the west wall',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_76.jpg',
    related:[
      ['See two baboons bringing gifts to the beetle god at the Met','https://www.metmuseum.org/art/collection/search/549700'],
      ['Explore the Egyptian books that mapped a night underground','https://thebanmappingproject.com/articles/funerary-compositions']
    ]
  },
  {
    secondary:true, title:'Why baboons greet the sun', label:'West wall · The first baboon', kind:'Sacred animals',
    at:[-3.17,2.56,1.69], focus:[-3.17,2.54,1.57], view:[-1.335,1.6,1.58], zoom:2.25,
    translation:'Baboons were celebrated for greeting the rising sun.',
    story:'This baboon is sitting quietly with his paws on his knees. What made his relatives famous in Egypt was the noise they could make.\n\nEgyptians interpreted the cries and movements of baboons at daybreak as a welcome to the sun. In temple art the animals could even stand up with their arms raised, offering praise in much the same way as people.\n\nA man named Iretherukhef took that association into his own religious life. His name appears on a little stone monument held by a baboon. Perhaps the animal could greet the sun on his behalf every morning.',
    source:'The Met on Iretherukhef and the baboons of sunrise',
    url:'https://www.metmuseum.org/art/collection/search/329958',
    related:[
      ['See a pair of baboons offer gifts to the rising sun','https://www.metmuseum.org/art/collection/search/549700'],
      ['Meet Ra, the god who sailed through the night','https://thebanmappingproject.com/glossary/ra']
    ]
  },
  {
    secondary:true, title:'Red ink, black ink', label:'West wall · The paired birds', kind:'Scribal practice',
    at:[-3.17,2.002,1.231], focus:[-3.17,2.024,1.275], view:[-2.046,1.6,1.298], zoom:1.731,
    translation:'The bird and the three long signs beneath it appear in both black and red.',
    story:'A bird with a long neck stands above three narrow loops. A little to its right, a fainter red bird perches above another set. At first glance one column looks like a shadow of the other.\n\nAn Egyptian pupil would have known those two colours well. On a surviving school exercise a student copied a formal letter in black. The teacher went back through it, marking mistakes in red.\n\nHere the pairing continues from one baboon to the next. The colours alone cannot tell us why the artists repeated these signs. They do let us compare how two versions of the same bird were drawn.',
    source:'Compare the red and black writing on the west wall',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_76.jpg',
    related:[
      ['Read about a teacher’s corrections on a student’s writing board','https://www.metmuseum.org/art/collection/search/544319'],
      ['See an apprentice practising the spacing of hieroglyphs','https://www.metmuseum.org/art/collection/search/545112']
    ]
  },
  {
    title:'The jackal in the wall', label:'West wall · Bottom row', kind:'Excavation find',
    at:[-3.17,1.53,.16], focus:[-3.17,1.59,0.41], view:[-1.99,1.6,0.65],
    translation:'A clay figure of Anubis guarded the head of the king’s stone coffin.',
    story:'The little opening in the bottom row of baboons held a jackal with a surprisingly troublesome tail. The animal was a figure of Anubis, the god who watched over cemeteries and the people who prepared bodies for burial.\n\nThe maker modelled five toes on each front paw and four on each hind paw, touched the eyebrows with yellow paint, then wrapped the whole animal in linen. The excavation team found it perched on a stack of clay. They thought the extra height kept its long tail clear of the floor.\n\nAn Egyptian spell specifies where a guardian like this should sit. It calls for an east wall and a jackal facing west. Here he was in the west wall facing north. Even a royal burial could depart from the written instructions.',
    source:'The excavation record of the clay jackal and its pedestal',
    url:'https://www.griffith.ox.ac.uk/gri/carter/258-c258-1.html',
    related:[
      ['Compare the instructions for placing Anubis in the wall','https://www.griffith.ox.ac.uk/gri/carter/258-c258-2.html'],
      ['See the linen around the jackal in Harry Burton’s photograph','https://www.griffith.ox.ac.uk/gri/carter/258-p0884.html']
    ]
  },
  {
    title:'The breath of life', label:'South wall · Modern facsimile', kind:'Translation',
    at:[-2.16,3.38,1.97], focus:[-2.06,2.53,1.97], view:[-2.09,1.60,-1.32],
    translation:'Ankh means “life.” Hathor offers the king the breath of life.',
    story:'An Egyptian artist could write a word and have a god hand it to someone. In this modern copy of the south wall, the word appears three times. It looks like a cross with a loop at the top.\n\nOn the left, the jackal god Anubis rests a hand on Tutankhamun’s shoulder. An ankh hangs from his other hand. Across from him, the goddess Hathor carries another at her side.\n\nFor the third one, follow the king’s gaze. Hathor has turned the sign on its side and brought the loop up to the king’s nose. Egyptians could think of Hathor as a divine mother to their pharaoh. By holding the word for life to her son’s nostrils she gives him his first breath in the next world.',
    source:'The complete modern reconstruction of the south wall',
    url:'https://commons.wikimedia.org/wiki/File:Replikat_der_Südwand_der_Grabkammer_Tutanchamuns_(KV62)_(repairandskew)_(cropped).jpg',
    related:[
      ['Compare a falcon god offering the same sign to an earlier king','https://www.metmuseum.org/art/collection/search/544141'],
      ['Learn why Hathor was a mother to pharaohs','https://thebanmappingproject.com/glossary/hathor']
    ]
  },
  {
    secondary:true, title:'A house for a falcon', label:'South wall · Above Hathor’s head', kind:'Divine name',
    at:[-2.713,3.317,1.97], focus:[-2.736,3.1,1.97], view:[-2.67,1.6,-0.077], zoom:2.15,
    translation:'Hathor means “House of Horus.”',
    story:'One way to recognize an Egyptian goddess is to read what she wears on her head. The woman on the right of this reconstructed painting balances a falcon on a small red structure.\n\nA little to the left, a scribe has drawn another falcon inside a rectangular frame. The bird represents the god Horus. The frame is the sign for a house. Together they give us Hathor, the House of Horus.\n\nThat name helps explain the closeness of the two faces. To Egyptians the pharaoh could be Horus on earth. Facing him here is a goddess who could shelter him as a mother shelters a child.',
    source:'Hathor’s name and her connection to the pharaoh',
    url:'https://thebanmappingproject.com/glossary/hathor',
    related:[
      ['Meet Horus and learn why kings bore his name','https://thebanmappingproject.com/glossary/horus'],
      ['See another artist give a falcon the sign for life','https://www.metmuseum.org/art/collection/search/544141']
    ]
  },
  {
    secondary:true, title:'A pair of gold sandals', label:'South wall · The king’s feet', kind:'Burial dress',
    at:[-1.986,1.25,1.97], focus:[-1.951,1.412,1.97], view:[-2.322,1.6,0.031], zoom:1.49,
    translation:'The sandals on the king’s body were made of gold sheet.',
    story:'In this painted copy the king steps forward in white sandals. The pair that went into his coffin would have made even a few steps on the stony valley floor impossible.\n\nA metalsmith had copied the shape of everyday footwear in thin sheets of gold. The people preparing Tutankhamun for burial slipped them onto his feet before they finished wrapping him. Each toe had its own little gold covering too.\n\nThe team removed them in 1925. Harry Burton photographed the pieces together. Beside a surviving pair of woven papyrus sandals, the family resemblance is unmistakable.',
    source:'Burton’s photograph of the gold sandals and toe coverings',
    url:'https://www.metmuseum.org/art/collection/search/893195',
    related:[
      ['Compare a pair made from papyrus reeds in Thebes','https://www.metmuseum.org/art/collection/search/548840'],
      ['See the original south wall in an excavation photograph','https://www.griffith.ox.ac.uk/gri/carter/260-p0879b.html']
    ]
  },
  {
    title:'The missing goddess', label:'South wall · Edge of the opening', kind:'Lost painting',
    image:'kv62-isis', caption:'Reconstruction with Isis on the missing partition',
    at:[-.47,2.23,1.97], focus:[-0.44,2.39,1.97], view:[-0.72,1.6,-1.65],
    translation:'Isis and three seated gods once occupied the space now open to visitors.',
    story:'When Tutankhamun’s burial was complete, a wall closed the way back into this chamber. On its inner face the painters added the goddess Isis and three seated gods to the scene beside Anubis. The picture here reconstructs that painted wall. Isis is the woman just behind the jackal god.\n\nBy December 1923 the excavation team faced a problem. Four wooden shrines surrounded the king’s stone coffin. Their panels were so large that the team needed to take down the wall to get them out.\n\nHoward Carter’s journal records a wooden screen to protect the shrine and a tray of soft bran to receive pieces of painted plaster. The figures came down in fragments. Today you can walk through the opening where Isis once stood guard.',
    source:'Carter’s account of dismantling the wall in December 1923',
    url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/journal.html#entry-of-1-12-1923',
    related:[
      ['Trace the lost figures in the Theban Mapping Project’s chamber survey','https://thebanmappingproject.com/tombs/kv-62-tutankhamen#chamber--6040'],
      ['View the entire reconstructed painting at full size','https://commons.wikimedia.org/wiki/File:Replikat_der_Südwand_der_Grabkammer_Tutanchamuns_(KV62)_(repairandskew)_(cropped).jpg']
    ]
  },
  {
    secondary:true, title:'A backbone of gold', label:'South wall · Beside Hathor’s skirt', kind:'Hidden amulet',
    at:[-3.009,1.75,1.97], focus:[-2.788,1.918,1.97], view:[-2.377,1.6,0.146], zoom:1.36,
    translation:'The djed pillar stood for stability and could represent the backbone of Osiris.',
    story:'Behind this corner of the south wall the excavators found a backbone shorter than a hand. The painted copy here covers the spot. Open the excavation photograph to see what the team uncovered.\n\nA little wooden pillar with several bars across its top stood upright on a clay brick. Its maker had inlaid it with blue glazed pieces and covered it with gold so thin that much of the foil had fallen away.\n\nEgyptians called this shape a djed. It meant lasting stability. As the backbone of Osiris, the god who had survived death, it could help a dead king stand upright again.',
    source:'The record of the wooden pillar and its gold foil',
    url:'https://www.griffith.ox.ac.uk/gri/carter/260-c260.html',
    related:[
      ['See the pillar leaning inside the newly opened recess','https://www.griffith.ox.ac.uk/gri/carter/260-p0884c.html'],
      ['Compare a djed worn as a protective amulet','https://www.metmuseum.org/art/collection/search/552795']
    ]
  },
  {
    title:'A crack across the lid', label:'Sarcophagus · Granite lid', kind:'Excavation record',
    at:[-0.32,1.606,0.035], focus:[-0.3,1.606,0.03], view:[.23,2.50,2.14],
    translation:'The granite lid had cracked in two before the excavators raised it.',
    story:'When the last wooden shrine came apart in February 1924, the excavators could finally see all of Tutankhamun’s sarcophagus, the stone chest protecting his coffins. A crack ran across the granite lid. The team had to lift both pieces together without dropping either one onto the coffin below.\n\nOn 12 February, four workmen and the engineer Arthur Callender took their places at the two hoists. Harry Burton set up his movie camera on the steps. The chains tightened. The men raised the lid a little, stopped to balance it, then lifted again.\n\nAll they could see at first was cloth. Two fine linen sheets covered the outer coffin almost completely. Small chips of granite from the fracture had fallen onto the very fabric the team was about to roll back.',
    source:'Arthur Mace’s eyewitness account of raising the lid',
    url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/mace.html#entry-of-12-2-1924',
    related:[
      ['Inspect the crack in Burton’s photograph from above','https://www.griffith.ox.ac.uk/gri/carter/240-p0647.html'],
      ['Read Carter’s first impressions of the granite lid','https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/journal.html#entry-of-3-2-1924']
    ]
  },
  {
    secondary:true, title:'The knot of Isis', label:'Sarcophagus · Along the lower edge', kind:'Protective symbol',
    at:[-0.38,0.21,0.601], focus:[-0.587,0.298,0.613], view:[-0.77,1.6,1.55], zoom:1.62,
    translation:'The loop with two hanging ends is the tyet, the knot of Isis.',
    story:'Near the floor a narrow band runs around the stone chest. Between the little pillars are shapes that almost look like the familiar cross for life. Follow the two ends of each cross. Here they bend down like loose pieces of cloth.\n\nThis is the knot of the goddess Isis. A burial spell describes a small version made of red jasper and placed at a dead person’s throat to secure her protection.\n\nThe simplified carving here shows how the idea grew to the scale of a royal burial. Repeated around the chest, the knots surround the king on every side.',
    source:'The knot of Isis and the spell that prescribed red jasper',
    url:'https://www.metmuseum.org/art/collection/search/570311',
    related:[
      ['Inspect the band at the foot of the original sarcophagus','https://www.griffith.ox.ac.uk/gri/carter/240-p0646f.html'],
      ['Identify the pillars alternating with the knots','https://www.metmuseum.org/art/collection/search/552795']
    ]
  },
  {
    title:'An embrace in stone', label:'Sarcophagus · Corner guardians', kind:'Carved protection',
    at:[0.885,1.04,0.435], focus:[0.86,0.91,0.43], view:[2.5,2.05,1.5],
    translation:'Isis, Nephthys, Neith and Selket protect the king from all four sides.',
    story:'The sculptor who carved this goddess put her right on the corner of the stone chest that held Tutankhamun’s coffins. From here you can see how one wing stretches along the side while the other folds around the end. Four figures, each placed on a corner, could shelter the king’s whole body.\n\nThe sculptors gave two sisters the place at his head. In Egyptian stories, Isis and Nephthys had mourned the dead god Osiris and helped restore him to life. Here the sisters could give Tutankhamun the same care while two other goddesses, Neith and Selket, kept watch at his feet.\n\nIn this model the carving is simplified. Harry Burton’s photograph lets you follow the rows of individual feathers right around the corner, from one face of the stone to the next.',
    source:'Burton’s photograph of the original corner carvings',
    url:'https://www.griffith.ox.ac.uk/gri/carter/240-p0646f.html',
    related:[
      ['Study the sculptor’s individual feathers in close detail','https://www.griffith.ox.ac.uk/gri/carter/240-p0646a.html'],
      ['Read Arthur Mace’s notes on which goddess stood where','https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/mace.html#entry-of-2-2-1924']
    ]
  },
  {
    secondary:true, title:'A second owner?', label:'Sarcophagus · The recut stone', kind:'Archaeological interpretation',
    at:[-1.026,0.714,-0.79], focus:[-0.9,0.81,-0.779], view:[-1.18,1.6,-1.786], zoom:1.48,
    translation:'The stone chest appears to have been altered for Tutankhamun.',
    story:'Carving a name into stone sounds like a good way to keep it forever. In this burial it may have helped one king take another person’s place.\n\nWhen Egyptologist Marianne Eaton-Krauss studied the stone chest, she found evidence that the raised figures and inscriptions had been carved again for Tutankhamun. The identity of the first intended owner remains unknown.\n\nThe wings here show you where to start exploring the original. In the archive photograph, rows of feathers meet columns of writing on a single surface. Our model simplifies that carving. It cannot show the subtle marks on which the argument depends.',
    source:'The Theban Mapping Project’s account of the recarving',
    url:'https://thebanmappingproject.com/tombs/kv-62-tutankhamen#chamber--6040',
    related:[
      ['Study a close photograph of the original relief and lettering','https://www.griffith.ox.ac.uk/gri/carter/240-p0646h.html'],
      ['Read Carter’s first assessment of the stonework','https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/journal.html#entry-of-3-2-1924']
    ]
  },
  {
    title:'The spots that stayed', label:'East wall · Painted plaster', kind:'Conservation',
    at:[3.17,2.76,.28], focus:[3.17,2.68,0.24], view:[2.19,1.6,-0.16],
    translation:'Tests found the microbes were dead. Removing the marks would damage the paint.',
    story:'Between the men pulling the funeral sledge and the shrine behind them, brown flecks cover the yellow plaster. When large numbers of visitors began bringing moisture into the tomb with every breath, Egyptian officials had a worrying question. Could that damp air be helping the spots spread?\n\nThe conservation team had a record stretching back nearly a century. Harry Burton had photographed the walls during the excavation in the 1920s. When the team compared the old photographs with new ones, the spots were the same size. Chemical tests and DNA analysis confirmed that the tiny organisms that made them had died.\n\nThe stains reach into the paint itself. To save the paintings, the team left the spots in place and installed ventilation to help control the dust and humidity visitors bring in.',
    source:'Getty’s report on the tests and treatment of the wall paintings',
    url:'https://www.getty.edu/news/getty-conservation-institute-completes-work-at-tomb-king-tutankhamen-egypt/',
    related:[
      ['Watch the conservators explain their decisions inside the tomb','https://www.getty.edu/news/video-saving-tutankhamen-tomb/'],
      ['Explore the Egyptian and Getty conservation project','https://www.getty.edu/projects/conservation-management-tomb-tutankhamen/']
    ]
  },
  {
    title:'A flame at the threshold', label:'Treasury entrance · Recorded find', kind:'Translated excerpt',
    image:'kv62-threshold', caption:'Anubis in the treasury during excavation',
    at:[3.85,0.018,-1.14], focus:[3.9,0.023,-1.11], view:[1.63,1.6,-0.45],
    translation:'“I keep the sand from choking the secret chamber.”',
    story:'A black jackal on a gilded shrine guarded the doorway to Tutankhamun’s treasury. In the excavation photograph you can see two wooden poles running along the floor toward you. Between those carrying poles sat a second guardian small enough to miss.\n\nA reed torch with a gilded tip stood in a brick of dried mud just eight centimetres long. Whoever scratched five lines of hieroglyphs into the clay wrote in the first person. In the spell, the little guardian promises to keep sand out of the chamber and lead anyone who threatens the burial astray.\n\nThe excavators recorded even the few grains of charcoal on the floor beside the torch. Whether anyone had lit it during the funeral, we cannot tell.',
    source:'Carter’s translation of the protective spell in his journal',
    url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-5/journal.html#entry-of-29-10-1926',
    related:[
      ['See the torch and its brick photographed side by side','https://www.griffith.ox.ac.uk/gri/carter/263-p1088.html'],
      ['Find the brick between the carrying poles in the excavation photograph','https://www.griffith.ox.ac.uk/gri/carter/263-p1087.html']
    ]
  },
  {
    title:'Eyes of black glass', label:'Treasury · Looking back to the door', kind:'Excavation find',
    image:'kv62-anubis', caption:'The jackal on the gilded shrine',
    at:[4.09,0.02,-1.34], focus:[3.735,0.76,-1.75], view:[6.97,1.6,-1.81],
    translation:'Anubis, guardian of the dead, faced the burial chamber through this doorway.',
    story:'From this side of the treasury door you are looking in the same direction as the jackal god Anubis. His shrine stood so close to the opening that the ends of its carrying poles stuck through into the next room, where Tutankhamun lay.\n\nIn the photograph, the black wooden animal looks alert enough to hear you coming. The sculptor set pupils of obsidian, a black volcanic glass, into eyes of pale stone and added a hint of red in the corners. Each claw was silver.\n\nAnubis had treasures under his paws. His feet were pegged to a board that slid back to open the shrine. Inside, the excavators found four small compartments for ritual objects. A fifth held jewellery wrapped in linen. Ancient thieves had already disturbed it.',
    source:'Carter’s description of the jackal’s eyes, claws and sliding lid',
    url:'https://www.griffith.ox.ac.uk/gri/carter/261-c261-2.html',
    related:[
      ['See Anubis still draped in linen during the excavation','https://www.griffith.ox.ac.uk/gri/carter/261-p1111.html'],
      ['Read what the team found inside the five compartments','https://www.griffith.ox.ac.uk/gri/carter/261-c261-5.html']
    ]
  },
  {
    secondary:true, title:'A princess’s paints', label:'Treasury · Between the jackal’s paws', kind:'Personal possession',
    image:'kv62-anubis', caption:'The jackal on the gilded shrine',
    at:[4.854,0.024,-1.65], focus:[4.245,0.017,-1.242], view:[6.15,1.6,0.81], zoom:1.025,
    translation:'An ivory palette bore the name of Princess Meritaten.',
    story:'In the gap between the jackal’s long front paws, excavators found a slender ivory palette. It was scarcely wider than a thumb, with room for six colours of paint.\n\nThe team recorded white, yellow, red, green, black and a colour they thought was blue. The object carried a name too, and it belonged to another member of the royal family. Meritaten was a daughter of Akhenaten and Nefertiti.\n\nThe catalogue tells us exactly where the palette lay in this room. It cannot tell us who last dipped a brush into those colours, or why someone chose to leave a princess’s writing equipment with the king.',
    source:'The field record naming Meritaten and listing the colours',
    url:'https://www.griffith.ox.ac.uk/gri/carter/262-c262-1.html',
    related:[
      ['Examine the excavators’ drawing of the palette','https://www.griffith.ox.ac.uk/gri/carter/262-c262-2.html'],
      ['Compare a wooden scribe’s palette from another Theban tomb','https://www.metmuseum.org/art/collection/search/554341']
    ]
  },
  {
    title:'Four more burials', label:'Treasury · East wall', kind:'Excavation find',
    image:'kv62-coffin', caption:'A stopper and a miniature gold coffin',
    at:[7.47,1.01,-0.41], focus:[7.47,0.55,-0.25], view:[3.06,1.06857,-0.95],
    translation:'Four miniature coffins protected the king’s internal organs.',
    story:'To preserve a body in Egypt’s heat, the people who prepared it for burial removed organs that would quickly decay. They treated the liver, lungs, stomach and intestines separately. The king would need his body in the next life, so those parts deserved protection too.\n\nAgainst this wall of the treasury, four wooden goddesses stood around a shrine. Inside was a canopic chest, a stone box made to hold these organs in four separate hollows. A carved head like the one in the picture closed each opening. Beneath each head stood a tiny coffin of gold.\n\nOne coffin was only thirty-nine centimetres long. The figure on its lid wore a royal headdress and held the king’s emblems of power. Someone had tied the little coffin shut with twisted linen at the neck and ankles, then wrapped it for burial.',
    source:'The excavation record for the chest and four coffins',
    url:'https://www.griffith.ox.ac.uk/gri/carter/266-c266-01.html',
    related:[
      ['Examine the headdress and sceptres on a miniature gold coffin','https://www.griffith.ox.ac.uk/gri/carter/266g-p1165.html'],
      ['Read how the excavators found the linen tied around it','https://www.griffith.ox.ac.uk/gri/carter/266g-c266g-2.html']
    ]
  },
  {
    secondary:true, title:'A mummy that sprouted', label:'Treasury · Southwest corner', kind:'Ritual object',
    at:[4.36,0.323,1.822], focus:[3.728,0.491,1.352], view:[6.891,1.6,0.959], zoom:1.025,
    translation:'A figure of Osiris held grain that had sprouted before the tomb was opened.',
    story:'Under a pile of chests and model boats in this corner lay a black box two metres long. Inside, a human outline emerged through layer after layer of tightly bound linen.\n\nThe excavators unwound the strips and found a wooden frame shaped like Osiris, the god of renewed life. Its hollows held river sediment and cereal grains. Some shoots had grown almost eight centimetres tall.\n\nWhoever prepared this burial could demonstrate the promise of resurrection with the same materials that fed Egypt. Put dry grain into damp earth, and within days a body that looked lifeless was growing again.',
    source:'The excavators’ account of unwrapping the sprouted grain',
    url:'https://www.griffith.ox.ac.uk/gri/carter/288a-c288a-2.html',
    related:[
      ['See the linen figure still lying inside its box','https://www.griffith.ox.ac.uk/gri/carter/288a-p1053.html'],
      ['Compare a later brick made to grow a figure of Osiris','https://www.metmuseum.org/art/collection/search/553820']
    ]
  },
  {
    title:'A plait of hair', label:'Treasury · Northeast corner', kind:'Excavation find',
    at:[6.79,0.285,-2.81], focus:[6.94,0.85,-2.81], view:[4.39,1.6,0.85],
    translation:'A lock of hair may have belonged to Queen Tiye, probably Tutankhamun’s grandmother.',
    story:'A little wooden coffin lay on top of a group of shrines in this corner. When the excavators opened it, they found a second coffin stuck fast in black resin. The lid came off. Inside lay a third coffin and a gold pendant in the shape of an earlier king, Amenhotep III.\n\nThe third coffin contained a fourth, barely thirteen centimetres long. Someone had tied a band of tiny blue, gold and red beads around its chest. Inside was a single plait of hair, wrapped in linen and soaked in ointment.\n\nAn inscription suggested the hair belonged to Queen Tiye, the wife of the man on the pendant. If the identification is right, someone had found a way to send the king’s grandparents with him to his grave.',
    source:'The excavation note identifying the plait and its possible owner',
    url:'https://www.griffith.ox.ac.uk/gri/carter/320e-c320e.html',
    related:[
      ['See the plait beside its tiny wooden coffin','https://www.griffith.ox.ac.uk/gri/carter/320e-p1066.html'],
      ['Examine the gold figure found beside the third coffin','https://www.griffith.ox.ac.uk/gri/carter/320c-p1072.html']
    ]
  },
  {
    secondary:true, title:'A throne on the river', label:'Treasury · Southeast corner', kind:'Model boat',
    at:[7.469,1.36,1.164], focus:[7.466,0.883,0.845], view:[4.001,1.6,-0.039], zoom:1.04,
    translation:'A gilded throne waited on a model of the sun god’s boat.',
    story:'A passenger on this boat would have needed to fit on a seat barely twelve centimetres wide. Yet the boatbuilders gave him a throne covered in gold.\n\nThe model sat on a black chest near this corner, pointing west. Its ends curve upwards into lotus flowers. Two broad steering paddles were tied with string to supports at the stern. Even the paddles had been gilded.\n\nThe excavators identified it as a boat for the journey of the sun. In the room next door the painters had shown the start of that voyage. Here the king had a vessel of his own.',
    source:'The measurements and position of the solar boat',
    url:'https://www.griffith.ox.ac.uk/gri/carter/311-c311-1.html',
    related:[
      ['Spot the tiny throne in Burton’s side view of the boat','https://www.griffith.ox.ac.uk/gri/carter/311-p1070.html'],
      ['Read about the colours and the working parts of the steering gear','https://www.griffith.ox.ac.uk/gri/carter/311-c311-2.html']
    ]
  },
  {
    title:'Where did the room go?', label:'Antechamber · Looking into the burial chamber', kind:'Reconstruction',
    image:'kv62-shrines', caption:'Replicas of four shrines and the sarcophagus',
    at:[1.64,3.49,2.68], focus:[0.38,2.42,-1.97], view:[1.35,2.5,7],
    translation:'Four wooden shrines fitted one inside another around the stone coffin.',
    story:'When the archaeologists broke a small hole through this doorway in February 1923, an electric torch picked out a surface covered in gold. Arthur Mace climbed up to help widen the opening. A single stone falling inwards could have damaged the thin layer of gold just behind the wall.\n\nThe gold covered the side of a wooden shrine. The rim of its roof spanned 3.63 metres in a room just over four metres across. Inside it stood three more shrines, one around the next. The ancient carpenters had brought the largest one down in twenty sections and fitted it together here.\n\nThe carpenters seem to have struggled to fit the roof in that cramped space. As Mace watched it come apart months later, he discovered that some joints had been cut down to fit. He could still see hammer marks in the gold.',
    source:'Carter’s measurements and inventory of the twenty sections',
    url:'https://www.griffith.ox.ac.uk/gri/carter/207-c207-01.html',
    related:[
      ['Read Mace’s notes on the roof panels that would not fit','https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/mace.html#entry-of-27-12-1923'],
      ['See how tightly the outer shrine fitted against the walls','https://www.griffith.ox.ac.uk/gri/carter/207-p0603.html']
    ]
  },
  {
    secondary:true, title:'A guard as tall as a man', label:'Antechamber · East side of the royal doorway', kind:'Guardian statue',
    at:[3.16,1.706,3.219], focus:[2.79,2.169,-1.97], view:[1.719,2.5,8.532], zoom:1.055,
    translation:'A black and gold figure stood 1.73 metres tall on this side of the doorway.',
    story:'Someone approaching the sealed burial chamber had to pass between two versions of Tutankhamun. Here on the east side stood a wooden king almost exactly the height of a living man.\n\nThe sculptor covered his skin with black resin and laid gold over the pleats of his kilt. Solid gold eyebrows framed eyes of pale stone and glass. A little red paint at the corners helped bring them to life in the dim light.\n\nThe excavators measured everything from his shoulders to his waistband. They even spotted a tiny piece of joinery on his face. The tip of his nose had been glued on separately.',
    source:'The excavation card for the statue at the eastern doorpost',
    url:'https://www.griffith.ox.ac.uk/gri/carter/022-c022-1.html',
    related:[
      ['See the statue standing beside the sealed wall','https://www.griffith.ox.ac.uk/gri/carter/022-p0007.html'],
      ['Read the team’s notes on the eyes and the separate nose','https://www.griffith.ox.ac.uk/gri/carter/022-c022-2.html']
    ]
  },
  {
    title:'A throne under a couch', label:'Antechamber · Southwest corner', kind:'Excavation find',
    image:'kv62-throne', caption:'The throne and footstool on display',
    at:[-.37,1.48,8.87], focus:[-.36,1.72,8.86], view:[2.66,2.5,6.51],
    translation:'The throne was found tipped back with its footstool on the seat.',
    story:'The photograph shows Tutankhamun’s throne set up for display. Here in the antechamber the excavators found it tilted backwards under the head of a huge animal-shaped couch. Its footstool had been stacked on the seat.\n\nOn the backrest, Queen Ankhesenamun reaches toward her young husband with one hand while holding a little cup in the other. The king leans back under the rays of the sun. The gold and coloured inlays preserve a rare glimpse of how the couple wanted to be seen together.\n\nOne of the back legs tells a different story. Two patches of gold had been torn away. Beside the damage were marks in black ink and notes in red hieratic, a quick handwritten form of Egyptian. Someone in ancient Egypt had inspected this chair closely enough to record exactly where the gold was missing.',
    source:'The excavators’ notes on the throne and its missing gold',
    url:'https://www.griffith.ox.ac.uk/gri/carter/091-c091-02.html',
    related:[
      ['Zoom in on the queen tending to Tutankhamun on the backrest','https://www.griffith.ox.ac.uk/gri/carter/091-p0163.html'],
      ['See the crowded furniture in the antechamber before clearance','https://www.griffith.ox.ac.uk/gri/carter/091-p0009.html']
    ]
  },
  {
    secondary:true, title:'A chariot in pieces', label:'Antechamber · South end', kind:'Royal transport',
    at:[2.56,1.467,10.504], focus:[1.902,1.764,10.519], view:[0.125,2.5,6.715], zoom:1.09,
    translation:'The decorated rims of one pair of wheels suggested they had never touched a road.',
    story:'Photographs of this end of the antechamber look like the aftermath of a traffic accident. Wheels lean against chariot bodies and long wooden poles cross the pile.\n\nSorting the pieces gave the team a puzzle. One pair of wheels had been coated with gesso, a smooth ground used beneath decoration. The coating continued all the way around the outside edges of the rims, precisely where a road would have worn it off.\n\nThe excavators concluded that this pair could never have been driven in that condition. Even a chariot built to carry a king might travel to his grave in pieces.',
    source:'The field note on the decorated wheel rims',
    url:'https://www.griffith.ox.ac.uk/gri/carter/120c-c120c.html',
    related:[
      ['Find the loose wheels among the furniture in this corner','https://www.griffith.ox.ac.uk/gri/carter/120c-p0012.html'],
      ['See the decorated chariot body after it was lifted out','https://www.griffith.ox.ac.uk/gri/carter/120-p0520.html']
    ]
  },
  {
    title:'Thirty-three seals', label:'Annex · Low doorway', kind:'Evidence of entry',
    at:[-0.373,2.173,9.8], focus:[-1.035,0.928,9.75], view:[2.81,2.5,9.68],
    translation:'Thirty-three impressions from four different seals survived above a break in the doorway.',
    story:'On 27 November 1922, the day after they first saw inside the tomb, archaeologist Howard Carter and his sponsor Lord Carnarvon crawled under a gilded couch. From there they could see a low doorway leading to a smaller storeroom called the annex.\n\nThe burial party had blocked the entrance with stones and spread plaster across them. While it was still soft, officials pressed seals into the surface. Anyone breaking in would leave evidence.\n\nHere the intruders had smashed through the bottom. Thirty-three clear impressions survived overhead, but down on the other side the damage was plain. The very stones forced in through the opening still lay on top of the belongings they had crushed. The excavators could see just where the intruders had come through.',
    source:'Carter’s account of crawling under the couch to reach the annex',
    url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-1/journal.html#entry-of-27-11-1922',
    related:[
      ['Examine the seals still visible above the breach','https://www.griffith.ox.ac.uk/gri/carter/171-p0296.html'],
      ['See how the excavators counted four different seal designs','https://www.griffith.ox.ac.uk/gri/carter/171-c171-1.html']
    ]
  },
  {
    secondary:true, title:'Two games in one box', label:'Annex · Southwest corner', kind:'Pastime',
    at:[-5.014,0.197,10.525], focus:[-4.319,0.659,10.528], view:[-1.584,1.6,8.691], zoom:1.075,
    translation:'Turn the box over to change from a board of thirty squares to one of twenty.',
    story:'A small box lay on the floor in this corner. Open a drawer at either end and you could put away the playing pieces. Turn the whole box upside down and you could play a different game.\n\nOn one face, gold lines divided ivory into three rows of ten squares for senet. On the other, a smaller grid led into a long narrow track. This game is known as Twenty Squares.\n\nThe surface looked expensive, but the people who made it had been economical where nobody could see. Under the carefully carved ivory the excavators found wood of remarkably poor quality.',
    source:'The inventory of the two playing surfaces and hidden drawers',
    url:'https://www.griffith.ox.ac.uk/gri/carter/593-c593-1.html',
    related:[
      ['See the game laid out with its drawers open','https://www.griffith.ox.ac.uk/gri/carter/593-p1247.html'],
      ['Learn how Egyptians played senet and Twenty Squares','https://www.metmuseum.org/essays/board-games-from-ancient-egypt-and-the-near-east']
    ]
  },
  {
    title:'A bed with eight legs', label:'Annex · South end', kind:'Excavation find',
    at:[-1.72,0.51,10.49], focus:[-1.055,0.9,10.33], view:[-4.39,1.6,8.31],
    translation:'Eight legs supported a bed that folded into thirds.',
    story:'Imagine carrying a bed down a flight of stone steps, along a sloping tunnel and through the low opening at the top of these steps. The people who furnished Tutankhamun’s tomb could bring one bed in as a compact bundle. The excavators found it here at the south end of this storeroom.\n\nA layer of tightly woven linen cord stretched across a low wooden frame. To pack the bed away, its owner could fold the frame in three. That put a lot of strain on the hinges when a person lay down, so the carpenter added four extra legs to support the joints.\n\nTwo of those extra legs would hit the frame as it closed. The carpenter fitted each one with its own hinge so it could swing out of the way. Harry Burton photographed it both ways, ready for sleep and ready to carry.',
    source:'The excavation team’s account of how the folding bed worked',
    url:'https://www.griffith.ox.ac.uk/gri/carter/586-c586-2.html',
    related:[
      ['See the whole bed opened out for sleeping','https://www.griffith.ox.ac.uk/gri/carter/586-p1287.html'],
      ['Compare the same bed folded up for carrying','https://www.griffith.ox.ac.uk/gri/carter/586-p1479.html']
    ]
  },
  {
    title:'A flicker in the dark', label:'Entrance passage · The inner doorway', kind:'26 November 1922',
    image:'kv62-antechamber', caption:'The antechamber before clearance in 1922',
    at:[3.315,2.916,5.822], focus:[-0.15,2.3,-1.97], view:[3.68,2.6128,7.14],
    translation:'An iron testing rod told the team there was open space beyond this door.',
    story:'On the afternoon of 26 November 1922, the excavation team reached the end of this passage. A wall of plastered stones blocked their way. They made a small hole near the top. An iron rod passed through into empty space. Howard Carter still thought there might be another flight of stairs beyond it.\n\nLord Carnarvon, who financed the dig, waited with his daughter Evelyn, the engineer Arthur Callender and the Egyptian foremen. Carter held up a candle to test the air. Warm air escaping through the hole made the flame flicker.\n\nOnce Carter had widened the opening, a second candle and an electric torch picked out two life-size black figures of a king in gold sandals. Between them was another sealed door. The room in the photograph was only the first room they had found.',
    source:'Howard Carter’s journal for the afternoon of the discovery',
    url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-1/journal.html#entry-of-26-11-1922',
    related:[
      ['Read the private letter Carnarvon sent two days later','https://blog.griffith.ox.ac.uk/my-dear-gardiner/'],
      ['See a guardian statue standing in the crowded antechamber','https://www.griffith.ox.ac.uk/gri/carter/022-p0007.html']
    ]
  },
  {
    title:'A tunnel inside a tunnel', label:'Entrance passage · Looking uphill', kind:'Evidence of entry',
    at:[8.3,3.84,5.819], focus:[11.065,4.11,6.63], view:[4.63,2.83605,7.19],
    translation:'A patch of darker rubble showed where someone had tunnelled through the passage.',
    story:'Imagine this passage filled with stones almost to the ceiling. On 25 November 1922 the excavation team started clearing it from the top of the slope. Most of the rubble was pale limestone. High up along one side ran a band of much darker stone.\n\nSomeone had dug a way through the pale filling. Later, whoever repaired the damage had packed the tunnel with darker stones, including pieces of flint. As the workers cleared the passage they found broken jars, clay seals and animal skins flattened under the weight of the rubble.\n\nAt the outer door the plaster preserved evidence of two separate repairs. Long before Howard Carter’s team arrived, people had entered the king’s tomb, stolen from it and left others to close it up again.',
    source:'Carter’s first description of the two colours of rubble',
    url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-1/journal.html#entry-of-25-11-1922',
    related:[
      ['Read how the seals revealed two repairs to the outer door','https://www.griffith.ox.ac.uk/gri/carter/004-c004-2.html'],
      ['Explore a nearby pit linked to the king’s funeral and the robbery','https://thebanmappingproject.com/tombs/kv-54-tutankhamen-cache']
    ]
  },
  {
    secondary:true, title:'Making the doorway bigger', label:'Entrance passage · Upper end', kind:'Construction',
    at:[10.35,4.606,7.476], focus:[11.064,4.32,6.895], view:[7.136,3.42496,6.671], zoom:1.073,
    translation:'The last six entrance steps were cut back to let burial furniture pass.',
    story:'The gate here marks the limit of this walk. Beyond it, the original entrance had a staircase of sixteen steps. By the time Tutankhamun’s belongings arrived, the builders had a problem. Some pieces were too large to get through.\n\nThey cut back the last six steps and opened up the stone frame of the doorway. After the furniture was safely inside, workers rebuilt the damaged parts. A heavy wooden beam replaced the stone above the door.\n\nThree thousand years later the excavation team faced the same problem in reverse. Getting the great wooden panels out meant widening the entrance all over again.',
    source:'The measured staircase and the rebuilt doorway',
    url:'https://thebanmappingproject.com/tombs/kv-62-tutankhamen#chamber--6033',
    related:[
      ['Read the day Arthur Mace learned the lower steps were replacements','https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/mace.html#entry-of-26-12-1923'],
      ['See the excavation team working on the great shrine','https://www.griffith.ox.ac.uk/gri/carter/207-p0605.html']
    ]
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
  uniform float modern;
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
      // Preserve the speckling captured by the wall photographs.
      base*=.97+.06*weather;
      if(p.z>1.96)base*=.94+wear*.12;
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
    if(modern>.5 && (p.z>3.2 || p.x>3.3)){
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
  const modern={value:1}
  const materials = {}
  const material = (name, color) => materials[name+color] ||= new THREE.ShaderMaterial({
    side:THREE.DoubleSide, vertexShader, fragmentShader,
    uniforms:{
      modern, pigment:{value:textures[name]}, rock:{value:textures.rock}, grit:{value:textures.floor},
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
  const fixtures=new THREE.Group()
  fitLights(fixtures)
  scene.add(fixtures)
  const readings=points.map(p=>({...p}))
  const period=furnishings(scene,textures,fixtures,readings)
  const era=ancient=>{
    period.era(ancient)
    modern.value=ancient?0:1
  }
  return {scene,lights:washers,spawn:[1.32,2.5,2.34],yaw:.355,pitch:-.14,area:'Burial chamber',
    move:period.avoid(move),where,points:readings,visible,era,update:period.update}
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
