import * as THREE from 'three'
import { furnishings } from './kv62-furnishings.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Local frame in metres. East = +X and north = -Z. Chamber floor is at Y=0.
// Orthogonalised at the burial chamber, after the TMP plan and sections.
// Absolute elevations are relative to 162.426 m. See notes/kv62-verification.md.
const S = -.075, Z = 0 // sarcophagus centre
const I = .939, Ja = -.163, Ia = -.130
const gate = 1.515
const clamp = THREE.MathUtils.clamp
const sat = v => clamp(v, 0, 1)
const fall = (x,width) => Math.exp(-((x/width)**2))
const step = (v,a,b) => sat((v-a)/(b-a))

// x-min, x-max, z-min, z-max, floor, ceiling, name
const rooms = [
  [-3.2, 3.2, -2.07, 2.07, 0, 3.60, 'Burial chamber'],
  [-.4, 3.2, 3.09, 10.99, I, 3.68, 'Antechamber'],
  [3.7, 7.5, -3.97, .79, Ja, 2.18, 'Treasury'],
  [-3.62, -1, 7.01, 11.36, Ia, 2.49, 'Annex']
]
const portals = [
  [-.4, 3.2, 1.85, 3.31, 'Burial chamber'],
  [3, 3.9, -1.86, -.74, 'Treasury'],
  [-1.3, -.1, 8.94, 9.95, 'Annex'],
  [3, 12.77, 5.8, 7.29, 'Entrance passage']
]
// The sloping cut of B extends between short, constricted doorways.
// The first change in level at the antechamber is a step, then a ramp.
const passageFloor=x=>1.23+.322*(x-3.2)
const passageTop=x=>x<4.13?3.34:passageFloor(x)+1.97
const inRect = (r, x, z, m = 0) => x >= r[0]+m && x <= r[1]-m && z >= r[2]+m && z <= r[3]-m
const where = (x,z) => (rooms.find(r => inRect(r,x,z)) || portals.find(r => inRect(r,x,z)))?.at(-1) || 'Burial chamber'
function free(x, z) {
  if (Math.abs(x-S) < 1.56 && Math.abs(z-Z) < .94) return false
  // The high sides of the annex treads cannot be crossed sideways.
  if (x > -2.18 && x < -.99 && z > 7) {
    if ((z>8.82 && z<9.06) || (z>9.83 && z<10.07)) return false
  }
  if (rooms.some(r => inRect(r,x,z,.16))) return true
  return portals.some((r,i) => inRect(r,x,z) && (i === 0 ? x > -.24 && x < 3.04 : z > r[2]+.16 && z < r[3]-.16 && x < 12.53))
}
function eye(x, z) {
  // Approach each opening at the height of its threshold. Only the
  // visitor's eye eases between levels. The model includes the stone lips.
  if (x < -1 && z > 6.95 && (z < 8.94 || z > 9.95)) return 1.60+Ia
  if (z > 8.5 && x < .15) {
    const near=step(z,8.51,8.95)*step(z,10.38,9.95)
    return 1.60 + Ia + (I-Ia)*step(x,-2.05,-1) - .38*step(x,-2,-1)*step(x,.14,-.39)*near
  }
  if (x > 2.4 && z < 1) {
    const near=step(z,-.25,-.74)*step(z,-2.35,-1.86)
    return 1.60 + Ja*step(x,3.2,3.7) - .29*step(x,2.52,3.15)*step(x,4.34,3.7)*near
  }
  if (z > 5.8 && z < 7.29 && x > 3) {
    return 1.60 + I + (passageFloor(Math.max(x,3.2))-I)*step(x,3,3.33)
  }
  return 1.60 + I*step(z,2.07,3.09)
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
    } else if(inRect(rooms[1],x,z) || inRect(rooms[2],x,z) || inRect(rooms[3],x,z)) {
      continue
    } else if(inRect(portals[0],x,z) && y>=I*(Math.floor((z-2.07)/1.02*5)+1)/5 && y<3.47) {
      continue
    } else if(inRect(portals[1],x,z) && y<gate) {
      continue
    } else if(inRect(portals[2],x,z) && y>=I && y<2.35) {
      continue
    } else if(inRect(portals[3],x,z) && y<passageTop(x) && y>passageFloor(x)) {
      continue
    } else return false
  }
  return true
}

