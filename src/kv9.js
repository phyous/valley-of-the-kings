// Reconstructed around the modern visitor path, in metres. See notes/kv9.md for
// the measured sections, photographic plates, and limits of the reconstruction.
import * as T from 'three'
import { entranceUV } from './entrance.js'
import { burial } from './burial.js'
import { plates } from './plates.js'
import { photograph } from './photographs.js'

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
  z > -16.35 ? -3.23 : z > -28.8 ? -3.23+(z+16.35)*2.22/12.45 :
  z > -31.50 ? -5.45+(z+28.8)*.10/2.70 :
  z > -doorJ ? -5.55+(z+31.50)*.08/1.79 :
  z > -33.83 ? -5.63+(z+doorJ)*.03/.54 :
  z > -34.32 ? -5.66+(z+33.83)*.26/.49 : max(-6.76,-5.92+(z+34.32)*.32)
// The boards continue between the two piers to a landing clear of the pit.
const deck = z => z > -33.83 ? floor(z) : max(-5.78,-5.66+(z+33.83)*.038)
const eye = z => 1.7 + deck(z)
// In walking order from corridor B to the burial chamber.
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
    story:'A visitor walking down from the glare of the valley would meet the sun again just inside the tomb. You can still make out the hooked beak of a falcon beneath the damaged round disk of the sun.\n\nThis is Re-Horakhty, the sun god who appears on the eastern horizon in the morning and disappears in the west at dusk. In the full scene, a king stands before him. Which king depends on when you arrived.\n\nThe royal tomb builders began cutting this passage in the twelfth century BC. By then Egyptians had told the story of the sun travelling underground for centuries. A king hoped to join Re on that voyage when he died. The meeting here at the entrance introduced the two travelling companions.\n\nThe artists first carved Ramesses V here. When Ramesses VI took over the tomb they had to change the portrait. Follow the survey photograph beyond this fragment and you can see how far the revisions went. Someone even went back to work on the king’s hand.\n\nA sculptor can smooth a patch of stone and start again, but a deep cut in the old design can survive the repair. In a single gesture of greeting we have a record of two men who expected to make the same voyage.',
    source:'See the entrance scene in the Theban Mapping Project', url:gallery('16327jpg'),
    related:[
      ['Examine the changes to the king’s hand in close-up',gallery('16329jpg')],
      ['Open Chabe01’s full photograph of the falcon god','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_3.jpg'],
      ['Find the old and new owners in the corridor B survey','https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi'],
    ],
  },
  {
    at:[1.58,3.72,39.41], view:[.04,eye(39.41),39.41], zoom:1.57,
    label:'Corridor B · Book of Caverns', title:'A room just big enough for one',
    kind:'Scene guide', translation:'The first division of the Book of Caverns. Each oval encloses a body.',
    story:'Down by the feet of the walkers, someone has drawn a row of tall, narrow ovals. Try giving the person inside one of them enough space to turn round.\n\nLook for a head near the curved top and a pair of feet close to the bottom. Even where the paint has fallen away you can follow the enclosure by the shadow its outline casts in the limestone.\n\nEgyptologists call this account of the sun’s night journey the Book of Caverns. Each little cave gives the dead a place to wait for the sun. To find out how much space they really have, keep an eye on those outlines as you go deeper into the tomb.\n\nIn the chamber just before the pillars, the artists have turned some caves on their sides. Each occupant is now lying down. The space inside still fits the person almost exactly. It is the size and shape of a body that tells you how big to draw a room in this strange country.',
    source:'Theban Mapping Project · The books on the two walls of corridor B', url:'https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi',
    related:[
      ['Compare a wider view of the figures and their neighbours','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_2.jpg'],
      ['Look inside a row of better preserved caverns further down this passage',gallery('15153jpg')],
    ],
  },
  {
    at:[-1.575,4.22,39.65], view:[.18,eye(39.65),39.65], zoom:1.6,
    label:'Corridor B · Book of Gates', title:'What do the truthful eat?',
    kind:'Parallel text', translation:'Those who spoke the truth on earth.',
    story:'Start at the feet. In the worn strip above the broken plaster you can follow one pair of legs after another long after you lose sight of the faces. If you could stand at the end of that line, what would you be waiting for?\n\nIn another copy of the Book of Gates, the sun god stops to feed two groups of twelve. The first twelve praised him while they were alive. He promises them offerings and cool water. Think of the walk up the valley in the midday sun. Even the temperature of the water matters.\n\nThe next twelve once spoke the truth. What will keep them alive now? The answer in the text is truth itself. The Egyptian word maat could mean telling the truth, dealing fairly with another person, or the order that allowed the sun to rise each day. Here the artist gives an abstract idea a place at the table.\n\nTry counting back along the wall. The damage makes it hard to say exactly where one group ends and the next begins. The count of twelve comes from the surviving words in the other copy. Your eyes can still tell you something the count leaves out. Everyone in line has turned the same way, waiting for the sun to reach them.',
    source:'Book of Gates · The two companies of twelve', url:book(2,95),
    related:[
      ['Read the promise of cool water to the first group',book(2,94)],
      ['Find the surviving figures in Chabe01’s photograph','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_2.jpg'],
    ],
  },
  {
    at:[-.196,4.82,35.91], view:[-.69,eye(35.91),35.91], zoom:1.42,
    label:'Corridor B · astronomical ceiling', title:'A star with two feet',
    kind:'Sign', translation:'Sbꜣ · Star. Here the sign takes the place of a head.',
    story:'Start with the feet of one of these little gold figures and work your way up. There is a perfectly ordinary pair of legs, a narrow waist, two shoulders and then, where you expect a face, a star.\n\nIt is an unusually economical way to introduce somebody. A single five-pointed sign could write the Egyptian word for star. Here the painter has given it a body so it can walk across the sky.\n\nCenturies before Ramesses was buried, some Egyptian families had star tables painted on the insides of wooden coffin lids. The names of groups of stars run diagonally through the tables as their times of rising shift through the year. Imagine the view from inside one of those coffins when the lid came down.\n\nHere the painters had nearly fifteen metres of ceiling at their disposal in this corridor alone. The king could have a procession of stars all the way from his front door.',
    source:'Theban Mapping Project · The stars on the ceiling of corridor B', url:'https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi',
    related:[
      ['See an early star table on a coffin lid from Asyut','https://en.wikipedia.org/wiki/Decan'],
      ['Look for Orion on another ceiling in this tomb',gallery('16309jpg')],
    ],
  },
  {
    at:[1.575,1.99,28.8], view:[-.31,eye(28.82),28.82], zoom:1.47,
    label:'Corridor C · painted figures', title:'When the doors close',
    kind:'Parallel text', translation:'The sun brings light and breath to the gods inside their shrines.',
    story:'What would a sunrise lasting only a few minutes feel like? The small upright figures in their separate compartments bring to mind a moving episode in the Book of Gates, the story of the sun’s journey through the night.\n\nThe little yellow enclosures on this stretch of damaged wall are hard to identify individually. The book gives us a way to imagine what a night might feel like inside one of them. Re sails through twelve regions on his way to dawn, spending just one hour in each.\n\nIn that episode a serpent guards a row of closed shrines. Re, the sun god, hears weeping inside. He calls for the doors to open so his light can reach the gods and they can breathe again.\n\nThe account even tells us how these gods manage between visits. They have loaves, a drink made from red barley and cool water stored for them. What they miss most is their visitor.\n\nThey greet him joyfully. Then he has to leave to bring morning to the living. The last sound in the story is the gods crying as their doors swing shut.',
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
    story:'Above head height the wall suddenly retreats by more than half a metre. Stand in the middle of the passage and there is a matching opening across from you. What went on these high shelves?\n\nWe know much more about what the painters put inside them. On this side they carried the story of the fourth hour of night into the recess. Across the passage they were working on another account of the underworld called the Book of Caverns.\n\nAcross an uninterrupted surface you can follow a row of figures as easily as a line in a picture book. Here the upper row disappears behind the corner while the stories underneath can continue across the face of the rock.\n\nThe camera caught the writing deep in shadow. We can see the columns more easily than we can read the individual signs. We can use the survey to recover something of the experience of following the original. A reader walking down the passage would have to stop, move closer and peer inside.\n\nAmong the pictures made for this very hour is a serpent swallowing the hours themselves. The drawing in the survey shows how the artists managed to give a stretch of time a body small enough to fit into a mouth.',
    source:'Read the survey of corridor C and its two recesses', url:'https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi',
    related:[
      ['Compare the recess on the opposite wall',gallery('19172jpg')],
      ['See the serpent that swallows the hours in this corridor',gallery('16568jpg')],
    ],
  },
  {
    at:[-.305,4.27,25.204], view:[-.78,eye(25.2),25.2], zoom:1.84,
    label:'Corridor C · northern sky', title:'A lion you can lose by morning',
    kind:'Scene guide', translation:'A reclining lion among the constellations. Its modern counterpart is uncertain.',
    story:'Find a small patch of gold beside the pale scar in the ceiling. Two long forepaws stretch out in front of a great mane. A lion is lying among the stars.\n\nIf someone gave you a pencil and asked you to join up the stars on a clear night over Luxor, where would you put those paws? Even two people sitting side by side might produce quite different animals.\n\nThe temptation is to call this one Leo. But the figures on an Egyptian astronomical ceiling belonged to a particular way of dividing up the sky. The painters could show a constellation’s neighbours, give it a name or put a god in charge of it. We seldom have a drawing of the individual points of light that made up the figure.\n\nHere the two front legs are easy to follow. Recovering the line from one actual star to the next is a much harder problem. Knowing the animal is only half the solution.',
    source:'Theban Mapping Project · Constellations and decans in corridor C', url:'https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi',
    related:[
      ['Compare another Egyptian sky above the side aisle of the hall',gallery('16313jpg')],
      ['Why it is hard to put ancient star names on a modern chart','https://en.wikipedia.org/wiki/Decan'],
    ],
  },
  {
    at:[-1.58,3.66,21.96], view:[.2,eye(21.95),21.95], zoom:1.75,
    label:'Corridor C · the measuring cord', title:'A field of your own',
    kind:'Parallel text', translation:'Draw the cord tight and mark out the boundaries of the fields.',
    story:'Even in paradise you would want to know where your neighbour’s field ended and yours began. Here, high on the wall, a team is already at work measuring the land.\n\nFollow the line through their hands and notice the loops of spare cord. In the Book of Gates twelve gods have the job of stretching that measuring line. The sun god orders them to lay out fields for the spirits who have passed judgment.\n\nOne of the people who knew how much depended on those measurements was a man called Menna. The paintings in his own tomb at Thebes show the work of bringing in the harvest. A life-size copy of one scene is now in New York.\n\nFor a family depending on the coming harvest, a few paces of ground could make a real difference. The text gives the surveyors’ tool a remarkable meaning. In the land of the dead, the cord stands for justice itself.\n\nAt the end of the passage the spirits have homesteads. The account goes to the trouble of telling us that they are content with their share.',
    source:'Read the sun god’s instructions to the surveyors', url:book(2,150),
    related:[
      ['Trace the cord across Chabe01’s full photograph','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_11.jpg'],
      ['Visit the fields in a painting at the Metropolitan Museum',met('548574')],
    ],
  },
  {
    at:[-1.58,3.03,22.57], view:[.04,eye(22.54),22.54], zoom:1.59, secondary:true,
    label:'Corridor C · serpent bearers', title:'The serpent at the gate',
    kind:'Parallel text', translation:'The serpent may reach the gateway but cannot go beyond it.',
    story:'Two teams on this wall seem to be doing much the same job. Both grip something long and thin. The team above has a measuring cord. The nine wrapped figures below have their hands full of live snake.\n\nCount the elbows. Each man brings his arms out in front of the gold wrapping, making a little bend above the dark line. The arms of the standing men in the next group hang straight down. The change is easiest to see at the very end of the snake.\n\nIn the Book of Gates the serpent can travel as far as the next gateway. To get through safely the sun god needs all nine guards to keep it there.\n\nRe gives precise orders as he draws level with the men. They must strike the serpent and leave it no route of escape. At the very moment the sun needs a door to swing open, the guards have to keep another traveller out.\n\nHow do they keep up their strength through the night? The text gives these guards an extraordinary diet. Simply hearing the voice of the passing sun god is enough to feed them.',
    source:'Read the orders given to the serpent bearers', url:book(2,145),
    related:[
      ['Compare the two long lines in the original photograph','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_11.jpg'],
      ['Study the drawing of the bearers in the Book of Gates',book(2,141)],
    ],
  },
  {
    at:[1.585,2.754,23.14], view:[.19,eye(23.18),23.18], zoom:1.46,
    label:'Corridor C · Book of Caverns', title:'How many times can you write one name?',
    kind:'Royal names', translation:'Ramesses VI’s two royal names recur in paired oval frames called cartouches.',
    story:'Try reading across this wall until you hit a yellow oval. Find another in the column next door. Now go sideways as far as you can without losing the line.\n\nYou have just read across the grain of the writing. The scribe expected you to follow each narrow column downwards. By going sideways you have picked out a repeated part of the text, almost like hearing the same few words come round again in a song.\n\nTwo ovals travel together here. One holds the name the king took when he came to the throne. The other contains his personal name, Ramesses, with additional words tying him to the gods.\n\nA reader who knew the Book of Caverns from another tomb would recognise whole stretches of the sun god’s journey. But these yellow frames tell you who meant to benefit from this particular copy. The scribe has found room for the same man over and over again.',
    source:'Compare written forms of both names in this very tomb', url:'https://pharaoh.se/ancient-egypt/pharaoh/ramesses-vi/',
    related:[
      ['Read the titles that introduce a king','https://pharaoh.se/library/titles'],
      ['See how the columns fill the wall beside the high recess',gallery('19172jpg')],
    ],
  },
  {
    at:[-1.58,3.36,18.55], view:[.13,eye(18.78),18.78], zoom:1.54,
    label:'Corridor C · judgment of Osiris', title:'A pig in court',
    kind:'Parallel scene', translation:'Osiris presides as the deeds of the dead are weighed.',
    story:'The little boat above the steps is sailing away from a courtroom. Its passengers are hard to see in the worn paint. Other copies of this scene give us a chance to catch up with them.\n\nIn the Book of Gates, Osiris, ruler of the dead, sits high above a flight of nine steps. A god stands on each step. At the top a balance weighs the deeds of someone who has died.\n\nThere is a puzzle in the weighing scene too. In one familiar Egyptian picture of judgment, a heart fills one pan and a feather stands for truth in the other. In a version of this scene from the Book of Gates, one of the weights is a little bird associated with wrongdoing.\n\nAnd in the boat? A baboon wielding a stick drives a pig away from the court. An inscription on the stone coffin of an earlier king, Seti I, even supplies a name for the pig. It is called Eater of the Arm.\n\nA detail like that explains why the two pictures make such good companions. You can use the steps on this wall to find your way into the story, and a few surviving signs in a different tomb to identify a passenger.',
    source:'See the court scene recorded in this tomb', url:gallery('16557jpg'),
    related:[
      ['Read about the extraordinary passengers in the boat',book(2,161)],
      ['Find the scene beside the doorway in the full photograph','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_13.jpg'],
    ],
  },
  {
    at:[.541,4.055,15.896], view:[.54,eye(14.82),14.82], zoom:1.53,
    label:'Corridor D · beginning of the Book of the Day', title:'The first push of the morning',
    kind:'Image and word', translation:'Khepri · The sun coming into being at dawn, pictured as a scarab.',
    story:'A beetle has set its legs against a red ball. You could have seen something rather like it on the ground outside an Egyptian village.\n\nA dung beetle rolls a ball much larger than itself across uneven ground. Then the ball disappears underground. To someone watching a new generation of beetles emerge from the earth, it could look as though the creatures had made themselves.\n\nBoth observations mattered to Egyptians trying to explain how the sun began another day. They could see a huge ball moving across the sky. But who could have been there to start it moving on the very first morning?\n\nOne of the names Egyptians gave the morning sun was Khepri. It belongs to a family of words about coming into being. Look again at this small gold figure, right at the beginning of the daylight journey. The artist has given the work of starting the world to a creature you could fit in your palm.',
    source:'Theban Mapping Project · The scarab just after sunrise', url:gallery('16319jpg'),
    related:[
      ['How a beetle could become both an amulet and a seal','https://www.metmuseum.org/essays/egyptian-amulets'],
      ['Turn over a selection of scarabs from the Petrie Museum',ucl('seals/scarabs.html')],
    ],
  },
  {
    at:[1.585,2.832,14.388], view:[-.65,eye(14.38),14.38], zoom:1.12,
    label:'Corridor D · Book of Caverns', title:'Seven catfish under one snake',
    kind:'Scene identification', translation:'Seven catfish-headed gods beneath the serpent Neheb-kau, in the third division of the Book of Caverns.',
    story:'Those little points sticking up on either side of each head look like horns. Try looking at them as whiskers. The seven figures under this snake have the heads of catfish.\n\nA living catfish can find food in murky water by feeling and tasting its way with the fleshy threads around its mouth. Seen from the front, the ends stick out on either side. The painters kept that unmistakable outline even as they gave the fish human shoulders, hands and legs.\n\nNow follow the long line above them. At one end it narrows to a tail. At the other you can find the head of a snake. The tomb survey gives him a name, Neheb-kau.\n\nIn Egyptian tradition, one of his jobs was to provide food for the dead. Follow his back to the spot where it passes just beneath the red sun. A creature you might dread finding in the dark could be the very one you were counting on for your next meal.',
    source:'Theban Mapping Project · The seven gods, photographed straight on', url:gallery('16326jpg'),
    related:[
      ['See the whiskers and the whole serpent in Chabe01’s photograph','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_16.jpg'],
      ['Meet the serpent Neheb-kau in other Egyptian stories','https://en.wikipedia.org/wiki/Nehebkau'],
      ['Compare the double sphinx further along the same account',gallery('16325jpg')],
    ],
  },
  {
    at:[-.732,4.055,11.82], view:[.74,eye(11.82),11.82], zoom:1.05,
    label:'Corridor D · end of the Book of the Night', title:'The last shift before dawn',
    kind:'Scene guide', translation:'The sun god’s crew approaches daybreak. Four jackals are out in front of the towing party.',
    story:'The gold figures beside the boat look like a crowd of passengers until you notice where their feet are. Every one of them is out in front of the bow.\n\nFollow the fine line through their hands. The men are towing the sun through the last part of the night. Keep going past the last pair of human legs. Four long-legged jackals have joined the crew.\n\nOn a river, someone walking along the bank could keep a boat moving when the wind gave out. Up here you can tell which way the sun is travelling even if you have missed every word of the story. Start at the little roofed cabin and follow the taut rope towards the animals.\n\nThey are heading back towards the entrance to the tomb. Just across the gold strip of stars, the daylight journey begins. A person walking in to bury a king would pass directly underneath a sun already on its way out.',
    source:'Theban Mapping Project · Where the two journeys meet in corridor D', url:'https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi',
    related:[
      ['Follow the towrope across Diego Delso’s photograph of the ceiling','https://commons.wikimedia.org/wiki/File:Tumba_de_Rams%C3%A9s_V_y_de_Rams%C3%A9s_VI%2C_Valle_de_las_Reyes%2C_Luxor%2C_Egipto%2C_2022-04-03%2C_DD_47.jpg'],
      ['Find the same last hours of night above the royal coffin',gallery('15073jpeg')],
      ['See what is waiting for the crew at the end of the rope',gallery('16319jpg')],
    ],
  },
  {
    at:[1.585,2.5,10.67], view:[-.54,eye(10.67),10.67], zoom:1.15,
    label:'Corridor D · Book of Caverns', title:'Two suns in the same sky',
    kind:'Scene guide', translation:'Two recumbent figures, each with a separate cavern and a solar disk.',
    story:'What would count as a sunrise if you had been sealed inside a cave? The two gold figures lying here each get one of their own.\n\nLook first at the feet. Each pair turns up at a right angle. Follow the outline around the soles, over the long body and down behind the head. Each figure lives in a separate enclosure. Over each rounded roof the painter placed a great red disk.\n\nIn the Book of Caverns the sun god visits the inhabitants of the underworld in turn. An artist had a choice about how to show a succession of visits. Here the god appears twice, once for each stop, and you can see both moments together.\n\nGo through the next doorway and keep to the same wall. A little further on you will find another solution to the problem. Four people lie with their heads towards the same red disk. For them the sun rises all at once.',
    source:'Theban Mapping Project · The divisions of the Book of Caverns in corridor D', url:'https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi',
    related:[
      ['Compare the seven gods who share a single serpent and sun',gallery('16326jpg')],
      ['See four figures arranged around one sun in chamber E',gallery('15153jpg')],
    ],
  },
  {
    at:[-1.58,3.72,7.96], view:[.16,eye(8.23),8.23], zoom:1.93, secondary:true,
    label:'Corridor D · royal inscription', title:'A bee above a king',
    kind:'Royal title', translation:'Nesu-bity · King of Upper and Lower Egypt',
    story:'A bee and a plant can tell you which of a king’s names you are about to read. Find the wings of the insect above the long oval enclosing the royal name.\n\nBeside the bee is a sedge, a plant associated with Upper Egypt, the southern Nile valley. The bee represented Lower Egypt, the broad river delta in the north.\n\nThe order can seem upside down on a modern map. Upper Egypt lay upstream. Follow the current from here at Thebes and you will travel north into Lower Egypt, where the river divides on its way to the Mediterranean.\n\nTogether they announce the ruler of both lands. The name that follows is the one he took on becoming king. His familiar personal name, Ramesses, had a different introduction, Son of Re.\n\nImagine being handed a fragment with the bottom broken off. The tiny insect and the sedge would still tell you to search for a throne name. For Ramesses VI that name was Nebmaatre Meryamun. It was a useful way of telling him apart from the long line of men called Ramesses.',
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
    story:'You could walk straight past this little recess near the floor and miss the story of how the human race nearly came to an end. The survey records part of the Book of the Heavenly Cow here. Here the railing blocks the bottom of the recess in the photograph. Only the upper fragment is shown.\n\nIn the story, people rebel against the sun god Re. He sends his own eye to punish them. It takes the form of a ferocious goddess called Sekhmet, who comes close to killing everyone.\n\nSending an eye on an errand sounds strange until you picture how the sun operates. Re can stay in the sky while his burning rays reach people far below. In Egyptian stories that power could have a mind of its own. The Eye could act as Re’s daughter.\n\nThe gods find a way to save the survivors. They dye a lake of beer red as blood. Sekhmet drinks her fill and her fury subsides. Humanity survives, but Re leaves the earth to live in the sky.\n\nIn the tale, the sky that carries Re away takes the shape of an enormous cow. The story explains something a visitor to this tomb could see every day outside. The sun still lights the world of human beings from an immense distance.',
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
    story:'For a few hours every night, the sun shone on the dead. That was one way the people who made this tomb explained what happened after sunset. The sun god Re travelled underground, bringing warmth and movement to people who lay still in the dark.\n\nThe artists painted those people curled up in little oval chambers. Beside them stands a woman so tall that a man can stand on her palm. She is Nut, the goddess of the sky. You can just see the red sun in her other hand, at the edge of the painting.\n\nOn a modern map you might draw the sky above the earth and put the land of the dead at the bottom. That arrangement presents a difficulty at sunset. How can the sun go underground and still be in the sky?\n\nElsewhere in this very tomb you can see the artists’ answer. Nut opens her mouth to swallow the red disk at evening. The sun can make a whole night’s journey inside her body before she gives birth to it again.\n\nThe Book of Caverns, the story painted across this wall, calls her the Mysterious One. For the family burying a king, her presence held a promise. The sky could reach him even here.',
    source:'Theban Mapping Project · Nut in the Book of Caverns', url:gallery('15083jpg'),
    related:[
      ['See Nut swallow the sun elsewhere in this tomb',gallery('10993jpg')],
      ['How Egyptians explained the origins of the sky and earth',ucl('religion/deitiescreation.html')],
    ],
  },
  {
    at:[2.075,3.276,4.239], view:[.21,eye(4.25),4.25], zoom:1.83, secondary:true,
    label:'Chamber E · Book of Caverns', title:'Where did the legs go?',
    kind:'Scene guide', translation:'Four heads on winding bodies beside a figure with raised hands.',
    story:'There are four heads at the top of this little panel. Go down to the line where everybody else is standing and see how many feet you can find.\n\nEach head trails a long, narrow body which turns up sharply at the bottom. A little way to one side, a figure beneath a red disk has a perfectly serviceable pair of legs. All five heads come to much the same height.\n\nThe artists now had a difficult strip of space to fill. Follow a column of hieroglyphs down between two winding bodies. The signs stop just before the curve of the tail. Each creature has been given enough space for a small inscription beside it.\n\nTry the same exercise in the passage you just left. There seven gods have the heads of fish on human bodies. Here the painters have tried another combination. In this part of the underworld even the act of counting a crowd calls for a second look.',
    source:'Theban Mapping Project · Follow the upper row across the wall', url:gallery('15153jpg'),
    related:[
      ['Compare the catfish heads on human bodies in corridor D',gallery('16326jpg')],
      ['Compare a snake that could take human form','https://en.wikipedia.org/wiki/Nehebkau'],
    ],
  },
  {
    at:[2.075,3.271,3.233], view:[.53,eye(3.23),3.23], zoom:2.03,
    label:'Chamber E · Book of Caverns', title:'The first unsteady step',
    kind:'Scene guide', translation:'Two attendants reach for the legs of a standing figure. Compare the raising of Osiris in the previous corridor.',
    story:'Imagine the doors of your tomb swinging open to let you out into the morning. There is just one problem. Your legs have forgotten how to walk.\n\nThe Egyptians who paid for a copy of the Book of the Dead could ask for a spell to deal with exactly that fear. Spell 92 has two jobs. It opens the tomb so a person’s shadow can get out into daylight, and it gives the dead person power in the legs.\n\nHere the painters were illustrating a different book, the Book of Caverns. Look where the two smaller figures put their hands. One reaches for the thigh of the tall man, the other for the leg he has put forward. Just below them four bodies still lie flat around a red sun.\n\nIn the previous corridor there is another group of three. The sisters Isis and Nephthys help raise Osiris, the god who was murdered and brought back to life. We can name the sisters there. The identities of these two helpers are less certain.\n\nThe next time you step through a doorway, notice how many things have to happen for one foot to leave the ground. A spell to open a door would get you only halfway.',
    source:'Theban Mapping Project · Enlarge the three figures in the upper row', url:gallery('15153jpg'),
    related:[
      ['Look for the two helpers above the four reclining figures in R Prazeres’s photograph','https://commons.wikimedia.org/wiki/File:KV9_Tomb_of_Ramses_V-VI_DSCF2764.jpg'],
      ['See Isis and Nephthys lifting Osiris in corridor D',gallery('16322jpg')],
      ['Read the two wishes in the title of Spell 92, citing Faulkner, p. 87','https://en.wikipedia.org/wiki/List_of_Book_of_the_Dead_spells#90%E2%80%93123:_Navigating_the_Underworld'],
      ['Follow the sisters’ search for the body of Osiris','https://en.wikipedia.org/wiki/Osiris_myth'],
    ],
  },
  {
    at:[2.07,2.59,3.94], view:[.59,eye(3.94),3.94], zoom:1.56, secondary:true,
    label:'Chamber E · Book of Caverns', title:'Who should guard a grave?',
    kind:'Comparison', translation:'Anubis · A god of embalming and a guardian of graves.',
    story:'An animal that dug into a shallow grave could undo a family’s careful work in a single night. Why would anyone put a jackal in charge of the cemetery?\n\nThe long muzzle and pointed ears here belong to a figure bending towards a row of tightly wrapped bodies. Several Egyptian gods took this form. The best known, Anubis, watched over the work of the embalmers who prepared a body for burial.\n\nThere is a way to be more certain when a name survives. On a coffin found at Sedment a scribe wrote three signs for the sounds of the god’s Egyptian name. Then he drew a tiny jackal lying on a shrine.\n\nThat last sign was silent. It told a reader how to understand the sounds just before it. Without an equally clear label in this scene, we can recognise a guardian and leave his precise identity open.\n\nOne explanation for the choice of animal is that the Egyptians wanted its particular skills on their side. A creature that could find the most carefully hidden grave would make an excellent guard.',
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
    story:'Try fitting four people around a fire so that everyone gets warm. The painter had a similar problem. The sun had to reach four bodies, each lying in a separate cave.\n\nFollow their feet. Two pairs point left, two right. Every head rests close to the red disk in the middle. This is how the Book of Caverns could show a god visiting several graves at once.\n\nEach sleeper has a little room sealed off from all the others. Follow the thin strip of empty space around each body and you can see how carefully the painter has fitted four separate chambers into the same piece of rock.\n\nActual burials varied enormously. A wealthy Egyptian might lie under a painted wooden cover. Someone poorer might be buried in pottery. Here four people have exactly the same small share of sunlight.\n\nA few objects in the Petrie Museum in London give those differences a human face. Beside fragments of painted wooden covers, the museum preserves the faces modelled on the lids of pottery coffins.',
    source:'Theban Mapping Project · The caverns in chamber E', url:gallery('15153jpg'),
    related:[
      ['Explore what a family could afford to bury someone in',ucl('burialcustoms/coffinsnk.html')],
      ['Follow the sun through the Book of Caverns','https://en.wikipedia.org/wiki/Book_of_Caverns'],
    ],
  },
  {
    at:[2.07,2.04,2.19], view:[.59,eye(2.21),2.21], zoom:1.35,
    label:'Chamber E · Book of Caverns', title:'The cauldron',
    kind:'Scene', translation:'Fifth division · The enemies of Re, guarded by two cobras.',
    story:'Egyptian embalmers went to great trouble to keep a dead person’s body together. They dried it, wrapped it in layers of linen and placed it inside a coffin. The body had to survive because parts of the person could return to it after death.\n\nEven the coverings could give the person back a recognisable form. Craftsmen shaped coffin lids like human figures and painted faces on them. A family might also provide a mask to fit over the wrapped head.\n\nHere the painters have carefully undone all that work. Four men hang upside down over a cauldron. Their feet line up along its rim and their bodies end at the neck. A cobra guards each side.\n\nTurn the scene around in your mind. Even if the men could stand again, they would still lack the mouths with which the blessed dead ate and spoke, the noses through which they could draw breath and the eyes with which they greeted the sun.\n\nIn the Book of Caverns these are enemies of Re, the sun god. Other scenes show the destruction of their heads and hearts. The punishment makes sense of the care taken with a burial. What these men have lost is the chance to live again.',
    source:'Theban Mapping Project · The guarded cauldron', url:gallery('15085jpeg'),
    related:[
      ['See what becomes of the missing heads and hearts',gallery('15152jpg')],
      ['Explore the ways Egyptians protected a body for burial',ucl('burialcustoms/coffins.html')],
    ],
  },
  {
    at:[2.07,1.87,3.46], view:[.68,eye(3.46),3.46], zoom:1.96, secondary:true,
    label:'Chamber E · Book of Caverns', title:'A witness under your ribs',
    kind:'Parallel text', translation:'“Do not stand against me as witness” · Book of the Dead, chapter 30A.',
    story:'An Egyptian woman named Hatnefer went to her grave with a gold chain. Hanging from it was a stone beetle engraved with a request that her own heart keep quiet.\n\nThe archaeologists who opened her tomb in 1936 found a chain made from fine gold wires plaited together. The beetle has a secret you can see only by turning it over. In the first line of the inscription a craftsman cut Hatnefer’s name across a patch where earlier writing had been erased.\n\nThe Egyptians believed the heart remembered what a person had done. When the gods judged Hatnefer it could testify against her. The spell on the beetle asked it to spare her.\n\nWe have no record of who was meant to wear it first. Whoever arranged Hatnefer’s burial made sure that when the spell was read, it was her heart that would hear the appeal.\n\nHere four dark red hearts hang below four heads in a bowl. They belong to enemies of the sun god, condemned to destruction. Hundreds of years before this wall was painted, Hatnefer had taken out the precaution of preparing her most important witness.',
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
    story:'What would you bring someone who had been dead for years? An Egyptian family might still bring bread. They could leave it at a place where their relative was believed to receive offerings.\n\nThe birds raising their arms along this wall help explain how that food might reach someone buried deep underground. Each has a human face. Egyptians pictured a part of a person called the ba as a bird, free to travel between the tomb and the world outside.\n\nIn this episode of the Book of Gates, the sun god Re meets a group of souls beside a lake. He invites them to eat greens and cakes until they are full. The text says that people on earth still make offerings for them. A gift of bread from the living could help feed the dead.\n\nA dish could carry a message too. On a pottery bowl from Qau, a son wrote to his dead father on the inside and to his mother on the outside. Such letters often ask the dead to intervene in a family crisis. You can almost see the writer turning the bowl in his hands to address each parent in turn.',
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
    story:'A boat carrying Re, the sun god, is coming towards a pool in the land of the dead. An old man leaning on a staff calls to the people in the water to pay attention. Re is about to speak to them.\n\nThe blue strip gives you a pool seen from above. Into it the painter has placed people seen from the side. Some have their heads above water. Others stretch out their arms and legs, their bodies almost horizontal. Another copy of the Book of Gates calls the four groups bathers, floaters, swimmers and divers.\n\nIn the translated passage the order of the instructions follows the bodies in the painting. First the heads come up. Then the arms reach out. Then the legs stretch. A reader following the row one figure at a time can almost feel the swimmers coming to life.\n\nThe last instruction is the one that matters most to someone too deep to raise a head above the surface. Re gives the divers air to breathe. The water where they might have drowned becomes a place they can live.\n\nBy the end of his speech Re has promised the swimmers peaceful pools of cool water and the power to move through them. For people in a hot, dry country, that was quite a reward.',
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
    story:'The old man at the end of the pool needs a long stick to stand. The Book of Gates calls him a resident of a place older than the earth beneath his feet.\n\nThere is a useful clue to his identity in the way the inscription introduces him. It tells us where he lives. It leaves us to wonder how long he has been there.\n\nNu was the expanse of water Egyptians imagined before anything solid existed. To see what the first dry land might have looked like, a farmer had only to wait until autumn. As the Nile flood receded, little islands of black earth emerged.\n\nIn Egypt’s dry valley, floodwater carried the rich silt on which new crops would grow. What began to emerge as the water fell was a field in the making. It is easy to see why the sight could suggest the beginning of life.\n\nIn one creation story the sun first appeared above those waters. Here the old man draws the swimmers’ attention to a familiar sight. The sun is coming across the water again.',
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
    story:'The men approaching the snake have their arms tied behind their backs. In the story painted here, Horus is about to tell them why. They dragged a sacred image of his father Osiris out of its hidden place.\n\nTo Egyptians a god could be present in a statue. Removing it from the shrine was an attack on the god himself. Horus, the son who defended his murdered father, now calls on a serpent named Kheti to breathe fire at the prisoners.\n\nThe account goes further. The fire can consume even the part of a person that might otherwise escape the ruined body. And it can flare up again whenever Horus gives the order.\n\nThere are other figures so close to the snake that you might worry about them first. Each stands snugly inside a bend of its body. The Book of Gates calls them gods. They can stand there unharmed while Kheti burns the enemies of Osiris.\n\nFollow the line of the serpent from one figure to the next. The picture might suggest that Kheti keeps the little gods safe. Horus describes their duties the other way round. His children stand guard over the coils.',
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
    story:'A funeral procession carrying the king down this passage would have walked under the wings of a falcon. They stretch almost the full width of the stone above the doorway. Where you might expect to find the bird’s head and body, the artist has put a red sun.\n\nThis was a familiar sight at the entrances of Egyptian temples. A form of the god Horus called Horus of Behdet took the shape of a flying sun and guarded the king.\n\nThe shape of a door gave an artist an unusual opportunity. Standing a falcon upright on that long narrow stone would make it a tiny bird. Spread its wings and it can cover every person passing through, from one side of the procession to the other.\n\nIn the nearby Valley of the Queens, artists found another place for the same protection. They carved a winged sun on the lid of Queen Nefertari’s stone coffin.\n\nHere the doorway marks a real change in the journey. On one side the walls tell stories about the fate of whole groups of the dead. On the other, a steep ramp passes between four pillars. You can see the man those wings were protecting, Ramesses VI, meeting the gods in person.',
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
    story:'The survey of this tomb records the names of two kings. Ramesses V started it in the twelfth century BC. After he died, Ramesses VI took over. On some doorways the new ruler had his own name carved directly over his predecessor’s. You can still see traces of the older signs.\n\nSo it would be easy to mistake the two ovals above the king’s hand for the names of those two men. Both belong to Ramesses VI. Each oval, called a cartouche, encloses a different way of naming him.\n\nThe left gives his birth name with royal titles. On the right is the name he took at his coronation. The basket at the bottom means “lord.” The disk at the top stands for Re, the sun god from whom the king claimed his authority.\n\nTo say the name aloud, begin at the bottom. The spoken name starts with the sound neb, meaning lord. Yet the divine name Re has pride of place above it. Egyptian scribes could move a god’s name to the front as a mark of respect and still expect a reader to say the words in their usual order.',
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
    story:'What could a king give the gods who had already given him Egypt? Here Ramesses balances a small cup on his open palm. Elsewhere in this tomb he makes an extraordinary gift in much the same gesture. He offers justice itself.\n\nMaat was the Egyptian word for the way things ought to be. It covered matters as different as a fair decision in a dispute and the sun rising on time. Keeping things in that order was a king’s job.\n\nThat put a curious responsibility on the priest who entered the sanctuary on the king’s behalf. He could bring the god a fresh piece of linen or a jar of scented oil. How could he deliver proof of good government?\n\nThe Egyptians gave that promise a human shape. At Karnak, across the Nile, priests presented a tiny seated woman wearing an ostrich plume during the daily temple service. She was Maat herself.\n\nOne surviving set of instructions places the offering of Maat immediately after the dawn hymns. Compare the little vessel on this pillar with the photograph from the burial chamber. In the latter you can see how a tiny figure of the goddess could fit into the hollow of a hand.',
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
    story:'In the city of Memphis, a barber named Kha had himself pictured offering incense to Ptah, the god of craftsmen. His little limestone monument survives. Here a king makes much the same offering, on a pillar deep inside a royal tomb.\n\nRamesses VI balances a gold cup on his palm. A thin red line curls up from the incense. In a temple, a priest would light incense before opening the shrine in the morning. The scent announced the start of a day of service to the god.\n\nAt Karnak, the instructions for a service give each small action its own recitation. There were words to say while lighting the fire, more for taking up the burner and still more for placing incense on the flame. Even before the doors opened there would have been a human voice in the room.\n\nPtah seems to be missing from the king’s picture. Follow the direction Ramesses is facing around the corner of the pillar. There, on the narrow side overlooking the ramp, the god waits in his shrine.\n\nKha’s monument names the god with particular affection. It calls him Ptah of the Beautiful Face. Here the turn around the pillar brings you face to face with him too.',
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
    story:'A little snake rises from the edge of the king’s crown, directly above the bridge of his nose. In a painting it takes only a few strokes to keep the cobra in place. A goldsmith had to solve a trickier problem.\n\nAt the pyramid of an earlier king, Senusret II, an excavator named Hosni Ibrahim found a royal cobra made of gold. It had black stone eyes, a blue head and a hood set with coloured stones.\n\nFrom the lowest bend to the top of its head, the cobra measured less than six centimetres. The excavation report for the 1920 discovery at Lahun describes garnets set in gold for the eyes. For the head a craftsman had chosen lapis lazuli, a stone so rich in blue that it still stands out against the gold. Turquoise filled the hood on either side of a golden rib. Two long pieces of red carnelian sat just below it.\n\nWhere a painter could change colour with a touch of a brush, the jeweller needed to shape each piece to fit. And the most important bit of engineering was almost completely hidden from view.\n\nBehind it were two small loops in the tail. They let someone fasten the protective snake securely to the crown, facing whatever the king faced.',
    source:'Tim Adams · The king in his crown on the first pillar', url:'https://commons.wikimedia.org/wiki/File:Tomb_of_Ramses_V_VI_in_Valley_of_the_Kings_on_West_Bank_of_Luxor_Egypt.jpg',
    related:[
      ['Read the excavators’ account of the find at Lahun, section 24','https://archive.org/details/lahun-ii/page/12/mode/2up'],
      ['Examine the stones and fastenings of a real royal cobra','https://en.wikipedia.org/wiki/Uraeus'],
      ['See how artists altered an earlier king’s crown in this tomb',gallery('16328jpg')],
    ],
  },
  {
    at:[1.55,1.77,-2.16], view:[-.23,eye(-2.12),-2.12], zoom:1.4,
    label:'First right pillar · inner face', title:'The god who spoke', preferred:true,
    kind:'Translation', translation:'Ḏd mdw in Ptḥ · “Words spoken by Ptah …”',
    story:'The men who carved this pillar had a special reason to honour Ptah. He was the god of craftsmen. In his home city of Memphis, priests taught that he had made the world much as a skilled worker might make a statue, beginning with an idea.\n\nCenturies after Ramesses died, a king named Shabaka had an account of Ptah’s work cut into stone. According to the opening lines he had found the story in the god’s temple on an old roll of papyrus. Worms were eating it. Putting the words into stone would give them a chance to survive.\n\nWe cannot tell how old the story was when Shabaka recorded it. The Shabaka Stone does tell us which tools Ptah used. Egyptians believed that people thought with their hearts. Ptah formed a plan in his heart, then spoke the names of the things he had imagined. As he spoke, they came into being.\n\nHere Ptah stands wrapped so tightly that only his head and hands emerge. Beside his face a strip of gold carries some familiar words. A reader who had gone as far as “Words spoken by Ptah” would know whose voice to imagine next.\n\nFollow the corner of the pillar to see whom he is addressing. Ramesses VI has just brought him incense. The god who could create life with words is about to answer.',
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
    story:'At the start of a temple service a priest broke a piece of clay. It was the seal on the cord that held the doors of the god’s shrine shut overnight.\n\nCord alone could hold a pair of doors together. Clay did something more. Once it had hardened, anyone who disturbed the fastening would leave evidence. The first act of the morning gave the priest a chance to see whether the shrine had been opened.\n\nYou can trace the roof of just such a shrine over Ptah’s head. Its striped edge curves down around a red interior. The painter lets us see straight inside.\n\nA surviving ritual for the god Amun at Karnak describes what happened next. The priest untied the cord, let light fall on the god’s face and lay down with his own face against the floor.\n\nThe directions call the arrival of light the opening of the face. For a moment two faces are the centre of the ceremony. As the god’s comes into view, the priest lowers his own to the earth.',
    source:'UCL Digital Egypt · The order of service for Amun at Karnak', url:ucl('religion/dailycult.html'),
    related:[
      ['See the complete painted shrine enclosing Ptah',gallery('10949jpg')],
      ['Find the small shrine of Ptah excavated at Memphis',ucl('religion/deitiesplaces.html')],
    ],
  },
  {
    at:[1.55,3.39,-2], view:[.35,eye(-2.16),-2.16], zoom:2.62, secondary:true,
    label:'First right pillar · painted band', title:'The tallest headdress',
    kind:'Comparison', translation:'Amun · “The hidden one,” a god closely associated with Thebes.',
    story:'Above the striped roof of Ptah’s shrine a procession of small gods crosses the pillar. The dark figure in the gold kilt wears two tall plumes that take up almost a third of the available height.\n\nThose feathers recall the distinctive crown of Amun. His name means “the hidden one.” To a family living in Thebes, the city across the river, he was the great god of their own community. Over the centuries kings had built him an enormous temple complex at Karnak.\n\nYou can sometimes trace the religious map of Egypt through the names parents gave their children. A list of workers written on papyrus centuries before this tomb was cut preserves names linked to the gods of their home towns. A child near Koptos, north of Thebes, might be called Minhotep, meaning Min is content.\n\nEven this king carried the name of a god with him. Part of his throne name, Meryamun, means beloved of Amun. The same association could be proclaimed on a monument or heard in a person’s name.\n\nTwo plumes alone cannot settle the identity of every small figure in this procession. They do show how a painter worked at such a tiny scale. You can pick out that familiar headdress long before you could read a name.',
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
    story:'In an Egyptian burial, a family could tuck a little charm shaped like a pillar into the linen around the body. Its four crossbars made it easy to recognise. That pillar was a hieroglyph, a picture used in writing, and it meant stability. Wearing the sign was a way to ask for its protection.\n\nOne such charm at the Metropolitan Museum is cut from reddish carnelian. It measures just three centimetres from top to bottom. Imagine carving four separate bars into the end of a stone about the size of the last joint of your thumb.\n\nYou can find the same pillar just above the god’s hands here. The artist has joined it to two other signs. A loop on a cross means life. A long staff with an animal’s head means power.\n\nAcross the passage, the god Ptah grips the same combination. The artists have put three of the things a king might ask of a god into a single object he could hold.\n\nThe Egyptians called the pillar a djed, the looped cross an ankh and the long staff a was sceptre. See if you can follow the outline of each one in turn. The four bars are easy to miss where the signs run together.',
    source:'The three signs on a divine staff', url:'https://en.wikipedia.org/wiki/Ptah#Representations_and_hypostases',
    related:[
      ['See a tiny pillar of stability worn as an amulet',met('549267')],
      ['Compare a carved model of the sign for life',met('546309')],
    ],
  },
  {
    at:[-4.19,2.5,-4.33], view:[-.32,eye(-2.92),-2.92], zoom:1.96, secondary:true,
    label:'Pillared hall · Book of Gates', title:'Five chains and nobody to hold them',
    kind:'Parallel text', translation:'The children of Horus put their fetters on Apep. The explanation comes from a parallel copy of the Book of Gates.',
    story:'Nine gods have brought knives to a fight. Their opponent is a snake so dangerous that even his dripping poison can fall out of the sky.\n\nFind the thin slanting lines fastened to the snake’s body. They run down to the ground. If these are chains, who is holding the other ends?\n\nA caption preserved in another copy of the Book of Gates answers that very question. The children of Horus have put five chains on the serpent Apep. The person reading the words can supply an entire team of helpers that the painter has left out of the picture.\n\nThe knives belong to a second team. Count along the row from the human faces to the long muzzles of the jackals. With the snake held fast these nine can move in to strike.\n\nBehind them the sun god’s boat is already approaching. For the crew, the sign that the fight is over will be a perfectly ordinary morning.',
    source:'Book of Gates · The missing chain bearers', url:book(2,283),
    related:[
      ['Read what happens to the poison',book(2,286)],
      ['Compare the snake protecting the boat in Horemheb’s tomb',met('557792')],
    ],
  },
  {
    at:[-4.19,1.155,-4.21], view:[-.43,eye(-3.04),-3.04], zoom:2.48, secondary:true,
    label:'Pillared hall · Book of Gates', title:'The women who make the years',
    kind:'Parallel text', translation:'Four goddesses in red crowns establish time and bring the years into being.',
    story:'Suppose the sun came up tomorrow but nobody could say that another day had passed. The four women in red crowns on this wall have a job that saves the world from just that predicament.\n\nThey stand in a much longer procession. The easiest way to pick them out is to watch the tops of the heads. Four tall white crowns give way to four red ones with a thin curl. A little further along, four bare heads appear.\n\nA parallel copy of the Book of Gates explains the change of costume. The women in white crowns establish Maat, the order of the world, in the sun god’s shrine. The four in red give time to the inhabitants of the underworld. They actually make the years.\n\nAnd the bareheaded women? They mourn for the dead god Osiris and tear at their hair. All these changes of occupation in the space of a few steps, and hardly a foot has moved out of line.',
    source:'Book of Gates · The duties of the four women in red crowns', url:book(2,299),
    related:[
      ['Meet the neighbours who give Re his name',book(2,298)],
      ['Follow the procession to its final bow',book(2,300)],
    ],
  },
  {
    at:[2.07,2.11,-2.77], view:[.75,eye(-4.36),-4.36], zoom:2.13, secondary:true,
    label:'First right pillar · reverse', title:'A falcon with two horizons',
    kind:'Comparison', translation:'Re-Horakhty · “Re, who is Horus of the two horizons.”',
    story:'A falcon high above the Nile might be the only creature in sight between you and the sun. Egyptian artists brought the two together in a single body.\n\nOn the far side of this pillar a hooked beak projects from beneath a great red disk. The combination is familiar from images of Re-Horakhty. His name joins Re, the sun, with Horus, a god of the sky who could appear as a falcon.\n\nA human body gives this god hands with which to grasp a staff and feet with which to approach the king. Viewed in profile, the head does quite a different job. Even a small patch of surviving paint around the tip of the beak can tell you what kind of bird you are seeing.\n\nHis two horizons lay on opposite sides of the valley. One marked the sun’s morning appearance. The other was where people watched it disappear behind these western hills.\n\nStep round the corner towards the red shrine on the adjoining face of the pillar. The god inside, Ptah, has a human head. Even if the inscriptions disappeared entirely, the outlines of two heads would tell us that we had changed company.',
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
    story:'If you woke in the dark and wanted to know how long it was until dawn, you could step outside and see which stars had risen.\n\nBetween the pillars, pale marks and straight lines survive on a dark blue ceiling. The astronomical paintings in this hall include star clocks. Egyptian observers followed groups of stars we call decans. Roughly every ten days a new group became visible just before sunrise after a spell hidden in the sun’s glare.\n\nThe calendar had a place for every one of these groups. A month of thirty days allowed three groups to take a turn. Thirty-six turns accounted for 360 days, with five extra days to bring the year up to 365.\n\nOver the following nights the same stars rose earlier and earlier. Someone who knew the season could use their appearance to tell the hour.\n\nAmong the constellations recorded in this hall is one you may have seen yourself. The survey photograph picks out Orion. Many other Egyptian groups of stars have proved much harder to match to a modern chart.',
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
    story:'A scribe keeping track of the days could watch the moon disappear and grow bright again. Egyptians gave the job of measuring time to Thoth, the god of writing. His headdress shows two stages of the moon at once. A slender crescent cups a great golden disk.\n\nThoth also had a job at the judgement of the dead. When a person’s heart was weighed to decide whether they had lived justly, he recorded the result. A king entering the next world had good reason to want this scribe on his side.\n\nThoth has his hands full. One holds a long staff and the other the looped sign for life. A passer-by might wonder how a divine scribe could manage without the tools of his trade. The painter has given us an example of Egyptian writing just above his shoulder.\n\nThe long curved bill belongs to an ibis, a bird of the Nile. In the short column beside the moon there is a second, tiny ibis. This one writes the god’s name.\n\nNotice which way that small bill points. A reader begins at the end of a line that the birds face. The name of the divine scribe can help you find your way into the writing.',
    source:'Thoth, the moon and the work of a divine scribe', url:'https://en.wikipedia.org/wiki/Thoth',
    related:[
      ['See a glazed figure of Thoth at The Met',met('329907')],
      ['Use the direction of a bird’s beak to start reading',ucl('art/orientation.html')],
    ],
  },
  {
    at:[2.04,1.02,-4.44], view:[.71,eye(-2.97),-2.97], front:true, zoom:1.7, secondary:true,
    label:'Second right pillar · lower columns', title:'The columns the scribe left blank',
    kind:'Craft', translation:'Ruled columns show the space prepared for hieroglyphs.',
    story:'The lines dividing the columns continue almost to the foot of this pillar. The writing stops well short of them. For once you can see how much space a scribe had to plan before the first sign went in.\n\nIt is tempting to imagine the day someone set down a brush for the last time. A blank stretch alone cannot tell us whether a longer speech was planned. It does let us separate two jobs that usually disappear into the finished inscription, ruling out a page of stone and filling it.\n\nWe know the other side of these workers’ lives from scraps of limestone. Chips left over from cutting tombs made convenient writing surfaces. A few strokes in black or red ink could record what someone owed.\n\nThe quick handwriting on these scraps is called hieratic. A reed brush could abbreviate a carefully drawn bird into a flick of ink that even someone used to recognising the birds on this wall might struggle to read.\n\nAmong the pieces kept at the Petrie Museum are a record of hiring a donkey, an account of fish received and advice for a pupil learning to write.',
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
    story:'Stand with your shoulders square to a friend. Turn your head until they can see your nose in profile. Now try to turn both feet the same way while keeping your shoulders still.\n\nRamesses manages this awkward pose with ease. Even his eye opens towards us as if we were looking straight at him.\n\nTry the same experiment with a camera and a willing model. In a photograph taken from the front a hand reaching forward can hide the forearm behind it. Move round to the side and you lose the far shoulder. A sculptor making a permanent record of an offering had a good reason to show both.\n\nEgyptian artists chose a useful angle for each part of a body. From the side you can see the curve of his nose and the gesture of his hand. From the front you can follow the wide collar all the way across his chest.\n\nThe test gets more interesting when somebody else appears in the picture. A god on the receiving end of an offering can share our view of the gift, while we get the clearest possible view of both faces.',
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
    story:'Osiris had already been through the ordeal that awaited a dead king. In one Egyptian account his brother Seth killed him and scattered the pieces of his body. His wife Isis found them and put him back together. Osiris went on to rule the dead, while their son Horus became king among the living.\n\nThat story gave a royal family a way to understand a succession. The son could take his father’s place on earth while the father continued to reign in another world.\n\nThe sculptor faced a practical difficulty here. A long opening for the king’s funeral cut through the middle of the wall. One way to give Osiris a position of honour directly above it was to have him face both ways at once.\n\nAbove the ramp Ramesses VI approaches Osiris from both sides. The god sits back to back with his own image, holding the crook and flail of a ruler. The people carrying the dead king further into the tomb had to pass beneath those thrones.\n\nYou can check how carefully the arrangement works by covering either half of the scene. On each side the king still has a complete audience with the ruler of the dead.',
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
    story:'One of the king’s hands is easy to miss. The raised arm carries a long burner at shoulder height. Down beside the gold point of his kilt, the other hand tips a small vessel towards the ground.\n\nImagine following the two gifts through the air. The hot incense would rise. Water from the tilted mouth of the jar would fall. Both could vanish from sight within moments of the king letting them go.\n\nPouring a drink for the dead was something a family could do without the resources of a king. A limestone monument in London shows members of a family pouring water over the gifts they had brought.\n\nHere the recipient is Osiris, ruler of the dead. Through the opening between the pillars you can see why the artist gave Ramesses two hands full. He could bring both water and fragrant smoke.\n\nIn the written instructions for a temple service these two gifts can have separate speeches and come at different moments. A painter could bring those moments together. The water would always be on the point of spilling and the incense always freshly lit.',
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
    story:'To work out where an Egyptian inscription begins, find a bird. A bird’s beak usually points towards the start of a line. Human faces and the heads of animals can give you the same clue.\n\nHere two seated figures of Osiris sit back to back. The columns beside the crown on the right belong to a god facing right. Across the shrine the arrangement reverses, right down to the way the little signs turn.\n\nTry covering the two faces with your fingers and using only the writing to put them back. Start at the central divide. The columns on the two halves form a pair, but each one gives you directions for just one side of the scene.\n\nThat rule has helped scholars piece together broken monuments. Even when a whole person is missing, a few surviving birds can tell us which way they faced.\n\nA fragment from the city of Amarna in London’s Petrie Museum makes a particularly good test. Nearly all that remains of the scene itself is part of a disk of sunlight. From the direction of the writing we can still place King Akhenaten and Queen Nefertiti in the picture.',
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
    story:'Outside this tomb you can watch the sun drop behind the cliffs. The artists working underground had to show what happened next.\n\nHigh above the pillars, follow the gold edging of the ceiling until it curves into a woman’s face. The red circle at her lips is the setting sun. Her name is Nut. Egyptians pictured the sky as her body, stretching from one horizon to the other. Every evening she swallowed the sun. It travelled through her during the night and she gave birth to it in the east each morning.\n\nThe little stars continue right round the bend near her face. If all you could see were that strip of gold with the stars on it, you might think it was an ordinary border. Follow it round the corner and even the border of this picture turns out to be alive.\n\nIn this hall the Books of Day and Night trace that journey across the ceiling. For a dead king hoping to be born again, every sunrise was evidence that such a return was possible.\n\nNear the end of this tomb, over the place where the coffin stood, the painters gave the king another view of the sky. There you can follow two immense bodies of Nut side by side.',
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
    story:'As the floor drops away between the pillars, the painted coils along the ramp grow taller. At the bottom you meet the head of a cobra. She wears the crown of a king and has the wings of a bird.\n\nThe goddess here is Nekhbet, a protector of Egyptian kings. Artists often showed her as a vulture hovering over the ruler. Here her wings shelter something much smaller. Two tiny ovals contain the names of Ramesses VI.\n\nThe thin outline around each group of signs would already have suggested protection to a reader. It represents a length of rope brought round to meet itself. An Egyptian scribe could draw that loop as a circle, or stretch it to enclose a royal name.\n\nTo an Egyptian family, keeping a dead relative’s name alive was part of keeping the person alive. People carved names into stone so later generations could read them aloud. Here the king’s names have a guardian of their own, stationed beside the route his body took into the tomb.\n\nTry tracing the protection outwards. First there is the loop around the writing. Then the spread of feathers around both loops. Beyond them the serpent’s body extends for metres up the slope.',
    source:'Theban Mapping Project · Nekhbet beside the ramp', url:gallery('udvvok00685'),
    related:[
      ['Compare the king’s throne name in another part of KV9',gallery('15081jpg')],
      ['Trace the signs that spell Ramesses VI’s royal names','https://pharaoh.se/ancient-egypt/pharaoh/ramesses-vi/'],
    ],
  },
  {
    at:[1.55,-.85,-6.23], view:[-.15,eye(-6.45),-6.45], zoom:1.22,
    label:'North side of the descent', title:'The other half of Egypt',
    kind:'Symbol', translation:'Dšrt · The Red Crown of Lower Egypt.',
    story:'If you left this valley by boat and let the Nile carry you downstream, you would travel north. The river would take you towards the Delta, where it divides into branches before reaching the Mediterranean. That explains a pair of names that can sound backwards. Lower Egypt lay in the north, downstream. Upper Egypt lay to the south.\n\nThe cobra beside you wears the Red Crown of Lower Egypt. Most of its paint has gone, but a fine curl still rises from the front. On the other side of the ramp the tall White Crown of Upper Egypt fits inside the red one.\n\nThe two serpents have individual identities as well. The survey names this one Meretseger and the one opposite Nekhbet. To see how the artist has fitted the crowns together on Nekhbet’s head, start with the outline you have just learned to recognise here. The curl still has to clear the front of the taller crown.\n\nA pharaoh ruled both lands. His artists could make that claim in a tomb far from the Delta simply by choosing which crowns to carve.\n\nTake a few steps up the ramp and the fine details fade first. The silhouettes remain legible surprisingly far away.',
    source:'How the Red and White Crowns fit together', url:'https://en.wikipedia.org/wiki/Pschent',
    related:[
      ['Find the gods associated with different regions of Egypt',ucl('religion/deitiesplaces.html')],
      ['Compare the crown on the opposite side of the ramp',gallery('udvvok00685')],
      ['Identify both goddesses in the survey of descent F','https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi'],
    ],
  },
  {
    at:[-1.55,.03,-8.59], view:[.32,eye(-8.54),-8.54], zoom:1.6,
    label:'Lower passage · first hour', title:'Nine pairs of hands',
    kind:'Parallel text', translation:'“Open to me the doors with your hands, O ye Apes.”',
    story:'At sunset the sun god Re arrived at the entrance to the land of the dead. His boat was ready, but someone still had to let him in. On this wall the welcoming party consists of nine baboons.\n\nThey sit three to a row, their hands stretched out in front of them. In a book called the Amduat, Egyptian for “What is in the Underworld,” Re calls on the baboons to use those hands to open the doors. The little groups of signs beside the figures give them individual names.\n\nRe’s request is only half the exchange. In the longer passage the gods answer him. They report the doors thrown wide and call on the visitor to light up the darkness. Then there is a shout of joy at the entrance to the earth.\n\nThis is the first of twelve hours of night. The book taught its reader who lived along the route and how to address them. A king who knew the way could hope to travel with the sun.\n\nImagine the scene with sound restored. The baboons open the way, the gods answer and, in one of the stranger details of the account, even the serpents join in the singing.',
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
    story:'Two men kneel in a boat, facing each other across a patch of missing plaster. Between their raised hands, just enough of a dark curved body survives to suggest the size of their passenger.\n\nHow do we know what was there? Other tombs preserve copies of the same illustrated account of the sun’s journey, called the Amduat. In the matching boat sits a giant beetle. In the full photograph of this wall you can see three snakes gliding ahead of the boat.\n\nThe snakes make particularly useful witnesses. Without them we might have any number of boats with the crew kneeling in prayer. Three serpents in a row followed by a boat with two figures turned towards the middle give us a sequence we can match across copies.\n\nA beetle rolling a ball of dung offered Egyptians a familiar picture of the sun moving across the sky. Here the caption connects it with another new beginning, the return to life of the god Osiris.\n\nThe Egyptian word for this kind of beetle sounded like the word for coming into existence. Someone reading the scene could see the idea twice, written in the caption and riding in the boat.',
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
    story:'A reader of this book would have needed a stepladder to reach the top of the page. The Amduat filled whole walls with instructions for finding a way through the land of the dead.\n\nWe give each part of the journey an hour because the sun travels through twelve regions during a single night. That can make it sound as though each region had just one person in charge of letting the boat through. The first few metres of this account should put that idea to rest.\n\nHere narrow boxes contain women in long dresses, each with her own name. They belong to a company of twelve goddesses responsible for opening the gates in the earth.\n\nIn the list printed with the early translation the last woman is called Nert-Ankh. To check that everyone was present, a copyist could compare the names one by one. A quicker check would be to count the compartments and make sure there was room for all twelve.\n\nJust before their names, one version of the book explains why the artists took such trouble. Making the pictures according to the proper instructions would give the person who commissioned the copy magical protection. The king could take his guides with him.',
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
    story:'The painters had a problem. A visitor could recognise a goose at a glance, but how do you draw the idea that one person is someone else’s son? An Egyptian scribe could borrow the sound of the word for goose. The word for son sounded much the same.\n\nBetween the outstretched wings overhead, find a goose beside a red disk. Put the two signs together and you have “Son of Re.” Re was the sun god. The yellow oval that follows this title contains the name of his royal son, Ramesses VI.\n\nTo get a feel for the trick, imagine writing an English sentence in pictures and drawing an eye wherever you meant the word “I”. A reader who knew the language could say the picture aloud and hear the word you needed. A reader who knew only what an eye looked like would have a harder time.\n\nEgyptian kings had been using that title for more than a thousand years. Here the family connection matters especially. The dead king is about to follow the route his divine father takes each night.\n\nIn a passage full of large birds it pays to keep track of the little ones. This goose, barely a fraction of the size of the vulture, tells you who the king’s father was.',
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
    story:'At first the vulture seems to be carrying a pair of long striped poles. At the end nearest its body, each green foot closes around a much smaller object. You can trace a circle with a short straight bar across one side.\n\nThis is the shape of a shen ring. A loop of rope with its ends tied together could stand for protection all the way around a person.\n\nDraw a circle in the air, then let your fingertip run past the place where the ends meet. That little overlap helps distinguish the loop from the many round suns in this tomb. You can follow the short bar across the base even where the colour is faint.\n\nA scribe could stretch that circle into a long oval and fit a king’s name inside it. There are examples right beside the bird. We call those elongated rings cartouches.\n\nThe ceiling survey records three flying vultures alternating with bands of the king’s names. Moving down the slope, you pass under one little knot of protection after another.',
    source:'R Prazeres · Close view of the vulture’s feet', url:'https://commons.wikimedia.org/wiki/File:KV9_Tomb_of_Ramses_V-VI_DSCF2826.jpg',
    related:[
      ['Follow the loop from a bird’s claws to a royal name','https://en.wikipedia.org/wiki/Shen_ring'],
      ['See the line of vultures over the descent in KV9',gallery('16299jpeg')],
    ],
  },
  {
    at:[-1.55,-.07,-12.56], view:[.34,eye(-12.605),-12.605], zoom:1.63,
    label:'Corridor G · second hour of the Amduat', title:'The grain god’s boat',
    kind:'Parallel text', translation:'“The boat that carries Neper.”',
    story:'An Egyptian farmer sowing grain after the Nile flood had to part with food the family could have eaten. For a while there would be nothing to show for it but a patch of dark earth. Then the first green shoots would appear.\n\nBringing in the harvest took a whole team. Then someone had to separate the grain and grind it into flour. A little limestone worker in New York is still bent over a grinding stone. Someone in Egypt had that model made more than a thousand years before the painting of this boat.\n\nA pair of plants grows out of this boat, one at either end. Two figures stand on deck with a third kneeling between them. Another copy of the Amduat, the account of the sun’s night journey, tells us whose boat it is. It carries Neper. Egyptians gave the grain that fed them the identity of a god.\n\nThere is a lovely reversal here. In the valley a boat might take sacks of harvested grain on board for delivery. In the illustrated account, the stalks themselves have taken root on deck.\n\nIn the second hour of night his boat sails ahead of the sun. For anyone wondering how life could begin again underground, a field of grain offered a familiar answer.',
    source:'The Amduat · The boat carrying Neper', url:book(1,26),
    related:[
      ['See grain harvested in the tomb of an Egyptian official',met('548574')],
      ['See how a household turned grain into flour',met('552233')],
    ],
  },
  {
    at:[-1.55,-.97,-13.265], view:[-.31,eye(-13.25),-13.25], zoom:1.69, secondary:true,
    label:'Corridor G · second hour', title:'Two rivals in one kilt',
    kind:'Interpretation', translation:'A two-headed god, sometimes identified with Horus and Seth.',
    story:'At first it looks as if two men have bumped into each other in the procession. Follow their shoulders down and the two heads share one gold shirt, one white kilt and a single pair of legs.\n\nAmong the gods of the second hour of night in a book called the Amduat, an early translator found a figure with just such a pair of heads. He put a question mark beside his identification. It is worth keeping that small piece of punctuation in mind as we try his idea out.\n\nOne suggestion is that these faces belong to Horus and Seth. If so, the two have come a long way. In Egyptian stories Seth killed his brother Osiris and took the throne. Osiris’s son Horus grew up to challenge his uncle in combat and in court.\n\nHorus won. Some accounts of the settlement gave Seth authority over the deserts. Even after a dispute that nearly tore the family apart, the two rivals each had a place in the world they had fought over.\n\nThe identification remains uncertain. But the artist has made the practical difficulty wonderfully clear. They can look in opposite directions. They have to walk together.',
    source:'The Amduat · The two-headed figure and a possible identification', url:book(1,32),
    related:[
      ['Read how Horus challenged his uncle for the throne',ucl('religion/deitiescreation.html')],
      ['Find the two faces in a survey photograph of the wall',gallery('19245jpg')],
    ],
  },
  {
    at:[-1.55,-.13,-14.315], view:[.06,eye(-14.24),-14.24], zoom:1.56,
    label:'Corridor G · second hour', title:'A passenger without a body',
    kind:'Interpretation', translation:'The head of Osiris and the White Crown, as identified in a parallel copy.',
    story:'A crocodile has taken over an entire boat. Its long tail rests against one end and its snout nearly touches the other. Just behind the front legs a human head seems to rise out of its back. A tall white crown grows beside it on a thin stalk.\n\nWe have several Egyptian copies of this voyage through the second hour of night. An early translator, E. A. Wallis Budge, thought the head belonged to Osiris, a king whose brother killed him and scattered his body. His wife Isis gathered the pieces so he could live again as ruler of the dead.\n\nIn Budge’s drawing the tall crown stands on its own. Another pair of crowns occupies the two ends of the boat. A vessel crowded with the emblems of kingship carries just a fragment of a king.\n\nThe belly and tail are more difficult to read than the crown. Budge called the creature a lizard. The team that surveyed this tomb saw a crocodile.\n\nHow much of an animal would you need to recognise it with certainty? Here a single head and a crown have given us a better chance of identifying the passenger than the whole length of the creature carrying him.',
    source:'Theban Mapping Project · A crocodile rides in the second hour', url:gallery('14752jpg'),
    related:[
      ['Compare the same passenger in an early illustrated translation',book(1,25)],
      ['How the scattered body of Osiris became whole again',ucl('religion/deitiescreation.html')],
    ],
  },
  {
    at:[-1.55,-1.07,-14.6], view:[-.17,eye(-14.57),-14.57], zoom:1.92, secondary:true,
    label:'Corridor G · second hour', title:'Three seats beside the river',
    kind:'Parallel text', translation:'Three seated gods with the wrapped bodies of mummies.',
    story:'In the middle of a long file of people on foot, three gods have been given chairs. Their knees make square corners and the seats are picked out in red and gold. The central figure has a human face. His neighbours have animal heads.\n\nThe pointed ears on one side belong to a jackal. On the other side the artist has squeezed a pair of horns into the narrow space beneath the writing. In the account of the second hour of night, the early translator E. A. Wallis Budge gives the god in the middle a name, Akhabit.\n\nAnother copy of this scene describes the three as wrapped like mummies. Even sitting among so many lively companions, they can scarcely move.\n\nThe story gives their whole company a way to answer the approaching sun god. He speaks first. At the sound of his voice, their throats fill with breath and they can speak back to him.\n\nTheir first breath turns out to be the start of a working day. The passage goes on to tell how the company supplies the sun god’s followers with green plants from the fields and brings water to the spirits. The stillest figures on the wall belong to a busy household.',
    source:'The Amduat · Three seated figures among the standing gods', url:book(1,31),
    related:[
      ['Read what happens to their voices as the sun passes',book(1,36)],
      ['Compare the three heads and the painted seats in the photograph','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_56.jpg'],
    ],
  },
  {
    at:[-1.55,-.15,-16.205], view:[-.08,eye(-16.085),-16.085], zoom:1.69,
    label:'Corridor G · second hour', title:'A rattle as tall as a woman',
    kind:'Symbol', translation:'Sistrum · A ritual rattle associated with Hathor.',
    story:'In an Egyptian temple, a woman could make music for the goddess Hathor by shaking a small rattle called a sistrum. Metal pieces slid along wires and struck one another as she moved her wrist. Hathor was associated with music, dancing and joy.\n\nThe instrument on this boat would take some lifting. Its handle stands on the deck between two women and its top reaches as high as their heads. The golden face with cow’s ears belongs to Hathor herself. Her face often decorated the real instruments.\n\nTo see how a maker kept the moving parts from flying off the frame, examine the surviving wires of the much later instrument in New York. At the ends they turn into little ducks’ heads. The sliding metal disks have gone, but you can still see where they ran.\n\nThis is part of the fleet that travels with the sun through the night. Alongside an instrument enlarged to the size of a person, the artist found space for a passenger so small you might miss it, a beetle beside the woman on the right.\n\nThe words above one woman in a parallel drawing describe the boats themselves sending out their voices. It would be hard to think of a more fitting cargo.',
    source:'Theban Mapping Project · The boat carrying a sistrum', url:gallery('16393jpg'),
    related:[
      ['Inspect the wires and handle of a surviving temple rattle',met('545681')],
      ['See another drawing of the rattle, the women and the beetle',book(1,24)],
    ],
  },
  {
    at:[-1.55,-.8,-17.09], view:[-.2,eye(-17.135),-17.135], zoom:1.86, secondary:true,
    label:'Corridor G · second hour', title:'When the grain failed to arrive',
    kind:'Historical context', translation:'Three gods with ears of grain growing from their hair.',
    story:'The three men with what look like long rabbits’ ears are wearing grain in their hair. To the people who worked in these corridors, grain was also a wage.\n\nA related drawing of this night journey helps you pick out two different sets of grain bearers. Three have a pair of ears of grain each. The next three carry a stalk in the left hand. For a glimpse of what those little plants meant in a worker’s household we can turn to a quite different kind of writing.\n\nEarlier in the same dynasty, during the reign of Ramesses III, the royal tomb workers’ rations ran late. The scribe Amennakht recorded what happened next. The men walked past a guard post shouting “We are hungry!” and sat down behind a temple.\n\nThe protest lasted for days. In the account preserved in Turin the men name the other things they have run short of, including fish and greens. They ask for their words to be written down and sent right up to the king.\n\nFor the gods in this procession the fields of the afterlife supplied food in abundance. The families who made the pictures sometimes had to fight to get their share.',
    source:'The Amduat · How the artists distinguished the grain bearers', url:book(1,31),
    related:[
      ['Read the workers’ words in the Strike Papyrus at Turin','https://collezioni.museoegizio.it/en-GB/material/Cat_1880/'],
      ['Find a record of supplies for a royal tomb crew at item 73',ucl('deirelmedine/ostracaindex.html')],
    ],
  },
  {
    at:[-1.55,-1.535,-15.11], focus:[-1.56,-1.535,-15.11], view:[.11,eye(-15.11),-15.11], zoom:1.45,
    label:'Corridor G · visitors in Roman Egypt', title:'The visitor in red ink', slug:'a-doctor-with-a-torch',
    kind:'Greek inscription', translation:'Παμώνθης · Pamonthes, an Egyptian name meaning “man of Montu,” a god worshipped here at Thebes.',
    story:'Under the feet of the gods, a visitor wrote his name in red ink. You can still see it twice, once on each line. The letters are Greek. The name, Pamonthes, is Egyptian.\n\nPamonthes lived in Roman Egypt, where Greek was widely used in writing. When he walked in, this tomb was already over a thousand years old. Travellers came to see what many believed was the burial place of Memnon, a hero who fought at Troy. Hundreds left messages. Some even reviewed the paintings.\n\nCompare the names at the start of the two lines. The first reads Παμώνθης. The second, Παμώνθου, means “of Pamonthes”. Visitors often gave their own name followed by their father’s. We may be seeing the names of a father and son who were both called Pamonthes.\n\nA century ago the scholar Jules Baillet photographed the wall and spotted a clue to the date. Another visitor, Apollonios, had scratched an account of his visit into the plaster. He came in the fifteenth year of Emperor Antoninus Pius, in the middle of the second century AD. The red ink lies over his cuts. That tells us Pamonthes came later.\n\nApollonios gave his father’s name too. His father was also called Apollonios.',
    source:'Jules Baillet’s record of both visitors · nos. 1500 and 1501', url:'https://archive.org/details/MIFAO42-2/page/n136/mode/1up',
    related:[
      ['Match the red letters to Baillet’s photograph from a century ago','https://archive.org/details/MIFAO42-2/page/n308/mode/1up'],
      ['Zoom into Chabe01’s full photograph of this wall','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_56.jpg'],
      ['Why ancient travellers came to see the tomb of Memnon','https://en.wikipedia.org/wiki/KV9#Later_history'],
    ],
  },
  {
    at:[-1.55,-1.819,-15.875], view:[-.26,eye(-15.875),-15.875], zoom:2.41, secondary:true,
    label:'Corridor G · visitors in Roman Egypt', title:'Three lines from Januarius',
    kind:'Latin inscription', translation:'Vidi et miravi locum · “I saw and marvelled at this place.”',
    story:'Above the women’s heads are faint red marks in three short lines. A century ago you could still read a visitor’s verdict on this tomb. His name was Januarius and he was impressed.\n\nMost ancient visitors who wrote here used Greek. Januarius chose Latin. Two letters after his name, PP, may even tell us his profession. Jules Baillet, who recorded the inscription, understood them as the title of a senior Roman soldier.\n\nThe next line begins VIDI, “I saw”. Then comes ET, “and”. It was the third word, MIRAVI, that made the scholar stop. A writer trained in classical Latin would have written miratus sum to express his wonder. Januarius has made the two verbs sound like a pair.\n\nHis three lines spanned just 25 centimetres. In Baillet’s photograph you can make out the last word on a line by itself, LOCVM. It means “place.” He was describing this very corridor.\n\nBaillet even found a visitor who had used the more formal expression. His name was Palladius. Between them the two men have left us a glimpse of the different kinds of Latin a traveller might have heard in Egypt.',
    source:'Jules Baillet · The Latin inscription of Januarius, no. 1504', url:'https://archive.org/details/MIFAO42-2/page/n136/mode/1up',
    related:[
      ['Find the three short lines above the women’s heads on plate 23a','https://archive.org/details/MIFAO42-2/page/n308/mode/1up'],
      ['Why a visitor writing Latin in Egypt might have worn a uniform',ucl('writing/latin.html')],
      ['Compare the surviving traces in a photograph taken in 2025','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_56.jpg'],
      ['Read Baillet’s comparison with another visitor at the top of page 376','https://archive.org/details/MIFAO42-2/page/n137/mode/1up'],
    ],
  },
  {
    at:[-1.55,-2.23,-16.685], view:[-.24,eye(-16.67),-16.67], zoom:1.93, secondary:true,
    label:'Corridor G · third hour', title:'A falcon among the mourners',
    kind:'Divine emblem', translation:'The falcon of Sokar on a ceremonial pole.',
    story:'A pale bird interrupts the line of people. A painter who wanted it to meet them at eye level had a simple solution. Give it a perch as tall as a man’s chest.\n\nIn the English translation of this procession the bird gets a line almost to itself. It comes after the name of one god and before two others. The translator calls its perch a standard, the kind of pole on which you could carry the emblem of a god in a procession.\n\nIn the third hour of the sun’s underground journey, this bird stands for Sokar, a god associated with the dead. In another copy of the book four women in the same group have names connected with mourning.\n\nTheir grief had a particular rhythm. The inhabitants of this region spoke words of praise when the sun god arrived. As his light moved on, they began to weep.\n\nA few lines further on, the text gives this same company a job with consequences far beyond the tomb. They help make the Nile flow. A farmer watching the river rise in the fields above would have had a great deal to thank these mourners for.',
    source:'The Amduat · Four mourners and the falcon on its stand', url:book(1,53),
    related:[
      ['Read the work entrusted to this procession',book(1,54)],
      ['Follow the change from the second to the third hour in KV9',gallery('19246jpg')],
    ],
  },
  {
    at:[1.55,-.01,-13.53], view:[.27,eye(-13.545),-13.545], zoom:1.65, secondary:true,
    label:'Corridor G · first hour scene', title:'When the sun needs a light',
    kind:'Parallel text', translation:'“Give me light and be my guides” · Re addresses the gods.',
    story:'Who would ever need to carry a light for the sun? In the opening hour of the Egyptian night, the sun god himself asks for help finding his way in the dark.\n\nBeside the seated singers stand women with straight arms and long pale dresses. The accompanying text in another copy names twelve goddesses whose job is to guide him.\n\nIn the illustrated account the women stand with their hands at their sides. You could walk past them without seeing anyone carry a torch. The writing supplies a distinction the pictures alone would hardly let us guess. One company of women opens gates. Another shows the way.\n\nThere is a family connection behind his request. Re tells the gods assembled here that he made them out of his own body. The creator now depends on his children to take him safely through a country they know better than he does.\n\nThe god’s hosts have a request of their own. In their answering speech they ask him to light the darkness for them. Each side of the exchange needs something the other can give.',
    source:'The Amduat · The sun god asks for help', url:book(1,18),
    related:[
      ['Read the individual names of the twelve guides',book(1,11)],
      ['Compare the guides with the seated singers on this wall','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_52.jpg'],
    ],
  },
  {
    at:[1.55,-.07,-15.945], view:[-.33,eye(-15.84),-15.84], focus:[1.55,-.07,-15.885], zoom:1.32,
    label:'Corridor G · first hour scene', title:'Nine voices, three faces',
    kind:'Parallel text', translation:'“The gods who praise Re.”',
    story:'When the sun god entered the land of the dead at dusk, a group of gods gathered to welcome his boat with a song of praise.\n\nThere are enough people in this part of the painting to make it easy to lose your place. Begin with the group of women standing upright with their arms at their sides. Those are the guides. For the welcoming party, move to the figures next to them whose elbows are bent.\n\nThe nine singers are here. Each holds up both hands, the gesture people used when addressing a god. At first they seem to be copies of one another. Then you notice that three have human faces, three have pointed jackal ears, and three have long crocodile jaws.\n\nIn another copy of the story each has a name. The arrangement helped a reader keep track of a whole crowd of individuals, three at a time, as the sun passed through their stretch of the night.\n\nNow compare the baboons in the nearby scene. Count them and you will find another nine, arranged in threes as well. The little squares work almost like the spaces in a seating plan. You can pick out the place of one singer without losing track of the rest of the company.',
    source:'The Amduat · Nine gods who praise the sun', url:book(1,10),
    related:[
      ['Compare the baboons in the neighbouring scene',gallery('16301jpg')],
      ['Explore the animals associated with Egyptian gods',ucl('religion/deitiesplaces.html')],
    ],
  },
  {
    at:[1.55,-.78,-15.33], view:[.12,eye(-15.27),-15.27], zoom:1.24, secondary:true,
    label:'Corridor G · first hour scene', title:'Four heads above the gold',
    kind:'Divine names', translation:'Four figures linked with Re, Atum, Khepri and Osiris.',
    story:'Four dark heads poke out above four golden shapes. The faces look so much alike that the quickest way to tell one figure from another is to read the small signs beside them.\n\nThis is a useful place to begin comparing inscriptions before you know what they say. Take one little cluster of signs at a time and find out how far along the next caption you can get before the pattern changes.\n\nIn another copy of the scene, each name ends with the name of a god. Three belong to different ways of imagining the sun. Re is the sun itself, Atum the creator and Khepri the new sun coming into being.\n\nThe fourth is Osiris, ruler of the dead. In the very first hour of the night the artist has brought the sun and the god it will meet underground into the same little group.\n\nTheir position matters too. The figures belong to a procession going ahead of the sun’s boat. As the night begins, one of the names in front of the traveller already points towards the morning, when the sun will take the form of Khepri again.',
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
    story:'Suppose you had everything you needed inside a tomb. You might still want to leave it. One of the great pleasures Egyptians hoped to enjoy after death was the freedom to go out into the daylight.\n\nOn the ceiling a figure lies inside a golden frame. Beside the body a small bird has opened its wings. This recalls the way Egyptians showed the ba, a part of a person that could move about after death. Artists often gave it the body of a bird and a human head.\n\nCenturies after this tomb was decorated, some families provided the traveller with a perch. They had little wooden ba birds made to attach to a coffin or a standing monument. One in New York still wears its broad collar, a gold band over the forehead and a charm for stability at the neck.\n\nThere was one condition on that freedom. The ba needed to find its way back and rejoin the body. That helps explain why families worked so hard to preserve a mummy, even when they imagined their loved one flying far beyond the tomb.\n\nThat gives a touching purpose to the little figure fastened to the wood. After a day at liberty the bird already had a place to land.',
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
    story:'A wooden boat on the Nile needed a hull to keep the water out. The boat that carried the sun through the land of the dead had a different problem. An enormous serpent called Apophis tried to stop its passage. If he succeeded, morning would never come.\n\nOne of the sun god’s most trusted defenders was another snake. His name was Mehen, the coiled one. Artists drew his body curving around the passengers like a living wall.\n\nFollow the two golden lines beneath this crew. One traces the bottom of the boat. The other rises at the end into a serpent’s head. You can compare it with a painting in the nearby tomb of King Horemheb, where Mehen’s long body shelters the sun god on the same dangerous crossing.\n\nMehen had another life on earth. Egyptians once played a game named for the coiled serpent on a round board. One curious stone object from Thebes has concentric rings cut into the shell of a turtle. Scholars have suggested it was an offering in the shape of one of those boards.\n\nOn a board, a player could follow the whole length of a snake wound into a tight spiral. Here it is the unfurling of those coils that makes a shelter large enough for the crew.',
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
    story:'Even travelling downstream on the Nile could be hard work. A wind from the north blew against boats heading for the sea. On a model buried with an official named Meketre, the sail lies folded on deck and eighteen men have taken to the oars.\n\nThe model itself is only a little over a metre long. Someone made the rowers, fitted them into their places, and even provided linen cloth and twine. Meketre went to his grave equipped for a journey against the wind.\n\nAbove you a company of golden figures moves in step ahead of the sun’s boat. Each bends both arms in almost exactly the same way.\n\nEgyptians imagined several ways of keeping their most important passenger moving. In another account painted in this tomb, the Book of Gates, the gods work from outside the boat. They take hold of a rope and tow the sun.\n\nThe towing crew get a speech of their own. They tell Re that they open hidden places for him and straighten the roads on which he travels. Their next destination is a pool full of people waiting for the sound of his voice.',
    source:'Chabe01 · The company ahead of the solar boat', url:'https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_62.jpg',
    related:[
      ['Hear the towing crew describe its work in another book',book(2,224)],
      ['Count the rowers on an Egyptian official’s model boat',met('544213')],
    ],
  },
  {
    at:[1.55,-1.81,-20.268], view:[-0.18,eye(-20.268),-20.268], zoom:1.6,
    label:'Corridor H · tenth hour', title:'Holding up a word',
    kind:'Hieroglyph', translation:'Nṯr · “God.”',
    story:'If an Egyptian scribe needed to write the word “god,” one way was to draw a little piece of cloth attached to a pole. A sign like that could fit between the lines on a sheet of papyrus.\n\nHere the painter has enlarged the sign until two seated women can reach out and hold it between them. Their feet touch the ground and their knees are bent, although there is no chair beneath either of them.\n\nThere is a small puzzle in the older translation linked here. The translator describes the object as an axe standing on the end of its handle. He and a reader who sees a strip of cloth can still agree on what it says. The shape a sign imitates and the word it writes are two separate questions.\n\nThis scene belongs to the tenth hour of the sun’s journey underground. Another copy of the story says that the goddesses emerge from the very sign they hold. They help gather souls and purify spirits as the sun passes. The artist has given them a way to show you exactly where they came from.\n\nThe account pairs these women with two others who come out of a double serpent. Here on a single wall, a creature and a written word can each give birth to a pair of goddesses.',
    source:'The Amduat · Where the goddesses come from', url:book(1,218),
    related:[
      ['Learn how an Egyptian picture can stand for a whole word',ucl('writing/hieroglyphic.html')],
      ['Compare the goddesses beside the two upright snakes',book(1,216)],
    ],
  },
  {
    at:[1.55,-1.817,-20.835], view:[0.25,eye(-20.835),-20.835], zoom:1.95, secondary:true,
    label:'Corridor H · tenth hour', title:'The women who restored an eye',
    kind:'Parallel text', translation:'The goddesses who make the eye of Horus shine again.',
    story:'The standing goddess with the animal muzzle belongs to a group with a surprisingly delicate task. During the tenth hour of the night eight goddesses must help put an eye back in working order.\n\nIn stories about a struggle for the throne, the god Horus lost or injured an eye fighting his uncle Seth. Here a company of women, four with lionesses’ heads, recite words to make the eye shine again each day.\n\nThe directions describe the patient in an extraordinary position. The eye rests in both hands of a god in the form of a baboon. His own tail stiffens under him to serve as a seat. Facing him, the women have to work through the power of their voices.\n\nAn Egyptian could carry the happy ending of that story. People wore little charms shaped like the restored eye in the hope that some of its power to heal would pass to them.\n\nThe charm’s Egyptian name, wedjat, means the one that is sound. Its outline combines a human eye with the markings of a falcon, the bird associated with Horus. Even the name announces that the treatment has worked.',
    source:'The Amduat · The sun god’s instructions to the goddesses', url:book(1,220),
    related:[
      ['See the human and falcon features of a healed eye at The Met',met('550997')],
      ['Compare the women with the lionesses in the procession',book(1,219)],
    ],
  },
  {
    at:[1.55,-1.559,-19.078], view:[0.15,eye(-19.078),-19.078], zoom:2.3,
    label:'Corridor H · tenth hour', title:'Life between the fangs',
    kind:'Hieroglyph', translation:'ꜥnḫ · “Life” or “to live.”',
    story:'In Egyptian scenes of a king meeting a god, the god sometimes holds a little looped cross up to the king’s nose. That is where the king draws breath. The gift he is receiving is life itself.\n\nThe cross is an ankh. A scribe could draw it to write the word “life” or the verb “to live.” A craftsman could make a solid one small enough to wear. Here the artist has hung one from the mouth of a snake.\n\nA wooden ankh from a burial at Meir measures almost sixteen centimetres across. A person could have held it with a whole hand. The same sign could fit into the gap between two written words or fill a considerable part of a tomb painting.\n\nTwo snakes stand upright under the red sun. The ankh hangs beside the head of the one on the left. It is the tenth hour of the night journey, and the sun that entered the earth at dusk is preparing to return to the living world.\n\nTo see how the painter put the sign to work, imagine removing it for a moment. A snake baring its mouth might seem a threat. With the little loop in its keeping the animal can offer the same gift as a god.',
    source:'The Met · A model of the Egyptian sign for life', url:met('546309'),
    related:[
      ['Explore the two snakes in the tenth hour of night',book(1,216)],
      ['Discover why families buried signs and charms with the dead',ucl('burialcustoms/amuletsindex.html')],
    ],
  },
  {
    at:[1.55,-3.156,-19.789], view:[.75,eye(-19.789),-19.789], zoom:1.23, secondary:true,
    label:'Corridor H · ninth hour', title:'The snakes that swallow fire',
    kind:'Parallel text', translation:'The cobras who light the darkness with fire from their mouths.',
    story:'Trace one of these snakes down from its head. Its body doubles back in a tight fold and comes to rest on a little raised stand. Each snake has a place to itself and a name in the narrow space beside it.\n\nHigh on the stands they rise well clear of the floor. That turns out to be a useful distinction when the text introduces a second company of snakes, the ones moving about on the ground.\n\nIn the ninth hour of the Amduat, the account of the sun’s journey through the night, twelve cobras have the job of lighting the way. The light comes from fire they breathe out through their mouths.\n\nIn the translated account, the fires also drive back the snakes below. There is a surprising reason to worry about those creatures. Even the god of the underworld does not recognise all the forms they take. With the cobras on watch the travellers can at least see what lies ahead of them.\n\nFor anyone following the sun god, timing mattered. As soon as he had passed, the cobras swallowed their flames and the road went dark again.',
    source:'The Amduat · How the cobras light the way in the ninth hour', url:book(1,202),
    related:[
      ['Compare their individual names and the stands beneath them',book(1,200)],
      ['Zoom into the lines of signs between the snakes','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_63.jpg'],
    ],
  },
  {
    at:[1.55,-1.539,-19.479], view:[0.08,eye(-19.479),-19.479], zoom:1.93,
    label:'Corridor H · tenth hour detail', title:'A child in a crown',
    kind:'Gesture', translation:'A finger to the mouth marks childhood.',
    story:'A small figure sits beside two snakes with a finger pressed to her mouth. If you saw that gesture today you might think she was asking for quiet. To someone reading an Egyptian painting, it was a clue to her age. This goddess is a child.\n\nIn another copy of the tenth hour of the sun’s night journey, a pair of young goddesses sits on either side of a red sun. One wears the tall White Crown of southern Egypt. The other wears the Red Crown of the north. Both bring a finger to the mouth.\n\nThe crowns identify the two halves of the kingdom. The gesture lets you recognise the children even when their proportions and their elaborate headgear make them look much older.\n\nOn a much later statuette of the child Horus in New York, the pointing finger has broken away. Can you still recognise a child? The sculptor gave him a plump body and little rolls of flesh at the throat. A lock of hair once hung from the crown. In a small sculpture that has taken a few knocks it helps to have more than one clue.',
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
    story:'The sun above you is nearly as wide as the figures beside it are tall. They walk towards it holding striped objects. Much of the paint on the left has disappeared, but you can still pick out someone approaching from the other side.\n\nAn Egyptian reader knew this circle at a very different scale. Drawn small among other signs, it could write the word for the sun, Re. The same word was the name of the god who crossed the sky by day and travelled beneath the earth at night.\n\nIn this corridor the sun shares the ceiling with a different kind of light. The survey records a crescent and a round moon farther along this very ceiling. Around the corner in the previous corridor you can even find a crescent travelling aboard a boat. A circle on its own could leave you guessing which part of the sky you were seeing.\n\nScholars still have questions about the strange scenes on this ceiling. One detail we can explain is why the sun feels so close here. The builders had to bring the roof down as they approached the next room.\n\nA short distance ahead you can still see the reason for the change of height. The builders had found the floor of somebody else’s tomb.',
    source:'Theban Mapping Project · The sun’s night journey in corridor H', url:gallery('16290jpg'),
    related:[
      ['Learn why the Egyptian word for sun was also a god’s name',ucl('religion/deitiescreation.html')],
      ['Compare the golden disk with a moon carried in a boat',gallery('14750jpg')],
      ['Find the crescent moon on the same ceiling',gallery('16289jpg')],
    ],
  },
  {
    at:[.38,-.99,-28.01], view:[.23,eye(-26.2),-26.2], front:true, zoom:2.14, secondary:true,
    label:'Lintel of chamber I · right of the disk', title:'The animal inside the oval',
    kind:'Hieroglyph', translation:'Ḫpr · “To become” or “to come into being.”',
    story:'Between the large red circle and the columns of writing is a little black beetle in an oval. There is another on the opposite side, so faint that you might pass it by.\n\nIn Egyptian writing this beetle could supply the sounds of the verb “to become.” The same sounds turn up in Khepri, the name of the sun god as he came into being each morning.\n\nImagine reading the name of the morning sun with the sounds supplied by the beetle. Egyptians usually left vowels out of their writing. That means that the three consonants in the little insect could do most of the work of naming Khepri.\n\nWe still have trouble explaining how all the strange figures on this doorway fit together. Reading a single picture is sometimes easier. The two beetles give us a word for the change a buried king hoped to undergo.\n\nThe clearer beetle gives us some help with the damaged one. Begin with the thin outline of the oval and trace its partner on the other side of the scene. A small change in the colour of the plaster is almost all that survives in places.',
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
    story:'When the crew cutting this corridor reached the end of the slope, they broke through into another tomb. They had reached it from below. From where you stand, the hole was high above a doorway. To anyone in the older burial place it would have appeared near the floor.\n\nWe call the older tomb KV12. Its owner is unknown. You can still trace the damage at the foot of the east wall in a room that archaeologists call chamber G.\n\nThe plan of the valley can make two tombs look as though they cross safely at different depths. Here the margin between them ran out altogether. To make room for the new route, the crew had to change the heights of the floor and ceiling through the corridor, the gate and the room beyond.\n\nBack here in the tomb of Ramesses VI, the builders lowered the passage and sealed the breach. The red circle above the doorway and the four figures around it belong to a religious scene. The wide pale patch to their left is the repair.\n\nEgyptologist Erik Hornung wondered whether those four bound figures were there because of the accident. Snakes emerge from the sun to threaten them. Sealing the hole would stop someone climbing through. The pictures may have been meant to keep out dangers that could pass through stone.',
    source:'Theban Mapping Project · The patch above the entrance', url:gallery('16291jpg'),
    related:[
      ['See where the workers came through the wall of tomb KV12','https://thebanmappingproject.com/tombs/unknown-0'],
      ['Trace the two crossing tombs in the survey drawing','https://thebanmappingproject.com/sites/default/files/plans/KV09_0.pdf'],
      ['Read Erik Hornung’s explanation in the entry for gate I','https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi'],
    ],
  },
  {
    at:[-2.07,-3.39,-29.49], view:[-.29,eye(-30.74),-30.74], zoom:2.08, secondary:true,
    label:'Chamber I · south wall', title:'One letter you can read',
    kind:'Sound sign', translation:'A single ripple of water writes the consonant n.',
    story:'Here is a piece of Egyptian writing you can learn in a few seconds. Find a short horizontal zigzag like the ripples on a pond. Now say the first sound in the word “Nile.”\n\nA single ripple could write that sound, n. The scribe could use it even in a word that had nothing to do with water. Scan the next few columns and see how often it turns up.\n\nAn Egyptian child learning to write had a much bigger task. Some signs stood for two consonants together and others for three. A whole picture at the end of a word might add no sound at all. It could tell the reader what sort of thing the writer was talking about.\n\nImagine writing a modern name. Nina would call for two of those little waves. You have just used an Egyptian picture twice without drawing anything to do with the person herself.\n\nOn a coffin found at Sedment you can try it with an ancient name. The ripple is the middle of three sound signs used to write the Egyptian name of Anubis. The little jackal that follows tells you the word names a god.',
    source:'UCL Digital Egypt · Match the ripple to its sound in the first table', url:ucl('writing/phoneticsigns.html'),
    related:[
      ['Try finding the same sign in the original photograph','https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_(EG)_-_2025-12-10_-_79.jpg'],
      ['Read a short Egyptian coffin text one sign at a time',ucl('writing/system1.html')],
    ],
  },
  {
    at:[2.07,-3.097,-30.194], focus:[2.07,-2.832,-30.004], view:[.2,eye(-30.28),-30.28], zoom:1.25,
    label:'Chamber I · north wall', title:'The king in prayer',
    kind:'Royal name', translation:'“Ramesses, divine ruler of Heliopolis” · Part of his birth name and titles.',
    story:'Ramesses VI holds up both empty hands, palms out, in a gesture of prayer. Directly above them two gold ovals record his names. Part of the inscription calls him the divine ruler of a city hundreds of kilometres from here.\n\nEgyptians knew that city as Iunu. The Greeks called it Heliopolis, the city of the sun. It stood near modern Cairo and was a great centre of worship for Re, the sun god. In one account of creation the sun rose for the first time from the waters that existed before the world.\n\nThe part of the king’s name you might recognise most easily makes a similar claim. Ramesses begins with the name of the sun god. You can also spell the god’s name Ra. Taken together, the signs say that Ra brought him into the world.\n\nHere, only a few steps from the king’s burial chamber, the artist has placed a red sun above his head. His name ties him to the city where people told the story of that first sunrise.\n\nFarther up the passage you can find him bringing incense to one god and pouring a drink for another. Here you can see each of the fingers held up to the light. In those two empty hands the painter has made the act of worship visible.',
    source:'Peter Lundström · The birth name and titles of Ramesses VI', url:'https://pharaoh.se/ancient-egypt/pharaoh/ramesses-vi/',
    related:[
      ['Find Heliopolis in the Egyptian story of creation',ucl('religion/deitiescreation.html')],
      ['See what the king faces as he raises his hands',gallery('udvvok00709')],
    ],
  },
  {
    at:[2.07,-2.644,-29.497], view:[.37,eye(-29.97),-29.97], zoom:2.06, secondary:true,
    label:'Chamber I · royal headcloth', title:'Dressed for the job',
    kind:'Royal dress', translation:'Nemes · A headcloth worn by Egyptian kings.',
    story:'The stripes climbing over Ramesses’s forehead turn a corner behind his ear and spread out across his shoulder. This is the nemes, a folded cloth that made an Egyptian king easy to recognise.\n\nTwo centuries earlier another ruler had worn the same headcloth in a row of enormous statues near here. Each kneeling figure had the powerful shoulders of a young man, a royal kilt and a false beard.\n\nThese figures lined the route of a procession at the temple of Deir el-Bahri. Cut from granite and larger than life, even a kneeling king could tower over a passer-by. People approaching along the centre of the temple saw the same headcloth repeated to either side.\n\nRead the inscriptions and the king is a woman, Hatshepsut. Her sculptors even used feminine forms of words. Anyone who could read the statue could tell both who she was and what office she held.\n\nA detail of the jewellery makes the comparison especially revealing. A pendant hanging from a necklace on one of the kneeling figures turns up again on a statue that shows Hatshepsut with a woman’s body.',
    source:'The Met · A kneeling king whose inscriptions identify her as Hatshepsut', url:met('544447'),
    related:[
      ['See how the cloth falls over Ramesses’s shoulders',gallery('udvvok00709')],
      ['Compare the stripes on royal headcloths across the centuries','https://en.wikipedia.org/wiki/Nemes'],
    ],
  },
  {
    at:[2.07,-4.252,-31.082], view:[.4,eye(-31.09),-31.09], zoom:1.44,
    label:'Chamber I · Book of the Dead', title:'Cool water or fire?',
    kind:'Parallel text', translation:'“The four baboons who sit in the prow of the barque of Re.”',
    story:'The red rectangle is a lake seen from above. Two baboons sit on the far bank. The pair nearest you are upside down. Turn the painting around and they sit upright on their own bank. All four guard the water.\n\nIn the Egyptian Book of the Dead, a collection of spells meant to help a person through the next world, spell 126 addresses four baboons like these. The traveller had to know whom to approach and what to say. The guardians could protect someone who knew the words. Someone who failed faced a lake of fire.\n\nA priest called Nesiamun had his own selection of spells written on a roll of papyrus. His surviving copy contains different chapters, including instructions to help him speak and keep his memory. Those would be precious abilities in a world where safety might depend on remembering the right address to a stranger.\n\nRamesses stands nearby with both hands raised. Giving him a picture of the danger, the names of the beings he might meet and words to speak was one way of preparing him for that encounter.\n\nThe roll made for Nesiamun has its titles picked out in red so a reader could find a passage quickly. Here the brilliant red lake tells you exactly where to stop.',
    source:'Theban Mapping Project · Ramesses before the lakes of fire', url:gallery('udvvok00709'),
    related:[
      ['Read about the four guardians in spell 126','https://en.wikipedia.org/wiki/Lake_of_fire#Ancient_Egyptian_religion'],
      ['Open the Book of the Dead made for a man named Nesiamun',met('550820')],
    ],
  },
  {
    at:[2.07,-3.846,-29.637], view:[.6,eye(-30.08),-30.08], zoom:1.96, secondary:true,
    label:'Chamber I · royal clothing', title:'How a fold survives for centuries',
    kind:'Craft', translation:'Fine vertical lines mark the folds of the king’s kilt.',
    story:'The painter drew dozens of fine lines from the king’s belt towards his knees. A change in their direction shows where one section of cloth overlaps another.\n\nImagine trying to show the difference between a heavy slab and a piece of linen using only a shallow cut in rock. Follow one group of lines down to the hem. The small changes in the spaces between them let you see where the fabric opens out over a leg.\n\nMaking cloth that could hold such fine pleats took a great deal of work. An older tomb painting at Beni Hasan, farther down the Nile, shows women twisting linen threads together. Beside them another pair works at a loom laid flat on the ground.\n\nActual cloth survives too. Among the finds from a grave at Tarkhan was a little linen garment, complete with pleats.\n\nThe dress came close to being overlooked. The excavators packed up a bundle of dirty linen. Only in 1977, when conservators went through the bundle, did a V-shaped neck and pleated sleeves come to light.\n\nHow old could those folds be? In 2015 researchers in Oxford tested a sample weighing just over two milligrams. The linen dated to the fourth millennium BC. People in Egypt were wearing pleats nearly two thousand years before the painter drew these lines on the king’s kilt.',
    source:'Theban Mapping Project · The king in his pleated kilt', url:gallery('udvvok00709'),
    related:[
      ['See four women at work on thread and cloth at Beni Hasan',met('548575')],
      ['Inspect the pleats in a dress recovered from a much earlier tomb',ucl('textil/dress.html')],
      ['How a tiny sample of linen gave the Tarkhan dress a date','https://www.antiquity.ac.uk/projgall/stevenson349'],
    ],
  },
  {
    at:[.03,.17,-40.085], view:[.03,eye(-37.78),-37.78], front:true, zoom:1.76, secondary:true,
    label:'Burial chamber · ceiling', title:'A whole day above the coffin',
    kind:'Funerary books', translation:'The Book of the Day and the Book of the Night share the burial chamber ceiling.',
    story:'Stand at the end of the walkway and look up. Above the broken coffin, hundreds of tiny gold figures cross a blue sky. Two enormous women bend over them. Both women are Nut, the goddess of the sky.\n\nThe artists used this great curved surface to bring two illustrated books together. One follows the sun during the hours when people on earth could see it. The other covers the journey they could only imagine.\n\nFrom the lowest part of the burial chamber the roof rises to nearly seven metres. Across the vault two long figures of Nut, goddess of the sky, lie back to back. Follow one body through the daylight hours. Turn to the other and the story can continue through the dark without a break.\n\nThe walls around the burial pit carry another text, the Book of the Earth. Imagine the view from the coffin. To either side are the mysteries of the world underground. Directly overhead the sky is wide open.\n\nThe doors of the tomb could be sealed and the last lamp carried away. Above Ramesses the painters had provided for a full day of sunlight every day.',
    source:'Theban Mapping Project · See the ceiling above the broken granite coffin', url:gallery('15080jpeg'),
    related:[
      ['Begin the daylight journey at the first scenes on the ceiling',gallery('15072jpeg')],
      ['Find the point where the end of day meets the beginning of night',gallery('15148jpg')],
    ],
  },
  {
    at:[6.51,-.35,-39.7], view:[.56,eye(-37.81),-37.81], zoom:3.58,
    label:'Burial chamber · Book of the Earth', title:'The boat riding on two faces',
    kind:'Divine name', translation:'Aker · The earth god who faces both horizons.',
    story:'Look beneath the boat at the very top of this wall. A human head sticks out at each end of the gold bank it rests on. Try following the neck of either one until you find the other.\n\nThe painters have made a single body with a face at each end. This is Aker, the god of the earth. One of his responsibilities was to watch over the places where the sun crossed the horizon.\n\nAn ordinary sentry would have a problem. Face west and you can see the sun go down. Stay that way all night and you will miss it coming up behind you. Aker can keep watch in both directions at once.\n\nThere is another picture of him further up the tomb, with the forequarters of two sphinxes joined back to back. Here the weight of a boat and its passengers rests on the long stretch of land between his two faces. A whole night’s journey fits across his shoulders.',
    source:'Theban Mapping Project · The sun boat over Aker', url:gallery('15078jpeg'),
    related:[
      ['Compare the double sphinx in corridor D',gallery('16325jpg')],
      ['See the artist’s reconstruction of the two joined bodies',gallery('16753jpg')],
    ],
  },
  {
    at:[6.51,-2.176,-40.894], view:[.68,eye(-37.81),-37.81], zoom:3.76,
    label:'Burial chamber · Book of the Earth', title:'The man who hides the hours',
    kind:'Name in the survey', translation:'The One Who Hides the Hours · A personification of the water clock.',
    story:'Look beneath the long line of walkers for two black slopes that nearly meet at a point. A gold figure stands between them, surrounded by stars. He is standing inside a clock.\n\nAcross the Nile at Karnak, a stone vessel made long before this tomb measured the passing hours at night. Water escaped through a small hole near the base. To tell the time you looked down inside the bowl and read the marks the falling water had uncovered.\n\nThere was a complication. Night was divided into twelve hours, and a winter night lasted longer than a summer one. An hour itself changed length. Inside the Karnak clock there were twelve scales to choose from, one for each month.\n\nHere the painters have opened up a vessel for us to see inside. Instead of asking us to read a water level, they let us meet the keeper of the mechanism. His wonderful title in the tomb survey is the One Who Hides the Hours.',
    source:'Theban Mapping Project · A figure inside a water clock', url:gallery('10969jpeg'),
    related:[
      ['Count the tiny figures on a drawing of the vessel',gallery('16571jpg')],
      ['How the water clock from Karnak kept time','https://en.wikipedia.org/wiki/Water_clock#Egypt'],
    ],
  },
  {
    at:[-6.51,-2.79,-41.56], view:[-.67,eye(-37.81),-37.81], zoom:3.16,
    label:'Burial chamber · Book of the Earth', title:'A second sun above the wings',
    kind:'Scene guide', translation:'The return of the sun in the Book of the Earth, beside the destruction of its enemies.',
    story:'A winged beetle is balanced on a red disk so large that it almost fills the space between two rows of pictures. Look just above its head. There is another red ball there, smaller than the beetle itself.\n\nIt would be easy to read the big disk as the sun and move on. But the smaller one gives us a way to see time passing. At the very moment when the sun is still enormous beneath the beetle, a new one is ready to go.\n\nNow follow the row to one side. There are little figures in rounded chambers. In the next row down, one long dark body takes up the space of several chambers laid end to end.\n\nThis is the Book of the Earth, painted around the very place where a king’s body would lie. The artists had a way to show what his family could hope for. Even the setting sun could carry its own successor.',
    source:'Theban Mapping Project · The winged beetle and the two disks', url:gallery('15076jpeg'),
    related:[
      ['See the enormous body stretched out in the row below',gallery('15075jpeg')],
      ['Follow the scarab back to daybreak in corridor D',gallery('16319jpg')],
    ],
  },
  {
    at:[-.016,-3.92,-47.27], view:[0,eye(-37.81),-37.81], zoom:2.57, front:true,
    label:'Beyond the coffin · chamber K', title:'What the king could see from his coffin',
    kind:'Scene guide', translation:'Nun lifts the sun boat. Ramesses VI kneels on either side of the scene at the end of the Book of Gates.',
    story:'Look past the face on the coffin lid. Inside the narrow opening at the far end of the tomb, two red arms reach up towards the underside of a boat.\n\nThe arms belong to Nun, the waters Egyptians imagined before there was dry land. In the closing scene of the Book of Gates, the sun has travelled all night to get here. Now the water itself takes human form and lifts the boat into the sky.\n\nThe small room containing this picture has a peculiar history. It marks how far the quarrymen got along the central line of the tomb. A different plan for the burial chamber would have swallowed up more of that cutting. Instead, a narrow space survived beyond the great hall.\n\nThe painters put the king there twice, kneeling on either side of the rising sun. A visitor walking in loses sight of daylight long before reaching this room. For the man buried at the end of it, the view was of morning.',
    source:'Theban Mapping Project · The rear chamber and its unfinished cutting', url:'https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi',
    related:[
      ['See the star figures greeting the sun in chamber K',gallery('10944jpeg')],
      ['Compare the view over the restored coffin in Fabio Achilli’s photograph','https://commons.wikimedia.org/wiki/File:Smashed_sarcophagus_of_Ramesses_VI_in_2023.jpg'],
    ],
  },
  {
    at:[.03,-4.57,-44.1], focus:[0,-4.63,-44.10], view:[.34,eye(-37.78),-37.78], front:true, zoom:2.21,
    label:'Burial chamber', title:'The missing face',
    kind:'Archaeology', translation:'The inner stone coffin of Ramesses VI, reassembled in 2004.',
    story:'The face at the far end of the shattered lid looks remarkably intact. There is a reason. It is a cast. The original stone face has been in the British Museum in London since 1823.\n\nThe coffin was cut from a block of green conglomerate, a rock full of pieces of older stones cemented together by nature. Nearly three metres long, it fitted inside a much larger box of red granite. The builders had to widen the pit to get the outer box into place.\n\nAncient tomb robbers probably broke the inner coffin into hundreds of pieces. In a restoration unveiled in 2004, conservators brought together about 250 fragments. Steel rods help hold parts of the sides in place. The long gaps in the lid show how much is still missing.\n\nTen specialists from Egypt, Canada and the United States spent two years on the reconstruction. Some of the decoration is hard to see for a reason that has nothing to do with the damage. Oil once poured over the coffin has turned black, obscuring the fine lines cut into its surface.\n\nFrom the rail you can see the decision the restorers made. They let the missing stone show. But they gave the king back the one part of the coffin that would let a visitor standing here recognise a human face.',
    source:'Salah Nasrawi · The restoration team unveils the coffin in 2004', url:'https://www.nbcnews.com/id/wbna4579973',
    related:[
      ['See the broken outer granite box and the pit where it stood',gallery('16284jpg')],
      ['Explore how Egyptian coffins changed over time',ucl('burialcustoms/coffins.html')],
      ['Examine the restored coffin in Fabio Achilli’s close photograph','https://commons.wikimedia.org/wiki/File:Smashed_sarcophagus_of_Ramesses_VI_in_2023.jpg'],
      ['Read about the traces of anointing oil in the burial chamber survey','https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi'],
    ],
  },
]

