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
const names = 'west isis staff disk nephthys sun lost lost2 back jackal white people measures osiris offering barque unfinished stair stars floor wood'.split(' ')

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
    t.name = name
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 6
    if (['floor','wood','stars'].includes(name))
      t.wrapS = t.wrapT = name === 'stars' ? T.MirroredRepeatWrapping : T.RepeatWrapping
    textures[name] = t
  }))

  const batches = new Map()
  const fittings = []
  const periodLight = []
  function era(ancient) {
    for (const mesh of fittings) mesh.visible = !ancient
    for (const [geometry,today,earlier] of periodLight) {
      const color = geometry.attributes.color
      color.array.set(ancient ? earlier : today)
      color.needsUpdate = true
    }
    scene.userData.refresh = true
  }
  // Vertices share a world-space light model, so there are no light seams
  // between adjacent wall panels. Keep the mobile draw count per texture.
  function bake(g, name, light, tint = warm, uv = [1,1,0,0]) {
    const {position:p, uv:t} = g.attributes
    const colors = new Float32Array(3*p.count)
    for (let i=0; i<p.count; ++i) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i), u=t.getX(i), v=t.getY(i)
      const k=typeof light === 'number' ? light : light(x,y,z,u,v)
      for (let j=0; j<3; ++j) colors[3*i+j] = tint[j]*k
      const step = name==='floor' && g.type==='BoxGeometry'
      const face = step ? g.attributes.normal.getY(i) : 0
      if (step) {
        // The stone tread catches light from above. Reproject onto its
        // top face to avoid stretching the side texture over the step.
        const f = .69+.60*face
        for (let j=0; j<3; ++j) colors[3*i+j] *= f
      }
      if (name==='wood') {
        const normal = g.attributes.normal
        const f = 1+.42*normal.getY(i) + .18*normal.getX(i)
        colors[3*i] *= f*1.78
        colors[3*i+1] *= f*.93
        colors[3*i+2] *= f*.58
      }
      if (abs(face)>.5) t.setXY(i, x*.48+.22,z*.48+.39)
      else t.setXY(i, u*uv[0]+(uv[2]||0), v*uv[1]+(uv[3]||0))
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
  // The matched solar boat photograph covers the two upper registers
  // facing the descent. The lower strip is still comparative scenery.
  panel('barque',-2.22,2.05,Z,3.30,2.14,PI)
  panel('offering',-2.22,.49,Z,3.30,.98,PI,wallLight,[1,.314,0,0])
  panel('offering',2.78,H/2,Z,2.18,H,PI)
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
  // A recessed masonry closure and stone treads remain when the modern
  // entrance photograph, railings and timber covers are hidden.
  panel('unfinished',.56,1.70,Z+.82,2.26,2.12,PI,.19,[.44,.37,.44,0])
  panel('stair',.56,1.70,Z+.8,2.26,2.12,PI,.92)
  for(let i=0;i<4;i++) {
    box(.56,.08*(i+1)-.006,3.33+.248*i,1.19,.16*(i+1),.25,'floor',.76,[1,.93,.82])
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
    // The weathered lip is slightly bevelled so the edge remains visible
    // when looking down the unrailed stairs by lamplight.
    box(-2.75,y-.088,z,2.247,.162,.252,'floor',(.56+.055*cos(i*2.87))*exp(y*.34),pale)
    box(-2.75,y-.033,z-.117,2.247,.043,.043,'floor',.14*exp(y*.34),pale,-.72)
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
    mat.name = mesh.name
    const modern = !name || name==='wood' || name==='stair'
    mat.userData.artwork = !modern && name!=='floor'
    if (modern) fittings.push(mesh)
    else {
      // The contact shadows in the visitor room follow its lamp surrounds.
      // Recalculate them at the actual stone edges when the fittings go away.
      const geometry=mesh.geometry
      const {color,position}=geometry.attributes
      const earlier=color.array.slice()
      for (let i=0;i<position.count;i++) {
        const x=position.getX(i), y=position.getY(i), z=position.getZ(i)
        const edge=max(0,min(X-abs(x), Z-abs(z)))
        const p=pillarDist(x,z,.50)
        let factor=1
        if (name==='floor') {
          if (abs(y)<.0001) {
            const falloff=.30+.70*(1-exp(-11*min(p,edge)))
            const light=(.165+.019*sin(2.7*x+z)+.013*cos(3.7*z-x))*falloff
            for(let j=0;j<3;j++) earlier[3*i+j]=warm[j]*light
          } else if (y<-.02 && z<.1) factor=.65
        } else if (name==='stars') {
          factor=min(1.5,.72/max(.01,color.getX(i)))
        } else if (y>=0 && abs(z)<=Z+.01) {
          const foot=.36+.64*(1-exp(-7*y))
          const ambient=.52+.31*exp(-.63*(y-1.72)**2)
          factor=foot*min(1.65,ambient/max(.02,color.getX(i)))
        }
        for(let j=0;j<3;j++) earlier[3*i+j]*=factor
      }
      periodLight.push([geometry,color.array.slice(),earlier])
    }
    scene.add(mesh)
    geos.forEach(g=>g.dispose())
  }

  return {scene, spawn:[.78,eye,2.92], yaw:.64, pitch:.06, area:'Pillared chamber F', move, points, visible, era}
}

