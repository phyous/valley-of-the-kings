import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Local coordinates in metres, looking into the tomb along -Z. Dimensions
// scaled from Lepsius I.96. See notes/kv17.md for photographic coverage.
const X = 3.87, Z = 4.18, H = 3.12, eye = 1.57
const pillars = [
  [-.90, 1.28, ['staff', 'west', 'back', 'lost']],
  [1.94, 1.28, ['disk', 'lost2', 'lost', 'nephthys']],
  [-.90, -1.44, ['sun', 'isis', 'white', 'lost2']],
  [1.94, -1.44, ['lost2', 'staff', 'jackal', 'lost']],
]
const { sin, cos, exp, abs, min, max, hypot, PI } = Math
const occluders = pillars.map(([x,z])=>new T.Box3(
  new T.Vector3(x-.5,0,z-.5),new T.Vector3(x+.5,H,z+.5)
))
function visible(point, camera) {
  const target = new T.Vector3(...point.at)
  // A marker beyond a doorway must be visible past both door jambs.
  if (abs(target.z)>Z) {
    const {x,z} = camera.position
    const [centre, end, half] = target.z>0 ? [.56, Z+.78, 1.12] : [1.30, -Z-.72, .76]
    for (const edge of [Math.sign(end)*Z, end]) {
      const t = (edge-z)/(target.z-z)
      if (abs(x+t*(target.x-x)-centre)>half) return false
    }
  }
  const delta = target.clone().sub(camera.position).normalize()
  // The steps lie below floor level. Their marker should disappear if
  // the sightline intersects the floor outside the stairwell.
  if (target.y<0) {
    const {x,y,z} = camera.position
    const t = y/(y-target.y)
    if (x+t*(target.x-x)>-1.63 || z+t*(target.z-z)>.08) return false
  }
  // Suppress nearly edge-on panels whose lettering is unreadable.
  const axis = point.normalAxis || 'x'
  if (abs(delta[axis]) < .30) return false
  const ray = new T.Ray(camera.position, delta)
  const hit = new T.Vector3()
  return !occluders.some(box => ray.intersectBox(box,hit) &&
    hit.distanceToSquared(camera.position) < target.distanceToSquared(camera.position))
}
const names = 'west isis staff disk nephthys sun lost lost2 back jackal white people measures osiris offering unfinished stair stars floor wood'.split(' ')

function move(x, z, oldX, oldZ) {
  // Slide on the rails as well as the stone. The entrance, descending
  // stairwell and gate are the limits of this reconstruction.
  function clear(px, pz) {
    if (abs(px) > X-.54 || abs(pz) > Z-.54) return false
    if (px < -1.36 && pz < .36) return false
    if (abs(px-.56) < 1.01 && pz > 3.08) return false
    return pillars.every(([a,b]) => hypot(max(0,abs(px-a)-.70),max(0,abs(pz-b)-.70)) >= .23)
  }
  const a = clear(x, oldZ) ? x : oldX
  return [a, eye, clear(a,z) ? z : oldZ]
}

// Direct light from concealed uplighters, with approximate diffuse fill
// and contact falloff. Bake onto subdivided surfaces once at load time.
function pillarDist(x,z,r) {
  let d = 10
  for (const [a,b] of pillars)
    d = min(d, hypot(max(0,abs(x-a)-r), max(0,abs(z-b)-r)))
  return d
}
function floorLight(x,_,z) {
  const wall = min(X-abs(x),Z-abs(z))
  const p = pillarDist(x,z,.70)
  const stair = min(hypot(max(0,x+1.6), max(0,z-.08)),hypot(max(0,abs(x-.56)-.70),max(0,3.20-z)))
  const d = max(0,min(wall-.21, p, stair))
  const spot = exp(-.65*((x-.48)**2+(z-.8)**2))
  return (.093 + .14*spot + .22*exp(-p*2.1) + .15*exp(-wall)) *
    (.068 + .932*(1-exp(-7*d))) * (.81+.10*sin(4*x+z)+.05*cos(6*z-2*x))
}
function ceilingLight(x,_,z) {
  const d = pillarDist(x,z,.50)
  const wall = min(X-abs(x),Z-abs(z))
  return (.37 + 18.6*exp(-13*d) + 13*exp(-14*wall) + 1.9*exp(-2.7*d)) * (1+.17*sin(x*5+z*3))
}
function pillarLight(x,y,z,u) {
  const edge = min(u,1-u)
  const beam = .54+.46*sin(PI*u)
  return (.215 + .18*beam + .57*exp(-1.54*(y-1.28)**2)
    + 3.0*beam*exp(-1.85*y) + 5.2*exp(-5*y)) *
    (.60+.40*(1-exp(-edge*20))) * (1-.55*exp(-(H-y)*10)) *
    (.94+.09*sin(6*x+1.2*y+3*z)+.045*sin(y*7-z*3))
}
function wallLight(x,y,z) {
  const line = abs(x)>X-.01 ? z : x
  const corner = max(X-abs(x), Z-abs(z))
  const lamp = .76+.24*cos(line*2.65+.17*sin(3*line))
  const rim = exp(-(H-y)*12)
  return (.22+lamp*(.80*exp(-1.20*(y-1.13)**2)+1.47*exp(-1.78*y))) *
    (.53+.47*(1-exp(-corner*2.5))) * (1-.38*rim)
}
const woodLight = (x,y,z) => .23 + 1.2*max(0,y)+.11*sin(x*4+z)
const warm = [1,.88,.73], pale = [1,.93,.85]
const bronze = [.20,.126,.068], iron = [.09,.058,.04]

