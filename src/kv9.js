// Reconstructed around the modern visitor path, in metres. See notes/kv9.md for
// the measured sections, photographic plates, and limits of the reconstruction.
import * as T from 'three'
import { plates } from './plates.js'

const { abs, max, min, exp, cos, ceil } = Math
const clamp = T.MathUtils.clamp
const mix = T.MathUtils.lerp
const H = 3.68, F = 7.19, G = 10.46, span = 1.56
const hallH=17.7, hallI=28.02, doorJ=33.29
const floor = z => z > 0 ? min(.2,z*.06) :
  z > -F ? z*2.72/F : z > -G ? -2.72+(z+F)*.51/(G-F) :
  z > -16.35 ? -3.23 : z > -28.8 ? -3.23+(z+16.35)*2.22/12.45 : -5.45
const eye = z => 1.7 + floor(z)
// In walking order from chamber E to the threshold of the burial chamber.
// Comparisons with other copies of a funerary book are identified in the story.
const gallery = id => 'https://thebanmappingproject.com/images/' + id
const met = id => 'https://www.metmuseum.org/art/collection/search/' + id
const ucl = path => 'https://www.ucl.ac.uk/museums-static/digitalegypt/' + path
const book = (volume,page) =>
  'https://archive.org/details/the-egyptian-heaven-and-hell-vol-'+volume+'/page/'+page+'/mode/2up'
const points = [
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
  if (abs(z-tz)>8.25 || (point.front && z<tz+.04)) return false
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
    c += vec3(1.,.84,.69)*grazing*(.013+varnish*.052);
    // Spill from the open doorway of the shortened visitor route.
    float reach=1.-smoothstep(0.,4.8,5.7-wp.z);
    float edge=abs(wp.x+.23*(5.7-wp.z));
    float aperture=1.-smoothstep(.94,1.58,edge);
    float skylight=reach*(.18+.88*aperture)*(1.-smoothstep(2.4,3.65,wp.y));
    c*=irradiance+vec3(.79,.85,.98)*skylight;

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
async function model(scene,preview) {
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
  return textures.finish(preview)
}

export async function createRoom(preview=false){
  const scene=new T.Scene()
  scene.background=new T.Color(0x160f0a)
  const textures=await model(scene,preview)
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