// Stories distinguish painted details, parallel scenes on the sarcophagus
// and later accounts. See notes/kv17.md for editions and image coverage.
const book = page => 'https://archive.org/details/the-egyptian-heaven-and-hell-vol-2/page/'+page+'/mode/1up'
const photo = id => 'https://thebanmappingproject.com/images/'+(typeof id==='number' ? id+'jpg' : id)
const glossary = term => 'https://thebanmappingproject.com/glossary/'+term
const soane = 'https://collections.soane.org/object-m470'
const points = [
  {
    at: [-.90, 2.082, 1.81], normalAxis:'z', zoom: 1.53, view: [-.90, eye, 3.35],
    title: 'One more breath', label: 'Ptah · First pillar', kind: 'Three signs',
    translation: 'Ankh, “life”. Djed, “stability”. Was, “power”.',
    story: 'When Pharaoh Seti I died more than 3,200 years ago, embalmers prepared his body for burial. But how could he eat, speak or breathe again? Priests performed a ceremony called the Opening of the Mouth to restore those powers. Artists pictured it in a passage just beyond this hall.\n\nSeti is the man on the right. Facing him is Ptah, the god of craftsmen. Follow the staff in Ptah’s hands to the little loop that almost touches the king’s nostrils. It belongs to an ankh, the Egyptian sign for life. Ptah is offering Seti his next breath.\n\nThe artists who carved their patron god fitted two more gifts into his staff. The stacked crossbars form a djed pillar, a sign of stability. The long sceptre below, called a “was”, stands for power.',
    source: 'Theban Mapping Project · Ptah’s staff', url: glossary('ptah'),
    related: [
      ['See Ptah and Hathor on two faces of this pillar', photo('udvvok00439')],
      ['See the priests opening the king’s mouth and eyes', photo('udvvok00473')],
    ],
  },
  {
    at: [-1.045, 0.893, 1.81], normalAxis:'z', zoom: 1.35, view: [-1.11, eye, 3.04], secondary:true,
    title: 'What the god stands on', label: 'Ptah’s pedestal · First pillar', kind: 'Word sign',
    translation: 'Maa kheru, “true of voice” or “justified”.',
    story: 'Why give the god of stoneworkers a platform with one end cut off at an angle? Follow the dark line just under Ptah’s toes. Where the foot of his staff meets the base, the edge slopes down like a little ramp.\n\nThe shape was also a sign in Egyptian writing. A scribe could use it in the word for truth. Artists often gave Ptah this base, and one of his titles was Lord of Truth.\n\nFor Seti, much depended on the verdict when the gods judged him after death. If he passed, a scribe could add two words to his name. The first could use that same sloping platform. Together they meant “true of voice”.',
    source: 'Ancient Egypt Online · The shape of Ptah’s pedestal', url: 'https://ancientegyptonline.co.uk/ptah/',
    related: [
      ['See the sign under an Egyptian name', 'https://en.wikipedia.org/wiki/Maa_Kheru'],
      ['Explore the titles of Ptah, Lord of Truth', 'https://en.wikipedia.org/wiki/Ptah#Epithets'],
    ],
  },
  {
    at: [-0.78, 2.976, 1.81], normalAxis:'z', zoom: 2.15, view: [-0.74, eye, 3.55], secondary:true,
    title: 'A house built of reeds', label: 'Reed border · First pillar', kind: 'Architecture',
    translation: 'Kheker, a frieze of tied bundles of reeds.',
    story: 'Imagine trying to build a wall with plants from a riverbank. You could bind the reeds into mats, tie the loose ends into neat bundles, then coat them with mud and paint. What would the top edge look like?\n\nFollow the row of narrow shapes just under the stars. Each swells at the top and pinches in where a cord would hold the bundle together. Egyptologists call this border a kheker frieze.\n\nThe builders here had solid rock overhead. They still gave the king’s underground rooms a detail you might have recognised from a much older kind of home.',
    source: 'Theban Mapping Project · The kheker frieze', url: glossary('kheker-frieze'),
    related: [
      ['See the border continue around the corner of the pillar', photo('udvvok00439')],
      ['See how bundles of reeds gave stone columns their shape', 'https://en.wikipedia.org/wiki/Ancient_Egyptian_architecture#Columns'],
    ],
  },
  {
    at: [.56, 1.71, Z+.78], normalAxis:'z', zoom: 1.13, view: [.54, eye, 2.17],
    title: 'A door painted shut', label: 'Entrance steps', kind: 'Field account',
    translation: '“Anyone would conclude, that the tomb ended with the pit.”',
    story: 'In October 1817, Egyptian workers digging in the Valley of the Kings cleared a way into this tomb. The Italian explorer Giovanni Belzoni squeezed along a passage so full of rubble that he had to enter just under the ceiling. Farther along, he came to the edge of a deep shaft.\n\nThat shaft, just beyond these steps, drops about nine metres. The builders had sealed the doorway on its far side, plastered it and painted it to match the walls. Someone had broken a small hole through it. An old rope hung from the opening.\n\nThe next day the party bridged the pit with two long beams. On the side exposed to rainwater, one old rope crumbled at a touch. The rope behind the painted wall was still strong. When the explorers got through the hole, they were standing in this hall.',
    source: 'Belzoni’s account of crossing the pit, pp. 72–75', url: book(74),
    related: [
      ['See the modern bridge over the shaft', photo(16232)],
      ['How a circus strongman came to excavate in Egypt', glossary('belzoni-giovanni-battista')],
    ],
  },
  {
    at: [1.48, 1.46, 1.81], normalAxis:'z', zoom: 0.84, view: [0.58, eye, 3.01], secondary:true,
    title: 'The rock they left behind', label: 'Corner of the first pillar', kind: 'Survey',
    translation: 'The pillars average 99 centimetres across.',
    story: 'How did the builders get four enormous blocks through that narrow doorway? They never had to move them. As the workmen cut the hall into the mountain, they left four squares of rock standing to hold up the roof.\n\nThat took planning. Cut too far into one side and you could hardly push the pillar back into place. Each one averages just under a metre across, close to two Egyptian royal cubits.\n\nYou can try the smaller divisions of their measuring stick with your own hand. Four finger widths made a palm. Seven palms made a cubit. Now count how many palms would take you around a single pillar.',
    source: 'Theban Mapping Project · Dimensions of chamber F', url: 'https://thebanmappingproject.com/tombs/kv-17-sety-i#chamber--5629',
    related: [
      ['Convert fingers and palms into royal cubits', glossary('cubit')],
      ['Visit the village where the tomb builders lived', 'https://en.wikipedia.org/wiki/Deir_el-Medina#Village'],
    ],
  },
  {
    at: [-.37, 2.48, 1.37], zoom: 1.78, view: [.76, eye, 1.36],
    title: 'Two names, one king', label: 'Hathor · First pillar', kind: 'Royal names',
    translation: 'Menmaatre, “The order of Ra endures”. Seti Merenptah, “Seti, beloved of Ptah”.',
    story: 'In his temple at Abydos, Seti stands beside his son, the future Ramesses II. The young prince holds rolls of papyrus, ready to recite an offering for the kings of Egypt. Two long rows of royal names face him. The last of the 76 names belongs to his father.\n\nTo find it, start with the two ovals on this pillar. Each oval, called a cartouche, encloses a royal name. The one on the left gives Seti’s personal name. The right holds Menmaatre, the name he took when he became king. That’s the one the prince would read at Abydos.\n\nInside it, a red sun disk stands for Ra, the sun god. Below sits Maat, the goddess of truth and justice. Her presence spells out a king’s duty to keep the world in order.',
    source: 'Peter Lundström · Seti’s names in hieroglyphs', url: 'https://pharaoh.se/pharaohs/Seti-I/',
    related: [
      ['Find Seti at the end of the Abydos king list', 'https://pharaoh.se/kinglists/abydos/'],
      ['Meet Maat, goddess of justice and order', glossary('maat')],
    ],
  },
  {
    at: [-0.806, 2.708, 0.75], normalAxis:'z', zoom: 2.12, view: [-0.86, eye, -0.48], secondary:true,
    title: 'Which way is the bird looking?', label: 'Bird over the king’s name · First pillar', kind: 'Reading direction',
    translation: 'A bird facing right usually marks a text read from the right.',
    story: 'You can find the beginning of an Egyptian inscription before you know a single word. Start with the little bird perched above the oval frame. Find its beak and the much longer sweep of its tail.\n\nA scribe could arrange the same words from left to right or right to left. As a rule the animals and people in the writing face the reader coming towards them. If a bird looks right, start on the right. In a vertical column, begin at the top.\n\nTry this again on a pillar where Seti faces a goddess. Their captions can turn to face each other, just as the two people do.',
    source: 'Egyptian hieroglyphs · Direction of writing', url: 'https://en.wikipedia.org/wiki/Egyptian_hieroglyphs#Phonetic_reading',
    related: [
      ['Try reading the columns over Seti and Hathor', photo(10066)],
      ['Compare the direction of the birds above Isis', photo(10067)],
    ],
  },
  {
    at: [-.37, 2.16, 1.125], zoom: 1.09, view: [.95, eye, 1.25],
    title: 'The West has arms', label: 'Hathor · First pillar', kind: 'Divine name',
    translation: 'Imentet, “She of the West”.',
    story: 'Once a year, during the Beautiful Feast of the Valley, a procession crossed the Nile at Thebes, the city we now call Luxor. People carried statues of gods and kings from the east bank to visit the temples of dead rulers on the west bank.\n\nEvery evening the sun made a journey in the same direction, disappearing behind the hills where families buried their dead. Every morning it returned. Egyptians hoped the people they loved could also come back to life.\n\nThe woman holding Seti wears a tiny bird on a tall stand above her hair. This is the emblem of the West. Here the place itself has come to meet him in the form of Hathor, a goddess who welcomes the dead as her children.',
    source: 'Hathor’s welcome to the dead', url: 'https://en.wikipedia.org/wiki/Hathor#Afterlife',
    related: [
      ['See Seti in Hathor’s embrace on the original pillar', photo(10066)],
      ['Follow the festival procession across the Nile', glossary('beautiful-feast-valley')],
    ],
  },
  {
    at: [-0.37, 1.13, 1.12], zoom: 1.35, view: [0.51, eye, 1.09], secondary:true,
    title: 'A dress made of beads', label: 'Hathor’s dress · First pillar', kind: 'Dress',
    translation: 'A repeating pattern like a net of beads.',
    story: 'If Hathor stepped away from the king, would her dress make a sound? The tiny circles covering her skirt run in orderly rows. One way to get that effect in real life was to string hundreds of beads together.\n\nAt a site called Qau, archaeologists found a remarkable outfit in grave 978. Long before Seti’s reign, someone had threaded little blue and black cylinders of glazed material into a net that could fit over a body.\n\nThe painter leaves us guessing whether Hathor wears beads or a pattern worked into cloth. The dress from Qau lets us imagine the weight and rustle of one possibility.',
    source: 'The beaded dress from grave 978 at Qau', url: 'https://en.wikipedia.org/wiki/Clothing_in_ancient_Egypt#Women',
    related: [
      ['Examine the full length of Hathor’s dress', photo(10066)],
      ['Discover how quartz sand became glazed faience', glossary('faience')],
    ],
  },
  {
    at: [-0.78, 2.066, 0.75], normalAxis:'z', zoom: 1.46, view: [-0.9, eye, -0.49], secondary:true,
    title: 'Stripes that turn a corner', label: 'Headcloth · First pillar', kind: 'Royal dress',
    translation: 'Nemes, the striped cloth worn by a king.',
    story: 'Follow the stripes down the side of Seti’s head. Behind his ear they turn a corner and run down over his shoulder. If you’ve seen the gold mask of Tutankhamun, you’ve seen this trick before.\n\nArtists show both kings in a royal headcloth called a nemes. It covered the forehead and tied behind the head. Two flaps hung in front, one on either side of the chest. Stripes let the artist show how the fabric changes direction as it folds.\n\nTutankhamun’s goldsmith faced a different problem. To make those stripes stand out against gold, the maker of his mask used blue glass.',
    source: 'Theban Mapping Project · How a nemes was worn', url: glossary('nemes'),
    related: [
      ['Compare the headcloths of several kings', 'https://en.wikipedia.org/wiki/Nemes'],
      ['See the blue glass stripes on Tutankhamun’s mask', 'https://en.wikipedia.org/wiki/Mask_of_Tutankhamun#Design_and_composition'],
    ],
  },
  {
    at: [-X+.02, 1.52, -0.422], zoom: 1.01, view: [.55, eye, .05],
    title: 'The river between the lines', label: 'Book of Gates · Stair wall', kind: 'Scene layout',
    translation: 'Far bank above, river in the middle, near bank below.',
    story: 'In Seti’s Egypt a boat could carry you between towns, past fields and temples, with people going about their business on both banks. Egyptians gave the sun god Ra a river to travel on, too.\n\nAt sunset Ra entered the world of the dead by boat. He had twelve hours to get back to the eastern horizon. With every hour came a new gate, guarded by snakes. To get through, he needed to know the right words.\n\nThis wall tells part of that voyage in a series of pictures and texts we call the Book of Gates. From between the pillars, you can follow the route without seeing a drop of blue water. The middle row marks the course of the boat. Above it is the far bank. Below it is the near one.',
    source: 'Sir John Soane’s Museum · Reading the river scenes', url: soane,
    related: [
      ['Meet Ra and his crew in their boat', photo(10072)],
      ['See the guarded gate on the entrance wall', photo(15497)],
    ],
  },
  {
    at: [-X+.02, 2.43, 0.513], zoom: 1.38, view: [-2.22, eye, .72],
    title: 'A field of your own', label: 'Book of Gates · Upper register', kind: 'Parallel text',
    translation: '“Take the cord, draw it tight and mark out the fields of the West.”',
    story: 'What would you eat if you had to live forever? People who depended on the harvest along the Nile had a practical answer. First, you needed some good land.\n\nThe men in this row are surveyors. Between each pair, the painter has shown the slack in a measuring cord rolled into a spiral. In a second version of the scene carved on Seti’s stone coffin, the sun god Ra tells them to pull that line tight and mark out fields for the dead. The crops will supply their food.\n\nThen came the question of who would work those fields. Egyptians sometimes put little figures called shabtis in their tombs to do the work for them. Some even came equipped with miniature digging tools and baskets.',
    source: 'Book of Gates · The surveyors, pp. 149–150', url: book(150),
    related: [
      ['Trace the cord above the coils of the serpent', photo('udvvok00432')],
      ['Explore the tools and servants packed for the next life', 'https://thebanmappingproject.com/articles/funerary-equipment'],
    ],
  },
  {
    at: [-X+.02, 2.22, -2.082], zoom: 1.73, view: [-2.15, eye, 0.42], secondary:true,
    title: 'A fair measure', label: 'Feathers · Stair wall', kind: 'Parallel text',
    translation: '“What is right is the cord in Ament.”',
    story: 'One farmer moves a boundary a hand’s width. His neighbour loses a strip of land all the way down a field. To decide what belongs to whom, you need an honest person at each end of the measuring line.\n\nBelow the coiled rope are three shapes like upright feathers. A feather could stand for Maat, the Egyptian idea of justice. A passage on Seti’s stone coffin makes the connection between measuring and judging unusually clear.\n\nIn Ament, the western land of the dead, the sun god Ra tells the surveyors that their cord stands for what is right. Even in the next world, a family’s claim to its land depends on a fair measurement.',
    source: 'Seti’s coffin · Justice and the measuring cord, p. 150', url: book(150),
    related: [
      ['Find the coiled measuring rope on the tomb wall', photo('udvvok00432')],
      ['Meet Maat, the goddess who wore a feather', glossary('maat')],
    ],
  },
  {
    at: [-X+.024, 1.49, -1.339], zoom: 1.29, view: [-2.18, eye, .49],
    title: 'The last coil', label: 'Book of Gates · Middle register', kind: 'Parallel text',
    translation: '“Give the serpent no way to escape, so that I may pass.”',
    story: 'Every night the sun god Ra sails through the world of the dead. At each gate along the way he needs help from the gods who live there. The pale figures in this scene must let Ra’s boat through and keep a giant snake from following it.\n\nTrace the dark line from one figure to the next. Each of those great loops belongs to the same animal. In the version carved on Seti’s stone coffin, nine gods carry it. As Ra approaches he tells them to hold it fast and leave it no way to escape.\n\nThe inscription goes on to explain how the nine survive down here. They live on the sound of Ra’s voice. The moment they hear their orders is also the moment they are fed.',
    source: 'Book of Gates · The nine bearers, pp. 144–145', url: book(144),
    related: [
      ['Study the snake’s scales in a close photograph', photo('udvvok00433')],
      ['Meet Mehen, a snake who protected the sun god', glossary('mehen-serpent')],
    ],
  },
  {
    at: [-X+.02, 1.45, -3.463], zoom: 2.09, view: [-2.08, eye, 0.38], secondary:true,
    title: 'A reward for telling the truth', label: 'Beyond the serpent · Stair wall', kind: 'Parallel text',
    translation: '“There shall be breath to your nostrils.”',
    story: 'Just past the end of the snake a row of figures waits for the sun god to go by. What would you want from him if you had spent the night underground?\n\nA version of this procession on Seti’s coffin gives a surprisingly homely answer. Ra, the sun god, addresses people who spoke the truth while they were alive. He promises them air to breathe and a place to live near the judges who weigh people’s words.\n\nThe passage even gives a menu. There will be little cakes of bread to eat. And someone will pour out an offering of cool water for them.',
    source: 'Seti’s coffin · A promise for those who spoke the truth, p. 145', url: book(145),
    related: [
      ['Find the waiting figures beyond the snake', photo(15491)],
      ['Explore the twelve gates the sun must pass', glossary('book-gates')],
    ],
  },
  {
    at: [-X+.02, .56, -3.245], zoom: 1.89, view: [-2.14, eye, .48],
    title: 'How long is a life?', label: 'Book of Gates · Lower register', kind: 'Parallel text',
    translation: '“Those who make firm the span of life.”',
    story: 'In the top row of this wall a team of surveyors stretches a cord to measure fields. The men down here have taken up what looks like another cord. Follow it under the red disks to the right. Just beyond the last pair of hands, a snake lifts its head.\n\nA second version of this scene, carved on Seti’s stone coffin, explains what these gods do with a living measuring line. They set the number of days a soul may live in the world of the dead.\n\nBurial was only the beginning of the journey to eternal life. The dead still faced judgment. The text singles out the enemies of the sun god Ra for a terrible punishment. When the gods finish measuring out their time, those souls will be destroyed.',
    source: 'Book of Gates · Measuring a lifespan, pp. 155–156', url: book(155),
    related: [
      ['Find the snake’s head on the original wall', photo(15491)],
      ['See how the gods hold the measuring line', photo('udvvok00435')],
    ],
  },
  {
    at: [-X+.02, 0.55, -1.054], zoom: 1.76, view: [-2.34, eye, 0.51], secondary:true,
    title: 'Where the red came from', label: 'Red disks · Stair wall', kind: 'Paint',
    translation: 'Red ochre gets its colour from iron oxide.',
    story: 'How can a painter make red last for three thousand years? The round shapes in this row still hold a deep rusty red. That resemblance to rust gives us a clue to an Egyptian paint recipe.\n\nPainters used an earth called red ochre. Its colour comes from hematite, a mineral made of iron and oxygen. Ground into a powder and mixed with a binder to help it stick, the earth became paint.\n\nA photograph alone can’t tell us which pigment went into these circles. For a comparison, see the paintings in the nearby tomb of Nakht, where artists used ochre.',
    source: 'Ochre · Egyptian wall paintings at Thebes', url: 'https://en.wikipedia.org/wiki/Red_ochre#Ancient_Egypt',
    related: [
      ['Find the disks in a photograph of this wall', photo('udvvok00432')],
      ['Explore the materials painters used on tomb walls', 'https://en.wikipedia.org/wiki/Art_of_ancient_Egypt#Painting'],
    ],
  },
  {
    at: [2.946, 2.58, Z-.02], normalAxis:'z', zoom: 1.60, view: [2.92, eye, 2.51],
    title: 'Where hours are born', label: 'Book of Gates · Entrance wall', kind: 'Parallel text',
    translation: '“The place where the hours are born.”',
    story: 'In the nearby tomb of Ramesses VI there’s a chart of the night sky with a seated man beneath it. It suggests a way to tell the time. One person sat still while another watched the stars line up with his head and shoulders. At a particular hour a star might appear just above his left eye.\n\nSeti’s artists worked more than a century earlier. They gave the stars a part in the story of the sun god’s voyage through the night. See the little star in front of each man, just above the rope in his hands.\n\nOn Seti’s stone coffin a longer version shows the rope looping around twelve gods, one for each hour of the night. As the sun god arrives, the text calls this the place where the hours are born.',
    source: 'Book of Gates · The rope and the hours, pp. 205–210', url: book(209),
    related: [
      ['Learn how a seated observer helped tell the time', 'https://en.wikipedia.org/wiki/Egyptian_astronomy#New_Kingdom_Period'],
      ['See the seated men on the star chart in KV9', photo(16636)],
    ],
  },
  {
    at: [2.646, 2.383, Z-.02], normalAxis:'z', zoom: 1.78, view: [2.67, eye, 2.68], secondary:true,
    title: 'Three strokes and a star', label: 'Below the rope · Entrance wall', kind: 'Grammar',
    translation: 'Three strokes can mark a plural.',
    story: 'There’s a tiny star between each pair of men. Now go just below the rope at their waists. Three short strokes stand side by side. Would you read them as a number?\n\nThree strokes could mean the number three. They could also do a job English often gives to the letter s. A scribe could draw a single picture, add three marks and let you know that the word stood for a whole group.\n\nHere’s the catch. In Egyptian, two things could get a special ending all to themselves. A scribe could mark a pair with two strokes. To choose between “two”, “three” and “many”, we have to read the signs around them too.',
    source: 'Egyptian hieroglyphs · How scribes marked a plural', url: 'https://en.wikipedia.org/wiki/Egyptian_hieroglyphs#Grammatical_signs',
    related: [
      ['Compare the strokes with sign Z2', 'https://en.wikipedia.org/wiki/List_of_Egyptian_hieroglyphs'],
      ['See a coil of rope stand for the number one hundred', 'https://en.wikipedia.org/wiki/Egyptian_numerals'],
    ],
  },
  {
    at: [-1.07, 2.31, -.91], normalAxis:'z', zoom: 1.38, view: [-.98, eye, .25],
    title: 'A falcon wears the sun', label: 'Solar god · Rear pillar', kind: 'Possible identification',
    translation: 'Ra-Horakhty, “Ra, Horus of the Two Horizons”.',
    story: 'In the room where Seti was buried, the sun god sails in a boat with a crew of two. There he wears the horns of a ram. Here on the pillar the king comes face to face with a bird of prey.\n\nThe hooked beak is a clue to Horus, the falcon god of the sky. The disk balanced on his head belongs to Ra, the sun. Together they suggest a form called Ra-Horakhty. The two horizons in his name mark the places where the sun rises and sets.\n\nEgyptian artists could change a god’s appearance to show what he was doing. The falcon belongs to the open sky. The ram is the form Ra takes to travel among the dead at night.',
    source: 'Theban Mapping Project · Two forms of Ra', url: glossary('ra'),
    related: [
      ['See Seti offering wine to the falcon god', photo(16198)],
      ['Compare Ra’s appearance on the night boat', photo(15490)],
    ],
  },
  {
    at: [-0.86, 1.315, -0.91], normalAxis:'z', zoom: 1.35, view: [-0.88, eye, 0.22], secondary:true,
    title: 'Folding linen into a fan', label: 'Linen kilt · Rear pillar', kind: 'Dress',
    translation: 'Rows of fine pleats spread out from the waist.',
    story: 'A handful of fine lines fans out from the king’s waist. Trace them down to the hem. A painter could draw those folds in a few strokes. Getting real cloth to fall like that took a great deal more work.\n\nEgyptian weavers made linen from fibres inside the stems of flax plants. Once spun into fine thread, the fibres could be woven into a fabric so thin that another layer showed through.\n\nWealthy men wore carefully pleated kilts, sometimes with a stiff triangular apron in front. On the pillar the artist has given Seti a way to show off the skill of his weavers every time he takes a step.',
    source: 'Ancient Egyptian clothing · Kilts and aprons', url: 'https://en.wikipedia.org/wiki/Clothing_in_ancient_Egypt#Men',
    related: [
      ['Follow the making of linen from flax to thread', 'https://en.wikipedia.org/wiki/Linen#Production_method'],
      ['See a surviving Egyptian linen dress from Tarkhan', 'https://en.wikipedia.org/wiki/Tarkhan_dress'],
    ],
  },
  {
    at: [-.37, 2.60, -1.28], zoom: 1.95, view: [.91, eye, -1.38],
    title: 'When a bird means “son”', label: 'Isis · Rear pillar', kind: 'Royal title',
    translation: 'Sa Ra, “Son of Ra”.',
    story: 'Seti’s father was a soldier named Paramessu. He rose through the army, became a chief minister and eventually ruled Egypt as Ramesses I. When his son inherited the throne, royal tradition gave Seti a second father.\n\nYou can read the claim yourself. Find the duck and the little red disk just above the oval on the left. That oval is a cartouche, the frame around a king’s name. The two pictures outside it tell you how to introduce him.\n\nScribes could use a picture for the sound of a word. The duck gave them the sound sa, which also meant “son”. The disk stood for Ra, the sun god. Put them together and you have “Son of Ra”. Now you know which of Seti’s two names to expect when you see the duck on another pillar. The title introduces his personal name.',
    source: 'How the duck and sun spell the royal title', url: 'https://en.wikipedia.org/wiki/Ancient_Egyptian_royal_titulary#Personal_name_(nomen)',
    related: [
      ['Read the signs above Seti and Isis in the tomb', photo(10067)],
      ['Trace the rise of Seti’s father through the army', glossary('rameses-i')],
    ],
  },
  {
    at: [-0.37, 2.305, -1.68], zoom: 1.55, view: [0.75, eye, -1.62], secondary:true,
    title: 'The throne on her head', label: 'Isis · Rear pillar', kind: 'Divine name',
    translation: 'The throne gives the sounds st in the Egyptian name of Isis.',
    story: 'The little black shape above this woman’s hair is a seat viewed from the side. The back rises straight up from a low seat. The Egyptians used a picture of a throne to write part of the name Isis.\n\nHer son Horus had a claim to the real throne. His father, the god Osiris, had been killed by his own brother. In stories about the boy’s childhood, Isis hid him among the marshes of the Nile until he was old enough to challenge his uncle.\n\nHere she has her arms around Seti. The king has found the mother who once kept a future ruler alive.',
    source: 'Isis · The throne in her name', url: 'https://en.wikipedia.org/wiki/Isis#Name_and_origins',
    related: [
      ['See Isis holding her son Horus in a bronze statuette', 'https://www.clevelandart.org/art/1993.110'],
      ['Read how Isis protected Horus as a child', 'https://en.wikipedia.org/wiki/Isis#Mother_goddess'],
    ],
  },
  {
    at: [-0.37, 1.87, -1.211], zoom: 1.26, view: [0.45, eye, -1.27], secondary:true,
    title: 'How to make a collar curve', label: 'Beadwork · Rear pillar', kind: 'Jewellery',
    translation: 'Usekh, a broad collar.',
    story: 'Try laying a string of beads around the base of your neck. Now lay a second row below it. By the time you reach the outside edge of the king’s collar you’ll need a much longer string.\n\nAn Egyptian jeweller had to solve that problem over and over. A broad collar called a usekh could have many rows of brightly coloured beads, each threaded onto linen and fastened behind the neck.\n\nA man named Wah was buried with a beautiful example centuries before Seti. The actual threads and glazed beads survived. See how the jeweller made row after row follow the same smooth curve across his chest.',
    source: 'The broad collar of Wah · Beads on linen thread', url: 'https://en.wikipedia.org/wiki/Usekh_collar',
    related: [
      ['Examine Seti’s collar beside the matching one worn by Isis', photo(10067)],
      ['Explore the glazed material used for the beads', glossary('faience')],
    ],
  },
  {
    at: [-.69, 2.24, -1.97], normalAxis:'z', zoom: 1.4, view: [-.81, eye, -3.47],
    title: 'The son takes the crown', label: 'Crowned falcon · Rear pillar', kind: 'Symbol',
    translation: 'The double crown of Upper and Lower Egypt.',
    story: 'When Seti died, his son Ramesses inherited a kingdom that Egyptians called the Two Lands. Upper Egypt lay upstream, to the south. Lower Egypt spread out into the marshes of the Nile Delta in the north. Each had its own crown.\n\nThe falcon here wears both at once. The tall white crown of the south fits inside the red crown of the north. You can even see the delicate curl that projects from the front.\n\nHorus, the falcon god, fought to inherit the throne after his father Osiris was killed. Each new king took on the role of Horus. For Ramesses, one way of honouring his own father was to finish the temple Seti had started at Abydos. As Ramesses II he would rule Egypt for more than sixty years.',
    source: 'Theban Mapping Project · The double crown', url: glossary('double-crown'),
    related: [
      ['Read how Horus won the throne from his uncle', 'https://en.wikipedia.org/wiki/Horus#Conflict_between_Horus_and_Set'],
      ['Meet the prince who became Ramesses the Great', glossary('rameses-ii')],
    ],
  },
  {
    at: [.01, 1.88, -Z+.02], normalAxis:'z', zoom: .97, view: [.03, eye, -2.52],
    title: 'A king in linen', label: 'Osiris · Rear wall', kind: 'Royal emblems',
    translation: 'The crook and flail of Osiris.',
    story: 'Seti is being brought before a king who has already died. In the full scene on the back wall, the falcon god Horus leads him towards Osiris and the goddess Hathor. Here you can see Osiris up close. His body is wrapped like a mummy, but his hands still hold the emblems of a ruler, a curved staff and a flail.\n\nEgyptians told how Osiris’s brother Seth killed him and took his throne. Isis, the wife of Osiris, put her husband’s body back together. Their son Horus eventually won back the kingdom. That left Osiris with a new place to rule, the world of the dead.\n\nThe story offered a way to understand what happened when a pharaoh died. Seti’s son could take charge of Egypt while Seti himself became like Osiris, still a king in the world beyond the grave.',
    source: 'Theban Mapping Project · Osiris and the dead king', url: glossary('osiris'),
    related: [
      ['See the whole scene of Horus leading Seti to Osiris', photo(14300)],
      ['Read how Isis restored her husband’s body', 'https://en.wikipedia.org/wiki/Osiris_myth#Death_and_resurrection_of_Osiris'],
    ],
  },
  {
    at: [-0.07, 2.132, -Z+.02], normalAxis:'z', zoom: 1.21, view: [0.13, eye, -2.75], secondary:true,
    title: 'A body made of barley', label: 'The face of Osiris · Rear wall', kind: 'Ritual',
    translation: 'A figure of Osiris could sprout fresh barley.',
    story: 'To see a dead god come back to life, you needed a little river mud, a handful of barley and a few days to wait.\n\nEgyptians made shallow frames of wood or pottery in the shape of Osiris, the murdered god who became king of the dead. They filled the outline with silt and let seeds sprout in it. Soon the figure that had lain flat and still was putting out green shoots.\n\nIn the painting, the god’s face is dark beneath his white crown. Artists gave Osiris the black of fertile soil or the green of new growth. Both held out the same hope to Seti, buried deep below the desert.',
    source: 'Theban Mapping Project · Germinating Osiris', url: glossary('germinating-osiris'),
    related: [
      ['See Horus lead Seti up to Osiris and Hathor', photo(14300)],
      ['Follow Osiris through the rituals of the grain harvest', 'https://en.wikipedia.org/wiki/Osiris#The_God_of_Grain'],
    ],
  },
  {
    at: [2.645, 0.59, -Z+.02], normalAxis:'z', zoom: 1.35, view: [2.63, eye, -2.58], secondary:true,
    title: 'Getting dressed for the next world', label: 'Dark hair · Rear wall', kind: 'Daily life',
    translation: '“Ye have put on your wigs.”',
    story: 'The man bending forward has a sweep of dark hair that curves in at his neck. It’s hard to tell from a painting whether someone grew hair like that or put it on in the morning.\n\nIn Seti’s Egypt wealthy men and women wore wigs. A maker could use real human hair, sometimes adding fibres from a date palm, and work it into tight curls or fine braids.\n\nEven the gods needed help getting ready. In a passage on Seti’s coffin a god greets the newly revived. They have put their bones together, taken a breath of fresh air, got dressed and put on their wigs.',
    source: 'Seti’s coffin · Dressing after waking, p. 200', url: book(200),
    related: [
      ['Explore how Egyptian wigs were made', 'https://en.wikipedia.org/wiki/Clothing_in_ancient_Egypt#Wigs'],
      ['See a sleeping figure with its wig still in place', photo(15495)],
    ],
  },
  {
    at: [1.29, 1.68, -Z-3.815], normalAxis:'z', zoom: 1.15, view: [1.29, eye, -3.18],
    title: 'The drawing room', label: 'Gate to chamber Fa', kind: 'Field account',
    translation: '“You would think they had been drawn only the day before.”',
    story: 'In 1817 the explorer Giovanni Belzoni walked through this doorway, went down three steps and found a room full of drawings. He called it the “drawing-room”. The lines on the walls looked so fresh, he wrote, that you would think the artists had only just put down their brushes.\n\nThe sketches are over three thousand years old. They show the sun god’s adventures in the last hours before dawn. Elsewhere in the tomb, sculptors carved figures like these into the stone and painters added colour. Here the work stopped at the outlines.\n\nOne sketch in that room shows a seated figure on each side of a sun disk. Along the edges of their arms, a second, fainter line survives. We can still see a correction a sculptor would have carved away.',
    source: 'Belzoni’s account of the unfinished room, p. 75', url: book(75),
    related: [
      ['Spot an artist’s correction in a drawing next door', photo(15488)],
      ['See an unfinished portrait of Seti offering incense', photo(15485)],
    ],
  },
  {
    at: [1.86, 2.503, -Z-3.815], normalAxis:'z', zoom: 2.41, view: [1.27, eye, -3.48], secondary:true,
    title: 'Why copy a book onto a wall?', label: 'Sun disk · Unfinished chamber Fa', kind: 'Parallel text',
    translation: 'A copy of the pictures can help the dead travel with Ra.',
    story: 'In the faint drawing through the doorway, a little round sun sits high above a line of writing. A passage from another copy of this Egyptian book gives us a rare glimpse of the instructions for using it.\n\nThe book is called the Amduat. It follows the sun god Ra through twelve hours of darkness. Here in the tenth hour the reader learns to make a copy of the pictures and know the gods by name.\n\nThere’s a reward for learning all those details. When Ra sails past, a traveller who knows the pictures can go with him. The artists working down here were preparing Seti to travel with the sun.',
    source: 'The Amduat · Instructions for the tenth hour, p. 215', url: 'https://archive.org/details/the-egyptian-heaven-and-hell-vol-1/page/215/mode/1up',
    related: [
      ['Examine the drawing of the disk and two goddesses', photo(15488)],
      ['Explore the ancient title of the Amduat', glossary('imydwat')],
    ],
  },
  {
    at: [1.90, 1.72, -1.97], normalAxis:'z', zoom: .86, view: [1.9, eye, -3.62],
    title: 'The jackal’s embrace', label: 'Anubis · Rear pillar', kind: 'Symbol',
    translation: 'Ankh, “life”.',
    story: 'Before a royal tomb could be closed, embalmers had to prepare the king’s body for burial. Egyptians placed those workers and the body in their care under the protection of Anubis. Here the god has a man’s arms and the long dark muzzle and pointed ears of a jackal.\n\nSee how close the two faces come. Below the god’s elbow hangs an ankh, the looped cross that means life. The body in his arms had to last because Seti was going to need it again.\n\nAnubis stayed on duty after the funeral. In this valley, officials sealed tomb entrances with a stamp showing the animal lying above nine bound captives. His image warned anyone thinking of breaking in that there was still a guard at the door.',
    source: 'Theban Mapping Project · Anubis and the tomb seals', url: glossary('anubis'),
    related: [
      ['Find the two jackals inside a singer’s coffin', 'https://www.clevelandart.org/art/1914.714'],
      ['See a sketch of the recumbent jackal in Seti’s tomb', photo(16240)],
    ],
  },
  {
    at: [2.075, 1.384, -1.97], normalAxis:'z', zoom: 0.81, view: [2.11, eye, -3.617], secondary:true,
    title: 'Can you stand like Seti?', label: 'The king’s stride · Rear pillar', kind: 'Drawing',
    translation: 'One body viewed from several angles.',
    story: 'Take one step forward and hold still. Keep your knees pointing straight ahead. Now turn both shoulders towards someone standing beside you and try to keep your head pointing the way you’re walking.\n\nSeti makes it look easy. His artist could choose the clearest angle for each part of the body. Seen from the side, the legs show the length of his stride. Seen from the front, the shoulders show their full width.\n\nHow did different artists agree on the shape of a king? A photograph from a nearby tomb shows a grid under the paint. Following those squares helped artists put each part in its proper place.',
    source: 'Egyptian art · Proportion and the human figure', url: 'https://en.wikipedia.org/wiki/Art_of_ancient_Egypt#Characteristics',
    related: [
      ['Find the grid showing through paint in the tomb of Thutmose IV', photo(15555)],
      ['Compare the poses in another embrace on Seti’s pillars', photo('udvvok00440')],
    ],
  },
  {
    at: [X-.02, 2.42, -.12], zoom: 1.45, view: [2.16, eye, -.04],
    title: 'Heads without bodies', label: 'Book of Gates · Upper register', kind: 'Parallel text',
    translation: '“Drive back Apep when the heads emerge from him.”',
    story: 'There’s a face at the height of the men’s hands. A little farther along there’s another. At first they seem to belong to people standing behind the row. Follow the patterned line under their chins and you’ll see that they share one long body.\n\nThe sun god Ra is passing through the underworld by boat. Apep, a giant serpent, is trying to stop him. Until Ra reaches the eastern horizon, nobody on earth can see the next sunrise.\n\nOn Seti’s stone coffin the text describes twelve heads growing from the snake. As they emerge, Ra orders his defenders to drive them back into its coils. Later the gods bind Apep with chains. Even then they need help. An enormous hand rises from the ground to grip the chain with them. Each sunrise meant Ra’s defenders had succeeded for one more night.',
    source: 'Book of Gates · The heads of Apep, pp. 203–205', url: book(205),
    related: [
      ['Study the forked weapons of Ra’s defenders', photo(15494)],
      ['See another battle with Apep in the burial chamber', photo('16201glossaryjpg')],
    ],
  },
  {
    at: [X-.02, 2.24, -2.32], zoom: 1.71, view: [2.92, eye, -2.7], secondary:true,
    title: 'A house with legs', label: 'Mouth sign · Upper register', kind: 'Sound sign',
    translation: 'A mouth can write the sound r.',
    story: 'A pair of red lips floats just below the feet of the figures above. An Egyptian scribe could draw those lips for the word “mouth”, or borrow the first sound of the word, r, to help spell something else.\n\nHere’s an example from Egyptian writing. A tiny floor plan gives you the word for a house, pronounced something like per. Add a mouth underneath. It confirms the final r, so the word still sounds the same.\n\nNow draw a pair of walking legs. You don’t say this last sign aloud. It tells you which meaning to choose. The word now means “to go out”.',
    source: 'Egyptian hieroglyphs · The house and the mouth', url: 'https://en.wikipedia.org/wiki/Egyptian_hieroglyphs#Simple_examples',
    related: [
      ['Find the mouth under sign D21', 'https://en.wikipedia.org/wiki/List_of_Egyptian_hieroglyphs'],
      ['See the mouth itself being opened in a ritual for Seti', photo('udvvok00473')],
    ],
  },
  {
    at: [X-.02, 1.54, .51], zoom: 1.18, view: [2.40, eye, .17],
    title: 'The keepers of a secret', label: 'Book of Gates · Middle register', kind: 'Parallel text',
    translation: '“Those whose hands and arms are hidden.”',
    story: 'In the story on this wall, a team of gods tows the sun god Ra through the underworld by boat. The team needs strong arms and a good grip on the rope. Yet these figures walking ahead have no hands in sight. Follow each shoulder down to the waist and the outline closes around the body.\n\nThe same procession appears on Seti’s stone coffin. Its inscription calls these figures the keepers of the sun god’s mystery. When Ra tells them to cover their arms, they answer with a prayer for him.\n\nThey ask for his soul to be in the sky, his shadow to enter a hidden place and his body to rest in the earth. Egyptians understood a person to have several parts that could travel separately. In the next corridor an artist even painted a shadow as a figure in its own right, with arms and legs.',
    source: 'Book of Gates · The hidden hands, pp. 195–196', url: book(196),
    related: [
      ['See the procession between two rows of gods', photo(15493)],
      ['Find the solitary shadow painted in the next corridor', photo(16221)],
    ],
  },
  {
    at: [X-.02, 1.427, -2.65], zoom: 1.04, view: [2.48, eye, -2.91], secondary:true,
    title: 'Who ate the temple dinner?', label: 'Gods in procession · Middle register', kind: 'Parallel text',
    translation: '“My nourishment is from your nourishment.”',
    story: 'Every morning in an Egyptian temple, a priest brought a meal to a statue. The god who lived in the temple could take the essence of the meal. That left the food itself. Where did it go?\n\nAn offering could travel from one statue to the next and on to a chapel for the dead. Eventually the priests themselves could eat it. A single loaf could feed several gods and a hungry human being.\n\nThe gods walking past with arms at their sides have a similar arrangement. On Seti’s coffin a parallel scene calls them the gods of the temples. The sun god Ra tells them he shares their food.',
    source: 'Seti’s coffin · The gods share their meal, p. 200', url: book(200),
    related: [
      ['Compare the arms of the two groups on Seti’s coffin', book(198)],
      ['Follow an offering through a temple’s daily rituals', 'https://en.wikipedia.org/wiki/Egyptian_temple#Daily_rituals'],
    ],
  },
  {
    at: [X-.02, .60, -.29], zoom: 1.05, view: [2.25, eye, .04],
    title: 'The bed with twenty-four legs', label: 'Book of Gates · Lower register', kind: 'Parallel text',
    translation: '“Gather your bones … Open your eyes and see the light.”',
    story: 'The figure lying down still has his feet wrapped together. Beneath him is a curved animal leg with a paw. It could belong to a wooden bed. But follow that spotted line past the sleeper’s feet. The bed keeps going.\n\nOn Seti’s stone coffin the full picture shows a serpent named Nehep stretching beneath twelve sleeping gods. Twenty-four lion legs support them, two for each sleeper. Another god, Tuati, calls out to wake them.\n\nTuati has to start at the very beginning. He tells them to gather their bones and put their bodies back together. Then they can undo their bandages, take off their wigs, open their eyes and breathe the fresh air. The text even tells us what will be waiting once they can walk again. Each has fields to claim, bread to eat and beer to drink.',
    source: 'Book of Gates · The sleepers, pp. 210–217', url: book(217),
    related: [
      ['Examine a sleeper and the paw beneath his head', photo(15495)],
      ['Follow the serpent’s body under the next bed', photo('udvvok00437')],
    ],
  },
  {
    at: [X-.02, 0.95, 2.71], zoom: 1.45, view: [2.22, eye, 2.58], secondary:true,
    title: 'The workers put it in writing', label: 'Columns of text · Lower register', kind: 'From the Strike Papyrus',
    translation: '“Take note of our words.”',
    story: 'How fast could you draw one of these birds? Give it a beak, an eye and a folded wing. Now imagine trying to keep up with a roomful of people who all want you to write something down.\n\nEgyptian scribes had a faster way to write. In the flowing script we call hieratic, a few strokes of a brush could stand for a carefully drawn picture. You can see that handwriting on a roll of papyrus kept in Turin.\n\nAbout a century after Seti, a scribe named Amennakht used it to record a demand from the tomb builders. They wanted the officials who owed them food to send their complaint all the way to the king. Their own words survive on the papyrus.',
    source: 'Museo Egizio · Amennakht’s report of the strike', url: 'https://collezioni.museoegizio.it/en-GB/material/Cat_1880/',
    related: [
      ['See a government letter written on limestone', 'https://en.wikipedia.org/wiki/Hieratic#Uses_and_materials'],
      ['Explore the tomb builders’ village and the strike', 'https://en.wikipedia.org/wiki/Deir_el-Medina#Strikes'],
    ],
  },
  {
    at: [1.91, 1.79, -.91], normalAxis:'z', zoom: .96, view: [2.06, eye, .30],
    title: 'The price of a souvenir', label: 'Damaged relief · Rear pillar', kind: 'Conservation',
    translation: 'A “squeeze” was a mould taken directly from a relief.',
    story: 'In 1821 Londoners could step inside a copy of Seti’s tomb in a building on Piccadilly. The explorer Giovanni Belzoni had taken wax moulds of the walls in Egypt. Back in London, artists painted plaster casts to match watercolours made in the tomb.\n\nSoon visitors to the valley wanted copies of their own. They pressed paper, plaster or wax onto the carved walls and peeled it off. You can still find ancient paint stuck to some surviving moulds. Where people took copy after copy, whole areas lost their colour.\n\nThe ragged edge beside Seti’s face shows how much of a scene can disappear. We don’t know what caused this particular loss. Today an Egyptian team in Luxor can record the contours of a painted wall in three dimensions without touching it.',
    source: 'Factum Foundation · The cost of making copies', url: 'https://factumfoundation.org/our-projects/digitisation/the-theban-necropolis-preservation-initiative/the-tomb-of-seti-i/',
    related: [
      ['See where wet moulds stripped paint from this hall', photo(16230)],
      ['Watch a team record the walls without touching them', 'https://factumfoundation.org/our-projects/digital-restorations/the-theban-necropolis-preservation-initiative/the-tomb-of-seti-i/recording/'],
    ],
  },
  {
    at: [1.41, 2.19, 1.11], zoom: 1.17, view: [.19, eye, 1.19],
    title: 'A name worn as a crown', label: 'Nephthys · First pillar', kind: 'Divine name',
    translation: 'Nebet-hut, “Lady of the House”.',
    story: 'When the god Osiris was murdered, two sisters searched for the scattered pieces of his body. They were Isis and Nephthys. In Egyptian accounts they gathered the pieces, mourned their brother and helped make it possible for him to live again.\n\nOne of those sisters is standing here with Seti. To tell which one, read the shape on her head. The little basket gives you the word for lady. The tall enclosure underneath it supplies the word for house. Together they spell Nebet-hut, Lady of the House. Our name Nephthys comes from the Greek form of that title.\n\nIn another royal tomb nearby, that of Siptah, the sisters kneel at the head and foot of a bed while the god Anubis prepares the king’s body. The sisters are giving a human king the care that had once brought their brother back to life.',
    source: 'How Nephthys wears the signs of her name', url: 'https://en.wikipedia.org/wiki/Nephthys#Symbolism',
    related: [
      ['Compare the headdresses of Nephthys and Neith', photo('udvvok00441')],
      ['Find the two sisters keeping watch in Siptah’s tomb', photo(15609)],
    ],
  },
  {
    at: [1.41, 2.378, 1.38], zoom: 1.84, view: [0.21, eye, 1.37], secondary:true,
    title: 'A rope to keep a name safe', label: 'Rope frames · First pillar', kind: 'Protection',
    translation: 'A cartouche is a lengthened shen ring.',
    story: 'At the foot of each oval around Seti’s names is a little straight bar. To see what it’s doing there, imagine making the shape yourself with a piece of rope.\n\nBend the rope into a circle. Bring the ends together along one side and bind them into a straight line. You’ve made a shen ring, an Egyptian sign for lasting protection. Stretch it to fit a name inside and you have a cartouche.\n\nThese two have kept their contents safe for over three thousand years. In the corridor down the stairs, visitors cut entire names straight out of the walls.',
    source: 'The shen ring · A circle of protection', url: 'https://en.wikipedia.org/wiki/Shen_ring',
    related: [
      ['Compare the rope around the name of Ramesses IX', glossary('cartouche')],
      ['See the survey of the damaged corridor beyond the hall', 'https://thebanmappingproject.com/tombs/kv-17-sety-i#chamber--5634'],
    ],
  },
  {
    at: [2.00, 2.10, 1.81], normalAxis:'z', zoom: 1.68, view: [1.99, eye, 3.24],
    title: 'A cobra at eye level', label: 'Royal headdress · First pillar', kind: 'Symbol',
    translation: 'Iaret, “rearing cobra”, also called the uraeus.',
    story: 'The woman on the left reaches towards Seti’s chin. Just above his nose, between their faces, a tiny cobra lifts its head. Egyptologists call this rearing cobra a uraeus. It gave the goddess Wadjet, protector of northern Egypt, a place on the king’s forehead.\n\nWhat would one of these cobras look like in your hand? In 1920, excavators at the pyramid of an earlier king, Senusret II, turned over a shallow layer of dust and rubble. Within half an hour they had found a royal cobra made of solid gold.\n\nThe jeweller cut the head from deep blue lapis lazuli and tucked two loops into the curving tail to fasten the snake to a crown. The fastenings stayed hidden. Anyone coming face to face with the king met the gaze of the cobra first.',
    source: 'Theban Mapping Project · The cobra and Wadjet', url: glossary('uraeus'),
    related: [
      ['Read the excavator’s account of the golden cobra', 'https://archive.org/details/lahun-ii/page/12/mode/2up'],
      ['See the gold and lapis cobra from Lahun', 'https://egypt-museum.com/uraeus-of-senusret-ii/'],
    ],
  },
  {
    at: [2.061, 1.835, 1.81], normalAxis:'z', zoom: 2.02, view: [2.01, eye, 3.36], secondary:true,
    title: 'A beard fit for a queen', label: 'Seti’s chin · First pillar', kind: 'Royal dress',
    translation: 'A false beard marked the wearer as pharaoh.',
    story: 'A dark strip runs down from the king’s chin. See how neatly it ends, as if someone could take the whole thing off? A pharaoh could do just that.\n\nThe false beard was one of the signs of royal power. Two centuries before Seti, a woman named Hatshepsut took the throne of Egypt. Some of her statues show her wearing a royal kilt and a long false beard.\n\nA surviving example shows just how much work went into making one for a king’s burial. The beard on Tutankhamun’s gold mask weighs about two and a half kilos. Blue glass gives it the look of plaited hair.',
    source: 'Hatshepsut · Wearing the emblems of kingship', url: 'https://en.wikipedia.org/wiki/Hatshepsut#Official_lauding',
    related: [
      ['See the false beard worn by Tutankhamun and the modern repair', 'https://en.wikipedia.org/wiki/Mask_of_Tutankhamun#Beard'],
      ['Compare Seti’s beard in his encounter with Neith', photo(10068)],
    ],
  },
  {
    at: [-.76, H-.02, -.68], normalAxis:'y', zoom: 1.29, view: [-.70, eye, .15],
    title: 'Stars that never set', label: 'Painted ceiling', kind: 'Sky imagery',
    translation: 'The “Imperishable Stars” of the Pyramid Texts.',
    story: 'As night wears on, many stars disappear behind the hills at Luxor. Face north and watch long enough, though, and you’ll notice something different. Close to the point around which the sky seems to turn, a few stars trace circles that never dip below the horizon.\n\nThe Egyptians called them the Imperishable Stars. Centuries before Seti, words carved in royal pyramids described the dead king rising to join them. A star that never disappeared offered a way to picture a life that never ended.\n\nThe even rows of stars overhead turn this room into a night sky. Farther down in the tomb, the artists went into much greater detail. On the curved ceiling above Seti’s burial place they painted figures representing groups of stars, including those that circle the north.',
    source: 'The stars in Egypt’s earliest royal funerary texts', url: 'https://en.wikipedia.org/wiki/Egyptian_astronomy#Ancient_Egypt',
    related: [
      ['See the northern stars on Seti’s burial chamber ceiling', photo(15457)],
      ['Learn why Egyptians called these stars imperishable', 'https://en.wikipedia.org/wiki/The_Indestructibles#Terminology'],
    ],
  },
  {
    at: [-2.63, -0.249, -0.3], normalAxis:'y', zoom: 0.96, view: [-2.52, eye, 1.26], secondary:true,
    title: 'The turn in the mountain', label: 'Top of the descent', kind: 'Architecture',
    translation: 'The descent to corridor G runs for 4.98 metres.',
    story: 'Walk straight between the pillars and through the opening beyond them and you’ll miss the burial chamber altogether. The route to Seti’s coffin slips under the floor to one side of the hall.\n\nThe wooden walkway is modern. Beneath it the builders cut a descent almost five metres long. Farther down, the new corridor bends a little to the right of the line you followed into this room.\n\nTomb plans changed over generations. Earlier kings could have a right angle in the route to their graves. Later builders favoured long straight corridors. Here you can stand in the very room where Seti’s builders changed course.',
    source: 'Theban Mapping Project · The descent from chamber F', url: 'https://thebanmappingproject.com/tombs/kv-17-sety-i#chamber--5630',
    related: [
      ['Follow the bend in the next corridor', 'https://thebanmappingproject.com/tombs/kv-17-sety-i#chamber--5634'],
      ['Compare changing tomb plans across the valley', 'https://en.wikipedia.org/wiki/Valley_of_the_Kings#Architecture'],
    ],
  },
  {
    at: [-2.22, -1.50, -2.55], normalAxis:'y', zoom: .90, view: [-3.13, eye, .54],
    title: 'One last name in the stone', label: 'Descent to the burial chamber', kind: 'Later inscription',
    translation: 'G BELZONI, carved into the rim of Seti’s sarcophagus.',
    story: 'Beyond these stairs, past more corridors and another room full of painted gods, Giovanni Belzoni found Seti’s stone coffin in 1817. It was almost three metres long. In places the carvers had made the sides so thin that light shone through from inside.\n\nThey had covered the stone with scenes of the sun god travelling through the night. Several of the stories in this hall appear on the coffin too. You can still follow them around its sides in Sir John Soane’s Museum in London. In 1825 the architect John Soane held three parties to show his guests the coffin by lamplight.\n\nAmong all those Egyptian signs, you can find a name in Roman letters. Belzoni cut his own name into the rim of the coffin. Nobody knows why he carved the N backwards.',
    source: 'Sir John Soane’s Museum · The inscription on the rim', url: soane,
    related: [
      ['Read what Belzoni saw in the burial chamber', book(78)],
      ['Follow the coffin from Luxor to London', 'https://factumfoundation.org/our-projects/facsimiles/the-theban-necropolis-preservation-initiative/the-tomb-of-seti-i/setis-sarcophagus-recording-and-facsimile/'],
    ],
  },
]