// Terminal visibility uses the physical openings. On the axis of the boardwalk
// all other occluders are beyond the central cut, including the four pillars.
function visible(point, camera) {
  const {x,y,z} = camera.position
  const [tx,ty,tz] = point.at
  // Only the centre of the landing has a clear view through the opening
  // into K. Its back wall is 9.43 m beyond the end of the walkway.
  if(tz < -47 && (z > -37.26 || abs(x) > 1.35))return false
  if (abs(z-tz)>(tz>30.74 || tz < -47 ? 10 : 8.25) || (point.front && z<tz+.04)) return false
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
    [-hallI,1.34,-1.77],[-28.8,1.34,-1.77],[-doorJ,1.31,-2.19],[-33.83,1.31,-2.19],[-34.32,1.49,-2]]){
    const t=(plane-z)/(tz-z)
    if(t>0 && t<1 && (abs(mix(x,tx,t))>=width || mix(y,ty,t)>h)) return false
  }
  return true
}

const vertexShader = /* glsl */`
  varying vec2 tex;
  varying vec3 wp, irradiance;
  #ifdef TRIM
    varying vec3 trimNormal;
  #endif
  #ifdef MASONRY
    attribute vec4 margins;
    varying vec4 edges;
  #endif
  #ifdef FRAGMENT
    attribute vec4 stoneTint;
    varying vec4 tint;
  #endif
  attribute vec3 baked;
  void main(){
    #ifdef TRIM
      trimNormal=normal;
    #endif
    #ifdef MASONRY
      edges=margins;
    #endif
    #ifdef FRAGMENT
      tint=stoneTint;
    #endif
    wp=position;
    tex=uv;
    irradiance=baked;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }
`
const fragmentShader = /* glsl */`
  uniform sampler2D surface;
  #ifdef MASONRY
    varying vec4 edges;
  #endif
  uniform sampler2D limestone;
  #ifdef REGISTERED
    uniform sampler2D neighbour;
  #endif
  #ifdef FRAGMENT
    // This stone is always resident and has no photographic tile grid.
    // Pass its own albedo into the same lighting model as the painted walls.
    #define PAINTED_SURFACE
    vec3 photograph, captureBalance;
    vec2 reliefSlope;
    const bool hasParallax=false, hasFinish=false;
    uniform sampler2D parallax;
    varying vec4 tint;
    // Four crops of unlettered stone, with their own mip aprons.
    float grainAt(vec2 tile,vec2 p){
      vec2 uv=.5*tile+.0078125+.484375*fract(p);
      return textureGrad(limestone,uv,.484375*dFdx(p),.484375*dFdy(p)).r-.502;
    }
  #endif
  uniform float varnish, oilLamp;
  varying vec2 tex;
  varying vec3 wp, irradiance;
  #ifdef TRIM
    varying vec3 trimNormal;
  #endif
  void main(){
    #if defined(FRAGMENT) || defined(LUMINAIRE)
      vec3 c=vec3(0.);
      #ifdef FRAGMENT
        captureBalance=vec3(1.);
        reliefSlope=vec2(0.);
      #endif
    #else
      vec3 c=texture2D(surface,tex).rgb;
    #endif
    #ifdef TRIM
      vec3 n=normalize(trimNormal);
    #else
      vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
    #endif
    #ifdef REGISTERED
      // The wider shot extends beyond the joint. Ease into the sharper
      // photograph only inside the measured overlap of the two cameras.
      vec3 h=vec3(tex.x,1.-tex.y,1.);
      vec2 adjacent=vec2(dot(h,vec3(.491319,-.081404,.858830)),
                         dot(h,vec3(-.026574,.765655,.198772)))/dot(h,vec3(.037086,-.052541,1.));
      vec3 wide=texture2D(neighbour,vec2(adjacent.x,1.-adjacent.y)).rgb;
      c=mix(wide,c,smoothstep(.003,.109,tex.x));
      #ifdef PAINTED_SURFACE
        photograph=c;
      #endif
    #endif
    #ifdef MASONRY
      // Distances to the cut edges are in metres. Weathering is fixed in
      // room coordinates so the two sides meet on exactly the same grain.
      vec2 plane=abs(n.y)>.7?wp.xz:abs(n.x)>.7?wp.zy:wp.xy;
      vec2 stoneUV=plane*.419;
      vec3 broad=texture2D(limestone,stoneUV).rgb;
      vec3 fine=texture2D(limestone,mat2(.76,.51,-.51,.76)*plane).rgb;
      vec3 lime=(broad*.68+fine*.32)*vec3(1.12,1.10,1.04);
      // Work in metres, including where a short photograph only covers
      // part of a pier. Registered edges have no mask at all.
      float mm=min(min(edges.x,edges.y),min(edges.z,edges.w));
      float wear=.5+.24*sin(plane.x*9.3+plane.y*5.4)+.18*cos(plane.y*13.-plane.x*5.8);
      float coverage=smoothstep(.001,.092+.070*wear+.038*(broad.r-.5),mm);
      #ifdef BEDROCK
        // This strip of tool marks is narrow. Keep its fine relief but
        // let the larger limestone field carry the colour across folds.
        vec3 mean=textureLod(surface,tex,4.).rgb;
        vec2 fold=abs(fract(tex)-.5);
        float grainStrength=.81-.49*smoothstep(.37,.50,max(fold.x,fold.y));
        c=max(mix(lime*.68,mean,.34)+grainStrength*(c-mean),.02);
      #endif
      c=mix(lime,c,coverage);
      #ifdef PAINTED_SURFACE
        photograph=c;
        captureBalance=mix(vec3(1.),captureBalance,coverage);
        reliefSlope*=coverage;
      #endif
    #endif
    #ifdef FRAGMENT
      // Align the bedding across the cut floor, its lip and the pit.
      // Blend projections on the bevels. The second scale breaks up the
      // repetition of the stone and is fixed to the same world position.
      vec3 weights=n*n;
      weights*=weights;
      weights/=dot(weights,vec3(1.));
      float cut=step(2.5,tint.a)*(1.-step(3.5,tint.a));
      vec2 tile=vec2(step(1.5,tint.a),0.);
      vec3 local=wp*mix(vec3(.77,.47,.76),vec3(.49,.89,.55),cut);
      local+=.074*sin(local.zxy*3.7+local.yzx*1.4);
      vec2 top=mix(tile,vec2(0.,1.),cut),side=mix(tile,vec2(1.),cut);
      float broad=weights.x*grainAt(side,local.zy)
                 +weights.y*grainAt(top,local.xz)
                 +weights.z*grainAt(side,local.xy);
      vec3 fine=wp*vec3(1.48,1.29,1.45);
      mat2 twist=mat2(.91,.41,-.41,.91);
      vec2 grain=vec2(0.,cut);
      float chips=weights.x*grainAt(grain,twist*fine.zy)
                 +weights.y*grainAt(grain,twist*fine.xz)
                 +weights.z*grainAt(grain,twist*fine.xy);
      float amplitude=tint.a<.5?.22:1.;
      c=tint.rgb*max(.22,1.+amplitude*(broad*(1.82-.69*cut)+chips*(1.04+.32*cut)));
      if(tint.a>3.5){
        float timber=wp.y+.013*sin(wp.z*6.+wp.x*3.)+.002*chips;
        c=tint.rgb*(1.+chips*.51+.064*sin(timber*430.)+.038*cos(timber*182.));
      }
      #ifdef PAINTED_SURFACE
        photograph=c;
      #endif
    #endif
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
    #ifdef WOOD
      // A transparent finish over wood. Estimate a shallow surface relief
      // from the underlying grain, attenuating it as the footprint grows.
      float grain=dot(c,vec3(.41,.49,.10));
      c=mix(c,vec3(1.46,.79,.42)*grain,.69*varnish);
      vec3 dp=dFdx(wp),dq=dFdy(wp);
      vec3 slope=dFdx(grain)*dp/max(1e-8,dot(dp,dp))+dFdy(grain)*dq/max(1e-8,dot(dq,dq));
      vec3 detail=normalize(n-.003*slope);
      vec3 r=reflect(-v,detail);
      float f=.036+.28*grazing;
      // The broad strip reflected from the gilded upper walls is sharpest
      // at a dressed edge. Worn floorboards scatter the reflection more.
      float broad=smoothstep(-.45,.82,r.y);
      float rough=clamp(.7-.33*varnish+.18*grain,.34,.77);
      float edgeBand=r.y-.46;
      float highlight=exp2(-edgeBand*edgeBand/(rough*rough*.2));
      float gloss=(.35+.65*varnish)*(.53+.47*abs(r.x));
      c+=vec3(1.,.81,.56)*f*(.18+.52*broad+1.26*highlight)*gloss;
      c*=.78+.22*smoothstep(-.14,.65,n.y);
    #endif
    #ifdef LUMINAIRE
      // Bare metal, fixing plates and opal tubes share one batch. Lighting
      // on the cover falls off towards its rim, preserving its curved profile.
      float reflectance=.24+.89*max(0.,n.y);
      vec3 housing=irradiance*reflectance+vec3(.13,.098,.061)*grazing;
      vec3 diffuser=irradiance*(.84+.16*abs(dot(n,v)));
      c=mix(housing,diffuser,smoothstep(.17,.29,irradiance.r));
      if(wp.z < -37.)c+=smoothstep(.35,.92,irradiance.r)*vec3(2.,1.77,1.25);
    #endif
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
  if(z < -34.32 && type!=='rim' && type!=='wood'){
    const rim=max(a-4,0)
    power=.76+.24*gaussian((y+4.3)/1.55)+.14*rim
    if(y> -1.28)power=.81+.13*gaussian((z+40)/1.48)
    if(type==='floor')power=.39
  }
  const p=power*fade*.79
  if(type==='ceiling')return [p*1.01,p*.91,p*.85]
  return [p*1.08,p*.817,p*.595]
}

// Build indexed grids in world coordinates. Static illumination, falloff and
// contact shadows sit on vertices so a phone can render each plate in one draw.
async function model(scene,preview,oilLamp,renderer,progress) {
  const atlas=plates(scene,renderer)
  // The exterior gate preview needs neither the granite nor its upload.
  // Until it arrives use neutral grey so missing grain cannot black out J.
  const fallback=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1)
  fallback.needsUpdate=true
  const stone={value:fallback}
  function loadStone(signal){
    return photograph(new URL('./chamber-stone.webp',import.meta.url),signal,false).then(map=>{
      if(signal.aborted){map.dispose();return}
      map.anisotropy=4
      stone.value=map
      fallback.dispose()
      scene.userData.refresh=true
    }).catch(()=>{if(!signal.aborted)console.warn('Using the chamber stone fallback')})
  }
  const limestone={value:new T.TextureLoader().load(import.meta.env.BASE_URL+'kv62/limestone.webp',map=>{
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.MirroredRepeatWrapping
    map.anisotropy=4
    scene.userData.refresh=true
  })}
  const neighbour={value:null}
  const pause=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  const batches = new Map()
  let seed=107
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647
  function grid(name,type,L,R,top,bottom,options={}){
    const {uv=[0,0,1,1],base=1,steps=14,rotate=false,heights}=options
    const [x0,z0]=L,[x1,z1]=R
    const [t0,t1]=Array.isArray(top)?top:[top,top]
    const [b0,b1]=Array.isArray(bottom)?bottom:[bottom,bottom]
    const length=Math.hypot(x1-x0,z1-z0)
    const nx=max(1,ceil(length*steps))
    const ny=max(1,ceil(max(abs(t0-b0),abs(t1-b1))*steps))
    const group=type==='rim'?'rim':name
    const b=batches.get(group) || {pos:[],uv:[],rgb:[],ix:[],margins:[]}
    const cuts=options.cuts??(type==='pillar'&&bottom===.23?'f':'')
    const bare=name==='rock'&&type!=='floor'&&type!=='sky'
    if(cuts||bare)b.masonry=true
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
        if(name==='upper-b-sun'||name==='upper-guide'){
          const [U,V]=entranceUV(name,1-u,v)
          b.uv.push(U,1-V)
        }else if(name==='rock'&&type==='floor'){
          // One continuous field for the entire descent and both benches.
          // Turn the grain off-axis and vary its phase gently in metres.
          // Bake into the UVs so page requests see the identical mapping.
          const along=.92*x+.39*z+.15*Math.sin(1.33*z+.71*x)+.083*Math.sin(1.9*x-1.65*z)
          const across=.92*z-.39*x+.143*Math.sin(1.4*x-.68*z)+.096*Math.sin(1.9*x+1.47*z)
          b.uv.push(.42+along*.41,.19+across*1.62)
        }else if(name==='rock'){
          // Continue the unfigured stone through panel and ramp boundaries.
          b.uv.push((heights||x0!==x1?x:z)*.41,(heights?z:y)*1.59)
        }else{
          const t=options.clipTop
          let down=t==null?v:(t-y)/(t-mix(b0,b1,u))
          // 174 looks down D at a steep angle. Pin its slanted upper
          // rule to the one on 171. The final text column leans to
          // the right, so follow its outer edge at each height.
          let across=mix(uv[0],uv[2],rotate?v:u)
          if(name==='upper-d-west'&&uv[0]<.38){
            const rule=mix(.478,.53,u)
            const row=v<.659?v*rule/.659:mix(rule,mix(.751,.763,u),(v-.659)/.341)
            across=(1-u)*(.318+.033*row)
            down=row
          }else if(name==='upper-d-west'){
            // Keep the leading column, clear of the adjacent crop.
            across+=u*.007*max(0,1-v/.66)
          }
          b.uv.push(across,1-mix(uv[1],uv[3],rotate?u:down))
        }
        const height=abs(mix(t0-b0,t1-b1,u))
        // Two disjoint studies in D meet at a narrow plaster edge.
        const run=name==='upper-d-west'?length*2.2:length
        b.margins.push(bare?0:cuts.includes('a')?u*run:1,cuts.includes('b')?(1-u)*run:1,
          cuts.includes('t')?v*height:1,cuts.includes('f')?(1-v)*height:1)
        const c=light(x,y,z,type)
        const f=base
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
  // A router rounds the corners of each timber section. Keep the tangents
  // at the ends of every arc so varnish highlights roll over the arris.
  function section(width,height,radius,cuts=2) {
    const p=[]
    for(let i=0;i<4;i++){
      const cx=(i===1||i===2?-1:1)*(width*.5-radius)
      const cy=(i>1?-1:1)*(height*.5-radius)
      for(let j=0;j<=cuts;j++){
        const a=Math.PI*.5*(i+j/cuts), nx=cos(a),ny=Math.sin(a)
        p.push([cx+nx*radius,cy+ny*radius,nx,ny])
      }
    }
    return p
  }

  // Sweep in the direction of the grain. Faces at a change of pitch meet
  // on a vertical plane. The smooth normal follows the slope of the rail.
  function sweep(key,profile,A,B,options={}){
    const {axis='z',strength=1,phase=rnd(),row=rnd()*.3,steps,stops,ends=false,colour}=options
    const b=batches.get(key) || {pos:[],uv:[],rgb:[],ix:[],normals:[]}
    batches.set(key,b)
    const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2]
    const length=Math.hypot(dx,dy,dz), segments=steps??max(1,ceil(length*1.65))
    const rings=stops||Array.from({length:segments+1},(_,i)=>[i/segments,1])
    const start=b.pos.length/3, size=profile.length
    for(let j=0;j<rings.length;j++){
      const [t,weight]=rings[j]
      const a=A[0]+dx*t, h=A[1]+dy*t, z=A[2]+dz*t
      for(let i=0;i<size;i++){
        const [u,w,nx,ny,tint=1]=profile[i]
        const px=axis==='x'?a:a+u,py=axis==='y'?h:h+w,pz=axis==='z'?z:z+(axis==='y'?w:u)
        b.pos.push(px,py,pz)
        if(axis==='x')b.normals.push(-dy*ny/dx,ny,nx)
        else if(axis==='y')b.normals.push(nx,0,ny)
        else b.normals.push(nx,ny,-dy*ny/dz)
        const long=phase+t*length*(key==='planks'?.255:.47)
        // Use both axes on the bevels so the grain wraps the edge.
        if(key==='planks')b.uv.push(row+u*.482,long)
        else b.uv.push(long,row+.33+(u+w)*3.78)
        if(key==='rim'){
          const f=weight*strength*tint
          b.rgb.push(f*colour[0],f*colour[1],f*colour[2])
        }else{
          const li=light(px,py,pz,'wood')
          const face=axis==='y'?.78+.14*abs(nx):.82+.37*ny+.08*abs(nx)
          const f=weight*strength*tint*face
          b.rgb.push(li[0]*f,li[1]*f,li[2]*f)
        }
        if(j && i>0){
          const k=start+j*size+i
          b.ix.push(k-size-1,k-1,k,k,k-size,k-size-1)
        }
      }
      if(j){
        const k=start+j*size
        b.ix.push(k-size,k,k+size-1,k+size-1,k-1,k-size)
      }
    }
    if(ends)for(const k of [start,start+(rings.length-1)*size]){
      for(let i=1;i<size-1;i++)b.ix.push(k,k+i,k+i+1)
    }
  }
  const topRail=section(.089,.069,.015,3)
  // Small routed reveal beneath the cap of the handrail.
  topRail.splice(12,0,[.032,-.026,1,0,.64],[.041,-.023,.6,-.8,.56])
  topRail.splice(8,0,[-.041,-.023,-.6,-.8,.56],[-.032,-.026,-1,0,.64])
  const lowerRail=section(.077,.065,.006,1)
  const post=section(.05,.05,.006,1)
  const slot=section(.033,.15,.004,1)
  const plate=section(.059,.028,.004,1)
  const bronze=[.14,.084,.041], darkMetal=[.047,.035,.026]
  // Domed fasteners are small enough to share the brushed-metal shader.
  // A dark annulus around the head seats it in the timber.
  function fixing(x,y,z,axis,sign=1,r=.0075){
    const b=batches.get('rim'),k=b.pos.length/3,count=8
    for(let j=0;j<2;j++){
      for(let i=0;i<count;i++){
        const a=2*Math.PI*i/count
        const radius=r*(j?.76:1),u=cos(a),v=Math.sin(a)
        const ex=axis==='x'?sign*j*.0017:u*radius
        const ey=axis==='y'?j*.0017:v*radius
        const ez=axis==='x'?u*radius:axis==='y'?v*radius:sign*j*.0017
        b.pos.push(x+ex,y+ey,z+ez)
        const g=j?.15:.012
        b.rgb.push(g,g*.69,g*.38)
        b.uv.push(.5,.5)
        if(axis==='x')b.normals.push(sign,v*.39,u*.39)
        if(axis==='y')b.normals.push(u*.39,1,v*.39)
        if(axis==='z')b.normals.push(u*.39,v*.39,sign)
      }
    }
    for(let i=0;i<count;i++){
      const a=k+i,c=k+(i+1)%count
      b.ix.push(a,c,a+count,a+count,c,c+count)
    }
    for(let i=1;i<count-1;i++)b.ix.push(k+count,k+count+i,k+count+i+1)
  }
  const lampBed=section(.084,.037,.004,1)
  const lampLip=section(.009,.014,.002,1)
  // Recessed opal cover, rounded from dim shoulders into the luminous core.
  const lens=[
    [.026,0,1,0,.18],[.023,.006,.72,.69,.52],[.018,.008,.18,.98,.91],
    [0,.009,0,1,1],[-.018,.008,-.18,.98,.91],[-.023,.006,-.72,.69,.52],
    [-.026,0,-1,0,.18]
  ]
  function luminaire(A,B,axis='z'){
    const at=([x,y,z],side,up)=>axis==='z'?[x+side,y+up,z]:[x,y+up,z+side]
    const strip=(profile,offset,height,colour)=>{
      sweep('rim',profile,at(A,offset,height),at(B,offset,height),{axis,colour,ends:true,steps:1})
    }
    strip(lampBed,0,-.019,darkMetal)
    for(const side of [-1,1])strip(lampLip,.035*side,.005,[.19,.134,.093])
    strip(lens,0,.001,[1.18,.83,.48])
    // Retaining clips keep the opal insert below a shallow metal bridge.
    const cap=section(.072,.014,.002,1)
    for(const end of [A,B]){
      const dir=end===A?1:-1
      const a=at(end,0,.005),b=at(end,0,.005)
      if(axis==='x')b[0]+=.014*dir
      else b[2]-=.014*dir
      sweep('rim',cap,a,b,{axis,ends:true,steps:1,colour:bronze})
    }
  }
  function upright(x,y,z){
    const foot=y+.12
    sweep('cedar',post,[x,foot,z],[x,y+1.013,z],
      {axis:'y',stops:[[0,.42],[.15,.99],[.93,1],[1,.46]],strength:1+.18*rnd()})
    sweep('rim',plate,[x,foot+.007,z+.028],[x,foot+.007,z-.028],{steps:1,ends:true,colour:bronze})
    if(abs(x)>.95) fixing(x-Math.sign(x)*.0446,y+1.032,z,'x',-Math.sign(x))
    else fixing(x,y+1.032,z+.0446,'z')
  }

  // Well chamber E and the winged disk of gate F.
  wall('gates',-2.08,5.7,1.19,3.87,1.07,'wall',{cuts:'f'})
  wall('caverns',2.08,1.19,5.7,3.87,1.07,'wall',{cuts:'f'})
  for(const s of [-1,1]){
    wall('rock',2.08*s,5.7,1.19,1.07,0)
    front(s<0?'jamb-l':'jamb-r',1.19,s<0?-2.08:1.34,s<0?-1.34:2.08,3.87,0)
    front('rock',0,s<0?-1.34:4.2,s<0?-4.2:1.34,H)
    wall('rock',1.34*s,1.19,0,3.49,-.15)
  }
  front('crown',1.19,-1.34,1.34,3.87,3.49)
  front('rock',0,1.34,-1.34,H,3.49)
  lid('f-soffit',-1.34,1.34,1.19,0,3.49)
  lid('night',-2.08,2.08,5.7,1.19,3.87)
  lid('nut',-span,span,0,-F,H)
  for(const s of [-1,1]){
    if(s<0){
      lid('stars',-4.2,-span,0,-5.97,H,H,'ceiling',{cuts:'f'})
      lid('rock',-4.2,-span,-5.97,-F,H)
    }
    else lid('rock',span,4.2,0,-F,H)
    lid('rock',s*span,s*4.2,0,-F,0,0,'floor')
    front('rock',-F,s<0?-4.2:2.59,s<0?-2.59:4.2,H)
  }
  wall('guardians',-4.2,0,-F,H,0)
  wall('rock',4.2,-F,-5.44,H,0)
  wall('columns',4.2,-5.44,-1.76,H,0,'wall',{cuts:'ab'})
  wall('rock',4.2,-1.76,0,H,0)
  if(preview)await pause()
  // The four piers stand on rock benches along the ramp.
  for (const s of [-1,1]) for (const row of [0,1]){
    const z=row?-4.99:-2.22
    const x=s*2.1
    const a=z+.54,b=z-.54
    front((row?['praise','litany']:['king','incense'])[s<0?0:1],a,x-.54,x+.54,H,.23,'pillar')
    front((row?['after','rock']:['rear','horus'])[s<0?0:1],b,x+.54,x-.54,H,.23,'pillar')
    wall('rock',2.64*s,a,b,H,.23,'pillar')
    if(row){
      wall(s<0?'rock':'thoth',s*span,s<0?a:b,s<0?b:a,H,.23,'pillar')
    } else {
      // The disk and plumes change order across the aisle. Each band
      // belongs to the same face as the shrine or moon god below it.
      wall(s<0?'frieze-l':'frieze',s*span,s<0?a:b,s<0?b:a,H,2.61,'pillar')
      wall(s<0?'blue':'ptah',s*span,s<0?a:b,s<0?b:a,2.61,.23,'pillar')
    }
    // Timber skirting with a recessed, metal-lined uplighter at each end.
    for(const side of [-1,1]){
      const Z=z+side*.72
      const X=x+side*.559
      sweep('cedar',slot,[X,.075,z+.7365],[X,.075,z-.7365],{ends:true})
      sweep('cedar',slot,[x-.5428,.075,Z],[x+.5428,.075,Z],{axis:'x',ends:true})
      luminaire([x-.505,.118,Z-side*.093],[x+.505,.118,Z-side*.093],'x')
      for(const t of [-1,1]){
        fixing(x+.486*t,.107,Z+.0167*side,'z',side)
        fixing(X+.0167*side,.106,z+.657*t,'x',side)
      }
      front('rock',z+side*.54,x-.54,x+.54,.23,0,'pillar')
      wall('rock',x+side*.54,a,b,.23,0,'pillar')
    }
  }
  front('osiris',-F,-span,span,H,.77,'end')
  front('offer',-F,-2.59,-span,H,0,'end')
  front('libate',-F,span,2.59,H,0,'end',{uv:[.115,0,1,1]})
  for(const s of [-1,1]){
    // The serpent photographs begin low down the descent. The exposed
    // rock and paint share edges instead of overlapping coplanar faces.
    const stop=-4.73
    wall('rock',s*span,0,stop,0,[0,floor(stop)],'ramp')
    // The north wall is one rectification through the change in ceiling
    // height. Both sides of -F sample the very same vertical column.
    if(s<0)wall('rock',s*span,stop,-F,0,[-.25,-.11],'ramp')
    wall(s<0?'cobra':'snake-b',s*span,stop,-F,s<0?[-.25,-.11]:0,[floor(stop),floor(-F)],'ramp',{cuts:s<0?'at':'a'})
    wall(s<0?'passage':'upper-passengers',s*span,-F,-9.83,.77,-3.26,'ramp')
    front('rock',-9.83,s*span,s*1.34,.51,-3.3)
    front('rock',-G,s*span,s*1.34,.5,-3.3)
    wall('rock',1.34*s,-9.83,-G,.45,-3.3)
    wall(s<0?'boats':'rites',s*span,-G,-17.7,.5,-3.48)
  }
  front('rock',-9.83,-1.34,1.34,.51,.45)
  front('rock',-G,-1.34,1.34,.5,.45)
  lid('vulture',-span,span,-F,-7.99,.77,.51,'ceiling',{uv:[1,1,0,.82]})
  lid('vulture',-span,span,-7.99,-9.83,.51,.51,'ceiling',{uv:[1,.82,0,0]})
  lid('rock',-1.34,1.34,-9.83,-G,.45)
  lid('g-sky',span,-span,-17.7,-G,.5,.5,'ceiling',{uv:[.061,0,.93,1]})
  if(preview)await pause()
  // The sloping ceiling of B levels out in C and D. The short ramps at the
  // ends of the corridors descend independently of the ceiling.
  const bTop=z=>mix(4.47,5.51,(z-30.74)/14.94)
  function gate(a,b,w,opening,wa,wb,ha,hb,left='rock',right='rock',lintel='rock',soffit='rock') {
    const f=floor(a), y=f+opening
    for(const s of [-1,1]){
      if(wa)front(s<0?left:right,a,s<0?-wa:w,s<0?-w:wa,ha,f,'portal')
      front('rock',b,s<0?-w:wb,s<0?-wb:w,hb,f,'portal')
      wall('rock',w*s,a,b,y,f,'reveal')
    }
    if(wa)front(lintel,a,-w,w,ha,y,'portal')
    front('rock',b,w,-w,hb,y,'portal')
    lid(soffit,-w,w,a,b,y,y,'portal')
  }
  gate(46.42,45.68,1.38,3.60,0,1.585,0,5.51)
  gate(30.74,29.98,1.405,3.49,1.585,1.59,4.47,4.28)
  gate(17.61,16.85,1.36,3.48,1.59,1.59,4.28,4.06,'upper-d-jamb','upper-post','upper-d-lintel','frontal')
  gate(6.48,5.7,1.37,3.52,1.59,2.08,4.06,3.87,'rock','upper-e-jamb','upper-lintel','upper-wing')
  // Backs of the upper gate and the daylight at the head of the ramp.
  for(const s of [-1,1])wall('rock',s*1.38,46.42,49,6,1.67,'wall')
  lid('rock',-1.38,1.38,46.42,49,1.67,2,'floor')
  lid('rock',-1.38,1.38,46.42,49,5.27,6,'sky')
  front('rock',49,1.38,-1.38,6,1.67,'sky')

  lid('upper-b-sky',-1.585,1.585,45.68,30.74,5.51,4.47)
  // The edge stripes on 133 run along the sides of the corridor.
  // Rotate the transverse shot. It documents a fragment of the vault.
  lid('rock',-1.59,1.59,29.98,26.98,4.28)
  lid('upper-c-sky',-1.59,1.59,26.98,20.98,4.28,4.28,'ceiling',
    {rotate:true,uv:[0,1,1,0],cuts:'tf'})
  lid('rock',-1.59,1.59,20.98,17.61,4.28)
  lid('upper-d-sky',-1.59,1.59,16.85,6.48,4.06)

  if(preview)await pause()
  // Each corridor has its own ceiling datum at both ends, including
  // the steps between passages. The railing hides the foot of the wall
  // in most sources. Continue one stone surface below the surviving paint.
  function panel(s,a,b,name,uv,cuts='abf'){
    const x=s*(a>30.74?1.585:1.59)
    const top=a>30.74?[bTop(a),bTop(b)]:Array(2).fill(a>17.61?4.28:4.06)
    const bottom=top.map(v=>v-2.89)
    wall('upper-'+name,x,a,b,top,bottom,'wall',{uv,cuts})
    wall('rock',x,a,b,bottom,[floor(a)-.1,floor(b)-.1])
  }
  panel(-1,45.68,44.62,'cartouche',[.24,0,.7,1])
  panel(-1,44.62,41.88,'re')
  // Three windows onto one rectified wall. Keep their interior edges
  // intact. The middle asset retains its original streaming key.
  panel(-1,41.88,37.42,'b-wall',undefined,'af')
  panel(-1,37.42,34.21,'sleepers',undefined,'f')
  panel(-1,34.21,30.74,'b-damage',undefined,'bf')
  panel(1,45.68,43.18,'guide',undefined,'af')
  // A continuous register. Both sides share the same source column
  // at z=39.01, including its vertical perspective under entranceUV.
  panel(1,43.18,39.01,'b-sun',undefined,'f')
  panel(1,39.01,30.74,'b-script',undefined,'bf')
  // The recesses have separate reveals. Only use letters where there
  // is a photographed fragment to support them.
  function niche(s,a,b,lo,hi,depth,back) {
    const x=s*1.59, inner=x+s*depth
    wall('rock',x,a,b,hi<2?4.06:4.28,hi)
    // Photograph 254 shares the right jamb of the high recess with 114.
    if(back==='upper-c-names'){
      // The smaller opening beside the text is visible in both 84 and
      // 209. Its width and height are estimates relative to the recess.
      const outside=27.76, inside=26.97, cap=2.32, sill=1.9, rear=x-.36
      wall('rock',x,a,outside,lo,floor(a)-.01)
      wall('rock',x,inside,26.91,lo,floor(a)-.01)
      wall('rock',x,outside,inside,lo,cap)
      wall('rock',x,outside,inside,sill,floor(a)-.01)
      wall('rock',rear,outside,inside,cap,sill,'niche')
      for(const z of [outside,inside])front('rock',z,x,rear,cap,sill,'niche')
      for(const y of [sill,cap])lid('rock',x,rear,outside,inside,y,y,'niche')
      wall('upper-inset',x,26.91,b,lo,1.39,'wall',{cuts:'abf'})
      wall('rock',x,26.91,b,1.39,floor(b)-.01)
    }else wall('rock',x,a,b,lo,[floor(a)-.01,floor(b)-.01])
    if(hi>2){
      // Only the central part is visible between the reveals in 84.
      wall('rock',inner,a,a-.55,hi,lo,'niche')
      wall(back,inner,a-.55,b+.55,hi,lo,'niche',{cuts:'ab'})
      wall('rock',inner,b+.55,b,hi,lo,'niche')
    }else wall(back,inner,a,b,hi,lo,'niche')
    for(const z of [a,b])front('rock',z,x,inner,hi,lo,'niche')
    for(const y of [lo,hi])lid('rock',x,inner,a,b,y,y,'niche')
  }
  for(const s of [-1,1]){
    niche(s,27.83,25.24,2.66,3.77,.56,s<0?'upper-c-names':'upper-c-alcove')
    niche(s,7.48,6.78,.51,1.71,.61,s<0?'upper-d-recess':'rock')
    wall('rock',s*1.59,6.78,6.48,4.06,.15)
  }
  panel(-1,29.98,27.83,'serpent',[0,0,.375,1])
  panel(1,29.98,27.83,'c-band')
  panel(-1,25.24,24.15,'serpent',[.375,0,1,1])
  panel(-1,24.15,20.36,'court')
  // The court and the text facing it each span two registered photographs.
  // The frontal photograph stops at the gold rule beneath Osiris. Retain
  // only the recorded broad tones below it where fine strokes are lost.
  panel(-1,20.36,19.21,'c-east',undefined,'af')
  panel(-1,19.21,17.61,'osiris',undefined,'bf')
  panel(1,25.24,19.45,'c-west',undefined,'af')
  panel(1,19.45,17.61,'rod',undefined,'bf')
  panel(-1,16.85,12.73,'praise',undefined,'af')
  panel(-1,12.73,8.48,'d-east',undefined,'bf')
  panel(-1,8.48,7.48,'name',[.25,0,.76,1])
  // The silhouettes and the two red disks share a registered boundary.
  // Nearer the recess the photographs have no usable common edge.
  panel(1,16.85,12.29,'captives',undefined,'af')
  panel(1,12.29,9.08,'d-west',[.3775,0,1,1],'bf')
  // The low camera in 174 sees a further band beneath the hands.
  // Stay above that band. Its upper rule meets the sleepers at 66%.
  panel(1,9.08,7.48,'d-west',[0,0,.34,1],'af')
  if(preview)await pause()
  // Gate H and the pitched second descent. The step in the ceiling below
  // KV12 follows the longitudinal section in sheet 1 of the TMP survey.
  front('gate-h',-hallH,-span,span,.5,.08)
  front('rock',-18.31,span,-span,.25,.08)
  lid('rock',-1.34,1.34,-hallH,-18.31,.08)
  lid('h-sky',-span,span,-18.31,-25.34,.25)
  front('rock',-25.34,-span,span,.25,-.11)
  lid('sun-disc',-span,span,-25.34,-hallI,-.11,-.35,'ceiling',{uv:[.05,0,.947,1]})
  front('crossing',-hallI,-span,span,-.35,-1.77)
  lid('rock',-1.34,1.34,-hallI,-28.8,-1.77)
  lid('rock',-2.08,2.08,-28.8,-doorJ,-1.77)
  for(const s of [-1,1]){
    front('rock',-hallH,s*span,s*1.34,.08,-3.59)
    front('rock',-18.31,s*span,s*1.34,.08,-3.59)
    wall('rock',s*1.34,-hallH,-18.31,.08,-3.68)
    // The banks of the Amduat belong to two different walls. Both are
    // registered before cutting the streaming plates (tools/h_north.py).
    // Carry each wall's UVs through the ceiling drop under KV12.
    const run=(name,a,b)=>{
      const part=(start,end,top,options={})=>
        wall(name,s*span,start,end,top,[floor(start),floor(end)],'wall',options)
      const step=-25.34
      if(b>=step)return part(a,b,.25)
      const mid=(step-a)/(b-a)
      part(a,step,.25,{uv:s<0?[0,0,mid,1]:[1-mid,0,1,1]})
      part(step,b,[-.11,-.35],{uv:s<0?[mid,0,1,1]:[0,0,1-mid,1],clipTop:.25})
    }
    if(s<0)run('upper-h-descent',-18.31,-hallI)
    else{
      const at=u=>mix(-hallI,-18.31,u/6010)
      run('amduat',-18.31,at(3830))
      run('upper-h-boat',at(3830),at(1770))
      run('upper-h-procession',at(1770),-hallI)
    }
    front('rock',-hallI,s*span,s*1.34,-1.77,-5.47)
    wall('rock',s*1.34,-hallI,-28.8,-1.77,-5.47)
    front('rock',-28.8,s*2.08,s*1.34,-1.77,-5.47)
    // The last part of I has a shallow central cutting with level shoulders.
    lid('rock',s*1.31,s*2.08,-31.50,-doorJ,-5.541,-5.541,'floor')
    wall('rock',s*1.31,-31.50,-doorJ,-5.541,[-5.55,-5.64])
    front('rock',-doorJ,s*2.08,s*1.31,-1.77,-5.56)
    wall('rock',s*1.31,-doorJ,-33.83,-2.19,-5.67)
    front('rock',-33.83,s*1.31,s*1.49,-2,-5.82)
    wall('rock',s*1.49,-33.83,-34.32,-2,-5.93)
  }
  // The former inset projected a second inscription under the king.
  // Divide a single flush wall into non-overlapping photographs instead.
  wall('words',-2.08,-28.8,-31.14,-1.77,-5.56,'wall',{cuts:'b'})
  wall('upper-i-names',-2.08,-31.14,-doorJ,-1.77,-5.56,'wall',{cuts:'a'})
  wall('spell',2.08,-31.69,-28.8,-1.77,-5.56,'wall',{cuts:'a'})
  wall('upper-i-corner',2.08,-doorJ,-31.69,-1.77,-5.56,'wall',{cuts:'b'})
  front('rock',-doorJ,-1.31,1.31,-1.77,-2.19)
  lid('rock',-1.31,1.31,-doorJ,-33.83,-2.19)
  front('rock',-33.83,-1.31,1.31,-2,-2.19)
  lid('rock',-1.49,1.49,-33.83,-34.32,-2)
  burial({batches,front,wall,lid,light,luminaire,sweep,slot:lowerRail})

  if(preview)await pause()
  // Broad boards laid with a small expansion gap. Separate bevels on the
  // two long edges catch the reflected light even between the stair cleats.
  const board=[
    [.09985,-.035,1,0,.22],[.09985,-.002,1,0,.62],[.096,0,0,1,1],
    [-.096,0,0,1,1],[-.09985,-.002,-1,0,.58],[-.09985,-.035,-1,0,.22]
  ]
  const cleat=section(.065,.032,.004,1)
  const stop=-38.24,landing=-37.015
  const sections=[...approach.map(([z])=>z),0,-F,-G,-16.35,-28.8,-31.5,-doorJ,-33.83,-34.32,-36.95,landing]
  for(let j=0;j<sections.length-1;j++){
    if(preview&&j%3===0)await pause()
    const start=sections[j],end=sections[j+1],length=start-end
    const n=ceil(length/.33), nPosts=ceil(length/.43)
    const y0=deck(start),y1=deck(end)
    // Run the limestone continuously beneath the removable deck.
    const level=z=>floor(z)+(z>5.7?.004:.009)
    const side=start<=-33.83?(start<=-34.32?1.34:1.49):start<=-31.5?1.31:start<=0&&start>-F?span:2.09
    if(start>-36.95)lid('rock',-side,side,start,end,level(start),level(end),'floor')
    for(let i=0;i<10;i++){
      const x=-.9+.2*i
      const span=2.45+.72*rnd()
      for(let z=start;z>end;z-=span){
        const b=max(end,z-span)
        if(z-b<.003)break
        sweep('planks',board,[x,deck(z)+.073,z],[x,deck(b)+.073,b+.002],{
          row:(i+.5)/10,phase:rnd(),strength:.84+.16*rnd(),steps:2,ends:true
        })
      }
    }
    if(start===0 || start===-16.35)for(let i=0;i<n;i++){
      const z=mix(start,end,(i+.54)/n), y=deck(z)
      sweep('cedar',cleat,[-.951,y+.087,z],[.951,y+.087,z],{axis:'x',strength:.81,steps:5})
      for(const t of [-.83,.83])fixing(t,y+.1032,z,'y',1,.008)
    }
    for(const s of [-1,1]){
      const x=s*.975
      for(let i=0;i<nPosts;i++){
        const z=mix(start,end,i/nPosts)
        upright(x,deck(z),z)
      }
      sweep('cedar',lowerRail,[x,y0+.097,start],[x,y1+.097,end])
      sweep('cedar',topRail,[x,y0+1.032,start],[x,y1+1.032,end],{ends:j===0||j===sections.length-2})
      // Individual extrusions have a small break for the end caps.
      const count=ceil(length/1.65)
      for(let i=0;i<count;i++){
        const a=mix(start,end,i/count)-.014, b=mix(start,end,(i+1)/count)+.014
        luminaire([s*1.245,deck(a)+.041,a],[s*1.245,deck(b)+.041,b])
      }
    }
  }
  // T-shaped viewing platform behind the pillars. The deck spans the
  // rock-cut stairs. Do not let its elevation change the ancient floor.
  const base=deck(stop)
  for(let i=0;i<30;i++){
    const x=-2.9+.2*i
    sweep('planks',board,[x,base+.073,landing],[x,base+.073,stop],{
      row:(i%10+.5)/10,phase:rnd(),strength:.84+.16*rnd(),steps:2,ends:true
    })
  }
  function guard(a,b,axis){
    const n=ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.34)
    for(const [profile,h] of [[topRail,1.032],[lowerRail,.097]]){
      sweep('cedar',profile,[a[0],base+h,a[1]],[b[0],base+h,b[1]],{axis,ends:true})
    }
    for(let i=0;i<n;i++)upright(mix(a[0],b[0],i/n),base,mix(a[1],b[1],i/n))
  }
  guard([-2.96,stop],[2.96,stop],'x')
  upright(2.96,base,stop)
  for(const s of [-1,1]){
    guard([2.96*s,landing],[2.96*s,stop],'z')
    guard([.975*s,landing],[2.96*s,landing],'x')
    for(const x of [.9,2.64])sweep('cedar',post,[s*x,-6.76,stop],[s*x,base+.054,stop],{axis:'y',ends:true})
  }
  if(preview)await pause()
  const textures=await atlas
  progress?.(.72)
  await Promise.all([...batches].map(async ([batch,b])=>{
    // No atlas lookup or tile identity for the mineral shader or lamps.
    // Their geometry still writes depth during the visibility probe.
    const key=b.tint||batch==='rim'?null:batch
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
    if(b.tint)geometry.setAttribute('stoneTint',new T.Float32BufferAttribute(b.tint,4))
    if(b.masonry)geometry.setAttribute('margins',new T.Float32BufferAttribute(b.margins,4))
    geometry.setAttribute('baked',new T.Float32BufferAttribute(b.rgb,3))
    if(b.normals)geometry.setAttribute('normal',new T.Float32BufferAttribute(b.normals,3))
    geometry.setIndex(b.ix)
    const map=key?await textures.create(key):null
    if(batch==='upper-b-sun')neighbour.value=map
    const material=new T.ShaderMaterial({
      defines:b.normals?(batch==='rim'?{TRIM:1,LUMINAIRE:1}:{TRIM:1,WOOD:1}):{...(b.tint?{FRAGMENT:1}:{}),...(b.masonry?{MASONRY:1}:{}),...(batch==='upper-guide'?{REGISTERED:1}:{})},
      uniforms:{surface:batch==='upper-b-sun'?neighbour:{value:map},limestone:b.tint?stone:limestone,neighbour,oilLamp,varnish:{value:key==='cedar'?1:0}},
      vertexShader,fragmentShader, side:T.DoubleSide
    })
    material.defines.KV9=1
    if(batch==='rock')material.defines.BEDROCK=1
    if(batch==='j-lid')material.defines.COFFIN=1
    if(batch==='j-west')material.defines.REAR_BAYS=1
    const mesh=new T.Mesh(geometry,material)
    mesh.name='KV9 · '+batch
    mesh.userData.detailKey=key
    mesh.userData.modern=batch==='rim'||batch==='display'||key==='planks'||key==='cedar'
    scene.add(mesh)
    if(key)textures.defer(key,material.uniforms.surface)
  }))
  return textures.finish(preview,loadStone)
}

export async function createRoom({preview=false,renderer,progress}={}){
  const scene=new T.Scene()
  scene.background=new T.Color(0x160f0a)
  const oilLamp={value:0}
  const textures=await model(scene,preview,oilLamp,renderer,progress)
  progress?.(1)
  return {
    ...textures,
    get ready(){return textures.ready},
    scene,points,spawn:[0,eye(.12),.12],yaw:0,pitch:-.08,area:'Pillared hall',visible,
    era(ancient){
      oilLamp.value=Number(ancient)
      for(const mesh of scene.children)if(mesh.userData.modern)mesh.visible=!ancient
      scene.userData.refresh=true
    },
    move(x,z,oldX=0){
      // Slide along the return rail until the visitor is back at the
      // aisle. Never snap sideways across the deck when backing up.
      z=clamp(z,-37.85,abs(oldX)>.79?-37.26:46.1)
      const width=z<=-37.26?2.66:.79
      return [clamp(x,-width,width),eye(z),z]
    },
    where(x,z){return z<-34.32?'Burial chamber':z>30.74?'Corridor B':z>17.61?'Corridor C':z>6.48?'Corridor D':z>1.19?'Chamber E':z<-hallI?'Chamber I':z<-hallH?'Corridor H':z<-G?'Corridor G':z<-F?'Lower passage':'Pillared hall'}
  }
}