const points = [
  {
    title:'The funeral procession', label:'East wall · Royal sledge', kind:'Scene',
    at:[3.17,2.5916,1.3455], focus:[3.17,2.4659,0.1242], view:[-2.9,1.6,1.8],
    translation:'Twelve mourners pull Tutankhamun’s coffin toward the western cemetery.',
    story:'Tutankhamun was still in his teens when he died, more than 3,300 years ago. In this painting his funeral is under way. Start on the right, under the rows of tiny cobras. The king lies inside a shrine on a wooden sledge. The curved red runner below him leads to a rope in the hands of twelve men.\n\nTry counting them. The painter squeezed several men into the space of one, giving each a separate eye and a white band around his forehead. Together they pull the king west, toward the setting sun and the tombs on the far bank of the Nile.\n\nThere is a trick to the count. At the very front, five faces share such a small space that their white clothes run together. Near the sledge, a man with bare shoulders stands out among the white sleeves. The last man walks by himself, a little knot and two loose ends visible where his headband is tied. Down at waist level the rope passes through fist after fist.\n\nFollow it back to the king. The men are all walking, yet their passenger lies as still as if he were already in the stone chest. To see the moment when he gets to his feet, turn the corner to the right end of the north wall.\n\nA wealthy Egyptian might have just such a scene painted in a family tomb. Here in the Valley of the Kings, Tutankhamun is the only ruler whose tomb shows us the people who brought him to his grave.',
    source:'The funeral on the east wall, photographed by Diego Delso',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_77.jpg',
    related:[
      ['See a collar made of real flowers from the king’s funeral','https://www.metmuseum.org/art/collection/search/548832'],
      ['Follow an Egyptian funeral from the procession to the feast','https://www.spurlock.illinois.edu/exhibits/online/mummification/rituals2.html'],
      ['Count the five groups of mourners in Burton’s photograph','https://www.griffith.ox.ac.uk/gri/carter/257-p0879a.html']
    ]
  },
  {
    secondary:true, title:'A roof of cobras', label:'East wall · Above the canopy', kind:'Protective symbol',
    at:[3.17,3.2705,1.273], focus:[3.17,3.1481,1.273], view:[1.08,2.086,2.5979], zoom:2.32,
    translation:'A rearing cobra like this is called a uraeus.',
    story:'Imagine approaching the king’s coffin at eye level. Above you, an entire row of cobras has risen to strike. Each has spread its hood, and a little red sun rests on its head.\n\nEgyptians turned a snake’s warning display into a promise of protection. A single cobra on a pharaoh’s brow could defend him against enemies. The painters here repeated that warning right across the roof.\n\nThe cobra could embody Wadjet, a goddess of the northern Nile delta. Even at a distance you could recognize a royal forehead by its little raised head. Now trace the outline of the canopy. There are two ranks of snakes here, one above the other, with a strip of dark ornament between them.\n\nOne of the people who made Tutankhamun’s burial equipment faced a practical question. How do you give a wooden snake the glint of a living eye? In the treasury beyond this wall, cobras guarded the box that held the king’s internal organs. The craftspeople used dark blue glazed pottery for the heads, then fitted the eyes with copper and glass.\n\nThe little cobra in the Metropolitan Museum of Art comes from a much later period. Seen on its own, it gives you the shape to pick out again and again along this roof.',
    source:'The two ranks of cobras in the east wall photograph',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_77.jpg',
    related:[
      ['Study a cobra made for the upper edge of a shrine','https://www.metmuseum.org/art/collection/search/560929'],
      ['Meet Wadjet, the goddess behind the royal cobra','https://thebanmappingproject.com/glossary/uraeus'],
      ['See how the makers gave the cobras blue heads and glass eyes','https://www.griffith.ox.ac.uk/gri/carter/266-c266-03.html']
    ]
  },
  {
    secondary:true, title:'A garland for the journey', label:'East wall · Hanging garlands', kind:'Funeral customs',
    at:[3.17,2.6335,1.6653], focus:[3.17,2.6008,1.5028], view:[1.83,1.816,2.3046], zoom:1.52,
    translation:'Funeral flowers could be sewn into elaborate collars.',
    story:'Two bands hang in shallow curves above the coffin. Each contains dozens of little shapes repeated in neat rows. A discovery just outside the tomb shows how a craftsperson could make such a pattern from real flowers.\n\nIn a nearby pit, archaeologists found storage jars holding objects left over from Tutankhamun’s funeral. Among the broken dishes and linen were actual collars of flowers. Their makers had stitched petals, leaves and berries onto a backing of papyrus.\n\nImagine the order of work. Before you can put in a stitch you need a base broad enough to carry several rows around the neck. The papyrus provided that. The makers mixed the flowers with tiny blue beads and finished the edge of one collar with a strip of red cloth. The last things a wearer needed were two simple linen ties.\n\nWe owe the survival of the collars to the people who cleared up after the funeral. They gathered even the broken dishes, put them into jars with the flowers and buried the lot. Archaeologists call the pit KV54.\n\nIt would be a guess to name the materials in the painted garlands. On the real collars specialists have identified olive leaves, cornflowers and poppies. Those plants give us a glimpse of what was in bloom when the king was buried.',
    source:'The Met’s account of how a surviving collar was made',
    url:'https://www.metmuseum.org/art/collection/search/548832',
    related:[
      ['Compare the hanging bands above the painted coffin','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_77.jpg'],
      ['Explore the pit where the funeral materials were buried','https://thebanmappingproject.com/tombs/kv-54-tutankhamen-cache']
    ]
  },
  {
    title:'A name you can read', label:'East wall · Above the bearers', kind:'Royal name',
    at:[3.17,3.2789,-0.9936], focus:[3.17,3.1196,-1.0246], view:[1.32,1.6,-1.16],
    translation:'Nebkheperure means “Lord of the manifestations of Re.”',
    story:'The people walking in this procession knew their king by a name most of us have never heard. When he took the throne, Tutankhamun also became Nebkheperure.\n\nAbove the mourners, two upright ovals enclose that name. An oval around a royal name is called a cartouche. Find the round disk at the top of one and the shallow basket at the bottom. To say the name aloud, begin with the basket.\n\nThe basket reads neb, “lord.” The beetle stands for kheper, a form or manifestation, and three strokes make it plural. The circle is Re, the sun god. His name comes last when spoken, but the scribe put it first out of respect.\n\nA gold ring at the Metropolitan Museum of Art bears the same name. Its surface shows the wear of someone pressing it into seals again and again.\n\nHere is how that worked. Tie a box shut, press damp clay over the knot and stamp it with the ring. Any hand that cut the cord or broke the clay would leave evidence. On a surviving piece of clay you can pick out the same royal name beside a remarkable picture of a sphinx trampling an enemy.\n\nThe ring and the clay are separate finds. Anyone in a distant storeroom who knew how to read that oval could recognize the authority behind the seal. We still have no way of knowing whose finger wore the ring.',
    source:'Close view of the royal names above the mourners',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_77.jpg',
    related:[
      ['Find the same name on a gold signet ring at the Met','https://www.metmuseum.org/art/collection/search/549200'],
      ['Compare a seal impression bearing Tutankhamun’s name','https://www.metmuseum.org/art/collection/search/567747']
    ]
  },
  {
    secondary:true, title:'Which way do you read?', label:'East wall · Birds in the inscription', kind:'Reading direction',
    at:[3.17,3.195,-1.6767], focus:[3.17,3.1749,-1.3662], view:[1.17,1.6,-1.225], zoom:1.92,
    translation:'Read from the side the people and birds are facing.',
    story:'A scribe could write Egyptian in either direction. Above the men pulling the funeral sledge, a few tiny birds tell you where to begin.\n\nFind a beak in the inscription. The birds here face left, toward the front of the procession. Approach them face to face, starting at the left edge. Read down each short column before moving to the next one on the right.\n\nNow try a second test. You can recognize a familiar group of signs even if you have no idea how to pronounce them. Find the two ovals among the columns. Each holds a round sun over a beetle, with a basket at the bottom. These two groups give the same name, Nebkheperure, the name Tutankhamun took when he became king.\n\nThe scribe has packed some signs side by side and stacked others vertically. That kept awkwardly shaped pictures together in neat little spaces. If you follow the tops of the columns straight across as you would a line of English, you will skip most of the name.\n\nTry the same trick when you reach the next wall. The dead king and the priest face one another. Over their heads, even the birds above their names turn to face each other.',
    source:'The direction of writing in Egyptian hieroglyphs',
    url:'https://en.wikipedia.org/wiki/Egyptian_hieroglyphs',
    related:[
      ['Check the beaks above the procession at full size','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_77.jpg'],
      ['Compare the opposing columns above the priest and king','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg'],
      ['Try reading more signs with Harvard’s Giza Project','https://giza.fas.harvard.edu/lessons/ancient-egyptian-writing/']
    ]
  },
  {
    secondary:true, title:'A patch of fresh plaster', label:'East wall · Lower right corner', kind:'Archaeological evidence',
    at:[3.17,1.335,0.777], focus:[3.17,1.55,0.8], view:[1.68,1.6,0.429], zoom:1.43,
    translation:'A small figure of Osiris lay behind the plaster near this corner.',
    story:'How could excavators tell whether the builders had hidden objects in the walls before or after the painters finished? Their best evidence was a few stray drops of yellow.\n\nNear the bottom of this wall, the team found a little clay figure of Osiris wrapped in linen. The recess had been closed with limestone and painted over. Some of the hidden compartments still had splashes of yellow paint inside.\n\nInside, the god stood just under seventeen centimetres tall, crown and all. A stick anchored him to a clay brick. The clay had shrunk and cracked as it dried. Someone wound strips of fine linen around the god and his pedestal until both were completely covered.\n\nA second clue was easy to miss. In places the yellow on the patches differed slightly from the colour around them. Under the fresh coat the first paint continued past the edge of the patch.\n\nPut the two clues together and you can work out the order of the jobs. The painters splashed the insides of the open hollows. Someone then installed the guardians and plugged the holes. Finally a painter came back with a new batch of yellow and made the hiding places disappear.',
    source:'The paint splashes recorded inside the recesses',
    url:'https://www.griffith.ox.ac.uk/gri/carter/257-c257-2.html',
    related:[
      ['Read the measurements of the clay Osiris','https://www.griffith.ox.ac.uk/gri/carter/257-c257-1.html'],
      ['Peer into the opened recess in Burton’s photograph','https://www.griffith.ox.ac.uk/gri/carter/257-p0884a.html'],
      ['See the opening in the wall beneath the sledge','https://www.griffith.ox.ac.uk/gri/carter/257-p0879a.html']
    ]
  },
  {
    title:'Opening of the Mouth', label:'North wall · The curved adze', kind:'Ritual',
    at:[1.91,3.4,-2.04], focus:[1.92,2.62,-2.04], view:[1.8,1.6,0.94],
    translation:'Tutankhamun means “living image of Amun,” a god worshipped at Thebes.',
    story:'The funeral party has brought Tutankhamun to his tomb. Here he stands upright, wrapped from his shoulders to his feet. His hands hold the emblems of a king, but he still needs help to do something as ordinary as take a drink.\n\nOn the table below his beard is a tool with a crooked black handle. It is an adze, the kind of blade a carpenter used to shape wood. Ay, the new king, wears the leopard skin of a priest. He raises a second adze toward Tutankhamun’s lips.\n\nEgyptians called this ceremony the Opening of the Mouth. They believed that touching the body with ritual tools could restore the senses lost at death. Now the king could breathe, hear prayers spoken on his behalf and taste the food his people brought him.\n\nWhy use a carpenter’s tool? The same ceremony could bring a statue to life. A sculptor might spend weeks giving a block of wood a face, complete down to the fine line between the lips. The priest had a further task. His touch made it possible, in Egyptian belief, for that carved mouth to receive an offering.\n\nThe artist has caught Ay just short of contact. There is a sliver of yellow between the upright blade and the king’s face. Across the next stretch of yellow wall, the man who could barely move inside his wrappings is already striding forward.',
    source:'The Opening of the Mouth on the north wall',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg',
    related:[
      ['Examine a real set of miniature tools made for this rite','https://www.metmuseum.org/art/collection/search/543920'],
      ['Learn when the priest performed the ceremony','https://www.spurlock.illinois.edu/exhibits/online/mummification/rituals2.html']
    ]
  },
  {
    secondary:true, title:'The boy who changed his name', label:'North wall · Above the white crown', kind:'Royal name',
    at:[1.494,3.17,-2.04], focus:[1.55,3.08,-2.04], view:[1.62,1.6,-0.071], zoom:2.21,
    translation:'Tutankhaten, “living image of the Aten,” became Tutankhamun, “living image of Amun.”',
    story:'The boy buried here had to change his name. The final part of his childhood name honoured the Aten, the sun disk that had dominated worship under the previous ruler Akhenaten.\n\nTutankhamun was about nine when he became king. The people who worked in Egypt’s temples had a great deal at stake in the decisions made in his name. Two powerful advisers, Ay and Horemheb, helped to run the country while he was growing up.\n\nThe young king’s government reopened temples to Egypt’s traditional gods. Even the royal name changed to honour Amun, a great god of Thebes. In the left oval above the mummy, the reed and the little checkerboard near the top help spell Amun.\n\nAcross the Nile at Karnak the priests of Amun regained power. Builders set to work there and at nearby Luxor. A public inscription known as the Restoration Stela announced the work in the king’s name.\n\nThe change reached into the palace furniture. When the excavators inspected Tutankhamun’s golden throne, they found that someone had altered some of the names on it too.\n\nWe can follow the change from a temple monument all the way down to a few signs on a chair. What the boy himself thought about the god whose name he had carried since birth is much harder to recover.',
    source:'Theban Mapping Project on the boy king’s change of name',
    url:'https://thebanmappingproject.com/glossary/tutankhamen',
    related:[
      ['Read the excavation note on names altered on the throne','https://www.griffith.ox.ac.uk/gri/carter/091-c091-03.html'],
      ['See a monumental head of Amun from this period','https://www.metmuseum.org/art/collection/search/544691'],
      ['Examine the queen and king on the back of the throne','https://www.griffith.ox.ac.uk/gri/carter/091-p0163.html']
    ]
  },
  {
    secondary:true, title:'Two little cups', label:'North wall · The priest’s table', kind:'Ritual equipment',
    at:[1.9,2.02,-2.04], focus:[1.839,1.963,-2.04], view:[1.55,1.6,-0.59], zoom:1.49,
    translation:'Small vessels provided drinks and cleansing liquids during the ceremony.',
    story:'A priest could restore a man’s ability to drink. Someone still had to bring the drink. Between the king and the priest, the artist has balanced two small white vessels above the dark tools on the table.\n\nAn older Egyptian burial gives us a rare chance to unpack a priest’s equipment. On a miniature stone tray, a forked blade lies beside tiny vessels for fresh water, salt water and milk.\n\nThe differences matter. Salt water was for washing. Fresh water could quench a thirst. Milk was the first food of a newborn child. Giving the dead person milk brought the moment of a second birth into the ritual.\n\nEven the shape of the blade on the older tray has given scholars a clue. Its cutting edge runs inside a V-shaped notch. Some think a blade of this kind was once used to cut a baby’s umbilical cord. That would make it a fitting tool for another beginning, although its original use remains uncertain.\n\nThe artist here drew the vessels so clearly that you can see where each one narrows towards the bottom. What went into them is another matter. The older set gives us some possibilities. The painter left us two white cups without a single label.',
    source:'The two vessels beside the ritual tools',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg',
    related:[
      ['See the miniature tray and learn what each vessel held','https://www.metmuseum.org/art/collection/search/543920'],
      ['Watch a family bring offerings in a painting from Ipuy’s tomb','https://www.metmuseum.org/art/collection/search/548567']
    ]
  },
  {
    title:'Who wears the crown?', label:'North wall · The man in leopard skin', kind:'Royal name',
    at:[2.52,2.34,-2.04], focus:[2.47,2.69,-2.04], view:[2.35,1.6,-0.54],
    translation:'One oval names “Ay, Father of the God.” The other gives his throne name, Kheperkheperure.',
    story:'Beneath the man’s raised arm dangles the head of a leopard. The spotted skin marks him as a priest. He is lifting a ritual blade to the lips of the dead Tutankhamun to give him back his senses. But the priest himself wears the blue crown of a pharaoh.\n\nThis is Ay, a senior official who succeeded Tutankhamun. In an Egyptian story, the god Horus performed this service for his dead father Osiris and inherited his kingdom. By taking the devoted son’s part at the funeral, Ay could show why he deserved to rule.\n\nThere is a curious reversal of ages here. Ay had already served the court when Tutankhamun was a child. It is the older man who now plays the part of the son, and the teenager in the white crown who takes the place of the father.\n\nThe two men have something else in common. Both have their names enclosed in royal ovals called cartouches. Ay’s pair appears just above his hands. In one oval two beetles help spell his throne name, Kheperkheperure.\n\nIn time Ay had a burial chamber of his own, across the hills in the western valley. Someone went to considerable trouble there to erase his names. The name of the new king survived in especially good company here, a few handbreadths away from that of his predecessor.',
    source:'Theban Mapping Project on Ay’s role at the funeral',
    url:'https://thebanmappingproject.com/tombs/kv-62-tutankhamen#chamber--6040',
    related:[
      ['Visit Ay’s burial chamber and see where his names were erased','https://thebanmappingproject.com/tombs/kv-23-ay#chamber--6092'],
      ['Read the story of Horus and his father Osiris','https://www.spurlock.illinois.edu/exhibits/online/mummification/rituals.html']
    ]
  },
  {
    secondary:true, title:'A bee and a plant', label:'North wall · Above Ay’s royal names', kind:'Royal title',
    at:[2.171,3.32,-2.04], focus:[2.208,3.23,-2.04], view:[2.205,1.6,-0.15], zoom:2.63,
    translation:'The sedge and bee introduce “King of Upper and Lower Egypt.”',
    story:'Just above the oval with two beetles is a much smaller insect. Follow its striped body to the long wings above it. Beside the bee grows a tall plant called a sedge.\n\nTogether they announce the title usually translated as “King of Upper and Lower Egypt.” Upper Egypt lay upstream along the narrow Nile valley in the south. Lower Egypt lay downstream, where the river spread into the northern delta.\n\nA pharaoh could have five royal names. Two of them appear here in the little loops of rope that we call cartouches. Once you know the bee and sedge you can tell which one a scribe meant you to take as the name the king adopted when he took the throne.\n\nTry it on the man wearing the blue crown. He has come to serve as a priest at Tutankhamun’s funeral. Following the sedge and bee down to the beetles tells you that the man has already become king. This is Ay, Tutankhamun’s successor.\n\nThe same pair of signs turns up on the underside of a small beetle carved during the reign of Hatshepsut, more than a century earlier. Squeezed onto a seal or spread high across a wall, the title made the same sweeping claim about the ruler of the two lands.',
    source:'How a pharaoh’s five royal names and titles worked',
    url:'https://en.wikipedia.org/wiki/Ancient_Egyptian_royal_titulary',
    related:[
      ['Find the same title on a scarab from Hatshepsut’s reign','https://www.metmuseum.org/art/collection/search/559857'],
      ['Compare a surviving fragment of the royal title from Amarna','https://www.metmuseum.org/art/collection/search/549865']
    ]
  },
  {
    secondary:true, title:'A beetle over the heart', label:'North wall · Beneath the crossed hands', kind:'Funerary belief',
    at:[1.224,2.355,-2.04], focus:[1.22,2.49,-2.04], view:[1.62,1.6,-0.52], zoom:2.02,
    translation:'A heart scarab could ask the heart to keep silent at judgment.',
    story:'Of all the witnesses who might speak against you after death, Egyptians feared one who knew everything you had done. It was your own heart.\n\nEgyptians believed the heart was where a person’s thoughts and intentions lived. The embalmers who prepared a body for burial generally left it in place. You needed your heart to remain yourself in the next world. You also had to reckon with what it might remember.\n\nThe dark beetle just below the king’s fists recalls a particular kind of amulet worn on the chest. A spell often carved on a heart scarab asks the heart to stay quiet when the dead person comes before the gods for judgment.\n\nTurn a real heart scarab over in your mind. The part you would see as a mourner is a beetle’s back. The underside, where the carved words could rest against the body, was the part that mattered most to the wearer. The heart scarab of a man named Khay lets you inspect that hidden surface.\n\nThe words could matter more than the shape. An earlier queen, Manhata, received the same protection on a pendant shaped like a heart instead of a beetle.\n\nThe artist has given us a good view of the beetle on Tutankhamun’s chest. Whether this one carried the spell is a question the painting leaves open.',
    source:'The Met on the heart spell and Manhata’s pendant',
    url:'https://www.metmuseum.org/art/collection/search/547646',
    related:[
      ['Examine the carved underside of Khay’s heart scarab','https://www.metmuseum.org/art/collection/search/550601'],
      ['Find the painted beetle between the king’s hands','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg']
    ]
  },
  {
    title:'A welcome from Nut', label:'North wall · The open palms', kind:'Translation',
    at:[-0.35,3.45,-2.04], focus:[0,2.55,-2.04], view:[0.26,1.843,2.334],
    translation:'“Nut, lady of the sky, ruler of the gods, greets the one she bore.”',
    story:'At the right end of this wall, Tutankhamun stands bound in the white wrappings of a mummy. Follow him a few steps to the left. Here he can walk again. He holds a staff in one hand and the looped sign for life in the other.\n\nA woman in white welcomes him. The writing above her calls her Nut, goddess of the sky. It calls the young man her son. The little ripples above her palms stand for water. She offers the king a ritual washing as he enters the world of the gods.\n\nNotice how much the painter has put into that small space between their hands. There is no stream running to the floor and no basin to catch it. A few strokes of a brush supply all the water a goddess needs. A scribe could have used the same rippling lines to write the word for water.\n\nEgyptians believed Nut made a fresh start possible every morning. She swallowed the sun at dusk, carried it through the night and gave birth to it at dawn. Now the king, too, could begin again.\n\nIn the tomb of Ramesses VI, farther along the valley, the artists found room on the ceiling for an astonishing picture of Nut. Her body stretches overhead to accommodate the sun’s travels. Here you can meet the entire sky at eye level, in the form of a woman holding out her hands to welcome one young man.',
    source:'Nut and the king on the north wall',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg',
    related:[
      ['Read the four columns of Nut’s greeting in Steindorff’s study','https://archive.org/details/ASAE-38-1938/page/n351/mode/1up'],
      ['Meet the sky goddess who gave birth to the morning sun','https://thebanmappingproject.com/glossary/nut'],
      ['See Nut stretched across the ceiling in the tomb of Ramesses VI','https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi#chamber--5404'],
      ['Follow the sun through the hours of darkness','https://thebanmappingproject.com/articles/funerary-compositions']
    ]
  },
  {
    secondary:true, title:'A staff for the road', label:'North wall · The tall walking stick', kind:'Burial equipment',
    at:[-0.153,2.17,-2.04], focus:[-0.016,2.33,-2.04], view:[0.28,1.987,2.4904], zoom:1.83,
    translation:'Two gold-covered sticks stood ready beside the doors of a shrine.',
    story:'Tutankhamun has barely begun his walk among the gods and already he has a stick in his hand. The artist made it so thin that you can follow its straight line almost from the king’s chin to the ground.\n\nInside the actual burial chamber, the people who packed the king’s belongings left him a choice. Two straight sticks stood together just inside the largest shrine. Each was nearly a metre and sixty centimetres long.\n\nFrom across the room you might have taken them for twins. The excavators measured a difference of only two millimetres in length. One stick, though, was thick at the top and tapered to nine millimetres, scarcely thicker than a pencil, at its foot. The other stayed nearly as thick at the bottom as it was at the top.\n\nBoth were covered from end to end in gold. Someone had torn strips from a piece of coarse linen and bound the pair together in three places.\n\nThese stood on the south side of the doors. Close by were five bows, a crook and a staff with a glass top. On the opposite side, two plain palm ribs shared the company of a gilded mace. It took the excavation team a whole inventory to describe what stood at that one doorway.\n\nWe cannot match the painted line to any one of those objects. We can say how carefully someone had paired and packed even the things a king might take for a walk.',
    source:'The excavation record of the two gold-covered sticks',
    url:'https://www.griffith.ox.ac.uk/gri/carter/231-c231.html',
    related:[
      ['See what stood on either side of the inner doors','https://www.griffith.ox.ac.uk/gri/carter/212-c212-1.html'],
      ['Follow the staff down the north wall photograph','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg']
    ]
  },
  {
    title:'The embrace of Osiris', label:'North wall · The white crown', kind:'Scene',
    at:[-2.48,2.45,-2.04], focus:[-2.18,2.54,-2.04], view:[-2.26,1.6,0.8],
    translation:'Osiris, ruler of the dead, welcomes Tutankhamun.',
    story:'There was a king in Egypt’s stories whose family had every reason to think they had lost him forever. His brother Seth killed him and cut his body apart. His wife Isis gathered the pieces together, and with the help of their son Horus, Osiris lived again. His new kingdom was the world of the dead.\n\nThat story gave Tutankhamun’s mourners grounds for hope. At the far right of this wall, they dressed their dead king in the tall white crown and wrappings of Osiris. Here on the left you can see what they hoped would happen next.\n\nThe man in the striped headdress has recovered the use of his arms. He reaches out to embrace the very god whose crown he wore at his funeral.\n\nTake a moment to untangle their hands. One of the king’s arms passes behind Osiris. The other crosses in front of his white garment. Green hands reach back towards the chest and shoulder of the young man. Even if the names above their heads had disappeared, you could tell from the colours who is holding whom.\n\nFor the people preparing this burial there were two futures to reckon with. Someone had to succeed Tutankhamun in Egypt, as Horus succeeded his father. And somewhere the dead king needed a place of his own. At opposite ends of this wall you can see the new ruler doing his duty and the old one finding a welcome.',
    source:'Compare the matching crowns in the north wall painting',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg',
    related:[
      ['Read the Osiris story that shaped Egyptian burials','https://www.spurlock.illinois.edu/exhibits/online/mummification/rituals.html'],
      ['Recognize Osiris by his feathered crown','https://thebanmappingproject.com/glossary/osiris']
    ]
  },
  {
    secondary:true, title:'The face beneath the stripes', label:'North wall · The striped headdress', kind:'Royal dress',
    at:[-1.87,2.948,-2.04], focus:[-1.901,2.882,-2.04], view:[-2.26,1.6,-0.26], zoom:1.96,
    translation:'The striped cloth is called a nemes and identifies the wearer as a king.',
    story:'A piece of cloth gives Tutankhamun the same unmistakable outline here and on his famous gold mask. It spreads out behind his ears and falls forward in two broad striped panels over his shoulders.\n\nEgyptians called this royal headdress a nemes. The goldsmith who made the burial mask gave hard metal the same folds the painter drew here.\n\nThe face between those folds was surprisingly small. When the excavation team measured the mask they found that it was fifty-four centimetres tall. From the line across the forehead to the tip of the chin the face itself measured just fifteen.\n\nTo make the eyes, the artists set several kinds of stone into the gold. White calcite surrounds a pupil of obsidian, a dark volcanic glass. Deep blue lapis lazuli picks out the brows. At the corners of the eyes someone even added a touch of red.\n\nThe mask preserves a detail that almost disappears in a frontal view. Its ears had been pierced. The excavators noticed that someone later covered the holes with thin gold foil. A side photograph lets you inspect the ears for yourself.\n\nThe holes are good evidence of a change of plan. What prompted it, and whose decision it was to smooth two patches of foil over the gold, the measurements cannot tell us.',
    source:'The excavation team’s inspection of the gold mask',
    url:'https://www.griffith.ox.ac.uk/gri/carter/256a-c256a-1.html',
    related:[
      ['See the headdress and ear in Burton’s side view','https://www.griffith.ox.ac.uk/gri/carter/256a-p0749.html'],
      ['Recognize a later king by his nemes even after his name was lost','https://www.metmuseum.org/art/collection/search/329872'],
      ['Inspect the painted profile beside Osiris','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg']
    ]
  },
  {
    title:'His own companion', label:'North wall · Behind the king', kind:'Symbol',
    at:[-1.29,3.39,-2.04], focus:[-1.43,2.85,-2.04], view:[-1.95,1.6,0.94],
    translation:'The two upraised arms read ka, the life force of a person.',
    story:'Even as Tutankhamun embraces the god Osiris, another young man reaches out to touch him from behind. He has the king’s profile. The clue to his identity sits on his wig. Beneath a tiny falcon, a pair of arms rises around the image of a bull.\n\nThose raised arms write the word ka. Egyptians believed that each person came into the world with a life force that survived the body. Faced with the problem of painting something nobody could see, the artist gave Tutankhamun’s ka a face and let it walk alongside him.\n\nLet your eye travel down from the emblem to the two men’s hands. One of the companion’s arms reaches forward. In the hand that hangs by his side he carries a looped cross, the ankh, the sign for life. The artist has shown us a life force carrying the word for life.\n\nThis belief gave the living a way to keep caring for someone they had lost. Food and drink offered at a tomb could nourish that person’s ka long after the funeral.\n\nMore than a thousand years before this wall was painted, a stone carver worked the same two signs into a dish. Two arms form three sides of the bowl. Between them is a loop. Someone pouring water from that dish could hold both signs in their own hands and put the wish for life into practice.',
    source:'The king and his ka in the north wall painting',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg',
    related:[
      ['See a stone dish carved in the shape of the ka and life signs','https://www.metmuseum.org/art/collection/search/543866'],
      ['Learn how the ka received offerings at a tomb','https://thebanmappingproject.com/glossary/ka']
    ]
  },
  {
    secondary:true, title:'Drawing a king to scale', label:'North wall · The king’s proportions', kind:'Painting technique',
    at:[-1.255,2.01,-2.04], focus:[-1.33,2.291,-2.04], view:[-1.74,1.6,1.63], zoom:1.48,
    translation:'The north wall follows a twenty-square system. The south comes closer to eighteen.',
    story:'Before a painter could draw a nose or a fingernail, someone had to decide where a man’s knees and shoulders belonged. Egyptian artists solved that problem by dividing a figure into squares.\n\nStudy the long torso of the young man following the king. Researchers comparing the figures around this room found that three walls use proportions associated with the royal court at Amarna. The south wall follows a different convention.\n\nThe difference comes down to a count. The proportions here fit a figure laid out on a grid twenty squares tall. Across the room, the figures on the south wall come closer to the older count of eighteen. These are measures of the bodies. You need to leave extra room above a head for a crown.\n\nA surviving sketch of an official named Senenmut shows how useful a grid could be. Each curve of his face crosses a line at a point another artist could copy, even at a much larger scale.\n\nSomeone had drawn that careful portrait on a chip of limestone. Archaeologists found it in debris below Senenmut’s offering chapel, on the other side of the hills. The stone preserves the working lines that finished paintings usually hide.\n\nTwo ways of drawing the human body could coexist even in this little room. The proportions give us a clue to how the painters learnt their craft. They cannot tell us how many painters came down the stairs.',
    source:'The chamber survey comparing the two systems of proportion',
    url:'https://thebanmappingproject.com/tombs/kv-62-tutankhamen#chamber--6040',
    related:[
      ['See the grid still visible on an artist’s sketch of Senenmut','https://www.metmuseum.org/art/collection/search/547684'],
      ['Compare the figures in the south wall reconstruction','https://commons.wikimedia.org/wiki/File:Replikat_der_Südwand_der_Grabkammer_Tutanchamuns_(KV62)_(repairandskew)_(cropped).jpg']
    ]
  },
  {
    title:'A face left uncovered', label:'North wall · Beside Osiris', kind:'Excavation find',
    at:[-2.98,1.56,-2.04], focus:[-2.82,1.69,-2.04], view:[-2.51,1.6,-0.73],
    translation:'A wooden guardian stood here, facing south toward the king.',
    story:'At the feet of Osiris, a small recess interrupts the yellow paint. The people who buried Tutankhamun took pains to hide what lay inside. Two slivers of limestone closed the hole, and the painters carried the colour straight across the join.\n\nWhen the excavation team opened it, they found a wooden figure standing on a clay brick. Its maker had painted the hands and face lemon yellow and picked out the eyes in black. Fine linen covered the little body but left the face free.\n\nHere the excavation team could do something rare. They could compare a finished job with the written instructions for doing it.\n\nThe Book of the Dead, a collection of spells to help people after death, calls for a guardian exactly seven finger widths tall, facing south from the north wall. The little man faced the right way. He measured just over thirteen centimetres, almost exactly seven ancient Egyptian finger widths.\n\nA measuring stick could settle the question of size. It could tell the team nothing about the next instruction. Before someone fixed the figure to the brick, a priest was supposed to open its mouth. That was the very ceremony a king performs on his predecessor at the other end of this wall.\n\nThe painting gives us a glimpse of what that might have involved. Now imagine doing it for a face so small you could cover it with the end of your thumb, knowing that nobody outside this room would ever see the result.',
    source:'Carter’s measurements beside the instructions in the spell',
    url:'https://www.griffith.ox.ac.uk/gri/carter/259-c259.html',
    related:[
      ['See Harry Burton’s photograph of the figure inside the wall','https://www.griffith.ox.ac.uk/gri/carter/259-p0884b.html'],
      ['Explore the four guardians placed around an Egyptian coffin','https://thebanmappingproject.com/articles/funerary-equipment'],
      ['See the tools used to bring a statue to life','https://www.metmuseum.org/art/collection/search/543920']
    ]
  },
  {
    title:'The first hour of night', label:'West wall · The solar boat', kind:'Symbol',
    at:[-3.17,3.21,1.0764], focus:[-3.17,2.37,0.1242], view:[1.9,2.32,2.8521],
    translation:'Kheper, the beetle sign, means “to become.” Here it shows the sun taking a new form.',
    story:'Each evening the sun disappeared behind the western hills, on the same side of the Nile where Egyptians had buried their king. Both the sun and Tutankhamun now faced a journey through the dark.\n\nOn this west wall the painters borrowed a scene from a book called the Amduat, “What is in the underworld.” It follows the sun god by boat through twelve hours of night. The twelve baboons in their tidy rows all belong to the opening hour of the voyage.\n\nIt is tempting to count one animal for each hour. Try reading the picture from the top instead. On one side, five figures form a little procession. On the other a long boat with curling ends sits above the first two baboons. Its passengers have barely set out.\n\nBetween the two kneeling figures in the boat sits a black beetle. This is Khepri, the form the sun takes when it rises. The first scene already shows the ending the king’s family wanted for him, a safe return to life at dawn.\n\nThere is a lovely detail in a much later carving at the Metropolitan Museum of Art. Two baboons hold out gifts to the beetle. In its front legs it carries a disk containing a star, the written sign for the underworld itself. The creature that could bring back daylight could carry the whole world of darkness between its feet.',
    source:'The solar boat and its twelve baboons on the west wall',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_76.jpg',
    related:[
      ['See two baboons bringing gifts to the beetle god at the Met','https://www.metmuseum.org/art/collection/search/549700'],
      ['Explore the Egyptian books that mapped a night underground','https://thebanmappingproject.com/articles/funerary-compositions']
    ]
  },
  {
    secondary:true, title:'Why baboons greet the sun', label:'West wall · The first baboon', kind:'Sacred animals',
    at:[-3.17,2.56,1.7491], focus:[-3.17,2.54,1.6249], view:[-1.335,1.6,1.58], zoom:2.25,
    translation:'Baboons were celebrated for greeting the rising sun.',
    story:'This baboon is sitting quietly with his paws on his knees. What made his relatives famous in Egypt was the noise they could make.\n\nEgyptians interpreted the cries and movements of baboons at daybreak as a welcome to the sun. In temple art the animals could even stand up with their arms raised, offering praise in much the same way as people.\n\nIn this scene the animals are waiting at the beginning of the sun god’s voyage through the night. Follow their long red muzzles across the wall. Every one of them faces the same way. Their tails curve up behind their backs, so that even where a face has lost some of its paint you can still tell which way the animal is sitting.\n\nThe habit of associating baboons with daybreak lasted for centuries. Some Egyptians had statues made of themselves holding stone tablets inscribed with hymns to the sun. A much later sculpture at the Metropolitan Museum of Art gives that job to a baboon.\n\nThe name on the tablet belongs to a man named Iretherukhef. Perhaps he hoped that every morning, as the sun appeared above the horizon, an animal with a much stronger voice than his own would be there to sing its praises for him.',
    source:'The Met on Iretherukhef and the baboons of sunrise',
    url:'https://www.metmuseum.org/art/collection/search/329958',
    related:[
      ['See a pair of baboons offer gifts to the rising sun','https://www.metmuseum.org/art/collection/search/549700'],
      ['Meet Ra, the god who sailed through the night','https://thebanmappingproject.com/glossary/ra']
    ]
  },
  {
    secondary:true, title:'Red ink, black ink', label:'West wall · The paired birds', kind:'Scribal practice',
    at:[-3.17,2.002,1.2741], focus:[-3.17,2.024,1.3196], view:[-2.046,1.6,1.298], zoom:1.731,
    translation:'The bird and the three long signs beneath it appear in both black and red.',
    story:'A bird with a long neck stands above three narrow loops. A little to its right, a fainter red bird perches above another set. At first glance one column looks like a shadow of the other.\n\nAn Egyptian pupil would have known those two colours well. On a surviving school exercise a student copied a formal letter in black. The teacher went back through it, marking mistakes in red.\n\nThe pupil’s work survives on a board coated with a smooth white ground. When a lesson was over, a fresh coat of whitewash made the board ready for another pupil. If you inspect the photograph of the exercise, you can still see faint marks from an earlier piece of writing towards the left.\n\nDoes that make the red bird here a correction? Trace the line dividing the baboon’s square from the one next to it. Inside the next square there is another pair of groups in different colours. The same arrangement recurs across the wall, with a conspicuous gap beside one animal in the bottom row. There a little hollow for a guardian figure has taken the place of the writing.\n\nThat regular spacing gives us a reason to hesitate before calling one of the birds a mistake. The two groups give versions of the same name, Pꜣṯṯ, an old word for a baboon. In a room full of baboons, one of them was called “The Baboon.”',
    source:'Compare the red and black writing on the west wall',
    url:'https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_76.jpg',
    related:[
      ['Compare the names and spellings in Steindorff’s study','https://archive.org/details/ASAE-38-1938/page/n352/mode/1up'],
      ['Read about a teacher’s corrections on a student’s writing board','https://www.metmuseum.org/art/collection/search/544319'],
      ['See an apprentice practising the spacing of hieroglyphs','https://www.metmuseum.org/art/collection/search/545112'],
      ['Find the missing inscription in the excavators’ notes','https://www.griffith.ox.ac.uk/gri/carter/257-c257-2.html']
    ]
  },
  {
    title:'The jackal in the wall', label:'West wall · Bottom row', kind:'Excavation find',
    at:[-3.17,1.53,0.1656], focus:[-3.17,1.59,0.4243], view:[-1.99,1.6,0.65],
    translation:'A clay figure of Anubis guarded the head of the king’s stone coffin.',
    story:'The little opening in the bottom row of baboons held a jackal with a surprisingly troublesome tail. The animal was a figure of Anubis, the god who watched over cemeteries and the people who prepared bodies for burial.\n\nThe maker modelled five toes on each front paw and four on each hind paw, touched the eyebrows with yellow paint, then wrapped the whole animal in linen. The excavation team found it perched on a stack of clay. They thought the extra height kept its long tail clear of the floor.\n\nAnubis measured thirteen centimetres from his front paws to the root of his tail. He took up so much of the top brick that the excavators wondered whether there had been room to write anything on it. They found no trace of the protective spell that usually went there.\n\nAn Egyptian spell specifies where a guardian like this should sit. It calls for an east wall and a jackal facing west. Here he was in the west wall facing north. Even a royal burial could depart from the written instructions.\n\nThe team knew of another burial where a jackal faced north. In the tomb of Thutmose IV someone had hidden one in a square pillar beside the coffin. A surviving spell gives us one set of ideal arrangements. The builders working underground had to find a place for a real animal made of clay, right down to the tip of its tail.',
    source:'The excavation record of the clay jackal and its pedestal',
    url:'https://www.griffith.ox.ac.uk/gri/carter/258-c258-1.html',
    related:[
      ['Compare the instructions for placing Anubis in the wall','https://www.griffith.ox.ac.uk/gri/carter/258-c258-2.html'],
      ['See the linen around the jackal in Harry Burton’s photograph','https://www.griffith.ox.ac.uk/gri/carter/258-p0884.html']
    ]
  },
  {
    title:'The breath of life', label:'South wall · Modern facsimile', kind:'Translation',
    at:[-2.16,3.38,2.04], focus:[-2.06,2.53,2.04], view:[-2.09,1.6,-1.32],
    translation:'Ankh means “life.” Hathor offers the king the breath of life.',
    story:'An Egyptian artist could write a word and have a god hand it to someone. In this modern copy of the south wall, the word appears three times. It looks like a cross with a loop at the top.\n\nOn the left, the jackal god Anubis rests a hand on Tutankhamun’s shoulder. An ankh hangs from his other hand. Across from him, the goddess Hathor carries another at her side.\n\nFor the third one, follow the king’s gaze. Hathor has turned the sign on its side and brought the loop up to the king’s nose. Egyptians could think of Hathor as a divine mother to their pharaoh. By holding the word for life to her son’s nostrils she gives him his first breath in the next world.\n\nTry following the short bar across the middle of each cross. The first two lie level. The third tilts up at an angle. With that small turn of the wrist the artist has shown you something as difficult to paint as a breath of air.\n\nA much older stone carving from the temple of a king named Amenemhat takes the idea even further. The god Horus holds out the sign for life to a falcon perched on top of the king’s written name. Even in a scene where the king himself is absent, an artist could arrange for his name to go on receiving life.',
    source:'The complete modern reconstruction of the south wall',
    url:'https://commons.wikimedia.org/wiki/File:Replikat_der_Südwand_der_Grabkammer_Tutanchamuns_(KV62)_(repairandskew)_(cropped).jpg',
    related:[
      ['Compare a falcon god offering the same sign to an earlier king','https://www.metmuseum.org/art/collection/search/544141'],
      ['Learn why Hathor was a mother to pharaohs','https://thebanmappingproject.com/glossary/hathor'],
      ['Compare the original painting photographed during excavation','https://www.griffith.ox.ac.uk/gri/carter/260-p0879b.html']
    ]
  },
  {
    secondary:true, title:'A house for a falcon', label:'South wall · Above Hathor’s head', kind:'Divine name',
    at:[-2.713,3.317,2.04], focus:[-2.736,3.1,2.04], view:[-2.67,1.6,-0.077], zoom:2.15,
    translation:'Hathor means “House of Horus.”',
    story:'One way to recognize an Egyptian goddess is to read what she wears on her head. The woman on the right of this reconstructed painting balances a falcon on a small red structure.\n\nA little to the left, a scribe has drawn another falcon inside a rectangular frame. The bird represents the god Horus. The frame is the sign for a house. Together they give us Hathor, the House of Horus.\n\nYou can see the difference between a picture and a written sign in the short distance between these two birds. The one on the headdress has a long tail and a light breast. The one in the little house has to tuck into a space scarcely taller than the king’s eye.\n\nThat name helps explain the closeness of the two faces. To Egyptians the pharaoh could be Horus on earth. Facing him here is a goddess who could shelter him as a mother shelters a child.\n\nIn another story Hathor could be the wife of Horus. Elsewhere an artist might give her the ears of a cow, or show her as a great cow beneath the sky. Her name helps us recognize her across all those changes. Here she stands close enough to hold the sign for life to the king’s nose.',
    source:'Hathor’s name and her connection to the pharaoh',
    url:'https://thebanmappingproject.com/glossary/hathor',
    related:[
      ['Meet Horus and learn why kings bore his name','https://thebanmappingproject.com/glossary/horus'],
      ['See another artist give a falcon the sign for life','https://www.metmuseum.org/art/collection/search/544141'],
      ['Read the two falcons in the reconstructed scene','https://commons.wikimedia.org/wiki/File:Replikat_der_Südwand_der_Grabkammer_Tutanchamuns_(KV62)_(repairandskew)_(cropped).jpg']
    ]
  },
  {
    secondary:true, title:'A pair of gold sandals', label:'South wall · The king’s feet', kind:'Burial dress',
    at:[-1.986,1.25,2.04], focus:[-1.951,1.412,2.04], view:[-2.322,1.6,0.031], zoom:1.49,
    translation:'The sandals on the king’s body were made of gold sheet.',
    story:'In this painted copy the king steps forward in white sandals. The pair that went into his coffin would have made even a few steps on the stony valley floor impossible.\n\nA metalsmith had copied the shape of everyday footwear in thin sheets of gold. The people preparing Tutankhamun for burial slipped them onto his feet before they finished wrapping him. Each toe had its own little gold covering too.\n\nThe team removed the sandals in 1925 as they unwrapped the king. Harry Burton photographed them with the small fitted cases that had covered his fingers and toes. His photograph records a stage of the excavation that could never be repeated. Today a CT scanner can record a series of X-ray views through the cloth. Museum specialists can examine the body layer by layer on a screen while leaving the wrappings in place.\n\nNow compare the gold pair with a pair from a different burial at Thebes. The second pair is made of woven papyrus. You can still recognize the outline of the sole and the arrangement of the straps in the goldsmith’s work.\n\nThe people packing this tomb had also supplied Tutankhamun with sandals made from plants. They had made provision for two quite different needs. He had shoes of a kind he could have worn on a walk, and a special pair that stayed close against his skin for more than three thousand years.',
    source:'Burton’s photograph of the gold sandals and toe coverings',
    url:'https://www.metmuseum.org/art/collection/search/893195',
    related:[
      ['Compare a pair made from papyrus reeds in Thebes','https://www.metmuseum.org/art/collection/search/548840'],
      ['See the original south wall in an excavation photograph','https://www.griffith.ox.ac.uk/gri/carter/260-p0879b.html'],
      ['See how the Brooklyn Museum studied a wrapped body with CT scans','https://www.brooklynmuseum.org/exhibitions/mummy_chamber']
    ]
  },
  {
    title:'The missing goddess', label:'South wall · Edge of the opening', kind:'Lost painting',
    image:'kv62-isis', caption:'Reconstruction with Isis on the missing partition',
    at:[-0.47,2.23,2.04], focus:[-0.44,2.39,2.04], view:[-1.99,1.6,0.34],
    translation:'Isis and three seated gods once occupied the space now open to visitors.',
    story:'When Tutankhamun’s burial was complete, a wall closed the way back into this chamber. On its inner face the painters added the goddess Isis and three seated gods to the scene beside Anubis. The picture here reconstructs that painted wall. Isis is the woman just behind the jackal god.\n\nBy December 1923 the excavation team faced a problem. Four wooden shrines surrounded the king’s stone coffin. Their panels were so large that the team needed to take down the wall to get them out.\n\nThe first break in the partition, made the previous February, had revealed just how close the gold-covered wood stood to the other side. A heavy stone pushed too far could land against it. The team had to protect the shrine from the wall and save as much of the wall as possible.\n\nOn 1 December Howard Carter recorded that the team had put up a wooden screen to shield the shrine. A tray of soft bran stood ready to receive pieces of painted plaster. As the top came away, the builders’ method appeared. Between its two plastered faces the upper wall had been largely hollow.\n\nThe following day Carter recorded a small success. Enough of the painting on one doorpost had survived removal for the team to reconstruct the scene. Every time you walk through this opening you pass through the space where a goddess once stood.',
    source:'Carter’s account of dismantling the wall in December 1923',
    url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/journal.html#entry-of-1-12-1923',
    related:[
      ['Trace the lost figures in the Theban Mapping Project’s chamber survey','https://thebanmappingproject.com/tombs/kv-62-tutankhamen#chamber--6040'],
      ['View the entire reconstructed painting at full size','https://commons.wikimedia.org/wiki/File:Replikat_der_Südwand_der_Grabkammer_Tutanchamuns_(KV62)_(repairandskew)_(cropped).jpg'],
      ['Read Arthur Mace’s account of breaking through the partition','https://www.griffith.ox.ac.uk/discoveringTut/alt-accounts/4maceope.html']
    ]
  },
  {
    secondary:true, title:'A backbone of gold', label:'South wall · Beside Hathor’s skirt', kind:'Hidden amulet',
    at:[-3.009,1.75,2.04], focus:[-2.788,1.918,2.04], view:[-2.377,1.6,0.146], zoom:1.36,
    translation:'The djed pillar stood for stability and could represent the backbone of Osiris.',
    story:'Behind this corner of the south wall the excavators found a backbone shorter than a hand. The painted copy here covers the spot. Open the excavation photograph to see what the team uncovered.\n\nA little wooden pillar with several bars across its top stood upright on a clay brick. Its maker had inlaid it with blue glazed pieces and covered it with gold so thin that much of the foil had fallen away.\n\nEgyptians called this shape a djed. It meant lasting stability. As the backbone of Osiris, the god who had survived death, it could help a dead king stand upright again.\n\nThe people who furnished this tomb had instructions for making such a guardian. A passage in the Book of the Dead calls for a pillar of glazed material with bars of fine gold. It is to be wrapped in royal linen and anointed with oil before it goes into the wall.\n\nThe excavators could check that description against the object in their hands. They found wood under the gold, and no surviving trace of oil or linen. The instructions even specified a different wall. Yet the person who chose the place and materials had taken care to set a pillar barely nine centimetres tall on its own inscribed pedestal.',
    source:'The record of the wooden pillar and its gold foil',
    url:'https://www.griffith.ox.ac.uk/gri/carter/260-c260.html',
    related:[
      ['See the pillar leaning inside the newly opened recess','https://www.griffith.ox.ac.uk/gri/carter/260-p0884c.html'],
      ['Compare a djed worn as a protective amulet','https://www.metmuseum.org/art/collection/search/552795']
    ]
  },
  {
    title:'A crack across the lid', label:'Sarcophagus · Granite lid', kind:'Excavation record',
    at:[0.035,1.606,0.125], focus:[0.055,1.606,0.12], view:[0.23,2.5,3.0476],
    translation:'The granite lid had cracked in two before the excavators raised it.',
    story:'When the last wooden shrine came apart in February 1924, the excavators could finally see all of Tutankhamun’s sarcophagus, the stone chest protecting his coffins. A crack ran across the granite lid. The team had to lift both pieces together without dropping either one onto the coffin below.\n\nOn 12 February, four workmen and the engineer Arthur Callender took their places at the two hoists. Harry Burton set up his movie camera on the steps. The chains tightened. The men raised the lid a little, stopped to balance it, then lifted again.\n\nAll they could see at first was cloth. Two fine linen sheets covered the outer coffin almost completely. Small chips of granite from the fracture had fallen onto the very fabric the team was about to roll back.\n\nThe visitors stood on planks in the next room so they could look down over the workers’ heads. For a few minutes they had to wait while Burton took photographs. Then Howard Carter and Arthur Mace began to roll the first sheet down from the head towards the feet.\n\nThe second sheet had been folded back over the face. As the two men worked it loose, they heard the spectators gasp. A head covered in gold was coming into view, a cobra and a vulture rising from its forehead.\n\nMace admitted to a small frustration in his diary. The two men at the coffin had been so busy handling the cloth that the people on the planks got the first good look.',
    source:'Arthur Mace’s eyewitness account of raising the lid',
    url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/mace.html#entry-of-12-2-1924',
    related:[
      ['Inspect the crack in Burton’s photograph from above','https://www.griffith.ox.ac.uk/gri/carter/240-p0647.html'],
      ['Read Carter’s first impressions of the granite lid','https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/journal.html#entry-of-3-2-1924'],
      ['See the team lifting the linen over the coffin','https://www.griffith.ox.ac.uk/gri/carter/240-p0649a.html']
    ]
  },
  {
    secondary:true, title:'The knot of Isis', label:'Sarcophagus · Along the lower edge', kind:'Protective symbol',
    at:[-0.025,0.21,0.691], focus:[-0.232,0.298,0.703], view:[-0.13,1.6,1.86], zoom:1.62,
    translation:'The loop with two hanging ends is the tyet, the knot of Isis.',
    story:'Near the floor a narrow band runs around the stone chest. Between the little pillars are shapes that almost look like the familiar cross for life. Follow the two ends of each cross. Here they bend down like loose pieces of cloth.\n\nThis is the knot of the goddess Isis. A burial spell describes a small version made of red jasper and placed at a dead person’s throat to secure her protection.\n\nIn the Metropolitan Museum of Art there is a much later example small enough to go between the layers of a mummy’s bandages. Its maker used glass, and the loosely hanging ends have hardly been separated from the body of the knot. If you saw it loose among other pieces of glass you might have trouble recognizing the shape.\n\nThe burial spell gives a clue to why someone might have accepted such a rough piece of work. Once the wrappings went on, nobody would be inspecting the finish. What mattered was having the knot in the right place, close to the person it protected.\n\nOn the sides of Tutankhamun’s stone coffin the knots alternate with the djed, a pillar associated with Osiris. Isis was the goddess who gathered the scattered pieces of her husband Osiris and made him whole. Here a sign for each of them keeps company all the way around the coffin.',
    source:'The knot of Isis and the spell that prescribed red jasper',
    url:'https://www.metmuseum.org/art/collection/search/570311',
    related:[
      ['Inspect the band at the foot of the original sarcophagus','https://www.griffith.ox.ac.uk/gri/carter/240-p0646f.html'],
      ['Identify the pillars alternating with the knots','https://www.metmuseum.org/art/collection/search/552795'],
      ['Meet the goddess who pieced Osiris together','https://www.spurlock.illinois.edu/exhibits/online/mummification/rituals.html']
    ]
  },
  {
    title:'An embrace in stone', label:'Sarcophagus · Corner guardians', kind:'Carved protection',
    at:[1.24,1.04,0.525], focus:[1.215,0.91,0.52], view:[2.5,2.05,2.5588],
    translation:'Isis, Nephthys, Neith and Selket protect the king from all four sides.',
    story:'The sculptor who carved this goddess put her right on the corner of the stone chest that held Tutankhamun’s coffins. From here you can see how one wing stretches along the side while the other folds around the end. Four figures, each placed on a corner, could shelter the king’s whole body.\n\nThe sculptors gave two sisters the place at his head. In Egyptian stories, Isis and Nephthys had mourned the dead god Osiris and helped restore him to life. Here the sisters could give Tutankhamun the same care while two other goddesses, Neith and Selket, kept watch at his feet.\n\nAs the last of the wooden shrines around the stone box came apart in February 1924, the excavator Arthur Mace noticed something odd. The wood carried images of the same four goddesses. On the shrine the two pairs had changed ends.\n\nFor Mace, this was a clue to a problem the builders had faced. He thought the shrine doors were meant to open at the king’s head. Set up the shrines that way in this cramped chamber and it would be difficult to reach the doors. In his view, someone had made a deliberate decision to turn them round.\n\nIn this model the carving is simplified. Harry Burton’s photograph lets you follow the rows of individual feathers right around the corner, from one face of the stone to the next.',
    source:'Burton’s photograph of the original corner carvings',
    url:'https://www.griffith.ox.ac.uk/gri/carter/240-p0646f.html',
    related:[
      ['Study the sculptor’s individual feathers in close detail','https://www.griffith.ox.ac.uk/gri/carter/240-p0646a.html'],
      ['Read Arthur Mace’s notes on which goddess stood where','https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/mace.html#entry-of-2-2-1924']
    ]
  },
  {
    secondary:true, title:'A second owner?', label:'Sarcophagus · The recut stone', kind:'Archaeological interpretation',
    at:[-0.671,0.714,-0.7], focus:[-0.545,0.81,-0.689], view:[-1.18,1.6,-1.786], zoom:1.48,
    translation:'The stone chest appears to have been altered for Tutankhamun.',
    story:'Carving a name into stone sounds like a good way to keep it forever. In this burial it may have helped one king take another person’s place.\n\nOn 3 February 1924 Howard Carter saw the whole box at last. In his journal he drew a sharp distinction between the workmanship of the yellow stone chest, which he admired, and the cracked granite lid. He suspected the lid was a last-minute substitute.\n\nMany years later another scholar found signs of a change of plan in the very part of the work that had impressed Carter most.\n\nWhen Egyptologist Marianne Eaton-Krauss studied the stone chest, she found evidence that the raised figures and inscriptions had been carved again for Tutankhamun. The identity of the first intended owner remains unknown.\n\nThink of the difficulty of changing a figure in raised relief. To leave a wing standing proud of the stone, the first sculptor has already cut away the surface around it. A second sculptor has only the remaining thickness to work with. A change to even one outline can affect the level of the stone beside it.\n\nThe wings here show you where to start exploring the original. In the archive photograph, rows of feathers meet columns of writing on a single surface. Our model simplifies that carving. It cannot show the subtle marks on which the argument depends.',
    source:'The Theban Mapping Project’s account of the recarving',
    url:'https://thebanmappingproject.com/tombs/kv-62-tutankhamen#chamber--6040',
    related:[
      ['Study a close photograph of the original relief and lettering','https://www.griffith.ox.ac.uk/gri/carter/240-p0646h.html'],
      ['Read Carter’s first assessment of the stonework','https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/journal.html#entry-of-3-2-1924']
    ]
  },
  {
    title:'The spots that stayed', label:'East wall · Painted plaster', kind:'Conservation',
    at:[3.17,2.8766,0.2898], focus:[3.17,2.8095,0.2484], view:[2.19,1.6,-0.16],
    translation:'Tests found the microbes were dead. Removing the marks would damage the paint.',
    story:'Between the men pulling the funeral sledge and the shrine behind them, brown flecks cover the yellow plaster. When large numbers of visitors began bringing moisture into the tomb with every breath, Egyptian officials had a worrying question. Could that damp air be helping the spots spread?\n\nThey needed to know what counted as change. A mark that looked startlingly dark against newly cleaned yellow could be exactly the same size it had been when the wall was covered with dust.\n\nThe conservation team had a record stretching back nearly a century. Harry Burton had photographed the walls during the excavation in the 1920s. When the team compared the old photographs with new ones, the spots were the same size. Chemical tests and DNA analysis confirmed that the tiny organisms that made them had died.\n\nDust proved to be a different kind of problem. It came in on clothes and shoes and settled into the uneven surface of the plaster. The thicker the grey film became, the harder it was to see the colours. Every fresh round of cleaning risked lifting a little more fragile paint.\n\nThe stains reach into the paint itself. To save the paintings, the team left the spots in place and installed ventilation to help control the dust and humidity visitors bring in.\n\nTry picking out a cluster of spots that crosses the edge of a figure. In the excavation photograph the colours are gone, but the pattern of those little marks is distinctive enough to find your place again.',
    source:'Getty’s report on the tests and treatment of the wall paintings',
    url:'https://www.getty.edu/news/getty-conservation-institute-completes-work-at-tomb-king-tutankhamen-egypt/',
    related:[
      ['Watch the conservators explain their decisions inside the tomb','https://www.getty.edu/news/video-saving-tutankhamen-tomb/'],
      ['Explore the Egyptian and Getty conservation project','https://www.getty.edu/projects/conservation-management-tomb-tutankhamen/'],
      ['Compare the pattern of spots in Burton’s 1920s photograph','https://www.griffith.ox.ac.uk/gri/carter/257-p0879a.html']
    ]
  },
  {
    title:'A flame at the threshold', label:'Treasury entrance · Recorded find', kind:'Translated excerpt',
    image:'kv62-threshold', caption:'Anubis in the treasury during excavation',
    at:[3.84,-0.14,-1.23], focus:[3.895,-0.144,-1.27], view:[1.68,1.6,-0.81],
    translation:'“I keep the sand from choking the secret chamber.”',
    story:'A black jackal on a gilded shrine guarded the doorway to Tutankhamun’s treasury. In the excavation photograph you can see two wooden poles running along the floor toward you. Between those carrying poles sat a second guardian small enough to miss.\n\nA reed torch with a gilded tip stood in a brick of dried mud just eight centimetres long. Whoever scratched five lines of hieroglyphs into the clay wrote in the first person. In the spell, the little guardian promises to keep sand out of the chamber and lead anyone who threatens the burial astray.\n\nThe danger makes sense if you follow the route back outside. There is only one way up through the stone passage. If loose debris fills it, even a person who knows exactly where the door lies can lose the way. The little guardian claims the power to decide who gets through.\n\nOn 29 October 1926 Howard Carter put the promise into English in his journal. He even left a question mark by one of the words he took to mean desert. Careful placement mattered. The torch stood right in the path of anyone entering the room. Before an intruder even reached the jackal, the spell was waiting underfoot.\n\nThe excavators recorded even the few grains of charcoal on the floor beside the torch. Whether anyone had lit it during the funeral, we cannot tell.',
    source:'Carter’s translation of the protective spell in his journal',
    url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-5/journal.html#entry-of-29-10-1926',
    related:[
      ['See the torch and its brick photographed side by side','https://www.griffith.ox.ac.uk/gri/carter/263-p1088.html'],
      ['Find the brick between the carrying poles in the excavation photograph','https://www.griffith.ox.ac.uk/gri/carter/263-p1087.html'],
      ['Read the measurements of the torch and its clay brick','https://www.griffith.ox.ac.uk/gri/carter/263-c263-1.html']
    ]
  },
  {
    title:'Eyes of black glass', label:'Treasury · Looking back to the door', kind:'Excavation find',
    image:'kv62-anubis', caption:'The jackal on the gilded shrine',
    at:[4.03,-0.14,-1.4], focus:[3.712,0.723,-1.93], view:[6.97,1.437,-2.68],
    translation:'Anubis, guardian of the dead, faced the burial chamber through this doorway.',
    story:'From this side of the treasury door you are looking in the same direction as the jackal god Anubis. His shrine stood so close to the opening that the ends of its carrying poles stuck through into the next room, where Tutankhamun lay.\n\nIn the photograph, the black wooden animal looks alert enough to hear you coming. The sculptor set pupils of obsidian, a black volcanic glass, into eyes of pale stone and added a hint of red in the corners. Each claw was silver.\n\nThere is a good reason why the animal in the excavation photograph looks so different from the one in the close view. The people who brought him here had dressed him in linen. Under the fabric the sculptor had gilded even the fine ridges inside his ears.\n\nAnubis had treasures under his paws. His feet were pegged to a board that slid back to open the shrine. Inside, the excavators found four small compartments for ritual objects. A fifth held jewellery wrapped in linen. Ancient thieves had already disturbed it.\n\nOver the centuries the wood of the shrine had shrunk under its skin of gold. The team found the gold bulging in places and worked wax into the weak spots. They were trying to keep two materials together after three thousand years in which one had changed shape and the other had barely moved.',
    source:'Carter’s description of the jackal’s eyes, claws and sliding lid',
    url:'https://www.griffith.ox.ac.uk/gri/carter/261-c261-2.html',
    related:[
      ['See Anubis still draped in linen during the excavation','https://www.griffith.ox.ac.uk/gri/carter/261-p1111.html'],
      ['Read what the team found inside the five compartments','https://www.griffith.ox.ac.uk/gri/carter/261-c261-5.html'],
      ['Trace the path of the long carrying poles','https://www.griffith.ox.ac.uk/gri/carter/261-c261-4.html']
    ]
  },
  {
    secondary:true, title:'A princess’s paints', label:'Treasury · Between the jackal’s paws', kind:'Personal possession',
    image:'kv62-anubis', caption:'The jackal on the gilded shrine',
    at:[4.364,-0.14,-1.39], focus:[4.245,-0.145,-1.312], view:[6.15,1.437,0.19], zoom:1.025,
    translation:'An ivory palette bore the name of Princess Meritaten.',
    story:'In the gap between the jackal’s long front paws, excavators found a slender ivory palette. It was scarcely wider than a thumb, with room for six colours of paint.\n\nThe team recorded white, yellow, red, green, black and a colour they thought was blue. The object carried a name too, and it belonged to another member of the royal family. Meritaten was a daughter of Akhenaten and Nefertiti.\n\nOnly four of those colours appear in the report of the laboratory tests. On the laboratory card, the chemist identified red ochre and carbon black. He thought the yellow was probably a mineral called orpiment. The tiny amounts available made it impossible to be sure about either the yellow or the white.\n\nThe ivory strip was just under twenty-two centimetres long. A wooden writing palette from a different Theban burial measures a little over twenty-three. These are tools narrow enough to hold in the palm of one hand, leaving the other free to handle a brush.\n\nYet it would be easy to go too far with that picture of the princess at work. We have the name of a royal daughter and the colours that survived on her palette. We have no record of who last dipped a brush into them, or why the palette ended up between a jackal’s paws.',
    source:'The field record naming Meritaten and listing the colours',
    url:'https://www.griffith.ox.ac.uk/gri/carter/262-c262-1.html',
    related:[
      ['Examine the excavators’ drawing of the palette','https://www.griffith.ox.ac.uk/gri/carter/262-c262-2.html'],
      ['Compare a wooden scribe’s palette from another Theban tomb','https://www.metmuseum.org/art/collection/search/554341'],
      ['Read the laboratory results for the four pigments tested','https://www.griffith.ox.ac.uk/gri/carter/262-c262-3.html']
    ]
  },
  {
    title:'Four more burials', label:'Treasury · East wall', kind:'Excavation find',
    image:'kv62-coffin', caption:'A stopper and a miniature gold coffin',
    at:[7.47,0.92,-1.61], focus:[7.47,0.87,-1.58], view:[3.16,1.31,-1.29],
    translation:'Four miniature coffins protected the king’s internal organs.',
    story:'To preserve a body in Egypt’s heat, the people who prepared it for burial removed organs that would quickly decay. They treated the liver, lungs, stomach and intestines separately. The king would need his body in the next life, so those parts deserved protection too.\n\nAgainst this wall of the treasury, four wooden goddesses stood around a shrine. Inside was a canopic chest, a stone box made to hold these organs in four separate hollows. A carved head like the one in the picture closed each opening. Beneath each head stood a tiny coffin of gold.\n\nOne coffin was only thirty-nine centimetres long. The figure on its lid wore a royal headdress and held the king’s emblems of power. Someone had tied the little coffin shut with twisted linen at the neck and ankles, then wrapped it for burial.\n\nThe record of the coffin from the northeast corner describes details almost too small to see in a photograph. Glass the colour of deep blue lapis and bright turquoise sits in the beaten gold. Where a piece of reddish carnelian was too clear, someone had used red pigment to deepen its colour.\n\nThe little coffin stood upright in its hollow, facing west. The excavators found traces of ointment poured over it. The sight of all that careful work disappeared beneath a stone head. Anyone coming into the treasury would have seen only the outer guard of four goddesses, their arms spread wide.',
    source:'The excavation record for the chest and four coffins',
    url:'https://www.griffith.ox.ac.uk/gri/carter/266-c266-01.html',
    related:[
      ['Examine the headdress and sceptres on a miniature gold coffin','https://www.griffith.ox.ac.uk/gri/carter/266g-p1165.html'],
      ['Read how the excavators found the linen tied around it','https://www.griffith.ox.ac.uk/gri/carter/266g-c266g-2.html'],
      ['Meet the four goddesses who protected the organs','https://www.griffith.ox.ac.uk/gri/carter/266-c266-02.html']
    ]
  },
  {
    secondary:true, title:'A mummy that sprouted', label:'Treasury · Southwest corner', kind:'Ritual object',
    at:[4.36,0.16,0.762], focus:[3.728,0.328,0.293], view:[6.891,1.437,-0.091], zoom:1.025,
    translation:'A figure of Osiris held grain that had sprouted before the tomb was opened.',
    story:'Under a pile of chests and model boats in this corner lay a black box two metres long. Inside, a human outline emerged through layer after layer of tightly bound linen.\n\nThe first great sheet of linen had been folded double and tucked beneath the figure. Three bands ran its length and five across it. The people who bound it had folded the raw edges of the bands under and hidden the knots on the far side.\n\nAs one layer came off after another, the team began to recognize the movements of the people who had done the wrapping. Most of the strips ran from the feet upwards. Broad strips crossed over the body. Above the waist were three great pads of folded cloth.\n\nThe excavators unwound the strips and found a wooden frame shaped like Osiris, the god of renewed life. Its hollows held river sediment and cereal grains. Some shoots had grown almost eight centimetres tall.\n\nThe bandages had concealed a familiar sight for anyone who worked the fields along the Nile. Put dry grain into damp earth and wait a few days. The god whose body had been torn apart in an ancient story could be seen growing back to life.',
    source:'The excavators’ account of unwrapping the sprouted grain',
    url:'https://www.griffith.ox.ac.uk/gri/carter/288a-c288a-2.html',
    related:[
      ['See the linen figure still lying inside its box','https://www.griffith.ox.ac.uk/gri/carter/288a-p1053.html'],
      ['Compare a later brick made to grow a figure of Osiris','https://www.metmuseum.org/art/collection/search/553820'],
      ['Follow the first layers of wrapping, from the sheet to the knots','https://www.griffith.ox.ac.uk/gri/carter/288a-c288a-1.html']
    ]
  },
  {
    title:'A plait of hair', label:'Treasury · Northeast corner', kind:'Excavation find',
    at:[6.79,0.122,-3.941], focus:[6.94,0.687,-3.941], view:[4.39,1.437,-0.21],
    translation:'A lock of hair may have belonged to Queen Tiye, probably Tutankhamun’s grandmother.',
    story:'A little wooden coffin lay on top of a group of shrines in this corner. When the excavators opened it, they found a second coffin stuck fast in black resin. The lid came off. Inside lay a third coffin and a gold pendant in the shape of an earlier king, Amenhotep III.\n\nEven the pendant wore jewellery. A bead necklace had been fitted around the neck of the tiny gold man, just over five centimetres tall. The string had decayed. Behind his head was a loop for a chain long enough for a living person to wear him around the neck.\n\nThe third coffin contained a fourth, barely thirteen centimetres long. Someone had tied a band of tiny blue, gold and red beads around its chest. Inside was a single plait of hair, wrapped in linen and soaked in ointment.\n\nThe excavators measured the plait at twelve centimetres. It looked auburn. In the catalogue someone added a question about whether it might have lost some of its colour. The same caution matters when it comes to naming its owner.\n\nThe inscriptions on the little coffin suggest Queen Tiye, the wife of the man on the pendant and probably Tutankhamun’s grandmother. The hair itself carries no name. If the identification is right, someone had found a way to send the king’s grandparents with him to his grave.',
    source:'The excavation note identifying the plait and its possible owner',
    url:'https://www.griffith.ox.ac.uk/gri/carter/320e-c320e.html',
    related:[
      ['See the plait beside its tiny wooden coffin','https://www.griffith.ox.ac.uk/gri/carter/320e-p1066.html'],
      ['Examine the gold figure found beside the third coffin','https://www.griffith.ox.ac.uk/gri/carter/320c-p1072.html'],
      ['Read how the gold king hung on a chain','https://www.griffith.ox.ac.uk/gri/carter/320c-c320c.html']
    ]
  },
  {
    secondary:true, title:'A throne on the river', label:'Treasury · Southeast corner', kind:'Model boat',
    at:[7.469,1.197,0.104], focus:[7.466,0.72,-0.215], view:[4.001,1.437,-0.039], zoom:1.04,
    translation:'A gilded throne waited on a model of the sun god’s boat.',
    story:'A passenger on this boat would have needed to fit on a seat barely twelve centimetres wide. Yet the boatbuilders gave him a throne covered in gold.\n\nThe model sat on a black chest near this corner, pointing west. Its ends curve upwards into lotus flowers. Two broad steering paddles were tied with string to supports at the stern. Even the paddles had been gilded.\n\nIn Harry Burton’s photograph you can see how far the blades reach below the hull. Each has its own upright support. On a full-sized boat a steersman could change course by turning the blades in the water. Here the little lashings survive, while there is no crew to take the paddles.\n\nThe black-and-white photograph leaves one pleasure for a reader of the excavation notes. Most of the boat was painted a light green. Along the sides ran a strip of yellow picked out with red and blue. On the gold throne someone had found room to engrave a pattern of scales.\n\nThe excavators identified it as a boat for the journey of the sun. In the room next door the painters had shown the start of that voyage. The little throne in this room was empty, ready for a royal passenger.',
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
    at:[1.64,3.539,3.12], focus:[0.38,2.42,-2.04], view:[1.35,2.539,7],
    translation:'Four wooden shrines fitted one inside another around the stone coffin.',
    story:'When the archaeologists broke a small hole through this doorway in February 1923, an electric torch picked out a surface covered in gold. Arthur Mace climbed up to help widen the opening. A single stone falling inwards could have damaged the thin layer of gold just behind the wall.\n\nThe gold covered the side of a wooden shrine. The rim of its roof spanned 3.63 metres in a room just over four metres across. Inside it stood three more shrines, one around the next. The ancient carpenters had brought the largest one down in twenty sections and fitted it together here.\n\nThat left about half a metre to spare across the entire width of the chamber. Divide that between two sides and try to imagine swinging a hammer in the space left over. You can see how tightly the largest shrine fitted in the furnished view. We cut it away as you approach so you can get past it.\n\nThe carpenters seem to have struggled to fit the roof in that cramped space. As Mace watched it come apart months later, he discovered that some joints had been cut down to fit. He could still see hammer marks in the gold.\n\nHis diary lets you watch him change his mind. On 27 December he blamed the second roof section for being the wrong way round. On the 28th the third came off too. He crossed out his verdict. Now he thought the carpenters had fitted the first piece backwards. Three thousand years after the carpenters left, it still took a second attempt to work out how to assemble their roof.',
    source:'Carter’s measurements and inventory of the twenty sections',
    url:'https://www.griffith.ox.ac.uk/gri/carter/207-c207-01.html',
    related:[
      ['Read Mace’s notes on the roof panels that would not fit','https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/mace.html#entry-of-27-12-1923'],
      ['See how tightly the outer shrine fitted against the walls','https://www.griffith.ox.ac.uk/gri/carter/207-p0603.html'],
      ['Join Arthur Mace at the first opening in the wall','https://www.griffith.ox.ac.uk/discoveringTut/alt-accounts/4maceope.html']
    ]
  },
  {
    secondary:true, title:'A guard as tall as a man', label:'Antechamber · East side of the royal doorway', kind:'Guardian statue',
    at:[3.192,1.745,3.625], focus:[3.19,2.221,3.52], view:[1.719,2.539,7.33], zoom:1.055,
    translation:'A black and gold figure stood 1.73 metres tall on this side of the doorway.',
    story:'Someone approaching the sealed burial chamber had to pass between two versions of Tutankhamun. Here on the east side stood a wooden king almost exactly the height of a living man.\n\nStand back far enough to see both statues. The one on the east wears a headdress whose two ends fall over his shoulders. The one on the west has a different silhouette. You can tell them apart in an excavation photograph even when their faces are deep in shadow.\n\nThe sculptor covered his skin with black resin and laid gold over the pleats of his kilt. Solid gold eyebrows framed eyes of pale stone and glass. A little red paint at the corners helped bring them to life in the dim light.\n\nThere were eight rows of ornaments around his neck. The lowest ended in little drops. Over them hung a piece of jewellery decorated with a beetle, suspended on three strings. A separate sash lay across the kilt. Much of what looks like clothing and jewellery from a few steps away was the work of someone carving wood.\n\nThe excavators measured everything from his shoulders to his waistband. They even spotted a tiny piece of joinery on his face. The tip of his nose had been glued on separately.',
    source:'The excavation card for the statue at the eastern doorpost',
    url:'https://www.griffith.ox.ac.uk/gri/carter/022-c022-1.html',
    related:[
      ['See the statue standing beside the sealed wall','https://www.griffith.ox.ac.uk/gri/carter/022-p0007.html'],
      ['Read the team’s notes on the eyes and the separate nose','https://www.griffith.ox.ac.uk/gri/carter/022-c022-2.html'],
      ['Compare the measurements of the western statue','https://www.griffith.ox.ac.uk/gri/carter/029-c029-1.html']
    ]
  },
  {
    title:'A throne under a couch', label:'Antechamber · Southwest corner', kind:'Excavation find',
    image:'kv62-throne', caption:'The throne and footstool on display',
    at:[-0.37,1.519,8.62], focus:[-0.36,1.759,8.465], view:[2.66,2.539,6.51],
    translation:'The throne was found tipped back with its footstool on the seat.',
    story:'The photograph shows Tutankhamun’s throne set up for display. Here in the antechamber the excavators found it tilted backwards under the head of a huge animal-shaped couch. Its footstool had been stacked on the seat.\n\nOn the backrest, Queen Ankhesenamun reaches toward her young husband with one hand while holding a little cup in the other. The king leans back under the rays of the sun. The gold and coloured inlays preserve a rare glimpse of how the couple wanted to be seen together.\n\nThe chair stands just over a metre tall. What looks at first like an expanse of solid gold is a wooden frame covered in thin gold sheet. Where you see a change of colour on the backrest, the craftspeople have often changed materials, fitting pieces of coloured glass, glazed pottery and translucent stone into the gold.\n\nOne of the back legs tells a different story. Two patches of gold had been torn away. Beside the damage were marks in black ink and notes in red hieratic, a quick handwritten form of Egyptian. Someone in ancient Egypt had inspected this chair closely enough to record exactly where the gold was missing.\n\nThe team also found strips of linen folded double around the back of the chair. They wondered whether someone had put them there to protect it on the journey. Between the packing, the damage and the signs of ancient repair, they had good reason to doubt that the awkward position in which they found the throne was where the burial party had left it.',
    source:'The excavators’ notes on the throne and its missing gold',
    url:'https://www.griffith.ox.ac.uk/gri/carter/091-c091-02.html',
    related:[
      ['Zoom in on the queen tending to Tutankhamun on the backrest','https://www.griffith.ox.ac.uk/gri/carter/091-p0163.html'],
      ['See the crowded furniture in the antechamber before clearance','https://www.griffith.ox.ac.uk/gri/carter/091-p0009.html'],
      ['Read the record of the chair’s materials and linen bindings','https://www.griffith.ox.ac.uk/gri/carter/091-c091-01.html']
    ]
  },
  {
    secondary:true, title:'A chariot in pieces', label:'Antechamber · South end', kind:'Royal transport',
    at:[2.56,1.506,10.96], focus:[1.902,1.803,10.959], view:[0.71,2.539,6.715], zoom:1.09,
    translation:'The decorated rims of one pair of wheels suggested they had never touched a road.',
    story:'Photographs of this end of the antechamber look like the aftermath of a traffic accident. Wheels lean against chariot bodies and long wooden poles cross the pile.\n\nThe crowded photograph makes it easy to miss the size of the pieces. One wheel was about ninety-three centimetres across. Set it upright beside an adult and the top of the rim would come almost to the hip. The hub projected well beyond the spokes.\n\nSorting the pieces gave the team a puzzle. One pair of wheels had been coated with gesso, a smooth ground used beneath decoration. The coating continued all the way around the outside edges of the rims, precisely where a road would have worn it off.\n\nEven the joints in the rim had received special attention. Around them the craftspeople had applied bands of gold and worked a rope pattern into the surface. The excavators wondered if real leather bindings lay hidden underneath.\n\nThe team concluded that the wheels could never have run on a road in that condition. That leaves room for several histories. Did someone decorate an existing pair especially for the funeral? Were they made from the start to accompany a king into his tomb? A surprisingly fragile strip of plaster has outlasted the people who could have answered those questions.',
    source:'The field note on the decorated wheel rims',
    url:'https://www.griffith.ox.ac.uk/gri/carter/120c-c120c.html',
    related:[
      ['Find the loose wheels among the furniture in this corner','https://www.griffith.ox.ac.uk/gri/carter/120c-p0012.html'],
      ['See the decorated chariot body after it was lifted out','https://www.griffith.ox.ac.uk/gri/carter/120-p0520.html'],
      ['Follow the gold bands along the spokes and around the rims','https://www.griffith.ox.ac.uk/gri/carter/120c-c120bc.html']
    ]
  },
  {
    title:'Thirty-three seals', label:'Annex · Low doorway', kind:'Evidence of entry',
    at:[-0.373,2.424,9.4], focus:[-1.035,0.92,9.435], view:[2.81,2.539,9.68],
    translation:'Thirty-three impressions from four different seals survived above a break in the doorway.',
    story:'On 27 November 1922, the day after they first saw inside the tomb, archaeologist Howard Carter and his sponsor Lord Carnarvon crawled under a gilded couch. From there they could see a low doorway leading to a smaller storeroom called the annex.\n\nThe burial party had blocked the entrance with stones and spread plaster across them. While it was still soft, officials pressed seals into the surface. Anyone breaking in would leave evidence.\n\nThe intruders had smashed through the bottom of the wall. The room beyond lay at a lower level. Through the opening Carter and Carnarvon could see the very stones that had fallen inwards, still resting on the things they had crushed.\n\nAbove their heads there was enough plaster left for a count. A member of the team sorted the thirty-three surviving impressions into four groups. One seal alone had been pressed into the wall fourteen times.\n\nAnother scholar, James Henry Breasted, thought he could see a fifth design. The person making the catalogue went back over the impressions and recorded that he could account for every one of them with just four seals. You can still inspect the photograph that preserves the evidence for their disagreement.',
    source:'Carter’s account of crawling under the couch to reach the annex',
    url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-1/journal.html#entry-of-27-11-1922',
    related:[
      ['Examine the seals still visible above the breach','https://www.griffith.ox.ac.uk/gri/carter/171-p0296.html'],
      ['See how the excavators counted four different seal designs','https://www.griffith.ox.ac.uk/gri/carter/171-c171-1.html']
    ]
  },
  {
    secondary:true, title:'Two games in one box', label:'Annex · Southwest corner', kind:'Pastime',
    at:[-3.314,0.01,11.333], focus:[-3.165,0.341,11.328], view:[-2.323,1.47,9.29], zoom:1.075,
    translation:'Turn the box over to change from a board of thirty squares to one of twenty.',
    story:'A small box lay on the floor in this corner. Open a drawer at either end and you could put away the playing pieces. Turn the whole box upside down and you could play a different game.\n\nOn one face, gold lines divided ivory into three rows of ten squares for senet. On the other, a smaller grid led into a long narrow track. This game is known as Twenty Squares.\n\nTry tracing a route across the thirty squares. Run a finger along the first row, turn back along the second and turn once more to finish the third. That winding path gives you the shape of a game of senet. The Egyptian name meant passing. By Tutankhamun’s day people could see in the journey of the playing pieces a passage through the world of the dead.\n\nTurn the board again and you have a visitor from abroad. A much earlier relative of Twenty Squares was played at Ur, in what is now southern Iraq. Both games fitted into a box barely twenty-eight centimetres long.\n\nThe surface looked expensive, but the people who made it had been economical where nobody could see. Under the carefully carved ivory the excavators found wood of remarkably poor quality.\n\nOne of the people who built the box had left something of his own on that hidden surface. Beneath a sliver of ivory the team found the mark of a joiner.',
    source:'The inventory of the two playing surfaces and hidden drawers',
    url:'https://www.griffith.ox.ac.uk/gri/carter/593-c593-1.html',
    related:[
      ['See the game laid out with its drawers open','https://www.griffith.ox.ac.uk/gri/carter/593-p1247.html'],
      ['Learn how Egyptians played senet and Twenty Squares','https://www.metmuseum.org/essays/board-games-from-ancient-egypt-and-the-near-east'],
      ['Find the joiner’s mark beneath the ivory','https://www.griffith.ox.ac.uk/gri/carter/593-c593-2.html']
    ]
  },
  {
    title:'A bed with eight legs', label:'Annex · South end', kind:'Excavation find',
    at:[-1.72,0.38,11.33], focus:[-1.415,0.617,11.315], view:[-2.485,1.47,8.61],
    translation:'Eight legs supported a bed that folded into thirds.',
    story:'Imagine carrying a bed down a flight of stone steps, along a sloping tunnel and through the low opening at the top of these steps. The people who furnished Tutankhamun’s tomb could bring one bed in as a compact bundle. The excavators found it here at the south end of this storeroom.\n\nA layer of tightly woven linen cord stretched across a low wooden frame. To pack the bed away, its owner could fold the frame in three. That put a lot of strain on the hinges when a person lay down, so the carpenter added four extra legs to support the joints.\n\nTwo of those extra legs would hit the frame as it closed. The carpenter fitted each one with its own hinge so it could swing out of the way. Harry Burton photographed it both ways, ready for sleep and ready to carry.\n\nExamine the small drawing on the excavation card and another difficulty appears. A copper hinge occupies precisely the place where a carpenter might have drilled holes for the cords. Leave a gap in the weaving and the sleeper has to lie across it.\n\nThe solution was to pierce the copper as well as the wood. The cords could run right across the joint. Opened out, the frame provided a sleeping surface nearly a metre and eighty centimetres long. The person who painted the wood white had even painted the woven cords to match.',
    source:'The excavation team’s account of how the folding bed worked',
    url:'https://www.griffith.ox.ac.uk/gri/carter/586-c586-2.html',
    related:[
      ['See the whole bed opened out for sleeping','https://www.griffith.ox.ac.uk/gri/carter/586-p1287.html'],
      ['Compare the same bed folded up for carrying','https://www.griffith.ox.ac.uk/gri/carter/586-p1479.html'],
      ['See how the copper hinges were pierced for the cords','https://www.griffith.ox.ac.uk/gri/carter/586-c586-3.html']
    ]
  },
  {
    title:'A flicker in the dark', label:'Entrance passage · The inner doorway', kind:'26 November 1922',
    image:'kv62-antechamber', caption:'The antechamber before clearance in 1922',
    at:[3.315,2.916,5.822], focus:[-0.39,2.315,3.675], view:[3.68,2.9846,7.06],
    translation:'An iron testing rod told the team there was open space beyond this door.',
    story:'On the afternoon of 26 November 1922, the excavation team reached the end of this passage. A wall of plastered stones blocked their way. They made a small hole near the top. An iron rod passed through into empty space. Howard Carter still thought there might be another flight of stairs beyond it.\n\nLord Carnarvon, who financed the dig, waited with his daughter Evelyn, the engineer Arthur Callender and the Egyptian foremen. Carter held up a candle to test the air. Warm air escaping through the hole made the flame flicker.\n\nThe people waiting behind him could see almost nothing. Carter needed time for his eyes to adjust. The first shapes that emerged gave him little sense of the room. Someone had piled objects of quite different sizes one above another, with the heads of animals rising out of the jumble.\n\nOnce Carter had widened the opening, a second candle and an electric torch picked out two life-size black figures of a king in gold sandals. Between them was another sealed door. The room in the photograph was only the first room they had found.\n\nTwo days later Carnarvon wrote privately to the Egyptologist Alan Gardiner. Among all the gold he singled out something likely to interest a man who studied ancient writing. He thought he had seen a box containing rolls of papyrus.\n\nGardiner saved the letter. The envelope still sits in his scrapbook beside newspaper reports of the discovery. As for the manuscripts he had hoped to read, a closer look revealed that the rolls in the box were linen.',
    source:'Howard Carter’s journal for the afternoon of the discovery',
    url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-1/journal.html#entry-of-26-11-1922',
    related:[
      ['Read the private letter Carnarvon sent two days later','https://blog.griffith.ox.ac.uk/my-dear-gardiner/'],
      ['See a guardian statue standing in the crowded antechamber','https://www.griffith.ox.ac.uk/gri/carter/022-p0007.html']
    ]
  },
  {
    title:'A tunnel inside a tunnel', label:'Entrance passage · Looking uphill', kind:'Evidence of entry',
    at:[8.3,4.401,5.819], focus:[12.637,5.067,6.537], view:[4.63,3.2905,7.085],
    translation:'A patch of darker rubble showed where someone had tunnelled through the passage.',
    story:'Imagine this passage filled with stones almost to the ceiling. On 25 November 1922 the excavation team started clearing it from the top of the slope. Most of the rubble was pale limestone. High up along one side ran a band of much darker stone.\n\nSomeone had dug a way through the pale filling. When the damage was repaired, the tunnel was packed with darker stones, including pieces of flint. As the team cleared the passage they found broken jars, clay seals and the remains of skins used to carry water.\n\nOn the plaster at the outer door, the team counted fifty-seven seal impressions in places where the original surface was still sound. The name Tutankhamun had taken when he became king appeared again and again.\n\nA damaged corner told another story. Someone had broken through a space about a third the size of the whole door. On the repair the king’s name gave way to a different design featuring a jackal. Then someone broke through in much the same place and left a smaller hole. The people who filled that one stamped it twenty-eight times.\n\nBefore the team had seen a single coffin they could already count two episodes of forced entry. What they could hardly guess from the fragments scattered along this passage was how much the intruders had left behind.',
    source:'Carter’s first description of the two colours of rubble',
    url:'https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-1/journal.html#entry-of-25-11-1922',
    related:[
      ['Read how the seals revealed two repairs to the outer door','https://www.griffith.ox.ac.uk/gri/carter/004-c004-2.html'],
      ['Explore a nearby pit linked to the king’s funeral and the robbery','https://thebanmappingproject.com/tombs/kv-54-tutankhamen-cache']
    ]
  },
  {
    secondary:true, title:'Making the doorway bigger', label:'Entrance passage · Upper end', kind:'Construction',
    at:[11.785,5.781,7.307], focus:[12.64,5.176,6.895], view:[7.136,4.0974,6.671], zoom:1.073,
    translation:'The last six entrance steps were cut back to let burial furniture pass.',
    story:'The gate here marks the limit of this walk. Beyond it, the original entrance had a staircase of sixteen steps. By the time Tutankhamun’s belongings arrived, the builders had a problem. Some pieces were too large to get through.\n\nImagine two teams carrying a long section of roof down a staircase. As the people in front reach the doorway, those behind them are still high on the steps. A piece of wood that would easily fit through the opening on level ground can catch against the stone overhead.\n\nThey cut back the last six steps and opened up the stone frame of the doorway. After the furniture was safely inside, workers rebuilt the damaged parts. A heavy wooden beam replaced the stone above the door.\n\nOn 26 December 1923 Arthur Mace was packing the king’s chariots. That day he recorded a discovery by Howard Carter. The lowest steps and part of the doorway above them had been rebuilt. The reason for that awkward bit of construction was about to become very clear.\n\nThree thousand years later the excavation team faced the same problem in reverse. Even with the entrance clear of rubble, getting the wooden panels out meant widening the doorway all over again.\n\nThe next day the team took another section of the roof off the gilded shrine in the burial chamber. The carpenters who had brought those pieces into the tomb had left their successors a clue to getting them out again, built into the steps themselves.',
    source:'The measured staircase and the rebuilt doorway',
    url:'https://thebanmappingproject.com/tombs/kv-62-tutankhamen#chamber--6033',
    related:[
      ['Read the day Arthur Mace learned the lower steps were replacements','https://www.griffith.ox.ac.uk/discoveringTut/journals-and-diaries/season-2/mace.html#entry-of-26-12-1923'],
      ['See the excavation team working on the great shrine','https://www.griffith.ox.ac.uk/gri/carter/207-p0605.html'],
      ['Check the dimensions of the largest shrine','https://www.griffith.ox.ac.uk/gri/carter/207-c207-01.html']
    ]
  },
  {
    secondary:true, title:'The moment they speak to him', label:'East wall · The mourners’ words', kind:'Inscription',
    at:[3.17,3.17,-.48], focus:[3.17,2.99,-.94], view:[1.48,1.60,-.97], zoom:1.34,
    translation:'A short call from the procession, “O Nebkheperure, come in peace.” The last words of the longer address are disputed.',
    story:'Halfway through the caption, the men pulling the sledge stop talking about their dead king and begin talking to him. You can find the spot by looking for a pair of beetles.\n\nStart above the heads of the mourners. Read the short columns from the left. The first few tell you who the men are. They belong to the royal household. We learn whose body they are pulling to the West when we reach the first oval with a beetle inside it. That is Tutankhamun’s throne name, Nebkheperure.\n\nPass over one column and there he is again. This time, just before the oval, a tiny seated person raises a hand to his mouth. It is a clue that someone is speaking. The men call the king by name and ask him to come in peace.\n\nWhat would you hear at the end of their call? Howard Carter understood a title for a god who protected the land. The Egyptologist Georg Steindorff wondered if the last signs recorded a ritual shout. He put a question mark beside his suggestion.\n\nEither way, the change in those few columns is extraordinary. The boy who lies silent on the sledge has become someone close enough to hear his name.',
    source:'Georg Steindorff on the mourners’ words and the disputed ending',
    url:'https://archive.org/details/ASAE-38-1938/page/n344/mode/1up',
    related:[
      ['Read Howard Carter’s version of their call','https://archive.org/details/tomboftutankhame02cart/page/72/mode/1up'],
      ['Check the two names in the original photograph','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_77.jpg']
    ]
  },
  {
    secondary:true, title:'A boat with an eye', label:'East wall · The prow under the shrine', kind:'Protective symbol',
    at:[3.17,1.76,.51], focus:[3.17,1.88,.50], view:[1.95,1.6,.59], zoom:2.01,
    translation:'Wedjat, the restored eye of Horus. The emblem appears on both the king’s funeral boat and the boat of the sun.',
    story:'There is a little lion on a pole in front of the king’s shrine. Just beneath its paws, look for a dark eyebrow. The boat carrying Tutankhamun has an eye of its own.\n\nThe story of this eye begins with a fight over a throne. After the death of Osiris, his son Horus fought his uncle Seth for the right to rule. Horus suffered a terrible injury to one eye. In one telling the god Thoth put the pieces of the damaged eye back together.\n\nWhat did Horus do with something so precious once he had it back? He gave the healed eye to his dead father. The life that had returned to that one small part of his own body could help Osiris live again.\n\nA painter could fit that entire sequence of injury, healing and a son’s gift into the narrow space at the front of a boat. And the painters here used it twice.\n\nTurn round and look high on the opposite wall, above the seated baboons. Another tiny eye marks the bow of the boat carrying the sun through the night. The two passengers face the same question. How does someone who vanished this evening come back tomorrow?',
    source:'The Egyptian story of the wounded eye and the gift to Osiris',
    url:'https://en.wikipedia.org/wiki/Eye_of_Horus',
    related:[
      ['Locate the eye on the funeral boat in Steindorff’s description','https://archive.org/details/ASAE-38-1938/page/n343/mode/1up'],
      ['Look for the second eye on the west wall','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_76.jpg']
    ]
  },
  {
    secondary:true, title:'The leopard with a blue nose', label:'North wall · The head hanging below Ay’s arm', kind:'Excavation find',
    at:[2.39,2.20,-2.04], focus:[2.43,2.27,-2.04], view:[2.24,1.6,-.71], zoom:2.09,
    translation:'Carter 044q. A leopard-skin robe with a gilded wooden head and the name Nebkheperure on its forehead.',
    story:'The little cat’s face hanging from Ay’s chest is easy to lose among the spots. In the next room the excavation team found a real leopard-skin robe. They could still tell which king’s name the leopard wore.\n\nThe hide had deteriorated so badly that the team could barely work out the shape of the garment. Its head survived. Someone had carved it out of wood, smoothed it with a layer of plaster and covered it with gold.\n\nBlue glass picked out the nose, the rims of the eyes and the markings above them. A painter had even put red in the corners of the eyes. Behind the ears and chin were little bronze rings for fastening the head in place.\n\nThe surprise lay between the ears. On a red background a dark blue beetle sat beneath a pale disk of stone. Together with a basket and three short strokes, the signs spelled Nebkheperure, the throne name of Tutankhamun.\n\nThe man in spots on the wall is Ay, the new king performing a priest’s duties at the funeral. The robe in the box bore the name of the young man standing opposite him.\n\nSomeone packing that box had tangled the hide in a heap of sequinned clothes and folded the head underneath. All that work on the eyes, and the last person to close the lid could hardly have seen them.',
    source:'The Griffith Institute · The excavators describe the robe and read the forehead',
    url:'https://www.griffith.ox.ac.uk/gri/carter/044q-c044q-1.html',
    related:[
      ['Read the excavators’ account of the jumble in the box','https://www.griffith.ox.ac.uk/gri/carter/044q-c044-5.html'],
      ['Find Harry Burton’s photographs of the robe','https://www.griffith.ox.ac.uk/gri/carter/044q.html'],
      ['Inspect the second royal name sewn on the skin','https://www.griffith.ox.ac.uk/gri/carter/044q-c044q-2.html'],
      ['Compare the leopard on the wall','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_75.jpg']
    ]
  },
  {
    secondary:true, title:'The dancer who never gets up', label:'West wall · Second row of baboons', kind:'A name in pictures',
    at:[-3.17,1.99,.41], focus:[-3.17,1.95,.49], view:[-2.06,1.6,.62], zoom:1.61,
    translation:'Ibau, “the Dancer”. Find the little dancing person in the black spelling beside the seated animal.',
    story:'Somewhere among the twelve seated baboons is a dancer. Look down the middle row at their feet. Every last one of them is sitting quite still.\n\nCount two squares in from the left. In the space between the second baboon and the upright line marking the end of its square, there is a tiny human figure in black. One leg is off the ground. That is where the painter put the dance.\n\nWhat brings a human dancer into the company of baboons? This person is part of the writing. The pose gives you the action you need to read the animal’s name, Ibau, the Dancer.\n\nNow follow the same row to its far left end. A bird stands above three long narrow signs. This neighbour has a name that amounts to “the Baboon”. A perfectly good description of every animal on the wall belongs to one individual.\n\nIn the first hour of the sun’s journey through the night, every one of these creatures has a place. Give the artist a handful of signs and you can pick out an old acquaintance in a crowd, even when the dancer sits down.',
    source:'Steindorff’s list of baboon names, numbered from right to left',
    url:'https://archive.org/details/ASAE-38-1938/page/n352/mode/1up',
    related:[
      ['Inspect the feet of the dancer beside the second baboon','https://commons.wikimedia.org/wiki/File:Tumba_de_Tutankamón,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_76.jpg'],
      ['Compare the dancing figure in the list of human signs','https://en.wikipedia.org/wiki/List_of_Egyptian_hieroglyphs#A32']
    ]
  },
  {
    secondary:true, title:'A recipe in the clay', label:'South wall · Anubis in the modern copy', kind:'Workshop evidence',
    at:[-.98,2.89,2.04], focus:[-1.30,2.70,2.04], view:[-1.68,1.60,.64], zoom:1.34,
    translation:'Antiu, a word often translated as “myrrh”. At one workshop the containers bearing that label held a prepared mixture.',
    story:'The god with the long black muzzle rests a hand on the king’s shoulder. Anubis watched over the people who prepared bodies for burial. To find out what went on those workers’ hands, archaeologists went looking for dirty dishes.\n\nAt Saqqara, far north of here, an embalming workshop survived with instructions written on its pots. One white beaker even told the person reaching for it which part of the body to treat. Its contents were for the head.\n\nIn a study published in 2023, researchers examined the remains inside 31 labelled vessels. They could now test the translation of a word against the traces of what someone had actually poured into a bowl.\n\nTake antiu. You will often see it translated as myrrh, a fragrant resin. Five vessels marked with that word yielded traces of animal fat mixed with products of cedar and either juniper or cypress. At this workshop, the embalmers had a recipe.\n\nThose workers lived some seven centuries after Tutankhamun. We cannot put their exact mixture into the hands of the people who prepared his body. But their pots have left us something rare in the world of Anubis, a set of instructions with the ingredients still attached.',
    source:'Nature · What the team found in the vessels at Saqqara',
    url:'https://www.nature.com/articles/s41586-022-05663-4',
    related:[
      ['Find the white beaker and the red bowl in the excavation diagram','https://www.nature.com/articles/s41586-022-05663-4/figures/1'],
      ['See Anubis in the original south wall photograph','https://www.griffith.ox.ac.uk/gri/carter/260-p0879b.html'],
      ['Read about Anubis and the embalmers','https://thebanmappingproject.com/glossary/anubis']
    ]
  },
  {
    secondary:true, title:'Iron from the sky', label:'Sarcophagus · Beneath the granite lid', kind:'Material analysis',
    at:[.90,1.60,-.31], focus:[.67,1.55,-.18], view:[1.93,1.6,-1.52], zoom:1.19,
    translation:'Carter 256k. An iron blade in a gold sheath lay along the king’s right thigh. The metal came from a meteorite.',
    story:'Inside this stone chest, the innermost of three coffins held two daggers tucked into the king’s wrappings. One had a blade of gold. The other had a few spots of rust. The rusty one had made a much longer journey.\n\nThe team unwrapping Tutankhamun found the iron dagger along his right thigh, its point just above his knee. There was a crystal knob on its handle and a jackal’s head at the end of the feather pattern on its gold sheath. The excavator who examined the blade took care to record that its edge was still very sharp.\n\nWhere had a smith working more than three thousand years ago found iron of this quality? In 2016 a team reported the results of a test that left the edge intact. They directed X-rays at the metal and measured the radiation the different elements gave back.\n\nAlmost eleven per cent of the blade by weight was nickel. Along with a much smaller quantity of cobalt, that gave the researchers a chemical signature matching iron meteorites.\n\nSomewhere, someone had picked up metal that had fallen to Earth. We know just where the finished dagger lay against the king’s leg. Where that first person stood is still a mystery.',
    source:'Comelli and colleagues · The meteoritic origin of the blade',
    url:'https://doi.org/10.1111/maps.12664',
    related:[
      ['Read the field card noting rust, a sharp edge and the position by the knee','https://www.griffith.ox.ac.uk/gri/carter/256k-c256k-1.html'],
      ['See the daggers in Harry Burton’s photograph','https://www.griffith.ox.ac.uk/gri/carter/256k-p0869.html'],
      ['Compare the second dagger with its red gold blade','https://www.griffith.ox.ac.uk/gri/carter/256dd-c256dd-1.html']
    ]
  }
]

