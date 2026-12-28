// Reconstructed around the modern visitor path, in metres. See notes/kv9.md for
// the measured sections, photographic plates, and limits of the reconstruction.
import * as T from 'three'
import { plates } from './plates.js'

const { abs, max, min, exp, cos, ceil } = Math
const clamp = T.MathUtils.clamp
const mix = T.MathUtils.lerp
const H = 3.68, F = 7.19, G = 10.46, span = 1.56
const hallH=17.7, hallI=28.02, doorJ=33.29
// Running from the threshold down the straight upper axis. The final
// centimetres needed to join the pre-existing model are taken up in gate E.
const approach = [
  [46.42,1.67],[45.68,1.67],[33.02,.91],[30.74,.63],[29.98,.63],
  [20.39,.63],[17.61,.41],[16.85,.41],[8.62,.41],[6.48,.2],[5.7,.2]
]
function upperFloor(z) {
  for(let i=1;i<approach.length;i++){
    const [a,y]=approach[i-1],[b,v]=approach[i]
    if(z>=b)return mix(y,v,clamp((a-z)/(a-b),0,1))
  }
  return .2
}
const floor = z => z > 5.7 ? upperFloor(z) : z > 0 ? min(.2,z*.06) :
  z > -F ? z*2.72/F : z > -G ? -2.72+(z+F)*.51/(G-F) :
  z > -16.35 ? -3.23 : z > -28.8 ? -3.23+(z+16.35)*2.22/12.45 : -5.45
const eye = z => 1.7 + floor(z)
// In walking order from corridor B to the threshold of the burial chamber.
// Comparisons with other copies of a funerary book are identified in the story.
const gallery = id => 'https://thebanmappingproject.com/images/' + id
const met = id => 'https://www.metmuseum.org/art/collection/search/' + id
const ucl = path => 'https://www.ucl.ac.uk/museums-static/digitalegypt/' + path
const book = (volume,page) =>
  'https://archive.org/details/the-egyptian-heaven-and-hell-vol-'+volume+'/page/'+page+'/mode/2up'
