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
// Keep the readings in walking order, from the chamber just behind the
// starting position to the threshold of J. Parallel readings are identified
// separately because damage to the KV9 version can obscure whole captions.
const plate = id => ({
  source:'Theban Mapping Project · ' + id.replace(/jpe?g$/, ''),
  url:'https://thebanmappingproject.com/images/' + id
})
const parallel = (volume, page) => ({
  source:(volume===1?'Book of Am-Tuat':'Book of Gates') + ' · pp. ' + page + '–' + (page+1),
  url:'https://archive.org/details/the-egyptian-heaven-and-hell-vol-'+volume+'/page/'+page+'/mode/2up'
})
const names = {
  source:'Peter Lundström · Names of Ramesses VI',
  url:'https://pharaoh.se/ancient-egypt/pharaoh/ramesses-vi/'
}
const points = [
  {
    at:[2.07,2.92,5.23], focus:[2.07,2.69,5.17], view:[-.46,eye(4.67),4.67], zoom:1.2,
    label:'Chamber E · Book of Caverns', title:'The Mysterious One',
    kind:'Divine title', translation:'“The Mysterious One” · A name for Nut, the sky goddess.',
    story:'The little man on Nut’s palm has room to take a step. At the very edge of the painting you can just make out what she holds in her other hand, the red sun. Here, deep underground, the sky has come down to visit the dead. Some of them still lie curled up in their own little caverns.',
    ...plate('15083jpg'),
  },
  {
    at:[2.07,1.97,2.19], view:[.59,eye(2.21),2.21], zoom:1.35,
    label:'Chamber E · Book of Caverns', title:'The cauldron',
    kind:'Scene', translation:'Fifth division · The enemies of Re, guarded by two cobras.',
    story:'Four pairs of feet point up out of a shallow bowl. The bodies end at the shoulders. On either side a cobra faces inwards, keeping watch. In this book the sun can give the dead their bodies back. For enemies of the sun god, the artists imagined a terrible exception. Their bodies are taken apart and even the pieces are kept under guard.',
    ...plate('15085jpeg'),
  },
  {
    at:[-2.07,3.29,3.62], view:[-.03,eye(3.69),3.69], zoom:1.54,
    label:'Chamber E · Book of Gates', title:'What the dead eat',
    kind:'Symbol', translation:'Bꜣ · The ba, a part of a person that could leave the tomb.',
    story:'How do you feed a soul? The birds with human faces have worked up an appetite. A parallel text calls them souls at the Lake of Serser. As they stretch out their hands in praise, Re invites them to eat their greens and fill their bellies with cakes. Someone at home still has a job to do. The text mentions offerings made on earth.',
    ...parallel(2,230),
  },
  {
    at:[-2.07,2.73,3.36], view:[-.2,eye(3.28),3.28], zoom:1.56,
    label:'Chamber E · Book of Gates', title:'A breath underwater',
    kind:'Parallel text', translation:'“Let there be breath to your nostrils, O ye who are deep in the waters.”',
    story:'The blue strip reads almost like a swimming lesson. Some figures stand with their arms by their sides. Others lie flat, kick, or lift both hands clear of the water. In another copy of the book, Re calls out to them one limb at a time. Heads up, arms out, legs straight. Then comes the gift no swimmer can do without.',
    ...parallel(2,225),
  },
  {
    at:[-2.07,2.08,4.62], view:[-.2,eye(4.66),4.66], focus:[-2.07,2.08,4.92], zoom:1.18,
    label:'Chamber E · Book of Gates', title:'Inside the coils',
    kind:'Parallel text', translation:'Kheti · The serpent that burns the enemies of Osiris.',
    story:'Trace the black line back to its head. The little figures standing in the bends of the snake are quite safe. It is the men walking towards its mouth who are in trouble. Their arms are tied behind them. The Book of Gates describes the serpent breathing fire straight into the face of the first man in line.',
    ...parallel(2,232),
  },
  {
    at:[0,3.69,1.2], view:[0,eye(3.04),3.04], front:true, zoom:1.12,
    label:'Entrance to the pillared hall', title:'The width of a doorway',
    kind:'Symbol', translation:'Horus of Behdet · The sun disk with falcon wings.',
    story:'Step under these wings and you pass under the protection of a god. Horus of Behdet takes the form of a sun with its wings spread for flight. Notice how neatly the tips reach the edges of the opening. The same image could span a temple gateway broad enough for a procession. Here it just fits over your head.',
    source:'Winged sun · Ancient Egypt', url:'https://en.wikipedia.org/wiki/Winged_sun#Ancient_Egypt',
  },
  {
    at:[-1.82,2.3,-1.67], view:[-.48,eye(.04),.04], front:true, zoom:1.45,
    label:'First left pillar', title:'The king’s two names',
    kind:'Royal name', translation:'Nebmaatre Meryamun · “Lord of Maat like Re, beloved of Amun.”',
    story:'The man who ordered this tomb cut was Ramesses V. The name here belongs to Ramesses VI. His men even carved it over his predecessor’s name on some doorways. In the right oval above the king’s hand, the little basket at the bottom writes “lord.” The sun at the top writes “Re.” Between them lies a claim to rule.',
    ...names,
  },
  {
    at:[1.86,1.97,-1.67], view:[.38,eye(.06),.06], front:true, zoom:1.43,
    label:'First right pillar', title:'Where the smoke goes',
    kind:'Offering', translation:'Snṯr · “Incense.” Ramesses VI makes an offering to Ptah.',
    story:'A thread of red curls out of the cup on the king’s open palm. Follow his gaze and you run out of stone before you reach the recipient. The sculptor has made the scene turn a corner. On the narrow face of this same pillar, facing the ramp, Ptah waits in his shrine. Your own movement completes the offering.',
    ...plate('16749jpg'),
  },
  {
    at:[1.55,1.77,-2.16], view:[-.23,eye(-2.12),-2.12], zoom:1.4,
    label:'First right pillar · inner face', title:'The god who spoke', preferred:true,
    kind:'Translation', translation:'Ḏd mdw in Ptḥ · “Words spoken by Ptah …”',
    story:'Ptah can barely move. His body is wrapped tight, his hands just free enough to grasp a staff. Yet for the priests of Memphis he could make an entire world. A later account preserved on the Shabaka Stone tells how he conceived things in his heart and brought them into being with his tongue. Those opening words above his face carry quite a charge.',
    source:'The Shabaka Stone · Memphite theology', url:'https://en.wikipedia.org/wiki/Shabaka_Stone',
  },
  {
    at:[-1.55,1.91,-2.04], view:[.14,eye(-2.09),-2.09], zoom:1.49,
    label:'First left pillar · inner face', title:'Three gifts in one hand',
    kind:'Symbols', translation:'ꜥnḫ · Life. ḏd · Stability. wꜣs · Power.',
    story:'Start at the fist and follow the striped shaft upwards. It splits into a loop, a little stack of crossbars and the long snout of an animal. A scribe could use any of those shapes to write a word. Across the ramp Ptah holds the same three signs welded into one staff. If the king could take hold of it, imagine what he would have in his hand.',
    source:'Ptah · Attributes and forms', url:'https://en.wikipedia.org/wiki/Ptah#Representations_and_hypostases',
  },
  {
    at:[1.55,2.27,-4.65], focus:[1.55,1.93,-4.93], view:[-.2,eye(-4.64),-4.64], zoom:1.55,
    label:'Second right pillar', title:'An ibis twice over',
    kind:'Translation', translation:'Ḏd mdw in Ḏḥwty · “Words spoken by Thoth …”',
    story:'There are two ibises here. One has legs almost as long as yours. The other fits into a line of writing. In the narrow column beside the golden disk, the tiny bird spells the name of the god whose long bill curves below it. Thoth kept the reckoning of time. The thin crescent tucked around the disk gives away his clock, the moon.',
    source:'Thoth · Name and lunar imagery', url:'https://en.wikipedia.org/wiki/Thoth',
  },
  {
    at:[-.86,2.32,-7.18], focus:[0,2.16,-7.18], view:[.07,eye(-3.12),-3.12], front:true, zoom:1.13,
    label:'West wall · pillared hall', title:'Two images of Osiris',
    kind:'Translation', translation:'Ḏd mdw in Wsir · “Words spoken by Osiris …”',
    story:'Cover either half of this shrine with your hand and you still have a complete encounter. A king approaches with an offering. Osiris sits ready to speak, his name written with a throne and an eye. Now put the halves together. The two lords of the dead sit back to back, leaving one way through for the funeral procession. Straight under their seats.',
    ...plate('15156jpg'),
  },
  {
    at:[.6,H-.01,-6.61], focus:[.45,H-.01,-6.4], view:[.3,eye(-4.19),-4.19], zoom:1.48,
    label:'Ceiling of the pillared hall', title:'Sunset at her lips',
    kind:'Divine name', translation:'Nwt · Nut, the sky goddess.',
    story:'What seems to be a gold border has a chin. Follow the long band to the end of the ceiling and it curves into the face of Nut, her mouth beside a red sun. At dusk she swallows it. All night it travels through her body. At dawn she gives birth to it again. The king buried beneath that sky hoped for a morning of his own.',
    source:'Nut · The sun’s nightly passage', url:'https://en.wikipedia.org/wiki/Nut_(goddess)',
  },
  {
    at:[-1.55,-.99,-6.64], view:[.45,eye(-6.38),-6.38], focus:[-1.55,-.99,-6.72], zoom:1.1,
    label:'South side of the descent', title:'A crown above the coils',
    kind:'Royal name', translation:'Nb-mꜣꜥt-Rꜥ mry-Imn · “Lord of Maat like Re, beloved of Amun.”',
    story:'A cobra the length of the ramp has been keeping pace with you. Here at last is her head. She wears a royal crown and has spread a pair of wings over two tiny ovals. The right one names Ramesses VI. A king who stood nearly life size on the first pillar can travel through this narrow place in the space of a few signs.',
    ...plate('udvvok00685'), source:'Theban Mapping Project · Descent F',
  },
  {
    at:[1.55,-.69,-6.7], view:[-.15,eye(-6.45),-6.45], zoom:1.22,
    label:'North side of the descent', title:'The other half of Egypt',
    kind:'Symbol', translation:'Dšrt · The Red Crown of Lower Egypt.',
    story:'Almost all the colour has gone. A thin curl of stone still tells you which crown the cobra wears. It rises out of the front of the Red Crown, the emblem of the Nile Delta in the north. Across the ramp the tall White Crown of the south fits inside it. Together the crowns make one kingdom of two lands.',
    source:'Pschent · The double crown', url:'https://en.wikipedia.org/wiki/Pschent',
  },
  {
    at:[-1.55,.03,-8.59], view:[.32,eye(-8.54),-8.54], zoom:1.6,
    label:'Lower passage · first hour', title:'Nine pairs of hands',
    kind:'Parallel text', translation:'“Open to me the doors with your hands, O ye Apes.”',
    story:'Three rows of three baboons sit with their palms turned out. A little further into the first hour of the Amduat, the sun god asks these creatures to use their hands. He has reached the edge of the world of the dead. Even the sun needs someone on the inside to open the doors.',
    ...parallel(1,18),
  },
  {
    at:[.49,.5,-9.23], focus:[.33,.5,-9.13], view:[0,eye(-7.79),-7.79], zoom:1.23,
    label:'Lower passage · ceiling', title:'Under outstretched wings',
    kind:'Royal title', translation:'Sꜣ Rꜥ · “Son of Re.”',
    story:'A goose and a sun are enough to give the king a father. The Egyptian word for goose sounded like the word for son. Put the bird beside the disk of Re and you can read a royal title. Here it sits beside a yellow oval with the king’s name, tucked into the narrow space between two enormous flying vultures.',
    ...plate('16299jpeg'),
  },
  {
    at:[-1.55,-.07,-11.86], view:[.34,eye(-11.89),-11.89], zoom:1.63,
    label:'Corridor G · second hour of the Amduat', title:'The grain god’s boat',
    kind:'Parallel text', translation:'“The boat that carries Neper.”',
    story:'A green plant grows straight out of each end of this little boat. Between them two standing figures flank a kneeling one. This is the boat of Neper, the god of grain, sailing ahead of the sun in the second hour of night. Anyone who had ever put seed into dark soil had already seen a small demonstration of what the sun was about to do.',
    ...parallel(1,26),
  },
  {
    at:[-1.55,-.13,-13.03], view:[.06,eye(-12.98),-12.98], zoom:1.56,
    label:'Corridor G · second hour', title:'A passenger without a body',
    kind:'Parallel text', translation:'The head of Osiris and the White Crown, as identified in a parallel copy.',
    story:'The crocodile swims without getting wet. He has a boat of his own. Just behind his forelegs a human head seems to break the surface of his back. An early study of a parallel scene identifies it as Osiris. Even the crown has a life of its own, sprouting from the animal on a long, thin stalk.',
    ...parallel(1,25),
  },
  {
    at:[-1.55,-.15,-14.29], view:[-.08,eye(-14.21),-14.21], zoom:1.69,
    label:'Corridor G · second hour', title:'A rattle as tall as a woman',
    kind:'Symbol', translation:'Sistrum · A ritual rattle associated with Hathor.',
    story:'The golden face between two women has cow’s ears and a handle where its body ought to be. It belongs to a musical instrument. In a temple a player could shake a sistrum in one hand, making its metal parts ring against one another. Here it fills a whole boat. Just beyond the woman on the right a tiny beetle has come aboard.',
    ...plate('16393jpg'),
  },
  {
    at:[-1.55,-1.39,-13.61], view:[-.43,eye(-13.65),-13.65], zoom:1.45,
    label:'Corridor G · later visitors', title:'A doctor with a torch',
    kind:'Greek parallel', translation:'“I, Dadouchios … physician, came and admired in silence, bearing a torch.”',
    story:'Beneath the seated gods, two lines of reddish letters break the tidy Egyptian grid. Visitors wrote in Greek all over this tomb. The words below come from a physician’s inscription in KV9, a different text from the one you see here. Say his name aloud, Dadouchios. Greek speakers would have caught the echo in his last word, dadouchos, “torchbearer.”',
    source:'KV9 · Later history and the Greek text', url:'https://en.wikipedia.org/wiki/KV9#Later_history',
  },
  {
    at:[1.55,-.07,-16.53], view:[-.33,eye(-16.46),-16.46], focus:[1.55,-.07,-16.49], zoom:1.32,
    label:'Corridor G · first hour scene', title:'Nine voices, three faces',
    kind:'Parallel text', translation:'“The gods who praise Re.”',
    story:'For a moment these nine kneeling figures seem identical. Start with their noses. Three have human faces, three have the long ears of jackals and three have the jaws of crocodiles. All nine hold up their hands in exactly the same gesture. The first hour of the Amduat gives each member of this extraordinary choir a separate name.',
    ...parallel(1,10),
  },
  {
    at:[.08,.49,-15.89], focus:[.04,.49,-16.14], view:[.02,eye(-17.38),-17.38], zoom:1.12,
    label:'Corridor G · ceiling', title:'A bird in the dark',
    kind:'Symbol', translation:'Bꜣ · The mobile part of a person, often shown as a bird.',
    story:'Inside a frame of gold a figure lies perfectly still. Beside the body a little bird spreads its wings. The image recalls a very Egyptian problem. Your body must stay safe in one place. Your ba must be free to leave, go about in the daylight and still find its way back to you.',
    ...plate('16297jpg'),
  },
  {
    at:[-.07,.24,-20.72], view:[0,eye(-18.72),-18.72], zoom:1.15,
    label:'Corridor H · ceiling', title:'The boat inside a snake',
    kind:'Comparison', translation:'Mḥn · Mehen, “the coiled one,” protector of the sun god.',
    story:'Two gold lines curve under the passengers. One is the hull of a boat. The other goes on past the bow and lifts its head. Elsewhere in this tomb the serpent Mehen curls around the sun’s boat to keep the god safe. Here, among the stars, the artist has made it wonderfully hard to tell where the vessel ends and its escort begins.',
    ...plate('16298jpg'),
  },
  {
    at:[-1.55,-.56,-20.24], view:[.4,eye(-20.14),-20.14], zoom:1.35,
    label:'Corridor H · tenth hour', title:'Holding up a word',
    kind:'Hieroglyph', translation:'Nṯr · “God.”',
    story:'Two women sit facing one another. Neither has a chair. What looks like a little flag between their hands is a hieroglyph tall enough to reach the floor. It writes the word “god.” A parallel copy of the tenth hour says the goddesses come out of this very sign. Here they are, steadying the word that gave them life.',
    ...parallel(1,218),
  },
  {
    at:[-1.55,-.26,-22.45], view:[.31,eye(-21.99),-21.99], zoom:1.67,
    label:'Corridor H · tenth hour', title:'Life between the fangs',
    kind:'Hieroglyph', translation:'ꜥnḫ · “Life” or “to live.”',
    story:'The little looped cross hanging from the left cobra’s mouth is an ankh. A scribe could use it to write the verb “to live.” An artist could give it weight, hang it from a jaw or put it into someone’s hand. In the darkness of the tenth hour, life itself is something you might reach out and take.',
    source:'Ankh · Meaning and use', url:'https://en.wikipedia.org/wiki/Ankh',
  },
  {
    at:[1.55,-.28,-24.32], view:[-.44,eye(-24.11),-24.11], zoom:1.7,
    label:'Corridor H · tenth hour detail', title:'A child in a crown',
    kind:'Gesture', translation:'A finger to the mouth marks childhood.',
    story:'The small figure beside the upright snakes has the crown of a ruler and the habits of a toddler. Notice the single finger touching her mouth. In a parallel copy of this scene a second young goddess sits on the far side of the sun, the two wearing the crowns of Upper and Lower Egypt. The night is nearly over. Even the goddesses are young again.',
    ...parallel(1,216),
  },
  {
    at:[.02,-.277,-27.17], focus:[.04,-.264,-27.07], view:[0,eye(-25.52),-25.52], zoom:1.06,
    label:'Corridor H · ceiling', title:'The sun at arm’s length',
    kind:'Hieroglyph', translation:'Rꜥ · “Sun” or “Re,” the solar god.',
    story:'The circle at the top of a royal name could fit on a fingertip. Now it fills the ceiling. Even the men carrying long striped objects beside it are barely as tall as the sun is wide. The ceiling drops here, bringing that immense disk a little closer. The reason for the drop is just ahead, over the next doorway.',
    source:'Theban Mapping Project · Section through KV9', url:'https://thebanmappingproject.com/sites/default/files/plans/KV09_0.pdf',
  },
  {
    at:[-.64,-.96,-28.01], focus:[-.16,-.96,-28.01], view:[0,eye(-25.39),-25.39], front:true, zoom:1.22,
    label:'Lintel of chamber I', title:'The day they hit another tomb',
    kind:'Archaeology', translation:'The pale patch on the left seals an ancient opening into KV12.',
    story:'A chisel went through the last thin layer of rock and struck empty space. The workmen had company underground. They were looking into a room in an older tomb. They patched the breach and lowered the passage to clear the other tomb. The red disk and four dark figures mark a scene of destruction. Just to its left you can still see the repair.',
    ...plate('16291jpg'),
  },
  {
    at:[2.063,-3.13,-30.51], focus:[2.063,-2.96,-30.36], view:[.2,eye(-30.28),-30.28], zoom:1.25,
    label:'Chamber I · north wall', title:'The king in prayer',
    kind:'Royal name', translation:'“Ramesses, divine ruler of Heliopolis” · Part of his birth name and titles.',
    story:'For once the king’s palms are empty. His hands are raised in adoration and the two ovals above them give his names. One calls him ruler of Heliopolis, the great city of the sun near modern Cairo. A long way from that city, under a mountain at Thebes, Ramesses stands with the disk of the sun just above his brow.',
    ...names,
  },
  {
    at:[2.063,-3.87,-31.21], view:[.4,eye(-31.09),-31.09], zoom:1.44,
    label:'Chamber I · Book of the Dead', title:'Cool water or fire?',
    kind:'Parallel text', translation:'“The four baboons who sit in the prow of the barque of Re.”',
    story:'The red rectangle is a lake seen from above. Four baboons sit round it, two of them upside down from where you stand. Spell 126 addresses these guardians directly. For a traveller who knew what to say, they could offer protection and refreshment. For someone who failed, this was a lake of fire. A good reason to have the words close at hand.',
    ...plate('udvvok00709'), source:'Theban Mapping Project · Chamber I',
  },
  {
    at:[.01,-4.28,-33.83], focus:[.01,-4.22,-33.83], view:[0,eye(-32.08),-32.08], front:true, zoom:1.55,
    label:'View into the burial chamber', title:'The missing face',
    kind:'Archaeology', translation:'The inner stone coffin of Ramesses VI, reassembled in 2004.',
    story:'At the far end of the shattered lid, the king’s face looks remarkably intact. It is a cast. The original has been in the British Museum since 1823. Conservators gathered some 250 fragments to rebuild this coffin. After passing image after image of the king on these walls, you have come to a portrait of him made in our own time.',
    source:'Salah Nasrawi · Associated Press, 2004', url:'https://www.nbcnews.com/id/wbna4579973',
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