// Bake virtual uplights, warm interreflection and contact shading into vertex colours.
// The small-scale plaster and stone response is evaluated per fragment.
const pools = [
  [-2.21,-1.69],[-.14,-1.69],[2.02,-1.69],
  [-2.89,-.77],[-2.89,1.07],[2.89,-.25],[2.89,1.12],[-1.78,1.69]
]
const washers=[...pools,[1.1,3.72,I],[-.14,8.12,I],[6.85,-.15,Ja],[-2.5,9.65,Ia]]
function chamberLight(x,y,z) {
  const d = Math.min(3.2-Math.abs(x),2.07-Math.abs(z))
  const corners = Math.max(3.2-Math.abs(x),2.07-Math.abs(z))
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
const lights = [[1.1,3.3,2.0,1.64],[2.8,6.7,2.2,1.25],[-.14,8.12,1.44,1.85],[4,-1.16,1.45,1.4],[6.85,-.15,1.08,1.11],[-2.5,9.65,1.52,1.12],[11.84,6.55,5.28,3.4]]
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
      #ifdef SOUTH_PANEL
        // On the photographed replica a shadow follows the panel joint
        // from column 544 to 551. Compensate its measured fall in exposure,
        // retaining the image across the arm and the toe of Anubis.
        float line=1550.*st.x-mix(551.96,544.03,st.y);
        float footprint=fwidth(line);
        float width=sqrt(1.52+footprint*footprint*.11);
        float loss=.32+.52*smoothstep(.01,.32,st.y)*(1.-smoothstep(.59,.86,st.y));
        base*=1.+loss*1.23/width*exp(-.5*line*line/(width*width));
      #endif
      // Preserve the speckling captured by the wall photographs.
      base*=.97+.06*weather;
      base*=1.+smoothstep(1.80,1.98,p.z)*(wear-.5)*.12;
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
      float above=smoothstep(3.34,3.59,p.y)*(1.-smoothstep(1.86,2.32,p.z));
      base*=1.-above*broken*(.26+.38*grain);
      base*=1.-above*(1.-smoothstep(.001,.013,crack))*.59;
      base*=1.-.38*smoothstep(.46,.74,vein)*smoothstep(.3,.7,grain);
    }
    vec3 lamp=mix(vec3(.65,.61,.59),vec3(1.,.77,.49),smoothstep(.10,.78,light));
    vec3 c=base*lamp*light;
    if(modern>.5 && (p.z>3.2 || p.x>3.3)){
        float dg=abs(p.z-6.545);
        float rays=smoothstep(6.,11.1,p.x)*(1.-smoothstep(.71,.75,dg));
        float stripe=.4+.6*smoothstep(-.21,.07,sin(p.z*24.5-.31*p.x+1.86*p.y));
        c+=rays*stripe*base*vec3(.7,.52,.39);
    }
    // Compress the bright grazes without hard clipping the yellow channel.
    c=c/(.81+.34*c);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`

export async function createRoom({progress}={}) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x100b07)
  const loader = new THREE.TextureLoader()
  const textures = {}
  const names=['north','east','west','south','rock','floor','limestone','front','end','frieze']
  let loaded=0
  await Promise.all(names.map(async name => {
    const texture = await loader.loadAsync(import.meta.env.BASE_URL+'kv62/'+name+'.webp'+import.meta.env.VITE_DATASET)
    progress?.(++loaded/names.length)
    texture.colorSpace = ['rock','front','end'].includes(name) ? THREE.NoColorSpace : THREE.SRGBColorSpace
    texture.anisotropy = 8
    if (['limestone','rock','floor'].includes(name)) texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.name = name
    textures[name] = texture
  }))
  const modern={value:1}
  const materials = {}
  const material = (name, color) => materials[name+color] ||= new THREE.ShaderMaterial({
    side:THREE.DoubleSide, vertexShader, fragmentShader,
    defines:name==='south'?{SOUTH_PANEL:1}:{},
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
      if (name==='floor' || name==='limestone') {
        // Continuous coordinates across the door returns, cut treads and
        // long walls. Only bare stone bends with the bedding of the rock.
        // Project the three world axes 120 degrees apart so no axis collapses.
        const stone=name==='limestone'
        const axisU=x-.5*(z+y), axisV=.8660254*(z-y)
        const s0=stone ? .303 : .382
        const tu=s0*(.937*axisU-.349*axisV)
        const tv=s0*(.349*axisU+.937*axisV)
        // Unequal phases soften the repeated larger cracks even on a
        // sightline the length of the entrance ramp. Keep the small grain.
        const bend=stone ? .081 : .049
        uv.setXY(i,
          tu+bend*(Math.sin(1.28*z+.76*x+.55*y)+.47*Math.sin(2.83*y-1.57*x)),
          tv+bend*(Math.sin(1.21*x-.63*z+1.04*y)+.43*Math.cos(2.55*z-1.89*y)))
      } else if (name==='north') {
        // The top of the photographed lid crosses the bottom of DD 75.
        // Follow the measured silhouette plus an 8 px margin. Preserve the
        // full panel above the shins and never reflect or invent missing feet.
        const lid=Math.min(step(s,.059,.11)*76+step(s,.11,.142)*17,
          93-79*step(s,.155,.457)-14*step(s,.457,.526))
        uv.setY(i,t+lid/1700*(1-step(t,0,.34)))
      } else if (name==='west') {
        // DD 76 begins with 6–13 px of the red heading already supplied
        // by the frieze. Join along the top edge of the ONE painted rule.
        const crop=(8.7+5.6*Math.sin(s*Math.PI))/1580
        uv.setY(i,t*(1-crop))
      } else if (name==='east') {
        // Trim the visitor rail entering the lower right corner of DD 77.
        uv.setX(i,s-.015*step(s,.82,1)*(1-step(t,.142,.305)))
      } else if (name==='south') {
        // The next figure on the replica is outside our wall. Omit the
        // isolated black fringe in the ochre margin beside Anubis.
        uv.setX(i,s+.016*(1-step(s,0,.10))*step(t,.28,.36)*(1-step(t,.42,.52)))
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

  const H=3.60, low=1.17, high=3.48
  const plaster = ['limestone',sand,chamberLight,.76]
  const strip = ['limestone',0xffc560,chamberLight,.83]
  const ink = ['limestone',0x3e2617,chamberLight]
  const north = (a,b,...m) => W(-2.07,-3.2,3.2,a,b,...m)
  const west = (a,b,...m) => X(-3.2,2.07,-2.07,a,b,...m)
  const east = (a,b,...m) => X(3.2,-2.07,2.07,a,b,...m)
  const south = (a,b,...m) => W(2.07,-.4,-3.2,a,b,...m)
  north(low,high,'north',0xfffcf5,chamberLight)
  west(low,high-.175,'west',0xfff9f6,chamberLight)
  west(high-.175,high+.049,'frieze',0xfff9f6,chamberLight,1.25)
  east(gate+.029,high,'east',0xfff9f6,chamberLight)
  south(low,high,'south',0xfffaed,chamberLight,.83)
  for (const wall of [north,west,east,south]) {
    if (wall===east) wall(gate,gate+.029,...ink)
    else wall(low-.029,low,...ink)
    if (wall!==east) wall(0,low-.029,...plaster)
    if (wall===east || wall===west) {
      if (wall===east) wall(high,high+.049,...ink)
      wall(high+.049,H,...strip)
    } else wall(high,H,...strip)
  }
  W(2.07,-.4,3.2,3.47,H,...plaster)
  // Burton 0879a shows the east mural above the treasury lintel.
  // The aperture for 257 falls in the plaster below the royal sledge.
  X(3.2,-2.07,-1.86,0,gate,...plaster)
  X(3.2,-.74,2.07,0,gate,...plaster)
  Y(H,-3.2,3.2,-2.07,2.07,'limestone',0xfff1dc,chamberLight,.84)
  Y(0,-3.2,3.2,-2.07,2.07,'floor',floor,chamberLight)

  // The open circulation path uses the cleared width of the blocking.
  // Access treads bridge the surveyed change in level within the return.
  for(let i=0;i<5;i++){
    const z=2.07+1.02*i/5, y=I*(i+1)/5
    W(z,-.4,3.2,y-I/5,y,'limestone',sand,chamberLight,.64)
    Y(y,-.4,3.2,z,z+1.02/5,'floor',floor,chamberLight)
  }
  Y(3.47,-.4,3.2,2.07,3.09)
  for(const x of [-.4,3.2])X(x,2.07,3.09,0,3.47)
  for (const [l,r,f,b,d,t] of rooms.slice(1)) {
    Y(d,l,r,f,b,'floor',floor)
    Y(t,l,r,f,b)
    W(b,l,r,d,t)
  }
  W(3.09,-.4,3.2,3.47,3.68)
  X(-.4,3.09,8.94,I,3.68)
  X(-.4,9.95,10.99,I,3.68)
  X(-.4,8.94,9.95,2.35,3.68)
  X(3.2,3.09,5.8,I,3.68)
  X(3.2,7.29,10.99,I,3.68)
  X(3.2,5.8,7.29,3.34,3.68)
  // Treasury Ja, shifted north of the burial chamber axis.
  X(3.7,-3.97,-1.86,Ja,2.18)
  X(3.7,-.74,.79,Ja,2.18)
  X(3.7,-1.86,-.74,gate,2.18)
  W(-3.97,3.7,7.5,Ja,2.18)
  X(7.5,-3.97,.79,Ja,2.18)
  for(const z of [-1.86,-.74]) W(z,3.2,3.7,Ja,gate)
  X(3.2,-1.86,-.74,Ja,0)
  Y(Ja,3.2,3.7,-1.86,-.74,'floor',floor)
  Y(gate,3.2,3.7,-1.86,-.74)
  // Annex Ia, long axis running north-south.
  W(7.01,-3.62,-1,Ia,2.49)
  X(-3.62,7.01,11.36,Ia,2.49)
  X(-1,7.01,8.94,Ia,2.49)
  X(-1,9.95,11.36,Ia,2.49)
  X(-1,8.94,9.95,2.35,2.49)
  X(-1,8.94,9.95,Ia,I)
  for(const z of [8.94,9.95]) W(z,-1,-.4,I,2.35)
  Y(I,-1,-.4,8.94,9.95,'floor',floor)
  Y(2.35,-1,-.4,8.94,9.95)
  for(let i=0;i<5;i++){
    const x=-2.05+i*.21, rise=(I-Ia)/5, y=Ia+rise*(i+1)
    X(x,8.94,9.95,y-rise,y)
    Y(y,x,x+.21,8.94,9.95,'floor',floor)
    for (const z of [8.94,9.95]) W(z,x,x+.21,Ia,y)
  }
  // Corridor B and the two doorways, roughly 18 degrees uphill.
  const a=4.13,b=12.77
  X(3.2,5.8,7.29,I,passageFloor(3.2))
  for(const z of [5.8,7.29]){
    W(z,3.2,a,passageFloor(3.2),3.34)
    surface([a,passageFloor(a),z],[b,passageFloor(b),z],[a,passageTop(a),z])
  }
  Y(3.34,3.2,a,5.8,7.29)
  X(a,5.8,7.29,3.34,passageTop(a))
  surface([3.2,passageFloor(3.2),5.8],[b,passageFloor(b),5.8],[3.2,passageFloor(3.2),7.29],'floor',floor)
  surface([a,passageTop(a),5.8],[b,passageTop(b),5.8],[a,passageTop(a),7.29])
  X(b,5.8,7.29,passageFloor(b),passageTop(b),'limestone',0xfff4da,outerLight,5.5)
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
  return {scene,lights:washers,spawn:[1.32,2.539,3.24],yaw:.355,pitch:-.14,area:'Burial chamber',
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
        vec3 pos = p+vec3(-.075,0.,0.);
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
    const geo=new RoundedBoxGeometry(w,h,d,1,Math.min(.007,w*.29,h*.29,d*.29)).translate(x,y,z)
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
  for(let i=0;i<=6;i++)part(12.68,5.27,5.865+.226*i,.059,1.973,.038,0x4b3526)
  for(let i=0;i<3;i++)part(12.657,4.48+.79*i,6.545,.05,.048,1.49,0x412e23)
  const fittings=new THREE.Mesh(mergeGeometries(pieces),new THREE.MeshBasicMaterial({vertexColors:true}))
  scene.add(fittings,new THREE.Mesh(mergeGeometries(halos),glow))
}