export async function createRoom() {
  const scene = new T.Scene()
  scene.background = new T.Color(0x140d08)
  scene.fog = new T.FogExp2(0x643319, .029)
  const loader = new T.TextureLoader()
  const textures = {}
  await Promise.all(names.map(async name => {
    const t = await loader.loadAsync(import.meta.env.BASE_URL+'kv17/'+name+'.webp')
    // Bound decoded texture memory on phones, keeping the royal names legible.
    const {width, height} = t.image
    const scale = (window.innerWidth < 650 || navigator.deviceMemory <= 4)
      ? min(1, 1800 / max(width,height)) : 1
    if (scale < 1) {
      const plate = document.createElement('canvas')
      plate.width = Math.round(width*scale)
      plate.height = Math.round(height*scale)
      const ctx = plate.getContext('2d',{alpha:false})
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(t.image,0,0,plate.width,plate.height)
      t.image = plate
    }
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 6
    if (['floor','wood','stars'].includes(name))
      t.wrapS = t.wrapT = name === 'stars' ? T.MirroredRepeatWrapping : T.RepeatWrapping
    textures[name] = t
  }))

  const batches = new Map()
  // Vertices share a world-space light model, so there are no light seams
  // between adjacent wall panels. Keep the mobile draw count per texture.
  function bake(g, name, light, tint = warm, uv = [1,1,0,0]) {
    const {position:p, uv:t} = g.attributes
    const colors = new Float32Array(3*p.count)
    for (let i=0; i<p.count; ++i) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i), u=t.getX(i), v=t.getY(i)
      const k=typeof light === 'number' ? light : light(x,y,z,u,v)
      for (let j=0; j<3; ++j) colors[3*i+j] = tint[j]*k
      if (name==='wood') {
        const normal = g.attributes.normal
        const f = 1+.42*normal.getY(i) + .18*normal.getX(i)
        colors[3*i] *= f*1.78
        colors[3*i+1] *= f*.93
        colors[3*i+2] *= f*.58
      }
      t.setXY(i, u*uv[0]+(uv[2]||0), v*uv[1]+(uv[3]||0))
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    if (!batches.has(name)) batches.set(name,[])
    batches.get(name).push(g)
  }
  function panel(name,x,y,z,w,h,yaw,light=wallLight,uv,tint=pale) {
    const column = light === pillarLight
    const g = new T.PlaneGeometry(w,h,Math.ceil(w*(column?20:6)), Math.ceil(h*(column?17:9)))
    if (column) {
      const p=g.attributes.position
      // Worn bevels, with millimetres of uneven plaster on the flat part.
      for(let i=0;i<p.count;i++){
        let a=p.getX(i), b=p.getY(i)
        const d=.5-abs(a)
        const chip=.003*(sin(17*b)+sin(37*b+x)+cos(65*b+z))
        if (d < .001) {
          a = Math.sign(a)*(.492+.002*(sin(17*b)+sin(37*b)))
          p.setXYZ(i,a,b,abs(a)-.50)
        } else p.setZ(i,.002*sin(17*a+3*b)*cos(5*b)+chip*.6)
      }
    }
    g.rotateY(yaw).translate(x,y,z)
    bake(g,name,light,tint,uv)
  }
  function plane(name,x,y,z,w,l,up,light,uv,tint=warm) {
    const g=new T.PlaneGeometry(w,l,Math.ceil(w*11),Math.ceil(l*11))
    g.rotateX(up?-PI/2:PI/2).translate(x,y,z)
    bake(g,name,light,tint,uv)
  }
  function box(x,y,z,w,h,d,name='wood',light=woodLight,tint=warm,tilt=0) {
    const g = new T.BoxGeometry(w,h,d)
    g.rotateX(tilt).translate(x,y,z)
    bake(g,name,light,tint,[max(w,d,.15),h,.1,.17])
  }
  function beam(a,b,w,name='wood',l=woodLight,col=warm) {
    const p=new T.Vector3(...a), q=new T.Vector3(...b), axis=q.clone().sub(p)
    const g=new T.BoxGeometry(w,w,axis.length())
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis.normalize()))
    p.lerp(q,.5)
    g.translate(p.x,p.y,p.z)
    bake(g,name,l,col,[.12,1])
  }
  function trough(x,z,w,d) {
    const dx=w>d
    box(x,.145,z,w,.29,d)
    box(x,.288,z,w+.004,.006,d+.004,'',.82,bronze)
    const a=dx ? 0 : .14*Math.sign(x), b=dx ? .14*Math.sign(z) : 0
    box(x+a,.06,z,dx?w:.03,.024,dx?.03:d,'',1,[2.25,1.4,.71])
  }

  // Floor and ceiling. The stair opening is a cutout in the floor.
  plane('floor',0,0,(Z+.08)/2,2*X,Z-.08,true,floorLight,[2.8,1.49,0,0])
  plane('floor',(X-1.63)/2,0,(-Z+.08)/2,X+1.63,Z+.08,true,floorLight,[1.99,1.54,.81,1.49])
  plane('stars',0,H,0,2*X,2*Z,false,ceilingLight,[4.26,4.78,.215,.117],pale)
  panel('measures',-X,H/2,0,2*Z,H,PI/2)
  panel('people',X,H/2,0,2*Z,H,-PI/2)
  // Entrance (behind camera), rear gate to Fa, and dropped passage on the left.
  panel('offering',-2.22,H/2,Z,3.30,H,PI)
  panel('people',2.78,H/2,Z,2.18,H,PI,wallLight,[.44,1,.43,0])
  panel('unfinished',.56,2.94,Z,2.26,.36,PI,wallLight,[1,.12,0,.56])
  panel('unfinished',.56,.32,Z,2.26,.64,PI,.47,[1,.23,0,.1])
  panel('offering',-1.09,H/2,-Z,1.16,H,0,wallLight,[.40,1,.60,0])
  panel('osiris',.01,H/2,-Z,1.04,H,0)
  for (const x of [-.51,.53]) box(x,H/2,-Z+.009,.026,H,.018,'',.82,iron)
  panel('offering',2.97,H/2,-Z,1.80,H,0,wallLight,[.7,1,.3,0])
  panel('people',1.3,2.69,-Z,1.54,.86,0,wallLight,[.21,.34,.06,.66])
  panel('offering',-2.77,2.52,-Z,2.20,1.20,0,wallLight,[1,.385,0,.615])
  // Jambs and receding view toward the entrance.
  for (const [x,s] of [[-.57,1],[1.69,-1]])
    panel('unfinished',x,1.70,Z+.4,.8,2.12,s*PI/2,.42,[.42,.9,.2,0])
  plane('stars',.56,2.76,Z+.4,2.26,.8,false,.35)
  plane('floor',.56,.64,Z+.4,2.26,.8,true,.27)
  panel('stair',.56,1.70,Z+.8,2.26,2.12,PI,.92)
  for(let i=0;i<4;i++) {
    box(.56,.08*(i+1),3.33+.248*i,1.20,.16*(i+1),.25)
    box(.56,.16*(i+1),3.33+.248*i,1.22,.027,.27,'wood',1.58)
    for (const x of [-.09,1.21])
      box(x,.08*(i+1)+.05,3.33+.248*i,.082,.16*(i+1)+.1,.25)
  }

  // Only the opening of the unfinished annex is visible beyond the gate.
  for (const [x,s] of [[.53,1],[2.07,-1]])
    panel('unfinished',x,1.13,-Z-.36,.72,2.26,s*PI/2,.41,[.33,1,0,0])
  plane('stars',1.3,2.26,-Z-.36,1.54,.72,false,.54)
  plane('floor',1.3,-.002,-Z-1.92,6,3.86,true,.22,[2,1])
  panel('unfinished',1.3,H/2,-Z-3.84,6,H,0,.31)
  plane('stars',1.30,H,-Z-1.92,6.0,3.85,false,.42)
  for(const [x,s] of [[-1.7,1],[4.3,-1]])
    panel('unfinished',x,H/2,-Z-1.92,3.85,H,s*PI/2,.19)
  for (const x of [-.23,2.83]) {
    panel('unfinished',x,H/2,-Z-2,1,H,0,.30,[.32,1,.25,0])
    panel('unfinished',x+(x<0?.5:-.5),H/2,-Z-2.5,1,H,x<0?PI/2:-PI/2,.16,[.31,1,.28,0])
  }
  for(let i=0;i<=18;i++){
    const x=.56+.082*i
    const h=1.02+.06*sin(i*PI/2)**2
    box(x,h/2,-Z+.05,.011,h,.011,'',.9,bronze)
  }
  for (const y of [.11,.93]) box(1.3,y,-Z+.05,1.54,.026,.025,'',.71,bronze)
  for(let i=0; i<9; ++i) {
    for(let j=0; j<9; ++j) {
      const p = angle=>[.642+.164*i-.082*cos(angle),1.02+.105*sin(angle),-Z+.05]
      beam(p(j*PI/9),p((j+1)*PI/9),.011,'',.94,bronze)
    }
  }

  // Steps descend out of the chamber. The wooden handrail follows the drop.
  for(let i=0;i<23;i++){
    const z=-.05-.25*i, y=-.14*(i+1)
    box(-2.75,y-.08,z,2.25,.16,.25,'wood',.57*exp(y*.34))
    box(-2.75,y,z,2.25,.022,.265,'wood',1.93*exp(y*.34))
    if(i%5===0) box(-1.67,y+.49,z,.068,1.04,.063,'wood',1.78)
  }
  for (const y of [1,.90,.25]) beam([-1.67,y,.03],[-1.67,y-3.03,-5.36],.054,'wood',2.3)
  for (let i=0;i<4;i++) beam([-1.67,-.7*i,-.05-i*1.25],[-1.67,.19-.7*i,-1.30-i*1.25],.048)
  for(const [x,s] of [[-X,1],[-1.63,-1]])
    panel('unfinished',x,-1.805,-2.84,5.84,3.61,s*PI/2,.24)
  panel('unfinished',-2.75,-.72,-5.75,2.26,5.28,0,.025)
  for(const [x,s] of [[-X,1],[-1.63,-1]])
    panel('unfinished',x,.96,-Z-.8,1.60,1.92,s*PI/2,.13)
  plane('stars',-2.75,1.92,-Z-.8,2.26,1.6,false,.36)

  // Concealed lights in wood surrounds.
  trough(X-.23,0,.032,2*Z)
  trough(-X+.23,2.09,.032,4.18)
  for(const [a,b,z] of [[-X,-.14,Z],[1.25,X,Z],[-1.63,.53,-Z],[2.07,X,-Z]])
    trough((a+b)/2, Math.sign(z)*(Z-.23),b-a,.032)
  for(const [x,z,faces] of pillars) {
    faces.forEach((name,i)=>{
      const a=i*PI/2
      panel(name,x+.50*sin(a),H/2,z+.50*cos(a),1,H,a,pillarLight,undefined,warm)
    })
    for(const k of [-1,1]){
      box(x,.139,z+k*.685,1.4,.278,.030)
      box(x+k*.685,.139,z,.030,.278,1.34)
      box(x,.039,z+k*.625,1.25,.019,.022,'',1,[2.6,1.6,.72])
      box(x+k*.625,.039,z,.022,.019,1.25,'',1,[2.6,1.6,.72])
      box(x,.278,z+k*.685,1.4,.009,.031,'wood',2.44)
      box(x+k*.685,.278,z,.031,.009,1.34,'wood',2.44)
      for(const j of [-1,1]){
        box(x+k*.64,.108,z+j*.702,.023,.023,.009,'',1,iron)
        box(x+k*.702,.108,z+j*.64,.009,.023,.023,'',1,iron)
      }
    }
  }

  for (const [name,geos] of batches) {
    const mat = new T.MeshBasicMaterial({map:textures[name]||null,vertexColors:true})
    if(name === 'stars') {
      mat.onBeforeCompile = shader => {
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
          outgoingLight += pow(max(vColor.r-.5,0.0),1.4)*vec3(.010,.0065,.0035);
          #include <opaque_fragment>
        `)
      }
    }
    else if(name && !['wood','floor','stair','stars'].includes(name)) {
      // A shallow sheen on the high points of the relief. The texture
      // gradient provides only a roughness cue, not a measured depth map.
      mat.onBeforeCompile = shader => {
        shader.vertexShader = 'varying vec3 vEye;\n'+shader.vertexShader.replace(
          '#include <project_vertex>', '#include <project_vertex>\n vEye = -mvPosition.xyz;')
        shader.fragmentShader = 'varying vec3 vEye;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
          vec3 N = normalize(cross(dFdx(vEye),dFdy(vEye)));
          float incidence = abs(dot(N,normalize(vEye)));
          float grit = clamp(fwidth(outgoingLight.g)*2.0,0.0,1.0);
          float gleam = (1.0-incidence)*(1.0-incidence)*(.012+.053*grit);
          outgoingLight += vec3(1.0,.84,.65)*gleam*min(1.0,vColor.r);
          vec3 excess=max(outgoingLight-.66,vec3(0.0));
          outgoingLight=min(outgoingLight,vec3(.66))+.34*(1.0-exp(-excess/.34));
          #include <opaque_fragment>
        `)
      }
    }
    const mesh=new T.Mesh(mergeGeometries(geos),mat)
    mesh.name = 'KV17 · '+(name||'fixtures')
    scene.add(mesh)
    geos.forEach(g=>g.dispose())
  }

  return {scene, spawn:[.78,eye,2.92], yaw:.64, pitch:.06, area:'Pillared chamber F', move, points, visible}
}