const points = [
  {
    at:[-1.575,4.35,43.75], view:[.15,eye(43.65),43.65], zoom:1.27,
    label:'Corridor B · entrance scene', title:'The king who changed hands',
    kind:'Divine name', translation:'Re-Horakhty · Re, Horus of the two horizons',
    story:'A visitor walking down from the glare of the valley would meet the sun again just inside the tomb. You can still make out the hooked beak of a falcon beneath the damaged round disk of the sun.\n\nThis is Re-Horakhty, the sun god who appears on the eastern horizon in the morning and disappears in the west at dusk. In the full scene, a king stands before him. Which king depends on when you arrived.\n\nThe artists first carved Ramesses V here. When Ramesses VI took over the tomb they had to change the portrait. Follow the survey photograph beyond this fragment and you can see how far the revisions went. Someone even went back to work on the king’s hand.',
    source:'See the entrance scene in the Theban Mapping Project', url:gallery('16327jpg'),
    related:[
      ['Examine the changes to the king’s hand in close-up',gallery('16329jpg')],
      ['Open Chabe01’s full photograph of the falcon god','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_3.jpg'],
    ],
  },
  {
    at:[-1.575,2.63,36.63], view:[.31,eye(36.71),36.71], zoom:1.47,
    label:'Corridor B · painted figures', title:'When the doors close',
    kind:'Parallel text', translation:'The sun brings light and breath to the gods inside their shrines.',
    story:'What would a sunrise lasting only a few minutes feel like? The small upright figures in their separate compartments bring to mind a moving episode in the Book of Gates, the story of the sun’s journey through the night.\n\nIn that episode a serpent guards a row of closed shrines. Re, the sun god, hears weeping inside. He calls for the doors to open so his light can reach the gods and they can breathe again.\n\nThey greet him joyfully. Then he has to leave to bring morning to the living. The last sound in the story is the gods crying as their doors swing shut.',
    source:'Explore the painted rows in Chabe01’s photograph', url:'https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_7.jpg',
    related:[
      ['Read what the gods hear when the sun moves on',book(2,111)],
      ['Follow the sun through the gates of the night','https://en.wikipedia.org/wiki/Book_of_Gates'],
    ],
  },
  {
    at:[-2.14,3.12,26.63], view:[.64,eye(26.57),26.57], zoom:1.29,
    label:'Corridor C · high recess', title:'Writing around a corner',
    kind:'Architecture', translation:'The fourth hour of the Book of Gates continues into the south recess.',
    story:'Above head height the wall suddenly retreats by more than half a metre. Stand in the middle of the passage and there is a matching opening across from you. What went on these high shelves?\n\nWe know much more about what the painters put inside them. On this side they carried the story of the fourth hour of night into the recess. Across the passage they were working on another account of the underworld called the Book of Caverns.\n\nThe lettering here comes from another photographed stretch of wall. The survey records an intriguing result of the original arrangement. To follow the writing through this passage a reader had to stop and peer inside.',
    source:'Read the survey of corridor C and its two recesses', url:'https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi',
    related:[
      ['Compare the recess on the opposite wall',gallery('19172jpg')],
      ['See the serpent that swallows the hours in this corridor',gallery('16568jpg')],
    ],
  },
  {
    at:[-1.58,3.66,22.42], view:[.2,eye(22.41),22.41], zoom:1.75,
    label:'Corridor C · the measuring cord', title:'A field of your own',
    kind:'Parallel text', translation:'Draw the cord tight and mark out the boundaries of the fields.',
    story:'Even in paradise you would want to know where your neighbour’s field ended and yours began. Here, high on the wall, a team is already at work measuring the land.\n\nFollow the line through their hands and notice the loops of spare cord. In the Book of Gates twelve gods have the job of stretching that measuring line. The sun god orders them to lay out fields for the spirits who have passed judgment.\n\nFor a family depending on the coming harvest, a few paces of ground could make a real difference. The text gives the surveyors’ tool a remarkable meaning. In the land of the dead, the cord stands for justice itself.',
    source:'Read the sun god’s instructions to the surveyors', url:book(2,150),
    related:[
      ['Trace the cord across Chabe01’s full photograph','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_11.jpg'],
      ['Visit the fields in a painting at the Metropolitan Museum',met('548574')],
    ],
  },
  {
    at:[-1.58,3.03,23.20], view:[.04,eye(23.17),23.17], zoom:1.59, secondary:true,
    label:'Corridor C · serpent bearers', title:'The serpent at the gate',
    kind:'Parallel text', translation:'The serpent may reach the gateway but cannot go beyond it.',
    story:'Two teams on this wall seem to be doing much the same job. Both grip something long and thin. The team above has a measuring cord. The nine wrapped figures below have their hands full of live snake.\n\nIn the Book of Gates the serpent can travel as far as the next gateway. To get through safely the sun god needs all nine guards to keep it there.\n\nHow do they keep up their strength through the night? The text gives these guards an extraordinary diet. Simply hearing the voice of the passing sun god is enough to feed them.',
    source:'Read the orders given to the serpent bearers', url:book(2,145),
    related:[
      ['Compare the two long lines in the original photograph','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_11.jpg'],
      ['Study the drawing of the bearers in the Book of Gates',book(2,141)],
    ],
  },
  {
    at:[-1.58,3.35,18.62], view:[.13,eye(18.78),18.78], zoom:1.54,
    label:'Corridor C · judgment of Osiris', title:'A pig in court',
    kind:'Parallel scene', translation:'Osiris presides as the deeds of the dead are weighed.',
    story:'The little boat above the steps is sailing away from a courtroom. Its passengers are hard to see in the worn paint. Other copies of this scene give us a chance to catch up with them.\n\nIn the Book of Gates, Osiris, ruler of the dead, sits high above a flight of nine steps. A god stands on each step. At the top a balance weighs the deeds of someone who has died.\n\nAnd in the boat? A baboon wielding a stick drives a pig away from the court. An inscription on the stone coffin of an earlier king, Seti I, even supplies a name for the pig. It is called Eater of the Arm.',
    source:'See the court scene recorded in this tomb', url:gallery('16557jpg'),
    related:[
      ['Read about the extraordinary passengers in the boat',book(2,161)],
      ['Find the scene beside the doorway in the full photograph','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_13.jpg'],
    ],
  },
  {
    at:[-1.58,3.72,7.96], view:[.16,eye(8.23),8.23], zoom:1.93, secondary:true,
    label:'Corridor D · royal inscription', title:'A bee above a king',
    kind:'Royal title', translation:'Nesu-bity · King of Upper and Lower Egypt',
    story:'A bee and a plant can tell you which of a king’s names you are about to read. Find the wings of the insect above the long oval enclosing the royal name.\n\nBeside the bee is a sedge, a plant associated with Upper Egypt, the southern Nile valley. The bee represented Lower Egypt, the broad river delta in the north.\n\nTogether they announce the ruler of both lands. The name that follows is the one he took on becoming king. His familiar personal name, Ramesses, had a different introduction, Son of Re.',
    source:'Magnify the bee and plant on the original wall', url:'https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_15.jpg',
    related:[
      ['Explore the five titles of an Egyptian king','https://en.wikipedia.org/wiki/Ancient_Egyptian_royal_titulary'],
      ['Compare both royal names of Ramesses VI','https://pharaoh.se/ancient-egypt/pharaoh/ramesses-vi/'],
    ],
  },
  {
    at:[-2.19,1.41,7.13], view:[.48,eye(7.18),7.18], zoom:1.96,
    label:'Corridor D · low recess', title:'The beer that saved humanity',
    kind:'Recorded text', translation:'The Book of the Heavenly Cow tells how Re withdrew to the sky.',
    story:'You could walk straight past this little recess near the floor and miss the story of how the human race nearly came to an end. The survey records part of the Book of the Heavenly Cow here. The writing in this reconstruction comes from elsewhere in the tomb.\n\nIn the story, people rebel against the sun god Re. He sends his own eye to punish them. It takes the form of a ferocious goddess called Sekhmet, who comes close to killing everyone.\n\nThe gods find a way to save the survivors. They dye a lake of beer red as blood. Sekhmet drinks her fill and her fury subsides. Humanity survives, but Re leaves the earth to live in the sky.',
    source:'Find the Book of the Heavenly Cow in the survey of corridor D', url:'https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi',
    related:[
      ['Read the story of the goddess and the red beer at UCL',ucl('religion/deitiescreation.html')],
      ['Locate the low recesses on the measured plan of KV9','https://thebanmappingproject.com/sites/default/files/plans/KV09_0.pdf'],
    ],
  },
  {
    at:[2.07,2.92,5.23], focus:[2.07,2.69,5.17], view:[-.46,eye(4.67),4.67], zoom:1.2,
    label:'Chamber E · Book of Caverns', title:'The Mysterious One',
    kind:'Divine title', translation:'“The Mysterious One” · A name for Nut, the sky goddess.',
    story:'For a few hours every night, the sun shone on the dead. That was one way the people who made this tomb explained what happened after sunset. The sun god Re travelled underground, bringing warmth and movement to people who lay still in the dark.\n\nThe artists painted those people curled up in little oval chambers. Beside them stands a woman so tall that a man can stand on her palm. She is Nut, the goddess of the sky. You can just see the red sun in her other hand, at the edge of the painting.\n\nThe Book of Caverns, the story painted across this wall, calls her the Mysterious One. For the family burying a king, her presence held a promise. The sky could reach him even here.',
    source:'Theban Mapping Project · Nut in the Book of Caverns', url:gallery('15083jpg'),
    related:[
      ['See Nut swallow the sun elsewhere in this tomb',gallery('10993jpg')],
      ['How Egyptians explained the origins of the sky and earth',ucl('religion/deitiescreation.html')],
    ],
  },
  {
    at:[2.07,2.59,3.83], view:[.59,eye(3.81),3.81], zoom:1.56, secondary:true,
    label:'Chamber E · Book of Caverns', title:'Who should guard a grave?',
    kind:'Comparison', translation:'Anubis · A god of embalming and a guardian of graves.',
    story:'An animal that dug into a shallow grave could undo a family’s careful work in a single night. Why would anyone put a jackal in charge of the cemetery?\n\nThe long muzzle and pointed ears here belong to a figure bending towards a row of tightly wrapped bodies. Several Egyptian gods took this form. The best known, Anubis, watched over the work of the embalmers who prepared a body for burial.\n\nOne explanation for the choice of animal is that the Egyptians wanted its particular skills on their side. A creature that could find the most carefully hidden grave would make an excellent guard.',
    source:'Theban Mapping Project · The fifth division of the Book of Caverns', url:gallery('15153jpg'),
    related:[
      ['Read the name of Anubis on a coffin from Sedment',ucl('writing/system1.html')],
      ['Why a scavenger became a guardian of the dead','https://en.wikipedia.org/wiki/Anubis'],
    ],
  },
  {
    at:[2.07,2.68,2.64], view:[.19,eye(2.64),2.64], zoom:1.53, secondary:true,
    label:'Chamber E · Book of Caverns', title:'Four beds for the night',
    kind:'Scene', translation:'Four resting places around a single red sun.',
    story:'Try fitting four people around a fire so that everyone gets warm. The painter had a similar problem. The sun had to reach four bodies, each lying in a separate cave.\n\nFollow their feet. Two pairs point left, two right. Every head rests close to the red disk in the middle. This is how the Book of Caverns could show a god visiting several graves at once.\n\nActual burials varied enormously. A wealthy Egyptian might lie under a painted wooden cover. Someone poorer might be buried in pottery. Here four people have exactly the same small share of sunlight.',
    source:'Theban Mapping Project · The caverns in chamber E', url:gallery('15153jpg'),
    related:[
      ['Explore what a family could afford to bury someone in',ucl('burialcustoms/coffinsnk.html')],
      ['Follow the sun through the Book of Caverns','https://en.wikipedia.org/wiki/Book_of_Caverns'],
    ],
  },
  {
    at:[2.07,1.97,2.19], view:[.59,eye(2.21),2.21], zoom:1.35,
    label:'Chamber E · Book of Caverns', title:'The cauldron',
    kind:'Scene', translation:'Fifth division · The enemies of Re, guarded by two cobras.',
    story:'Egyptian embalmers went to great trouble to keep a dead person’s body together. They dried it, wrapped it in layers of linen and placed it inside a coffin. The body had to survive because parts of the person could return to it after death.\n\nHere the painters have carefully undone all that work. Four men hang upside down over a cauldron. Their feet line up along its rim and their bodies end at the neck. A cobra guards each side.\n\nIn the Book of Caverns these are enemies of Re, the sun god. Other scenes show the destruction of their heads and hearts. The punishment makes sense of the care taken with a burial. What these men have lost is the chance to live again.',
    source:'Theban Mapping Project · The guarded cauldron', url:gallery('15085jpeg'),
    related:[
      ['See what becomes of the missing heads and hearts',gallery('15152jpg')],
      ['Explore the ways Egyptians protected a body for burial',ucl('burialcustoms/coffins.html')],
    ],
  },
  {
    at:[2.07,1.93,3.29], view:[.68,eye(3.29),3.29], zoom:1.96, secondary:true,
    label:'Chamber E · Book of Caverns', title:'A witness under your ribs',
    kind:'Parallel text', translation:'“Do not stand against me as witness” · Book of the Dead, chapter 30A.',
    story:'An Egyptian woman named Hatnefer went to her grave with a gold chain. Hanging from it was a stone beetle engraved with a request that her own heart keep quiet.\n\nThe Egyptians believed the heart remembered what a person had done. When the gods judged Hatnefer it could testify against her. The spell on the beetle asked it to spare her.\n\nHere four dark red hearts hang below four heads in a bowl. They belong to enemies of the sun god, condemned to destruction. Hundreds of years before this wall was painted, Hatnefer had taken out the precaution of preparing her most important witness.',
    source:'Theban Mapping Project · The heads and hearts in the bowl', url:gallery('15152jpg'),
    related:[
      ['Turn over Hatnefer’s beetle to find the altered name',met('545146')],
      ['Read the appeal to the heart from another Egyptian burial',ucl('literature/religious/bd30a.html')],
    ],
  },
  {
    at:[-2.07,3.29,3.62], view:[-.03,eye(3.69),3.69], zoom:1.54,
    label:'Chamber E · Book of Gates', title:'What the dead eat',
    kind:'Symbol', translation:'Bꜣ · The ba, a part of a person that could leave the tomb.',
    story:'What would you bring someone who had been dead for years? An Egyptian family might still bring bread. They could leave it at a place where their relative was believed to receive offerings.\n\nThe birds raising their arms along this wall help explain how that food might reach someone buried deep underground. Each has a human face. Egyptians pictured a part of a person called the ba as a bird, free to travel between the tomb and the world outside.\n\nIn this episode of the Book of Gates, the sun god Re meets a group of souls beside a lake. He invites them to eat greens and cakes until they are full. The text says that people on earth still make offerings for them. A gift of bread from the living could help feed the dead.',
    source:'Book of Gates · The meal at the Lake of Serser', url:book(2,230),
    related:[
      ['Examine a stone table made to receive offerings',met('545055')],
      ['Read letters that families sent to their dead',ucl('literature/religious/lettersdead.html')],
    ],
  },
  {
    at:[-2.07,2.73,3.36], view:[-.2,eye(3.28),3.28], zoom:1.56,
    label:'Chamber E · Book of Gates', title:'A breath underwater',
    kind:'Parallel text', translation:'“Let there be breath to your nostrils, O ye who are deep in the waters.”',
    story:'A boat carrying Re, the sun god, is coming towards a pool in the land of the dead. An old man leaning on a staff calls to the people in the water to pay attention. Re is about to speak to them.\n\nYou can follow his words along the blue strip. Some people have their heads above water. Others stretch out their arms and legs, their bodies almost horizontal. Another copy of the Book of Gates calls the four groups bathers, floaters, swimmers and divers.\n\nRe asks each group to move a different part of the body. For the people furthest below the surface he does something more. He gives them air to breathe. The water where they might have drowned becomes a place they can live.',
    source:'Book of Gates · Re calls to the people in the water', url:book(2,225),
    related:[
      ['Compare the four groups of swimmers in another copy',book(2,222)],
      ['See Ramesses himself travelling in the sun’s boats',gallery('16287jpeg')],
    ],
  },
  {
    at:[-2.07,2.81,5.26], view:[-.45,eye(5.06),5.06], zoom:1.69, secondary:true,
    label:'Chamber E · Book of Gates', title:'Before there was dry land',
    kind:'Divine title', translation:'“He who dwells in Nu” · The waters that existed before creation.',
    story:'The old man at the end of the pool needs a long stick to stand. The Book of Gates calls him a resident of a place older than the earth beneath his feet.\n\nNu was the expanse of water Egyptians imagined before anything solid existed. To see what the first dry land might have looked like, a farmer had only to wait until autumn. As the Nile flood receded, little islands of black earth emerged.\n\nIn one creation story the sun first appeared above those waters. Here the old man draws the swimmers’ attention to a familiar sight. The sun is coming across the water again.',
    source:'The Book of Gates · The old man at the water’s edge', url:book(2,222),
    related:[
      ['How a flooded field helped Egyptians picture creation',ucl('religion/deitiescreation.html')],
      ['Read what the old man calls out to the swimmers',book(2,225)],
    ],
  },
  {
    at:[-2.07,2.08,4.62], view:[-.2,eye(4.66),4.66], focus:[-2.07,2.08,4.92], zoom:1.18,
    label:'Chamber E · Book of Gates', title:'Inside the coils',
    kind:'Parallel text', translation:'Kheti · The serpent that burns the enemies of Osiris.',
    story:'The men approaching the snake have their arms tied behind their backs. In the story painted here, Horus is about to tell them why. They dragged a sacred image of his father Osiris out of its hidden place.\n\nTo Egyptians a god could be present in a statue. Removing it from the shrine was an attack on the god himself. Horus, the son who defended his murdered father, now calls on a serpent named Kheti to breathe fire at the prisoners.\n\nThere are other figures so close to the snake that you might worry about them first. Each stands snugly inside a bend of its body. The Book of Gates calls them gods. They can stand there unharmed while Kheti burns the enemies of Osiris.',
    source:'Book of Gates · Kheti and the bound prisoners', url:book(2,232),
    related:[
      ['Read the charge Horus brings against the prisoners',book(2,235)],
      ['Follow the family quarrel that cost Osiris his life',ucl('religion/deitiescreation.html')],
    ],
  },
  {
    at:[0,3.69,1.2], view:[0,eye(3.04),3.04], front:true, zoom:1.12,
    label:'Entrance to the pillared hall', title:'The width of a doorway',
    kind:'Symbol', translation:'Horus of Behdet · The sun disk with falcon wings.',
    story:'A funeral procession carrying the king down this passage would have walked under the wings of a falcon. They stretch almost the full width of the stone above the doorway. Where you might expect to find the bird’s head and body, the artist has put a red sun.\n\nThis was a familiar sight at the entrances of Egyptian temples. A form of the god Horus called Horus of Behdet took the shape of a flying sun and guarded the king.\n\nHere the doorway marks a real change in the journey. On one side the walls tell stories about the fate of whole groups of the dead. On the other, a steep ramp passes between four pillars. You can see the man those wings were protecting, Ramesses VI, meeting the gods in person.',
    source:'Horus of Behdet and the winged sun', url:'https://en.wikipedia.org/wiki/Winged_sun#Ancient_Egypt',
    related:[
      ['Explore how an Egyptian temple led visitors towards a shrine',ucl('art/temple.html')],
      ['Walk through the doorways of Queen Nefertari’s tomb','https://thebanmappingproject.com/tombs/qv-66-queen-nefertari-merymut'],
    ],
  },
  {
    at:[-1.82,2.3,-1.67], view:[-.48,eye(.04),.04], front:true, zoom:1.45,
    label:'First left pillar', title:'The king’s two names',
    kind:'Royal name', translation:'Nebmaatre Meryamun · “Lord of Maat like Re, beloved of Amun.”',
    story:'The survey of this tomb records the names of two kings. Ramesses V started it in the twelfth century BC. After he died, Ramesses VI took over. On some doorways the new ruler had his own name carved directly over his predecessor’s. You can still see traces of the older signs.\n\nSo it would be easy to mistake the two ovals above the king’s hand for the names of those two men. Both belong to Ramesses VI. Each oval, called a cartouche, encloses a different way of naming him.\n\nThe left gives his birth name with royal titles. On the right is the name he took at his coronation. The basket at the bottom means “lord.” The disk at the top stands for Re, the sun god from whom the king claimed his authority.',
    source:'Peter Lundström · The names of Ramesses VI in hieroglyphs', url:'https://pharaoh.se/ancient-egypt/pharaoh/ramesses-vi/',
    related:[
      ['See a royal name cut directly over an earlier king’s name',gallery('19165jpg')],
      ['Learn which way to read a line of hieroglyphs',ucl('art/orientation.html')],
    ],
  },
  {
    at:[-1.77,1.96,-1.67], view:[-.71,eye(.02),.02], front:true, zoom:2.35, secondary:true,
    label:'First left pillar · offering hand', title:'The weight of a promise',
    kind:'Comparison', translation:'Presenting Maat · Offering justice and right order to a god.',
    story:'What could a king give the gods who had already given him Egypt? Here Ramesses balances a small cup on his open palm. Elsewhere in this tomb he makes an extraordinary gift in much the same gesture. He offers justice itself.\n\nMaat was the Egyptian word for the way things ought to be. It covered matters as different as a fair decision in a dispute and the sun rising on time. Keeping things in that order was a king’s job.\n\nThe Egyptians gave that promise a human shape. At Karnak, across the Nile, priests presented a tiny seated woman wearing an ostrich plume during the daily temple service. She was Maat herself.',
    source:'Tim Adams · The offering on the king’s palm', url:'https://commons.wikimedia.org/wiki/File:Tomb_of_Ramses_V_VI_in_Valley_of_the_Kings_on_West_Bank_of_Luxor_Egypt.jpg',
    related:[
      ['Find the offering of Maat at step 42 of the temple ritual',ucl('religion/dailycult.html')],
      ['See the offering of Maat in the burial chamber',gallery('10981jpg')],
    ],
  },
  {
    at:[1.86,1.97,-1.67], view:[.38,eye(.06),.06], front:true, zoom:1.43,
    label:'First right pillar', title:'Where the smoke goes',
    kind:'Offering', translation:'Snṯr · “Incense.” Ramesses VI makes an offering to Ptah.',
    story:'In the city of Memphis, a barber named Kha had himself pictured offering incense to Ptah, the god of craftsmen. His little limestone monument survives. Here a king makes much the same offering, on a pillar deep inside a royal tomb.\n\nRamesses VI balances a gold cup on his palm. A thin red line curls up from the incense. In a temple, a priest would light incense before opening the shrine in the morning. The scent announced the start of a day of service to the god.\n\nPtah seems to be missing from the king’s picture. Follow the direction Ramesses is facing around the corner of the pillar. There, on the narrow side overlooking the ramp, the god waits in his shrine.',
    source:'Theban Mapping Project · The king’s incense offering', url:gallery('16749jpg'),
    related:[
      ['Follow a priest through the morning ritual in a temple',ucl('religion/dailycult.html')],
      ['See Kha the barber offer incense to the very same god',ucl('memphis/uc14427.html')],
    ],
  },
  {
    at:[2.13,2.23,-1.67], view:[.73,eye(-.07),-.07], front:true, zoom:2.16, secondary:true,
    label:'First right pillar · royal crown', title:'How to fasten a cobra',
    kind:'Royal emblem', translation:'Uraeus · The upright cobra worn on the king’s forehead.',
    story:'A little snake rises from the edge of the king’s crown, directly above the bridge of his nose. In a painting it takes only a few strokes to keep the cobra in place. A goldsmith had to solve a trickier problem.\n\nAt the pyramid of an earlier king, Senusret II, an excavator named Hosni Ibrahim found a royal cobra made of gold. It had black stone eyes, a blue head and a hood set with coloured stones.\n\nBehind it were two small loops in the tail. They let someone fasten the protective snake securely to the crown, facing whatever the king faced.',
    source:'Tim Adams · The king in his crown on the first pillar', url:'https://commons.wikimedia.org/wiki/File:Tomb_of_Ramses_V_VI_in_Valley_of_the_Kings_on_West_Bank_of_Luxor_Egypt.jpg',
    related:[
      ['Examine the stones and fastenings of a real royal cobra','https://en.wikipedia.org/wiki/Uraeus'],
      ['See how artists altered an earlier king’s crown in this tomb',gallery('16328jpg')],
    ],
  },
  {
    at:[1.55,1.77,-2.16], view:[-.23,eye(-2.12),-2.12], zoom:1.4,
    label:'First right pillar · inner face', title:'The god who spoke', preferred:true,
    kind:'Translation', translation:'Ḏd mdw in Ptḥ · “Words spoken by Ptah …”',
    story:'The men who carved this pillar had a special reason to honour Ptah. He was the god of craftsmen. In his home city of Memphis, priests taught that he had made the world much as a skilled worker might make a statue, beginning with an idea.\n\nA later inscription called the Shabaka Stone explains how. Egyptians believed that people thought with their hearts. Ptah formed a plan in his heart, then spoke the names of the things he had imagined. As he spoke, they came into being.\n\nHere Ptah stands wrapped so tightly that only his head and hands emerge. Beside his face the inscription introduces a speech. Ramesses VI has brought him incense. The god who could create life with words is about to answer.',
    source:'Theban Mapping Project · Ptah in his shrine', url:gallery('10949jpg'),
    related:[
      ['Read how Ptah created the world on the Shabaka Stone','https://en.wikipedia.org/wiki/Shabaka_Stone'],
      ['Meet Ptah in a small sculpture at The Met',met('545966')],
    ],
  },
  {
    at:[1.55,2.44,-2.21], view:[.24,eye(-2.2),-2.2], zoom:1.91, secondary:true,
    label:'First right pillar · shrine roof', title:'Breaking the seal at dawn',
    kind:'Temple ritual', translation:'Opening the shrine · Admitting light to the face of the god.',
    story:'At the start of a temple service a priest broke a piece of clay. It was the seal on the cord that held the doors of the god’s shrine shut overnight.\n\nYou can trace the roof of just such a shrine over Ptah’s head. Its striped edge curves down around a red interior. The painter lets us see straight inside.\n\nA surviving ritual for the god Amun at Karnak describes what happened next. The priest untied the cord, let light fall on the god’s face and lay down with his own face against the floor.',
    source:'UCL Digital Egypt · The order of service for Amun at Karnak', url:ucl('religion/dailycult.html'),
    related:[
      ['See the complete painted shrine enclosing Ptah',gallery('10949jpg')],
      ['Find the small shrine of Ptah excavated at Memphis',ucl('religion/deitiesplaces.html')],
    ],
  },
  {
    at:[-1.55,3.32,-2.44], view:[-.35,eye(-2.27),-2.27], zoom:2.62, secondary:true,
    label:'First left pillar · painted band', title:'The tallest headdress',
    kind:'Comparison', translation:'Amun · “The hidden one,” a god closely associated with Thebes.',
    story:'The painter had very little room above the king’s head. Yet the dark figure in the gold kilt wears two tall plumes that take up almost a third of the available height.\n\nThose feathers recall the distinctive crown of Amun. His name means “the hidden one.” To a family living in Thebes, the city across the river, he was the great god of their own community. Over the centuries kings had built him an enormous temple complex at Karnak.\n\nOn this narrow strip even a distant viewer could pick out a familiar headdress long before they could read a name.',
    source:'Chabe01 · Photograph of the band of gods on the pillars', url:'https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_46.jpg',
    related:[
      ['Meet the gods worshipped in different Egyptian towns',ucl('religion/deitiesplaces.html')],
      ['How a local god of Thebes became a god of kings','https://en.wikipedia.org/wiki/Amun'],
    ],
  },
  {
    at:[-1.55,1.91,-2.04], view:[.14,eye(-2.09),-2.09], zoom:1.49,
    label:'First left pillar · inner face', title:'Three gifts in one hand',
    kind:'Symbols', translation:'ꜥnḫ · Life. ḏd · Stability. wꜣs · Power.',
    story:'In an Egyptian burial, a family could tuck a little charm shaped like a pillar into the linen around the body. Its four crossbars made it easy to recognise. That pillar was a hieroglyph, a picture used in writing, and it meant stability. Wearing the sign was a way to ask for its protection.\n\nYou can find the same pillar just above the god’s hands here. The artist has joined it to two other signs. A loop on a cross means life. A long staff with an animal’s head means power.\n\nAcross the passage, the god Ptah grips the same combination. The artists have put three of the things a king might ask of a god into a single object he could hold.',
    source:'The three signs on a divine staff', url:'https://en.wikipedia.org/wiki/Ptah#Representations_and_hypostases',
    related:[
      ['See a tiny pillar of stability worn as an amulet',met('549267')],
      ['Compare a carved model of the sign for life',met('546309')],
    ],
  },
  {
    at:[2.07,2.11,-2.77], view:[.75,eye(-4.36),-4.36], zoom:2.13, secondary:true,
    label:'First right pillar · reverse', title:'A falcon with two horizons',
    kind:'Comparison', translation:'Re-Horakhty · “Re, who is Horus of the two horizons.”',
    story:'A falcon high above the Nile might be the only creature in sight between you and the sun. Egyptian artists brought the two together in a single body.\n\nOn the far side of this pillar a hooked beak projects from beneath a great red disk. The combination is familiar from images of Re-Horakhty. His name joins Re, the sun, with Horus, a god of the sky who could appear as a falcon.\n\nHis two horizons lay on opposite sides of the valley. One marked the sun’s morning appearance. The other was where people watched it disappear behind these western hills.',
    source:'Chabe01 · The falcon and the sun disk on a pillar in KV9', url:'https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_46.jpg',
    related:[
      ['See how Egyptians combined the sun god with other gods','https://en.wikipedia.org/wiki/Ra'],
      ['Compare a bronze falcon with figures of other Egyptian gods',ucl('religion/deitiesplaces.html')],
    ],
  },
  {
    at:[-2.21,3.67,-3.61], view:[-.25,eye(-3.61),-3.61], zoom:1.52, secondary:true,
    label:'Pillared hall · side ceiling', title:'Telling time without a lamp',
    kind:'Astronomy', translation:'Decans · Groups of stars used to track the night and the year.',
    story:'If you woke in the dark and wanted to know how long it was until dawn, you could step outside and see which stars had risen.\n\nBetween the pillars, pale marks and straight lines survive on a dark blue ceiling. The astronomical paintings in this hall include star clocks. Egyptian observers followed groups of stars we call decans. Roughly every ten days a new group became visible just before sunrise after a spell hidden in the sun’s glare.\n\nOver the following nights the same stars rose earlier and earlier. Someone who knew the season could use their appearance to tell the hour.',
    source:'Theban Mapping Project · Star clocks in the pillared hall', url:gallery('16313jpg'),
    related:[
      ['Identify Orion among the figures on this ceiling',gallery('16309jpg')],
      ['How Egyptian observers divided the year into ten-day periods','https://en.wikipedia.org/wiki/Decan'],
    ],
  },
  {
    at:[1.55,2.27,-4.65], focus:[1.55,1.93,-4.93], view:[-.2,eye(-4.64),-4.64], zoom:1.55,
    label:'Second right pillar', title:'An ibis twice over',
    kind:'Translation', translation:'Ḏd mdw in Ḏḥwty · “Words spoken by Thoth …”',
    story:'A scribe keeping track of the days could watch the moon disappear and grow bright again. Egyptians gave the job of measuring time to Thoth, the god of writing. His headdress shows two stages of the moon at once. A slender crescent cups a great golden disk.\n\nThoth also had a job at the judgement of the dead. When a person’s heart was weighed to decide whether they had lived justly, he recorded the result. A king entering the next world had good reason to want this scribe on his side.\n\nThe long curved bill belongs to an ibis, a bird of the Nile. In the short column beside the moon there is a second, tiny ibis. This one writes the god’s name.',
    source:'Thoth, the moon and the work of a divine scribe', url:'https://en.wikipedia.org/wiki/Thoth',
    related:[
      ['Compare a bronze figure of Thoth at The Met',met('329907')],
      ['Use the direction of a bird’s beak to start reading',ucl('art/orientation.html')],
    ],
  },
  {
    at:[2.04,1.02,-4.44], view:[.71,eye(-2.97),-2.97], front:true, zoom:1.7, secondary:true,
    label:'Second right pillar · lower columns', title:'The columns the scribe left blank',
    kind:'Craft', translation:'Ruled columns show the space prepared for hieroglyphs.',
    story:'The lines dividing the columns continue almost to the foot of this pillar. The writing stops well short of them. For once you can see how much space a scribe had to plan before the first sign went in.\n\nWe know the other side of these workers’ lives from scraps of limestone. Chips left over from cutting tombs made convenient writing surfaces. A few strokes in black or red ink could record what someone owed.\n\nAmong the pieces kept at the Petrie Museum are a record of hiring a donkey, an account of fish received and advice for a pupil learning to write.',
    source:'R Prazeres · The full height of the inscribed pillar', url:'https://commons.wikimedia.org/wiki/File:KV9_Tomb_of_Ramses_V-VI_DSCF2772.jpg',
    related:[
      ['Browse workers’ notes, from donkey hire to a delivery of fish',ucl('deirelmedine/ostracaindex.html')],
      ['Compare the quick handwriting used for everyday business',ucl('writing/hieratic.html')],
    ],
  },
  {
    at:[-2.28,2.12,-4.44], view:[-.74,eye(-2.81),-2.81], front:true, zoom:1.68, secondary:true,
    label:'Second left pillar · figure of the king', title:'A pose you can try',
    kind:'Art technique', translation:'A face in profile and shoulders seen from the front.',
    story:'Stand with your shoulders square to a friend. Turn your head until they can see your nose in profile. Now try to turn both feet the same way while keeping your shoulders still.\n\nRamesses manages this awkward pose with ease. Even his eye opens towards us as if we were looking straight at him.\n\nEgyptian artists chose a useful angle for each part of a body. From the side you can see the curve of his nose and the gesture of his hand. From the front you can follow the wide collar all the way across his chest.',
    source:'R Prazeres · Study the king’s stance from crown to toes', url:'https://commons.wikimedia.org/wiki/File:KV9_Tomb_of_Ramses_V-VI_DSCF2774.jpg',
    related:[
      ['See how Egyptian artists combined views of the human body','https://en.wikipedia.org/wiki/Art_of_ancient_Egypt'],
      ['Compare a royal figure from a much earlier reign at Amarna',met('544960')],
    ],
  },
  {
    at:[-.86,2.32,-7.18], focus:[0,2.16,-7.18], view:[.07,eye(-3.12),-3.12], front:true, zoom:1.13,
    label:'West wall · pillared hall', title:'Two images of Osiris',
    kind:'Translation', translation:'Ḏd mdw in Wsir · “Words spoken by Osiris …”',
    story:'Osiris had already been through the ordeal that awaited a dead king. In one Egyptian account his brother Seth killed him and scattered the pieces of his body. His wife Isis found them and put him back together. Osiris went on to rule the dead, while their son Horus became king among the living.\n\nThat story gave a royal family a way to understand a succession. The son could take his father’s place on earth while the father continued to reign in another world.\n\nAbove the ramp Ramesses VI approaches Osiris from both sides. The god sits back to back with his own image, holding the crook and flail of a ruler. The people carrying the dead king further into the tomb had to pass beneath those thrones.',
    source:'Theban Mapping Project · Ramesses offers gifts to Osiris', url:gallery('15156jpg'),
    related:[
      ['Read how Isis recovered the body of Osiris',ucl('religion/deitiescreation.html')],
      ['Compare the royal symbols on a statue of Osiris',met('546112')],
    ],
  },
  {
    at:[1.91,1.47,-7.18], view:[.73,eye(-4.88),-4.88], front:true, zoom:2.48, secondary:true,
    label:'West wall · right of the shrine', title:'A drink for the dead',
    kind:'Ritual', translation:'Libation · A gift of liquid poured out for a god or a dead person.',
    story:'One of the king’s hands is easy to miss. The raised arm carries a long burner at shoulder height. Down beside the gold point of his kilt, the other hand tips a small vessel towards the ground.\n\nPouring a drink for the dead was something a family could do without the resources of a king. A limestone monument in London shows members of a family pouring water over the gifts they had brought.\n\nHere the recipient is Osiris, ruler of the dead. Through the opening between the pillars you can see why the artist gave Ramesses two hands full. He could bring both water and fragrant smoke.',
    source:'Theban Mapping Project · The king bringing offerings to Osiris', url:gallery('15156jpg'),
    related:[
      ['Inspect the small vessel in the king’s lowered hand','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_38.jpg'],
      ['See a family pouring water over its offerings in UCL’s collection',ucl('religion/dailycult.html')],
    ],
  },
  {
    at:[.99,2.64,-7.18], view:[.45,eye(-3.57),-3.57], front:true, zoom:2.68, secondary:true,
    label:'West wall · beside Osiris', title:'Which way do the birds face?',
    kind:'Reading direction', translation:'The signs beside a figure usually face the same way as the figure.',
    story:'To work out where an Egyptian inscription begins, find a bird. A bird’s beak usually points towards the start of a line. Human faces and the heads of animals can give you the same clue.\n\nHere two seated figures of Osiris sit back to back. The columns beside the crown on the right belong to a god facing right. Across the shrine the arrangement reverses, right down to the way the little signs turn.\n\nThat rule has helped scholars piece together broken monuments. Even when a whole person is missing, a few surviving birds can tell us which way they faced.',
    source:'UCL Digital Egypt · How to find the start of a line', url:ucl('art/orientation.html'),
    related:[
      ['Compare both sets of captions over the double shrine',gallery('15156jpg')],
      ['Try reading individual signs in Egyptian writing',ucl('writing/hieroglyphic.html')],
    ],
  },
  {
    at:[.6,H-.01,-6.61], focus:[.45,H-.01,-6.4], view:[.3,eye(-4.19),-4.19], zoom:1.48,
    label:'Ceiling of the pillared hall', title:'Sunset at her lips',
    kind:'Divine name', translation:'Nwt · Nut, the sky goddess.',
    story:'Outside this tomb you can watch the sun drop behind the cliffs. The artists working underground had to show what happened next.\n\nHigh above the pillars, follow the gold edging of the ceiling until it curves into a woman’s face. The red circle at her lips is the setting sun. Her name is Nut. Egyptians pictured the sky as her body, stretching from one horizon to the other. Every evening she swallowed the sun. It travelled through her during the night and she gave birth to it in the east each morning.\n\nIn this hall the Books of Day and Night trace that journey across the ceiling. For a dead king hoping to be born again, every sunrise was evidence that such a return was possible.',
    source:'Theban Mapping Project · The moment before sunset in KV9', url:gallery('10993jpg'),
    related:[
      ['Compare the sky over the king’s burial chamber',gallery('15148jpg')],
      ['Explore the stories Egyptians told about Nut','https://en.wikipedia.org/wiki/Nut_(goddess)'],
    ],
  },
  {
    at:[-1.55,-.99,-6.64], view:[.45,eye(-6.38),-6.38], focus:[-1.55,-.99,-6.72], zoom:1.1,
    label:'South side of the descent', title:'A crown above the coils',
    kind:'Royal name', translation:'Nb-mꜣꜥt-Rꜥ mry-Imn · “Lord of Maat like Re, beloved of Amun.”',
    story:'As the floor drops away between the pillars, the painted coils along the ramp grow taller. At the bottom you meet the head of a cobra. She wears the crown of a king and has the wings of a bird.\n\nThe goddess here is Nekhbet, a protector of Egyptian kings. Artists often showed her as a vulture hovering over the ruler. Here her wings shelter something much smaller. Two tiny ovals contain the names of Ramesses VI.\n\nTo an Egyptian family, keeping a dead relative’s name alive was part of keeping the person alive. People carved names into stone so later generations could read them aloud. Here the king’s names have a guardian of their own, stationed beside the route his body took into the tomb.',
    source:'Theban Mapping Project · Nekhbet beside the ramp', url:gallery('udvvok00685'),
    related:[
      ['Compare the king’s throne name in another part of KV9',gallery('15081jpg')],
      ['Trace the signs that spell Ramesses VI’s royal names','https://pharaoh.se/ancient-egypt/pharaoh/ramesses-vi/'],
    ],
  },
  {
    at:[1.55,-.69,-6.7], view:[-.15,eye(-6.45),-6.45], zoom:1.22,
    label:'North side of the descent', title:'The other half of Egypt',
    kind:'Symbol', translation:'Dšrt · The Red Crown of Lower Egypt.',
    story:'If you left this valley by boat and let the Nile carry you downstream, you would travel north. The river would take you towards the Delta, where it divides into branches before reaching the Mediterranean. That explains a pair of names that can sound backwards. Lower Egypt lay in the north, downstream. Upper Egypt lay to the south.\n\nThe cobra beside you wears the Red Crown of Lower Egypt. Most of its paint has gone, but a fine curl still rises from the front. On the other side of the ramp the tall White Crown of Upper Egypt fits inside the red one.\n\nA pharaoh ruled both lands. His artists could make that claim in a tomb far from the Delta simply by choosing which crowns to carve.',
    source:'How the Red and White Crowns fit together', url:'https://en.wikipedia.org/wiki/Pschent',
    related:[
      ['Find the gods associated with different regions of Egypt',ucl('religion/deitiesplaces.html')],
      ['Compare the crown on the opposite side of the ramp',gallery('udvvok00685')],
    ],
  },
  {
    at:[-1.55,.03,-8.59], view:[.32,eye(-8.54),-8.54], zoom:1.6,
    label:'Lower passage · first hour', title:'Nine pairs of hands',
    kind:'Parallel text', translation:'“Open to me the doors with your hands, O ye Apes.”',
    story:'At sunset the sun god Re arrived at the entrance to the land of the dead. His boat was ready, but someone still had to let him in. On this wall the welcoming party consists of nine baboons.\n\nThey sit three to a row, their hands stretched out in front of them. In a book called the Amduat, Egyptian for “What is in the Underworld,” Re calls on the baboons to use those hands to open the doors. The little groups of signs beside the figures give them individual names.\n\nThis is the first of twelve hours of night. The book taught its reader who lived along the route and how to address them. A king who knew the way could hope to travel with the sun.',
    source:'The Amduat · The sun god asks for the doors to open', url:book(1,18),
    related:[
      ['Study the first hour’s baboons in a KV9 photograph',gallery('16301jpg')],
      ['See how another copy groups the nine baboons',book(1,8)],
    ],
  },
  {
    at:[-1.55,-2.65,-8.34], view:[-.14,eye(-8.035),-8.035], zoom:2.03, secondary:true,
    label:'Lower passage · first hour', title:'The beetle in the damaged boat',
    kind:'Parallel text', translation:'“The coming into being of Osiris” · A caption from the Amduat.',
    story:'Two men kneel in a boat, facing each other across a patch of missing plaster. Between their raised hands, just enough of a dark curved body survives to suggest the size of their passenger.\n\nHow do we know what was there? Other tombs preserve copies of the same illustrated account of the sun’s journey, called the Amduat. In the matching boat sits a giant beetle. Three snakes glide ahead of it, just as they do here.\n\nA beetle rolling a ball of dung offered Egyptians a familiar picture of the sun moving across the sky. Here the caption connects it with another new beginning, the return to life of the god Osiris.',
    source:'The Amduat · The beetle’s boat and the three snakes ahead', url:book(1,6),
    related:[
      ['Enlarge the surviving outlines on the passage wall','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_50.jpg'],
      ['Why Egyptians connected beetles with the rising sun','https://en.wikipedia.org/wiki/Khepri'],
    ],
  },
  {
    at:[-1.55,-.03,-9.36], view:[-.15,eye(-9.19),-9.19], zoom:1.62, secondary:true,
    label:'Lower passage · first hour', title:'A book you could walk through',
    kind:'Parallel text', translation:'“The goddesses who open the gates in the earth.”',
    story:'A reader of this book would have needed a stepladder to reach the top of the page. The Amduat filled whole walls with instructions for finding a way through the land of the dead.\n\nHere narrow boxes contain women in long dresses, each with her own name. They belong to a company of twelve goddesses responsible for opening the gates in the earth.\n\nJust before their names, one version of the book explains why the artists took such trouble. Making the pictures according to the proper instructions would give the person who commissioned the copy magical protection. The king could take his guides with him.',
    source:'The Amduat · Instructions for the copyist and the names of the gatekeepers', url:book(1,8),
    related:[
      ['See how many gatekeepers fit into this section of wall',gallery('16301jpg')],
      ['Explore the twelve hours of a book made for royal tombs','https://en.wikipedia.org/wiki/Amduat'],
    ],
  },
  {
    at:[.49,.5,-9.23], focus:[.33,.5,-9.13], view:[0,eye(-7.79),-7.79], zoom:1.23,
    label:'Lower passage · ceiling', title:'Under outstretched wings',
    kind:'Royal title', translation:'Sꜣ Rꜥ · “Son of Re.”',
    story:'The painters had a problem. A visitor could recognise a goose at a glance, but how do you draw the idea that one person is someone else’s son? An Egyptian scribe could borrow the sound of the word for goose. The word for son sounded much the same.\n\nBetween the outstretched wings overhead, find a goose beside a red disk. Put the two signs together and you have “Son of Re.” Re was the sun god. The yellow oval that follows this title contains the name of his royal son, Ramesses VI.\n\nEgyptian kings had been using that title for more than a thousand years. Here the family connection matters especially. The dead king is about to follow the route his divine father takes each night.',
    source:'Theban Mapping Project · Vultures over the passage', url:gallery('16299jpeg'),
    related:[
      ['Try reading signs for sounds and ideas with UCL',ucl('writing/hieroglyphic.html')],
      ['Find the goose and sun in the titles of Ramesses VI','https://pharaoh.se/ancient-egypt/pharaoh/ramesses-vi/'],
    ],
  },
  {
    at:[-.33,.5,-9.49], view:[-.21,eye(-8.34),-8.34], zoom:1.83, secondary:true,
    label:'Lower passage · ceiling', title:'What the vulture carries',
    kind:'Symbol', translation:'Shen · A loop of rope representing protection.',
    story:'At first the vulture seems to be carrying a pair of long striped poles. At the end nearest its body, each green foot closes around a much smaller object. You can trace a circle with a short straight bar across one side.\n\nThis is the shape of a shen ring. A loop of rope with its ends tied together could stand for protection all the way around a person.\n\nA scribe could stretch that circle into a long oval and fit a king’s name inside it. There are examples right beside the bird. We call those elongated rings cartouches.',
    source:'R Prazeres · Close view of the vulture’s feet', url:'https://commons.wikimedia.org/wiki/File:KV9_Tomb_of_Ramses_V-VI_DSCF2826.jpg',
    related:[
      ['Follow the loop from a bird’s claws to a royal name','https://en.wikipedia.org/wiki/Shen_ring'],
      ['See the line of vultures over the descent in KV9',gallery('16299jpeg')],
    ],
  },
  {
    at:[-1.55,-.07,-11.86], view:[.34,eye(-11.89),-11.89], zoom:1.63,
    label:'Corridor G · second hour of the Amduat', title:'The grain god’s boat',
    kind:'Parallel text', translation:'“The boat that carries Neper.”',
    story:'An Egyptian farmer sowing grain after the Nile flood had to part with food the family could have eaten. For a while there would be nothing to show for it but a patch of dark earth. Then the first green shoots would appear.\n\nA pair of plants grows out of this boat, one at either end. Two figures stand on deck with a third kneeling between them. Another copy of the Amduat, the account of the sun’s night journey, identifies the passenger as Neper. Egyptians gave the grain that fed them the identity of a god.\n\nIn the second hour of night his boat sails ahead of the sun. For anyone wondering how life could begin again underground, a field of grain offered a familiar answer.',
    source:'The Amduat · The boat carrying Neper', url:book(1,26),
    related:[
      ['See grain harvested in the tomb of an Egyptian official',met('548574')],
      ['See how a household turned grain into flour',met('552233')],
    ],
  },
  {
    at:[-1.55,-.97,-12.33], view:[-.31,eye(-12.32),-12.32], zoom:1.69, secondary:true,
    label:'Corridor G · second hour', title:'Two rivals in one kilt',
    kind:'Interpretation', translation:'A two-headed god, sometimes identified with Horus and Seth.',
    story:'At first it looks as if two men have bumped into each other in the procession. Follow their shoulders down and the two heads share one gold shirt, one white kilt and a single pair of legs.\n\nOne suggestion is that these faces belong to Horus and Seth. If so, the two have come a long way. In Egyptian stories Seth killed his brother Osiris and took the throne. Osiris’s son Horus grew up to challenge his uncle in combat and in court.\n\nThe identification remains uncertain. But the artist has made the practical difficulty wonderfully clear. They can look in opposite directions. They have to walk together.',
    source:'The Amduat · The two-headed figure and a possible identification', url:book(1,32),
    related:[
      ['Read how Horus challenged his uncle for the throne',ucl('religion/deitiescreation.html')],
      ['Find the two faces in a survey photograph of the wall',gallery('19245jpg')],
    ],
  },
  {
    at:[-1.55,-.13,-13.03], view:[.06,eye(-12.98),-12.98], zoom:1.56,
    label:'Corridor G · second hour', title:'A passenger without a body',
    kind:'Interpretation', translation:'The head of Osiris and the White Crown, as identified in a parallel copy.',
    story:'A crocodile has taken over an entire boat. Its long tail rests against one end and its snout nearly touches the other. Just behind the front legs a human head seems to rise out of its back. A tall white crown grows beside it on a thin stalk.\n\nWe have several Egyptian copies of this voyage through the second hour of night. An early translator, E. A. Wallis Budge, thought the head belonged to Osiris, a king whose brother killed him and scattered his body. His wife Isis gathered the pieces so he could live again as ruler of the dead.\n\nEven the identity of the animal has prompted different readings. Budge called it a lizard. The team that surveyed this tomb saw a crocodile. Here you can judge for yourself.',
    source:'Theban Mapping Project · A crocodile rides in the second hour', url:gallery('14752jpg'),
    related:[
      ['Compare the same passenger in an early illustrated translation',book(1,25)],
      ['How the scattered body of Osiris became whole again',ucl('religion/deitiescreation.html')],
    ],
  },
  {
    at:[-1.55,-1.07,-13.22], view:[-.17,eye(-13.2),-13.2], zoom:1.92, secondary:true,
    label:'Corridor G · second hour', title:'Three seats beside the river',
    kind:'Parallel text', translation:'Three seated gods with the wrapped bodies of mummies.',
    story:'In the middle of a long file of people on foot, three gods have been given chairs. Their knees make square corners and the seats are picked out in red and gold. The central figure has a human face. His neighbours have animal heads.\n\nAnother copy of this scene describes the three as wrapped like mummies. Even sitting among so many lively companions, they can scarcely move.\n\nThe story gives their whole company a way to answer the approaching sun god. He speaks first. At the sound of his voice, their throats fill with breath and they can speak back to him.',
    source:'The Amduat · Three seated figures among the standing gods', url:book(1,31),
    related:[
      ['Read what happens to their voices as the sun passes',book(1,36)],
      ['Compare the three heads and the painted seats in the photograph','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_56.jpg'],
    ],
  },
  {
    at:[-1.55,-.15,-14.29], view:[-.08,eye(-14.21),-14.21], zoom:1.69,
    label:'Corridor G · second hour', title:'A rattle as tall as a woman',
    kind:'Symbol', translation:'Sistrum · A ritual rattle associated with Hathor.',
    story:'In an Egyptian temple, a woman could make music for the goddess Hathor by shaking a small rattle called a sistrum. Metal pieces slid along wires and struck one another as she moved her wrist. Hathor was associated with music, dancing and joy.\n\nThe instrument on this boat would take some lifting. Its handle stands on the deck between two women and its top reaches as high as their heads. The golden face with cow’s ears belongs to Hathor herself. Her face often decorated the real instruments.\n\nThis is part of the fleet that travels with the sun through the night. Alongside an instrument enlarged to the size of a person, the artist found space for a passenger so small you might miss it, a beetle beside the woman on the right.',
    source:'Theban Mapping Project · The boat carrying a sistrum', url:gallery('16393jpg'),
    related:[
      ['Inspect the wires and handle of a surviving temple rattle',met('545681')],
      ['See another drawing of the rattle, the women and the beetle',book(1,24)],
    ],
  },
  {
    at:[-1.55,-.8,-14.88], view:[-.2,eye(-14.91),-14.91], zoom:1.86, secondary:true,
    label:'Corridor G · second hour', title:'When the grain failed to arrive',
    kind:'Historical context', translation:'Three gods with ears of grain growing from their hair.',
    story:'The three men with what look like long rabbits’ ears are wearing grain in their hair. To the people who worked in these corridors, grain was also a wage.\n\nDuring the reign of Ramesses III, a few decades before these scenes were painted, the royal tomb workers’ rations ran late. The scribe Amennakht recorded what happened next. The men walked past a guard post shouting “We are hungry!” and sat down behind a temple.\n\nFor the gods in this procession the fields of the afterlife supplied food in abundance. The families who made the pictures sometimes had to fight to get their share.',
    source:'The Amduat · How the artists distinguished the grain bearers', url:book(1,31),
    related:[
      ['Read the workers’ words in the Strike Papyrus at Turin','https://collezioni.museoegizio.it/en-GB/material/Cat_1880/'],
      ['Find a record of supplies for a royal tomb crew at item 73',ucl('deirelmedine/ostracaindex.html')],
    ],
  },
  {
    at:[-1.55,-1.535,-13.56], focus:[-1.56,-1.535,-13.56], view:[.11,eye(-13.56),-13.56], zoom:1.45,
    label:'Corridor G · visitors in Roman Egypt', title:'The visitor in red ink', slug:'a-doctor-with-a-torch',
    kind:'Greek inscription', translation:'Παμώνθης · Pamonthes, an Egyptian name meaning “man of Montu,” a god worshipped here at Thebes.',
    story:'Under the feet of the gods, a visitor wrote his name in red ink. You can still see it twice, once on each line. The letters are Greek. The name, Pamonthes, is Egyptian.\n\nPamonthes lived in Roman Egypt, where Greek was widely used in writing. When he walked in, this tomb was already over a thousand years old. Travellers came to see what many believed was the burial place of Memnon, a hero who fought at Troy. Hundreds left messages. Some even reviewed the paintings.\n\nA century ago, the scholar Jules Baillet photographed these letters. He spotted a clue to the date. Another visitor, Apollonios, had scratched his name and the year of his visit into the wall in the middle of the second century AD. The red ink lies over the cuts. That tells us Pamonthes came later, even though he left no date of his own.',
    source:'Jules Baillet’s record of both visitors · nos. 1500 and 1501', url:'https://archive.org/details/MIFAO42-2/page/n136/mode/1up',
    related:[
      ['Match the red letters to Baillet’s photograph from a century ago','https://archive.org/details/MIFAO42-2/page/n308/mode/1up'],
      ['Zoom into Chabe01’s full photograph of this wall','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_56.jpg'],
      ['Why ancient travellers came to see the tomb of Memnon','https://en.wikipedia.org/wiki/KV9#Later_history'],
    ],
  },
  {
    at:[-1.55,-1.819,-14.07], view:[-.26,eye(-14.07),-14.07], zoom:2.41, secondary:true,
    label:'Corridor G · visitors in Roman Egypt', title:'Three lines from Januarius',
    kind:'Latin inscription', translation:'Vidi et miravi locum · “I saw and marvelled at this place.”',
    story:'Above the women’s heads are faint red marks in three short lines. A century ago you could still read a visitor’s verdict on this tomb. His name was Januarius and he was impressed.\n\nMost ancient visitors who wrote here used Greek. Januarius chose Latin. Two letters after his name, PP, may even tell us his profession. Jules Baillet, who recorded the inscription, understood them as the title of a senior Roman soldier.\n\nHis three lines spanned just 25 centimetres. In Baillet’s photograph you can make out the last word on a line by itself, LOCVM. It means “place.” He was describing this very corridor.',
    source:'Jules Baillet · The Latin inscription of Januarius, no. 1504', url:'https://archive.org/details/MIFAO42-2/page/n136/mode/1up',
    related:[
      ['Find the three short lines above the women’s heads on plate 23a','https://archive.org/details/MIFAO42-2/page/n308/mode/1up'],
      ['Why a visitor writing Latin in Egypt might have worn a uniform',ucl('writing/latin.html')],
      ['Compare the surviving traces in a photograph taken in 2025','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_56.jpg'],
    ],
  },
  {
    at:[-1.55,-2.23,-14.61], view:[-.24,eye(-14.6),-14.6], zoom:1.93, secondary:true,
    label:'Corridor G · third hour', title:'A falcon among the mourners',
    kind:'Divine emblem', translation:'The falcon of Sokar on a ceremonial pole.',
    story:'A pale bird interrupts the line of people. A painter who wanted it to meet them at eye level had a simple solution. Give it a perch as tall as a man’s chest.\n\nIn the third hour of the sun’s underground journey, this bird stands for Sokar, a god associated with the dead. In another copy of the book four women in the same group have names connected with mourning.\n\nTheir grief had a particular rhythm. The inhabitants of this region spoke words of praise when the sun god arrived. As his light moved on, they began to weep.',
    source:'The Amduat · Four mourners and the falcon on its stand', url:book(1,53),
    related:[
      ['Read the work entrusted to this procession',book(1,54)],
      ['Follow the change from the second to the third hour in KV9',gallery('19246jpg')],
    ],
  },
  {
    at:[1.55,-.01,-14.92], view:[.27,eye(-14.93),-14.93], zoom:1.65, secondary:true,
    label:'Corridor G · first hour scene', title:'When the sun needs a light',
    kind:'Parallel text', translation:'“Give me light and be my guides” · Re addresses the gods.',
    story:'Who would ever need to carry a light for the sun? In the opening hour of the Egyptian night, the sun god himself asks for help finding his way in the dark.\n\nBeside the seated singers stand women with straight arms and long pale dresses. The accompanying text in another copy names twelve goddesses whose job is to guide him.\n\nThere is a family connection behind his request. Re tells the gods assembled here that he made them out of his own body. The creator now depends on his children to take him safely through a country they know better than he does.',
    source:'The Amduat · The sun god asks for help', url:book(1,18),
    related:[
      ['Read the individual names of the twelve guides',book(1,11)],
      ['Compare the guides with the seated singers on this wall','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_52.jpg'],
    ],
  },
  {
    at:[1.55,-.07,-16.53], view:[-.33,eye(-16.46),-16.46], focus:[1.55,-.07,-16.49], zoom:1.32,
    label:'Corridor G · first hour scene', title:'Nine voices, three faces',
    kind:'Parallel text', translation:'“The gods who praise Re.”',
    story:'When the sun god entered the land of the dead at dusk, a group of gods gathered to welcome his boat with a song of praise.\n\nThe nine singers are here. Each holds up both hands, the gesture people used when addressing a god. At first they seem to be copies of one another. Then you notice that three have human faces, three have pointed jackal ears, and three have long crocodile jaws.\n\nIn another copy of the story each has a name. The arrangement helped a reader keep track of a whole crowd of individuals, three at a time, as the sun passed through their stretch of the night.',
    source:'The Amduat · Nine gods who praise the sun', url:book(1,10),
    related:[
      ['Compare the baboons in the neighbouring scene',gallery('16301jpg')],
      ['Explore the animals associated with Egyptian gods',ucl('religion/deitiesplaces.html')],
    ],
  },
  {
    at:[1.55,-.78,-16.12], view:[.12,eye(-16.08),-16.08], zoom:1.24, secondary:true,
    label:'Corridor G · first hour scene', title:'Four heads above the gold',
    kind:'Divine names', translation:'Four figures linked with Re, Atum, Khepri and Osiris.',
    story:'Four dark heads poke out above four golden shapes. The faces look so much alike that the quickest way to tell one figure from another is to read the small signs beside them.\n\nIn another copy of the scene, each name ends with the name of a god. Three belong to different ways of imagining the sun. Re is the sun itself, Atum the creator and Khepri the new sun coming into being.\n\nThe fourth is Osiris, ruler of the dead. In the very first hour of the night the artist has brought the sun and the god it will meet underground into the same little group.',
    source:'The Amduat · The four names in the first hour', url:book(1,4),
    related:[
      ['Enlarge the short captions beside the four heads','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_52.jpg'],
      ['Explore the different names Egyptians gave the creator',ucl('religion/deitiescreation.html')],
    ],
  },
  {
    at:[.08,.49,-15.89], focus:[.04,.49,-16.14], view:[.02,eye(-17.38),-17.38], zoom:1.12,
    label:'Corridor G · ceiling', title:'A bird in the dark',
    kind:'Comparison', translation:'Bꜣ · The mobile part of a person, often shown as a bird.',
    story:'Suppose you had everything you needed inside a tomb. You might still want to leave it. One of the great pleasures Egyptians hoped to enjoy after death was the freedom to go out into the daylight.\n\nOn the ceiling a figure lies inside a golden frame. Beside the body a small bird has opened its wings. This recalls the way Egyptians showed the ba, a part of a person that could move about after death. Artists often gave it the body of a bird and a human head.\n\nThere was one condition on that freedom. The ba needed to find its way back and rejoin the body. That helps explain why families worked so hard to preserve a mummy, even when they imagined their loved one flying far beyond the tomb.',
    source:'Theban Mapping Project · Figures on beds in KV9', url:gallery('16297jpg'),
    related:[
      ['See a human face on the body of a bird at The Met',met('545942')],
      ['Read a wife’s letter to her dead husband',ucl('literature/religious/lettersdead.html')],
    ],
  },
  {
    at:[-.07,.24,-20.72], view:[0,eye(-18.72),-18.72], zoom:1.15,
    label:'Corridor H · ceiling', title:'The boat inside a snake',
    kind:'Comparison', translation:'Mḥn · Mehen, “the coiled one,” protector of the sun god.',
    story:'A wooden boat on the Nile needed a hull to keep the water out. The boat that carried the sun through the land of the dead had a different problem. An enormous serpent called Apophis tried to stop its passage. If he succeeded, morning would never come.\n\nOne of the sun god’s most trusted defenders was another snake. His name was Mehen, the coiled one. Artists drew his body curving around the passengers like a living wall.\n\nFollow the two golden lines beneath this crew. One traces the bottom of the boat. The other rises at the end into a serpent’s head. You can compare it with a painting in the nearby tomb of King Horemheb, where Mehen’s long body shelters the sun god on the same dangerous crossing.',
    source:'Theban Mapping Project · A protective serpent in the burial chamber', url:gallery('16298jpg'),
    related:[
      ['Compare the snake around the boat in King Horemheb’s tomb',met('557792')],
      ['Discover an ancient game named for the coiled snake',met('545801')],
    ],
  },
  {
    at:[.03,.24,-23.08], view:[0,eye(-20.67),-20.67], zoom:1.36, secondary:true,
    label:'Corridor H · ceiling', title:'Who pulls the sun?',
    kind:'Comparison', translation:'“We tow you, Re, we guide you” · Book of Gates.',
    story:'Even travelling downstream on the Nile could be hard work. A wind from the north blew against boats heading for the sea. On a model buried with an official named Meketre, the sail lies folded on deck and eighteen men have taken to the oars.\n\nAbove you a company of golden figures moves in step ahead of the sun’s boat. Each bends both arms in almost exactly the same way.\n\nEgyptians imagined several ways of keeping their most important passenger moving. In another account painted in this tomb, the Book of Gates, the gods work from outside the boat. They take hold of a rope and tow the sun.',
    source:'Chabe01 · The company ahead of the solar boat', url:'https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_62.jpg',
    related:[
      ['Hear the towing crew describe its work in another book',book(2,224)],
      ['Count the rowers on an Egyptian official’s model boat',met('544213')],
    ],
  },
  {
    at:[-1.55,-.56,-20.24], view:[.4,eye(-20.14),-20.14], zoom:1.35,
    label:'Corridor H · tenth hour', title:'Holding up a word',
    kind:'Hieroglyph', translation:'Nṯr · “God.”',
    story:'If an Egyptian scribe needed to write the word “god,” one way was to draw a little piece of cloth attached to a pole. A sign like that could fit between the lines on a sheet of papyrus.\n\nHere the painter has enlarged the sign until two seated women can reach out and hold it between them. Their feet touch the ground and their knees are bent, although there is no chair beneath either of them.\n\nThis scene belongs to the tenth hour of the sun’s journey underground. Another copy of the story says that the goddesses emerge from the very sign they hold. They help gather souls and purify spirits as the sun passes. The artist has given them a way to show you exactly where they came from.',
    source:'The Amduat · Where the goddesses come from', url:book(1,218),
    related:[
      ['Learn how an Egyptian picture can stand for a whole word',ucl('writing/hieroglyphic.html')],
      ['Compare the goddesses beside the two upright snakes',book(1,216)],
    ],
  },
  {
    at:[-1.55,-.21,-19.15], view:[-.12,eye(-19.27),-19.27], zoom:1.99, secondary:true,
    label:'Corridor H · tenth hour', title:'The women who restored an eye',
    kind:'Parallel text', translation:'The goddesses who make the eye of Horus shine again.',
    story:'The standing goddess with the animal muzzle belongs to a group with a surprisingly delicate task. During the tenth hour of the night eight goddesses must help put an eye back in working order.\n\nIn stories about a struggle for the throne, the god Horus lost or injured an eye fighting his uncle Seth. Here a company of women, four with lionesses’ heads, recite words to make the eye shine again each day.\n\nAn Egyptian could carry the happy ending of that story. People wore little charms shaped like the restored eye in the hope that some of its power to heal would pass to them.',
    source:'The Amduat · The sun god’s instructions to the goddesses', url:book(1,220),
    related:[
      ['See the human and falcon features of a healed eye at The Met',met('550997')],
      ['Compare the women with the lionesses in the procession',book(1,219)],
    ],
  },
  {
    at:[-1.55,-.26,-22.45], view:[.31,eye(-21.99),-21.99], zoom:1.67,
    label:'Corridor H · tenth hour', title:'Life between the fangs',
    kind:'Hieroglyph', translation:'ꜥnḫ · “Life” or “to live.”',
    story:'In Egyptian scenes of a king meeting a god, the god sometimes holds a little looped cross up to the king’s nose. That is where the king draws breath. The gift he is receiving is life itself.\n\nThe cross is an ankh. A scribe could draw it to write the word “life” or the verb “to live.” A craftsman could make a solid one small enough to wear. Here the artist has hung one from the mouth of a snake.\n\nTwo snakes stand upright under the red sun. The ankh hangs beside the head of the one on the left. It is the tenth hour of the night journey, and the sun that entered the earth at dusk is preparing to return to the living world.',
    source:'The Met · A model of the Egyptian sign for life', url:met('546309'),
    related:[
      ['Explore the two snakes in the tenth hour of night',book(1,216)],
      ['Discover why families buried signs and charms with the dead',ucl('burialcustoms/amuletsindex.html')],
    ],
  },
  {
    at:[-1.55,-2.73,-21.62], view:[-.14,eye(-21.67),-21.67], zoom:1.43, secondary:true,
    label:'Corridor H · ninth hour', title:'The snakes that swallow fire',
    kind:'Parallel text', translation:'The cobras who light the darkness with fire from their mouths.',
    story:'Trace one of these snakes down from its head. Its body doubles back in a tight fold and comes to rest on a little raised stand. Each snake has a place to itself and a name in the narrow space beside it.\n\nIn the ninth hour of the Amduat, the account of the sun’s journey through the night, twelve cobras have the job of lighting the way. The light comes from fire they breathe out through their mouths.\n\nFor anyone following the sun god, timing mattered. As soon as he had passed, the cobras swallowed their flames and the road went dark again.',
    source:'The Amduat · How the cobras light the way in the ninth hour', url:book(1,202),
    related:[
      ['Compare their individual names and the stands beneath them',book(1,200)],
      ['Zoom into the lines of signs between the snakes','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_63.jpg'],
    ],
  },
  {
    at:[1.55,-.28,-24.32], view:[-.44,eye(-24.11),-24.11], zoom:1.7,
    label:'Corridor H · tenth hour detail', title:'A child in a crown',
    kind:'Gesture', translation:'A finger to the mouth marks childhood.',
    story:'A small figure sits beside two snakes with a finger pressed to her mouth. If you saw that gesture today you might think she was asking for quiet. To someone reading an Egyptian painting, it was a clue to her age. This goddess is a child.\n\nIn another copy of the tenth hour of the sun’s night journey, a pair of young goddesses sits on either side of a red sun. One wears the tall White Crown of southern Egypt. The other wears the Red Crown of the north. Both bring a finger to the mouth.\n\nThe crowns identify the two halves of the kingdom. The gesture lets you recognise the children even when their proportions and their elaborate headgear make them look much older.',
    source:'The Amduat · Two young goddesses with royal crowns', url:book(1,216),
    related:[
      ['Identify the same gesture on a statue of the child Horus',met('546216')],
      ['Compare the crowns of Upper and Lower Egypt','https://en.wikipedia.org/wiki/Pschent'],
    ],
  },
  {
    at:[.02,-.277,-27.17], focus:[.04,-.264,-27.07], view:[0,eye(-25.52),-25.52], zoom:1.06,
    label:'Corridor H · ceiling', title:'The sun at arm’s length',
    kind:'Hieroglyph', translation:'Rꜥ · “Sun” or “Re,” the solar god.',
    story:'The sun above you is nearly as wide as the figures beside it are tall. They walk towards it holding striped objects. Much of the paint on the left has disappeared, but you can still pick out someone approaching from the other side.\n\nAn Egyptian reader knew this circle at a very different scale. Drawn small among other signs, it could write the word for the sun, Re. The same word was the name of the god who crossed the sky by day and travelled beneath the earth at night.\n\nScholars still have questions about the strange scenes on this ceiling. One detail we can explain is why the sun feels so close here. The builders had to bring the roof down as they approached the next room.',
    source:'Theban Mapping Project · The sun’s night journey in corridor H', url:gallery('16290jpg'),
    related:[
      ['Learn why the Egyptian word for sun was also a god’s name',ucl('religion/deitiescreation.html')],
      ['Compare the golden disk with a moon carried in a boat',gallery('14750jpg')],
    ],
  },
  {
    at:[.38,-.99,-28.01], view:[.23,eye(-26.2),-26.2], front:true, zoom:2.14, secondary:true,
    label:'Lintel of chamber I · right of the disk', title:'The animal inside the oval',
    kind:'Hieroglyph', translation:'Ḫpr · “To become” or “to come into being.”',
    story:'Between the large red circle and the columns of writing is a little black beetle in an oval. There is another on the opposite side, so faint that you might pass it by.\n\nIn Egyptian writing this beetle could supply the sounds of the verb “to become.” The same sounds turn up in Khepri, the name of the sun god as he came into being each morning.\n\nWe still have trouble explaining how all the strange figures on this doorway fit together. Reading a single picture is sometimes easier. The two beetles give us a word for the change a buried king hoped to undergo.',
    source:'Chabe01 · The two small beetles beside the disk', url:'https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_71.jpg',
    related:[
      ['How the name of the morning sun was written with a beetle','https://en.wikipedia.org/wiki/Khepri'],
      ['Study the entire scene across the lintel',gallery('16291jpg')],
    ],
  },
  {
    at:[-.64,-.96,-28.01], focus:[-.16,-.96,-28.01], view:[0,eye(-25.39),-25.39], front:true, zoom:1.22,
    label:'Lintel of chamber I', title:'The day they hit another tomb',
    kind:'Archaeology', translation:'The pale patch on the left seals an ancient opening into KV12.',
    story:'When the crew cutting this corridor reached the end of the slope, they broke through into another tomb. They had reached it from below. From where you stand, the hole was high above a doorway. To anyone in the older burial place it would have appeared near the floor.\n\nWe call the older tomb KV12. Its owner is unknown. You can still trace the damage at the foot of the east wall in a room that archaeologists call chamber G.\n\nBack here in the tomb of Ramesses VI, the builders lowered the passage and sealed the breach. The red circle above the doorway and the four figures around it belong to a religious scene. The wide pale patch to their left is the repair.',
    source:'Theban Mapping Project · The patch above the entrance', url:gallery('16291jpg'),
    related:[
      ['See where the workers came through the wall of tomb KV12','https://thebanmappingproject.com/tombs/unknown-0'],
      ['Trace the two crossing tombs in the survey drawing','https://thebanmappingproject.com/sites/default/files/plans/KV09_0.pdf'],
    ],
  },
  {
    at:[-2.07,-3.39,-30.65], view:[-.29,eye(-30.62),-30.62], zoom:2.08, secondary:true,
    label:'Chamber I · south wall', title:'One letter you can read',
    kind:'Sound sign', translation:'A single ripple of water writes the consonant n.',
    story:'Here is a piece of Egyptian writing you can learn in a few seconds. Find a short horizontal zigzag like the ripples on a pond. Now say the first sound in the word “Nile.”\n\nA single ripple could write that sound, n. The scribe could use it even in a word that had nothing to do with water. Scan the next few columns and see how often it turns up.\n\nImagine writing a modern name. Nina would call for two of those little waves. You have just used an Egyptian picture twice without drawing anything to do with the person herself.',
    source:'UCL Digital Egypt · Match the ripple to its sound in the first table', url:ucl('writing/phoneticsigns.html'),
    related:[
      ['Try finding the same sign in the original photograph','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_79.jpg'],
      ['Read a short Egyptian coffin text one sign at a time',ucl('writing/system1.html')],
    ],
  },
  {
    at:[2.063,-3.13,-30.51], focus:[2.063,-2.96,-30.36], view:[.2,eye(-30.28),-30.28], zoom:1.25,
    label:'Chamber I · north wall', title:'The king in prayer',
    kind:'Royal name', translation:'“Ramesses, divine ruler of Heliopolis” · Part of his birth name and titles.',
    story:'Ramesses VI holds up both empty hands, palms out, in a gesture of prayer. Directly above them two gold ovals record his names. Part of the inscription calls him the divine ruler of a city hundreds of kilometres from here.\n\nEgyptians knew that city as Iunu. The Greeks called it Heliopolis, the city of the sun. It stood near modern Cairo and was a great centre of worship for Re, the sun god. In one account of creation the sun rose for the first time from the waters that existed before the world.\n\nHere, only a few steps from the king’s burial chamber, the artist has placed a red sun above his head. His name ties him to the city where people told the story of that first sunrise.',
    source:'Peter Lundström · The birth name and titles of Ramesses VI', url:'https://pharaoh.se/ancient-egypt/pharaoh/ramesses-vi/',
    related:[
      ['Find Heliopolis in the Egyptian story of creation',ucl('religion/deitiescreation.html')],
      ['See what the king faces as he raises his hands',gallery('udvvok00709')],
    ],
  },
  {
    at:[2.063,-2.84,-29.96], view:[.37,eye(-29.97),-29.97], zoom:2.06, secondary:true,
    label:'Chamber I · royal headcloth', title:'Dressed for the job',
    kind:'Royal dress', translation:'Nemes · A headcloth worn by Egyptian kings.',
    story:'The stripes climbing over Ramesses’s forehead turn a corner behind his ear and spread out across his shoulder. This is the nemes, a folded cloth that made an Egyptian king easy to recognise.\n\nTwo centuries earlier another ruler had worn the same headcloth in a row of enormous statues near here. Each kneeling figure had the powerful shoulders of a young man, a royal kilt and a false beard.\n\nRead the inscriptions and the king is a woman, Hatshepsut. Her sculptors even used feminine forms of words. Anyone who could read the statue could tell both who she was and what office she held.',
    source:'The Met · A kneeling king whose inscriptions identify her as Hatshepsut', url:met('544447'),
    related:[
      ['See how the cloth falls over Ramesses’s shoulders',gallery('udvvok00709')],
      ['Compare the stripes on royal headcloths across the centuries','https://en.wikipedia.org/wiki/Nemes'],
    ],
  },
  {
    at:[2.063,-3.87,-31.21], view:[.4,eye(-31.09),-31.09], zoom:1.44,
    label:'Chamber I · Book of the Dead', title:'Cool water or fire?',
    kind:'Parallel text', translation:'“The four baboons who sit in the prow of the barque of Re.”',
    story:'The red rectangle is a lake seen from above. Two baboons sit on the far bank. The pair nearest you are upside down. Turn the painting around and they sit upright on their own bank. All four guard the water.\n\nIn the Egyptian Book of the Dead, a collection of spells meant to help a person through the next world, spell 126 addresses four baboons like these. The traveller had to know whom to approach and what to say. The guardians could protect someone who knew the words. Someone who failed faced a lake of fire.\n\nRamesses stands nearby with both hands raised. Giving him a picture of the danger, the names of the beings he might meet and words to speak was one way of preparing him for that encounter.',
    source:'Theban Mapping Project · Ramesses before the lakes of fire', url:gallery('udvvok00709'),
    related:[
      ['Read about the four guardians in spell 126','https://en.wikipedia.org/wiki/Lake_of_fire#Ancient_Egyptian_religion'],
      ['Open the Book of the Dead made for a man named Nesiamun',met('550820')],
    ],
  },
  {
    at:[2.063,-3.61,-30.07], view:[.6,eye(-30.08),-30.08], zoom:1.96, secondary:true,
    label:'Chamber I · royal clothing', title:'How a fold survives for centuries',
    kind:'Craft', translation:'Fine vertical lines mark the folds of the king’s kilt.',
    story:'The painter drew dozens of fine lines from the king’s belt towards his knees. A change in their direction shows where one section of cloth overlaps another.\n\nMaking cloth that could hold such fine pleats took a great deal of work. An older tomb painting at Beni Hasan, farther down the Nile, shows women twisting linen threads together. Beside them another pair works at a loom laid flat on the ground.\n\nActual cloth survives too. A little dress from a grave at Tarkhan still holds some of its pleats. The person who folded it lived well over a thousand years before Ramesses.',
    source:'Theban Mapping Project · The king in his pleated kilt', url:gallery('udvvok00709'),
    related:[
      ['See four women at work on thread and cloth at Beni Hasan',met('548575')],
      ['Inspect the pleats in a dress recovered from a much earlier tomb',ucl('textil/dress.html')],
    ],
  },
  {
    at:[.03,-2.86,-33.83], view:[.03,eye(-31.79),-31.79], front:true, zoom:1.76, secondary:true,
    label:'View into the burial chamber · ceiling', title:'A whole day above the coffin',
    kind:'Funerary books', translation:'The Book of the Day and the Book of the Night share the burial chamber ceiling.',
    story:'From the doorway you can see a band of gold figures against deep blue, high above the broken stone coffin. The opening hides most of the painting. Beyond it the roof curves over the burial place like the sky.\n\nThe artists used this great curved surface to bring two illustrated books together. One follows the sun during the hours when people on earth could see it. The other covers the journey they could only imagine.\n\nThe doors of the tomb could be sealed and the last lamp carried away. Above Ramesses the painters had provided for a full day of sunlight every day.',
    source:'Theban Mapping Project · See the ceiling above the broken granite coffin', url:gallery('15080jpeg'),
    related:[
      ['Begin the daylight journey at the first scenes on the ceiling',gallery('15072jpeg')],
      ['Find the point where the end of day meets the beginning of night',gallery('15148jpg')],
    ],
  },
  {
    at:[.01,-4.28,-33.83], focus:[.01,-4.22,-33.83], view:[0,eye(-32.08),-32.08], front:true, zoom:1.55,
    label:'View into the burial chamber', title:'The missing face',
    kind:'Archaeology', translation:'The inner stone coffin of Ramesses VI, reassembled in 2004.',
    story:'The face at the far end of the shattered lid looks remarkably intact. There is a reason. It is a cast. The original stone face has been in the British Museum in London since 1823.\n\nWhen robbers broke into the burial chamber of Ramesses VI, they left his stone coffin in hundreds of pieces. In a restoration unveiled in 2004, conservators brought together about 250 fragments. Steel rods help hold parts of the sides in place. The long gaps in the lid show how much is still missing.\n\nFrom the rail you can see the decision the restorers made. They let the missing stone show. But they gave the king back the one part of the coffin that would let a visitor standing here recognise a human face.',
    source:'Salah Nasrawi · The restoration team unveils the coffin in 2004', url:'https://www.nbcnews.com/id/wbna4579973',
    related:[
      ['See the broken outer granite box and the pit where it stood',gallery('16284jpg')],
      ['Explore how Egyptian coffins changed over time',ucl('burialcustoms/coffins.html')],
    ],
  },
]