// Budge prints the parallel text on Seti’s sarcophagus, and Belzoni’s
// own description of the tomb. The excerpts here use modern English.
const book = page => 'https://archive.org/details/the-egyptian-heaven-and-hell-vol-2/page/'+page+'/mode/1up'
const soane = 'https://collections.soane.org/object-m470'
const factum = 'https://factumfoundation.org/our-projects/digitisation/the-theban-necropolis-preservation-initiative/the-tomb-of-seti-i/'
const points = [
  {
    at: [-.90, 2.082, 1.81], normalAxis:'z', zoom: 1.53, view: [-.90, eye, 3.35],
    title: 'One more breath', label: 'Ptah · First pillar', kind: 'Three signs',
    translation: 'Ankh, “life”. Djed, “stability”. Was, “power”.',
    story: 'How close can a sculptor come to showing a breath? The little loop at the top of Ptah’s staff tilts until it almost touches Seti’s nose. That loop belongs to an ankh. Below it, the crossbars of a djed pillar sit on a long sceptre called the “was”. Ptah has three gifts for a dead king and can deliver them all in a single gesture.',
    source: 'Ptah and his composite staff', url: 'https://en.wikipedia.org/wiki/Ptah',
  },
  {
    at: [.56, 1.71, Z+.78], normalAxis:'z', zoom: 1.13, view: [.54, eye, 2.17],
    title: 'A door painted shut', label: 'Entrance steps', kind: 'Field account',
    translation: '“Anyone would conclude, that the tomb ended with the pit.”',
    story: 'In October 1817 Giovanni Belzoni stopped at a pit nine metres deep just beyond these steps. Across the gap, someone had broken a small hole through a painted wall. His party made a bridge of two beams.\n\nWhere rainwater had trickled in, an old rope crumbled at a touch. The rope inside the wall was still strong. Behind it lay this entire hall.',
    source: 'Giovanni Belzoni · Account, pp. 73–75', url: book(74),
  },
  {
    at: [-.37, 2.48, 1.37], zoom: 1.78, view: [.76, eye, 1.36],
    title: 'Two names, one king', label: 'Hathor · First pillar', kind: 'Royal names',
    translation: 'Menmaatre, “The order of Ra endures”. Seti Merenptah, “Seti, beloved of Ptah”.',
    story: 'The red sun at the top of the right oval gives you Ra. Just beneath it sits Maat, the goddess of truth and justice. Together with the sign below, they spell the name Seti took as king. The other oval, or cartouche, holds his personal name. Both names fit in the space above a single head.',
    source: 'Peter Lundström · Royal names of Seti I', url: 'https://pharaoh.se/ancient-egypt/pharaoh/seti-i/',
  },
  {
    at: [-.37, 2.16, 1.125], zoom: 1.09, view: [.95, eye, 1.25],
    title: 'The West has arms', label: 'Hathor · First pillar', kind: 'Divine name',
    translation: 'Imentet, “the West”.',
    story: 'A tiny bird perches high above the woman’s hair. Its tall stand forms part of the emblem of the West.\n\nAt Thebes you could watch the sun sink behind the same western hills where families buried their dead. Here the destination itself reaches out to Seti. Hathor, appearing as the goddess of the West, takes him into her arms as she would a child.',
    source: 'Hathor as goddess of the West', url: 'https://en.wikipedia.org/wiki/Hathor#Afterlife',
  },
  {
    at: [-X+.02, 1.52, .12], zoom: 1.01, view: [.55, eye, .05],
    title: 'The river between the lines', label: 'Book of Gates · Stair wall', kind: 'Scene layout',
    translation: 'Far bank above, river in the middle, near bank below.',
    story: 'Imagine standing on the bank of the Nile. The nearest people are low in your view. On the other side of the water a second crowd stands higher up. You can read the three strips of this wall that way. The middle one leaves a channel for the sun god’s boat. Even here, deep under the desert, Ra travels by river.',
    source: 'Sir John Soane’s Museum · Reading the registers', url: soane,
  },
  {
    at: [-X+.02, 2.43, 1.19], zoom: 1.28, view: [-2.22, eye, 1.38],
    title: 'A field of your own', label: 'Book of Gates · Upper register', kind: 'Parallel text',
    translation: '“Take the cord, draw it tight and mark out the fields of the West.”',
    story: 'There is enough slack in this line to make a neat spiral between each pair of men. Now imagine them pulling it taut.\n\nThese are surveyors, and the people waiting for a plot of land have already died. In the text on Seti’s stone coffin, Ra orders the gods to give the blessed their fields. The harvest will supply their offerings.',
    source: 'Book of Gates · Surveyors, pp. 149–150', url: book(150),
  },
  {
    at: [-X+.024, 1.49, -.93], zoom: 1.29, view: [-2.18, eye, .49],
    title: 'The last coil', label: 'Book of Gates · Middle register', kind: 'Parallel text',
    translation: '“Give the serpent no way to escape, so that I may pass.”',
    story: 'Follow that curling line through the pale figures. Each bearer holds a section of the same enormous snake. It can travel all the way to the next gate. There the gods must hold it fast while Ra sails through.\n\nThe text on Seti’s coffin adds an extraordinary detail about the nine bearers. What feeds them is the sound of Ra’s voice.',
    source: 'Book of Gates · The bearers, pp. 144–145', url: book(144),
  },
  {
    at: [-X+.02, .56, -3.11], zoom: 1.89, view: [-2.14, eye, .48],
    title: 'How long is a life?', label: 'Book of Gates · Lower register', kind: 'Parallel text',
    translation: '“Those who make firm the span of life.”',
    story: 'At the far end of the line, the measuring cord lifts its head. It’s alive. The men in the top row use an ordinary rope to measure fields. Down here the gods use a snake to measure days.\n\nEven after death a soul could face a deadline. These gods decide how much time remains for those condemned to destruction.',
    source: 'Book of Gates · Measuring life, pp. 155–156', url: book(155),
  },
  {
    at: [-1.97, 2.58, Z-.02], normalAxis:'z', zoom: 1.48, view: [-2.06, eye, 2.38],
    title: 'Where hours are born', label: 'Book of Gates · Entrance wall', kind: 'Parallel text',
    translation: '“The place where the hours are born.”',
    story: 'A star hangs in front of each man, low enough to touch. Their hands close around a rope. A fuller version on Seti’s coffin shows two strands looping around twelve gods, one star apiece.\n\nThe sun has twelve hours to make its way through the night. Here you can almost see time taking shape, one loop and one star at a time.',
    source: 'Book of Gates · Star bearers, pp. 205–210', url: book(209),
  },
  {
    at: [-1.07, 2.31, -.91], normalAxis:'z', zoom: 1.38, view: [-.98, eye, .25],
    title: 'A falcon wears the sun', label: 'Solar god · Rear pillar', kind: 'Possible identification',
    translation: 'Ra-Horakhty, “Ra, Horus of the Two Horizons”.',
    story: 'The disk balances on the head of a bird with a sharply hooked beak. Together they suggest Ra-Horakhty, a form of the sun god who combines Ra with the falcon Horus.\n\nHis name spans both ends of a day. To get from the western horizon back to the eastern one, he has a whole night’s journey ahead of him.',
    source: 'Ra and the falcon Horus', url: 'https://en.wikipedia.org/wiki/Ra',
  },
  {
    at: [-.37, 2.60, -1.28], zoom: 1.95, view: [.91, eye, -1.38],
    title: 'When a bird means “son”', label: 'Isis · Rear pillar', kind: 'Royal title',
    translation: 'Sa Ra, “Son of Ra”.',
    story: 'What is a duck doing above a king’s name? The bird just above the left cartouche writes the sound sa, the Egyptian word for son. The disk beside it gives you Ra. In two tiny pictures the sculptor has given Seti a second father. On earth he was the son of Ramesses I. Here he is a child of the sun.',
    source: 'Royal titulary · The personal name', url: 'https://en.wikipedia.org/wiki/Ancient_Egyptian_royal_titulary#Personal_name_(nomen)',
  },
  {
    at: [-.69, 2.24, -1.97], normalAxis:'z', zoom: 1.4, view: [-.81, eye, -3.47],
    title: 'The son takes the crown', label: 'Crowned falcon · Rear pillar', kind: 'Symbol',
    translation: 'The double crown of Upper and Lower Egypt.',
    story: 'A tall white crown rises from a red one. Even the little curl at the front belongs to the royal headgear. A falcon wearing both crowns evokes Horus, the son who won his father Osiris’s throne.\n\nWhen Seti died, a living son had to put on the crown in his place. We know him as Ramesses the Great.',
    source: 'Horus and Egyptian kingship', url: 'https://en.wikipedia.org/wiki/Horus',
  },
  {
    at: [.01, 1.88, -Z+.02], normalAxis:'z', zoom: .97, view: [.03, eye, -2.52],
    title: 'A king in linen', label: 'Osiris · Rear wall', kind: 'Royal emblems',
    translation: 'The crook and flail of Osiris.',
    story: 'Almost the whole body disappears inside a tight white wrapping. The hands still hold the royal insignia across his chest. Osiris had been murdered by his brother and restored by Isis, yet he never returned to govern Egypt.\n\nHis son Horus inherited that kingdom. Osiris took another throne, among the dead. For a pharaoh facing burial, that was a promising precedent.',
    source: 'Osiris · Myth and royal insignia', url: 'https://en.wikipedia.org/wiki/Osiris',
  },
  {
    at: [1.29, 1.68, -Z-3.815], normalAxis:'z', zoom: 1.15, view: [1.29, eye, -3.18],
    title: 'The drawing room', label: 'Gate to chamber Fa', kind: 'Field account',
    translation: '“You would think they had been drawn only the day before.”',
    story: 'In 1817 Giovanni Belzoni christened the chamber beyond this gate the “drawing-room”. Once your eyes adjust, you can see why. The artists left their figures in outline.\n\nCompare those faint lines with the faces carved and painted on the pillars here. In the next room you can catch the draughtsman at a stage of work the sculptor would usually cover up.',
    source: 'Giovanni Belzoni · Account, p. 75', url: book(75),
  },
  {
    at: [1.90, 1.72, -1.97], normalAxis:'z', zoom: .86, view: [1.9, eye, -3.62],
    title: 'The jackal’s embrace', label: 'Anubis · Rear pillar', kind: 'Symbol',
    translation: 'Ankh, “life”.',
    story: 'A jackal near a grave was a frightening sight. Scavengers could dig into a shallow burial and scatter the bones. One explanation for the shape of Anubis is that Egyptians turned the very animal they feared into a protector of the body.\n\nHere the god of embalming draws Seti close. Beneath his elbow hangs a small looped cross, the sign for life.',
    source: 'Anubis · Origins and protection of graves', url: 'https://en.wikipedia.org/wiki/Anubis#History',
  },
  {
    at: [X-.02, 2.42, -.12], zoom: 1.45, view: [2.16, eye, -.04],
    title: 'Heads without bodies', label: 'Book of Gates · Upper register', kind: 'Parallel text',
    translation: '“Drive back Apep when the heads emerge from him.”',
    story: 'At first the little faces between the men seem to belong to people standing farther away. Try to find their shoulders. The heads grow straight from a serpent’s body.\n\nOn Seti’s stone coffin, the sun god gives his defenders a narrow window to strike. As the heads emerge from Apep, they must force them back into his coils so the sun can pass.',
    source: 'Book of Gates · Apep, pp. 203–205', url: book(205),
  },
  {
    at: [X-.02, 1.54, .51], zoom: 1.18, view: [2.40, eye, .17],
    title: 'The keepers of a secret', label: 'Book of Gates · Middle register', kind: 'Parallel text',
    translation: '“Those whose hands and arms are hidden.”',
    story: 'Most people on these walls are busy with their hands. They hold staffs, stretch ropes, embrace a king. Here the outline of each figure closes up around the waist. Neither hand shows.\n\nThe parallel scene on Seti’s coffin gives these figures a place ahead of the team towing the solar boat. What do they hold? The text says they keep the mystery of the sun god himself.',
    source: 'Book of Gates · Hidden hands, pp. 195–196', url: book(196),
  },
  {
    at: [X-.02, .60, -.29], zoom: 1.05, view: [2.25, eye, .04],
    title: 'The bed with twenty-four legs', label: 'Book of Gates · Lower register', kind: 'Parallel text',
    translation: '“Gather your bones … Open your eyes and see the light.”',
    story: 'Those curved legs under the sleepers belong to a very odd bed. On Seti’s coffin the full scene shows a single serpent with twenty-four lion legs, a pair for each sleeping god.\n\nRa calls them awake. His instructions get surprisingly practical. They must undo their bandages, take off their wigs and gather their bodies together. Bread and beer await them.',
    source: 'Book of Gates · The sleepers, pp. 210–217', url: book(217),
  },
  {
    at: [1.91, 1.79, -.91], normalAxis:'z', zoom: .96, view: [2.06, eye, .30],
    title: 'The price of a souvenir', label: 'Damaged relief · Rear pillar', kind: 'Conservation',
    translation: 'A “squeeze” was a mould taken directly from a relief.',
    story: 'Where the painting breaks off, imagine pressing paper against the carved surface and peeling it away. Visitors to Seti’s tomb once did just that to make souvenirs. Some moulds still carry the ancient colour that came away with them.\n\nWe cannot tell what caused this particular loss. We do know that elsewhere in the tomb repeated copying stripped the paint away entirely.',
    source: 'Factum Foundation · Recording Seti’s tomb', url: factum,
  },
  {
    at: [1.41, 2.19, 1.11], zoom: 1.17, view: [.19, eye, 1.19],
    title: 'A name worn as a crown', label: 'Nephthys · First pillar', kind: 'Divine name',
    translation: 'Nebet-hut, “Lady of the House”.',
    story: 'Take the basket off this goddess’s head and you would lose half her name. The basket writes “lady”. The enclosure beneath it supplies “house”. Say them together and you have Nebet-hut, the goddess we call Nephthys by way of Greek. In the story of Osiris, she joined her sister Isis in mourning him. Here both sisters watch over Seti from separate pillars.',
    source: 'Nephthys · Name and headdress', url: 'https://en.wikipedia.org/wiki/Nephthys#Etymology',
  },
  {
    at: [2.00, 2.10, 1.81], normalAxis:'z', zoom: 1.68, view: [1.99, eye, 3.24],
    title: 'A cobra at eye level', label: 'Royal headdress · First pillar', kind: 'Symbol',
    translation: 'Iaret, “rearing cobra”, also called the uraeus.',
    story: 'Just above the bridge of Seti’s nose a tiny cobra rears up. Its hood points out into the space between the two faces. Anyone approaching the king had to meet the snake first. The cobra was a form of the goddess Wadjet, protector of Lower Egypt. Here she stands guard even as a goddess reaches out to touch the king.',
    source: 'Uraeus · Royal protection', url: 'https://en.wikipedia.org/wiki/Uraeus',
  },
  {
    at: [-.76, H-.02, -.68], normalAxis:'y', zoom: 1.29, view: [-.70, eye, .15],
    title: 'Stars that never set', label: 'Painted ceiling', kind: 'Sky imagery',
    translation: 'The “Imperishable Stars” of the Pyramid Texts.',
    story: 'Someone painted a night sky inside a mountain. The stars fall into orderly rows, each with five points. Centuries before Seti, royal funerary texts already imagined a dead king rising to join the Imperishable Stars.\n\nFrom Egypt, stars close to the north celestial pole can circle all night without ever slipping below the horizon. What better company for a king who hoped to live forever?',
    source: 'Egyptian astronomy · The Pyramid Texts', url: 'https://en.wikipedia.org/wiki/Egyptian_astronomy',
  },
  {
    at: [-2.22, -1.50, -2.55], normalAxis:'y', zoom: .90, view: [-3.13, eye, .54],
    title: 'One last name in the stone', label: 'Descent to the burial chamber', kind: 'Later inscription',
    translation: 'G BELZONI, carved into the rim of Seti’s sarcophagus.',
    story: 'Follow these stairs in the real tomb and eventually you reach the room that held Seti’s stone coffin. The carvers thinned its sides to just 2.5 centimetres in places and covered them with the Book of Gates.\n\nThe coffin is now in London. On its rim, among all those ancient signs, Giovanni Belzoni cut his own name. For reasons still unknown, he carved the N backwards.',
    source: 'Sir John Soane’s Museum · Seti’s sarcophagus', url: soane,
  },
]