// Terminal visibility uses the physical openings. On the axis of the boardwalk
// all other occluders are beyond the central cut, including the four pillars.
function visible(point, camera) {
  const {x,y,z} = camera.position
  const [tx,ty,tz] = point.at
  // The fronts of pillars and lintels face back toward the entrance.
  if (abs(z-tz)>(tz>30.74?10:8.25) || (point.front && z<tz+.04)) return false
  // The two recessed inscriptions can only be seen through their mouths.
  if(tx < -2.1 && tz>6.48){
    const t=(-1.59-x)/(tx-x)
    const depth=mix(z,tz,t), height=mix(y,ty,t)
    const [near,far,low,high]=tz>17.61?[25.24,27.83,2.66,3.77]:[6.78,7.48,.51,1.71]
    if(depth<near||depth>far||height<low||height>high)return false
  }
  for(const [plane,width,h] of [[46.42,1.38,5.27],[45.68,1.38,5.27],
    [30.74,1.405,4.12],[29.98,1.405,4.12],[17.61,1.36,3.89],[16.85,1.36,3.89],
    [6.48,1.37,3.72],[5.7,1.37,3.72],[1.19,1.34,3.49],[0,1.34,3.49],[-F,span,.76],[-7.99,span,.51],[-9.83,1.34,.46],[-G,1.34,.46],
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
  uniform float varnish, oilLamp;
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
    c += vec3(1.,.84,.69)*grazing*(.013+varnish*.052);
    // Diffuse daylight and a narrow band of direct sun through gate B.
    float reach=1.-smoothstep(0.,8.6,46.42-wp.z);
    float edge=abs(wp.x+.21*(46.42-wp.z));
    float aperture=1.-smoothstep(1.15,1.46,edge);
    float skylight=reach*(.16+.34*aperture)*(1.-smoothstep(3.9,5.5,wp.y));
    // The light strips and the shadows of the railings belong to today.
    // Retain a little contact shading beneath the travelling lamp.
    vec3 indirect=mix(irradiance,vec3(.59,.51,.44),.84*oilLamp);
    c*=indirect+vec3(.79,.85,.98)*skylight;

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
  const fade=z < -10.46 && z > -28 ? .88 : 1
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
  if(z>5.7){
    const portal=min(abs(z-6.08),abs(z-17.23),abs(z-30.36),abs(z-46.05))
    const recessDepth=max(0,a-1.59)
    const pool=.53+.47*cos((z-6.12)*1.27)
    if(type==='wall'){
      power=.49+.17*pool+1.09*gaussian((h-.49)/.89)+.79*gaussian((h-3.49)/.44)
      power*=1-.36*gaussian((portal-.38)/.23)
      power*=1-.55*gaussian(h/.3)
    }
    if(type==='ceiling')power=.58+.13*pool+.98*gaussian((1.58-a)/.46)
    if(type==='portal')power=.88+.43*gaussian((h-2.86)/.91)
    if(type==='reveal')power=.36+.29*gaussian(h-1.97)
    if(type==='niche')power=.62+.22*gaussian(h-2.4)
    if(type==='sky')power=12
    power*=1-.57*(1-exp(-6*recessDepth))
    if(type!=='portal'&&type!=='sky'&&type!=='rim')power*=1-.31*gaussian(portal/.54)
  }
  if(type==='wood')power*=1-.62*gaussian(h/.24)*gaussian((a-.9)/.2)
  if(type==='photo')power=1.1
  const p=power*fade*.79
  if(type==='ceiling')return [p*1.01,p*.91,p*.85]
  return [p*1.08,p*.817,p*.595]
}

// Build indexed grids in world coordinates. Static illumination, falloff and
// contact shadows sit on vertices so a phone can render each plate in one draw.
async function model(scene,preview,oilLamp) {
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
    const group=type==='rim'?'rim':name
    const b=batches.get(group) || {pos:[],uv:[],rgb:[],ix:[]}
    batches.set(group,b)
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
    wall('columns',2.08*s,5.7,1.19,1.07,.035,'wall',{uv:[0,.69,1,1]})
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
  }
  front('frontal',-9.83,-1.34,1.34,.51,.45)
  front('frontal',-G,-1.34,1.34,.5,.45)
  lid('vulture',-span,span,-F,-7.99,.77,.51,'ceiling',{uv:[0,.82,1,1]})
  lid('vulture',-span,span,-7.99,-9.83,.51,.51,'ceiling',{uv:[1,.82,0,0]})
  lid('crown',-1.34,1.34,-9.83,-G,.45)
  lid('g-sky',span,-span,-17.7,-G,.5)
  // The sloping ceiling of B levels out in C and D. The short ramps at the
  // ends of the corridors descend independently of the ceiling.
  const bTop=z=>mix(4.47,5.51,(z-30.74)/14.94)
  const ceiling=z=>z>30.73?bTop(z):z>17.6?4.28:4.06
  function gate(a,b,w,opening,wa,wb,ha,hb) {
    const f=floor(a), y=f+opening
    for(const s of [-1,1]){
      if(wa)front('upper-post',a,s<0?-wa:w,s<0?-w:wa,ha,f,'portal')
      front('upper-post',b,s<0?-w:wb,s<0?-wb:w,hb,f,'portal')
      wall('upper-cartouche',w*s,a,b,y,f,'reveal',{uv:[.33,0,.61,1]})
    }
    if(wa)front('upper-lintel',a,-w,w,ha,y,'portal')
    front('upper-lintel',b,w,-w,hb,y,'portal')
    lid('upper-wing',-w,w,a,b,y,y,'portal')
  }
  gate(46.42,45.68,1.38,3.60,0,1.585,0,5.51)
  gate(30.74,29.98,1.405,3.49,1.585,1.59,4.47,4.28)
  gate(17.61,16.85,1.36,3.48,1.59,1.59,4.28,4.06)
  gate(6.48,5.7,1.37,3.52,1.59,2.08,4.06,3.87)
  // Backs of the upper gate and the daylight at the head of the ramp.
  for(const s of [-1,1])wall('rock',s*1.38,46.42,49,6,1.67,'wall')
  lid('rock',-1.38,1.38,46.42,49,1.67,2,'floor')
  lid('rock',-1.38,1.38,46.42,49,5.27,6,'sky')
  front('rock',49,1.38,-1.38,6,1.67,'sky')

  lid('upper-b-sky',-1.585,1.585,45.68,30.74,5.51,4.47,'ceiling',{uv:[0,0,1,4]})
  lid('upper-c-sky',-1.59,1.59,29.98,17.61,4.28,4.28,'ceiling',{uv:[0,0,1,4]})
  lid('upper-d-sky',-1.59,1.59,16.85,6.48,4.06,4.06,'ceiling',{uv:[0,0,1,2]})

  // Rectified fragments follow the books on the two walls. Where the
  // photographs stop at the modern railing the lower band uses donor stone.
  function panel(s,a,b,name,uv=[0,0,1,1],base=1){
    const x=s*(a>30.74?1.585:1.59)
    const top=[ceiling(a),ceiling(b)], low=[floor(a),floor(b)]
    const bottom=top.map(v=>v-2.89)
    wall(name.startsWith('@')?name.slice(1):'upper-'+name,x,a,b,top,bottom,'wall',{uv,base})
    wall('columns',x,a,b,bottom,bottom.map(v=>v-.38),'wall',{uv:[0,.77,(a-b)/2.7,.975],base:.91})
    wall('rock',x,a,b,bottom.map(v=>v-.38),low,'wall',{uv:[0,0,(a-b)/2,1],base:.73})
  }
  panel(-1,45.68,44.62,'cartouche',[.24,0,.7,1])
  panel(-1,44.62,41.88,'re')
  panel(-1,41.88,38.11,'b-wall')
  panel(-1,38.11,34.21,'sleepers')
  panel(-1,34.21,30.74,'b-script')
  panel(1,45.68,43.18,'guide')
  panel(1,43.18,39.56,'b-sun')
  panel(1,39.56,36.07,'b-script')
  panel(1,36.07,32.02,'inset')
  panel(1,32.02,30.74,'cartouche',[.14,0,.73,1])
  // C has a pair of high horizontal recesses. D's narrower pair is low
  // beside the final ramp. Return surfaces and soffits are real geometry.
  function niche(s,a,b,lo,hi,depth,back,above,below) {
    const x=s*1.59, inner=x+s*depth
    const low=hi<2
    wall(above,x,a,b,[ceiling(a),ceiling(b)],hi,'wall',{uv:low?[.23,0,.42,1]:[0,0,1,.41]})
    wall(below,x,a,b,lo,[floor(a),floor(b)],'wall',{uv:[0,.46,1,1]})
    wall(back,inner,a,b,hi,lo,'niche',{uv:low?[.26,.24,.52,.86]:[0,.21,1,.88]})
    for(const z of [a,b])front('rock',z,x,inner,hi,lo,'niche')
    for(const y of [lo,hi])lid('rock',x,inner,a,b,y,y,'niche')
  }
  for(const s of [-1,1]){
    panel(s,29.98,27.83,s<0?'serpent':'b-script')
    niche(s,27.83,25.24,2.66,3.77,.56,s<0?'upper-inset':'columns','columns','upper-b-script')
    niche(s,7.48,6.78,.51,1.71,.61,'columns',s<0?'upper-praise':'columns','rock')
    panel(s,6.78,6.48,'post')
  }
  panel(-1,25.24,20.36,'court')
  panel(-1,20.36,19.36,'cartouche',[.24,0,.7,1])
  panel(-1,19.36,17.61,'osiris')
  panel(1,25.24,21.71,'inset')
  panel(1,21.71,18.61,'@columns',[0,.02,1,.81])
  panel(1,18.61,17.61,'name',[.25,0,.76,1])
  panel(-1,16.85,12.46,'praise')
  panel(-1,12.46,8.48,'court',[.18,0,1,1])
  panel(-1,8.48,7.48,'name',[.25,0,.76,1])
  panel(1,16.85,14.78,'rod')
  panel(1,14.78,10.56,'captives')
  panel(1,10.56,7.48,'@columns',[0,0,1,.78])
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
  const sections=[...approach.map(([z])=>z),0,-F,-G,-16.35,-28.8,-33.84]
  for(let j=0;j<sections.length-1;j++){
    const start=sections[j],end=sections[j+1],length=start-end
    const n=ceil(length/.33), nPosts=ceil(length/.43)
    const y0=floor(start),y1=floor(end)
    // Run the limestone continuously beneath the removable deck. Let the
    // edges disappear into the walls, including the wider chamber E.
    const level=z=>floor(z)+(z>5.7?.004:.009)
    const side=start<=0&&start>-F?span:2.09
    lid('rock',-side,side,start,end,level(start),level(end),'floor',{uv:[-side*.58,-start*.65,side*.58,-end*.65]})
    for(let i=0;i<10;i++){
      const x=-1+.2*i, t=rnd()
      lid('planks',x,x+.198,start,end,y0+.073,y1+.073,'wood',{uv:[i/10,t/9,(i+1)/10,length/3.9+t/9],base:.94+.12*rnd(),steps:7})
    }
    if(start===0 || start===-16.35)for(let i=0;i<n;i++){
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
  // Barrier at the sightline into the burial chamber.
  for(const z of [-33.47]){
      const y=floor(z)
      front('cedar',z,-1,1,y+1.06,y+1,'wood')
      lid('cedar',-1,1,z-.043,z+.043,y+1.06,y+1.06,'wood')
      for(let i=-3;i<4;i++){
        const v=i*.25
        front('cedar',z,v-.022,v+.022,y+1.06,y,'wood',{rotate:true})
      }
  }
  const textures=await plates(scene)
  await Promise.all([...batches].map(async ([batch,b])=>{
    const key=batch==='rim'?'rock':batch
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
    geometry.setAttribute('baked',new T.Float32BufferAttribute(b.rgb,3))
    geometry.setIndex(b.ix)
    const map=await textures.create(key)
    const material=new T.ShaderMaterial({
      uniforms:{surface:{value:map},oilLamp,varnish:{value:key==='cedar'?1:0}},
      vertexShader,fragmentShader, side:T.DoubleSide
    })
    const mesh=new T.Mesh(geometry,material)
    mesh.name='KV9 · '+key
    mesh.userData.modern=batch==='rim'||key==='planks'||key==='cedar'
    scene.add(mesh)
    textures.defer(key,material.uniforms.surface)
  }))
  return textures.finish(preview)
}

export async function createRoom(preview=false){
  const scene=new T.Scene()
  scene.background=new T.Color(0x160f0a)
  const oilLamp={value:0}
  const textures=await model(scene,preview,oilLamp)
  return {
    ...textures,
    scene,points,spawn:[0,eye(.12),.12],yaw:0,pitch:-.08,area:'Pillared hall',visible,
    era(ancient){
      oilLamp.value=Number(ancient)
      for(const mesh of scene.children)if(mesh.userData.modern)mesh.visible=!ancient
      scene.userData.refresh=true
    },
    move(x,z){
      z=clamp(z,-32.94,46.1)
      return [clamp(x,-.79,.79),eye(z),z]
    },
    where(x,z){return z>30.74?'Corridor B':z>17.61?'Corridor C':z>6.48?'Corridor D':z>1.19?'Chamber E':z<-hallI?'Chamber I':z<-hallH?'Corridor H':z<-G?'Corridor G':z<-F?'Lower passage':'Pillared hall'}
  }
}
