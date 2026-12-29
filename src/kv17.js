import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Local metres, looking into the tomb along -Z. Dimensions and relative
// levels from TMP KV17, plan and sections, sheet 2. The trapezoidal stone
// chamber is regularized to a rectangle. See notes/kv17-verification.md.
const X = 7.95/2, Z = 8.43/2, H = 3.16, eye = 1.57
const stairEdge = -X+2.44, stairTop = -.26
const fa = { x:1.34, lip:.985, start:-Z-.99, end:-Z-.99-8.62 }
const pillars = [
  [-.81, 1.20, ['staff', 'west', 'jackal', 'white']],
  [2.0, 1.20, ['limestone', 'limestone', 'lost', 'lost2']],
  [-.81, -1.42, ['sun', 'isis', 'limestone', 'limestone']],
  [2.0, -1.42, ['limestone', 'limestone', 'disk', 'nephthys']],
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
    const [centre, end, half] = target.z>0 ? [.56, Z+1.02, 1.05] : [fa.x, fa.start, .785]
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
    if (x+t*(target.x-x)>stairEdge || z+t*(target.z-z)>stairTop) return false
  }
  // Suppress nearly edge-on panels whose lettering is unreadable.
  const axis = point.normalAxis || 'x'
  if (abs(delta[axis]) < .30) return false
  const ray = new T.Ray(camera.position, delta)
  const hit = new T.Vector3()
  return !occluders.some(box => ray.intersectBox(box,hit) &&
    hit.distanceToSquared(camera.position) < target.distanceToSquared(camera.position))
}
const names = 'west isis staff disk nephthys sun lost lost2 back jackal white people measures osiris offering barque unfinished stair stars floor wood limestone'.split(' ')

function move(x, z, oldX, oldZ) {
  // Slide on the rails as well as the stone. The entrance, descending
  // stairwell and gate are the limits of this reconstruction.
  function clear(px, pz) {
    if (abs(px) > X-.54 || abs(pz) > Z-.54) return false
    if (px < stairEdge+.27 && pz < stairTop+.28) return false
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
  const stair = min(hypot(max(0,x-stairEdge), max(0,z-stairTop)),hypot(max(0,abs(x-.56)-.70),max(0,3.20-z)))
  const d = max(0,min(wall-.21, p, stair))
  const spot = exp(-.65*((x-.48)**2+(z-.8)**2))
  return (.093 + .14*spot + .22*exp(-p*2.1) + .15*exp(-wall)) *
    (.068 + .932*(1-exp(-7*d))) * (.81+.10*sin(4*x+z)+.05*cos(6*z-2*x))
}
function ceilingLight(x,_,z) {
  const d = pillarDist(x,z,.50)
  const wall = min(X-abs(x),Z-abs(z))
  // The photographed rim of light falls off at the stone contact itself.
  const joint=.45+.55*(1-exp(-32*min(d,max(0,wall))))
  return (.39 + 9.3*exp(-10*d) + 7.1*exp(-11*wall) + 1.9*exp(-2.7*d)) * joint * (1+.15*sin(x*5+z*3))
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

export async function createRoom({progress}={}) {
  const scene = new T.Scene()
  scene.background = new T.Color(0x140d08)
  scene.fog = new T.FogExp2(0x643319, .029)
  const loader = new T.TextureLoader()
  const textures = {}
  let loaded=0
  await Promise.all(names.map(async name => {
    const dir = name === 'limestone' ? 'kv62/' : 'kv17/'
    const t = await loader.loadAsync(import.meta.env.BASE_URL+dir+name+'.webp'+import.meta.env.VITE_DATASET)
    progress?.(++loaded/names.length)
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
    t.anisotropy = 8
    if (['floor','wood','limestone'].includes(name))
      t.wrapS = t.wrapT = T.RepeatWrapping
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
      const step = name==='floor' && g.type==='RoundedBoxGeometry'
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
      // Sample stone in metres with a slight variation across blank faces.
      if (name==='limestone' && abs(g.attributes.normal.getY(i)) < .5) {
        const n=g.attributes.normal
        const horizontal=abs(n.getZ(i))>.5 ? x*n.getZ(i)+1.37*z : -z*n.getX(i)+.75*x
        t.setXY(i, horizontal*.356+.027*sin(2.1*y+.47*horizontal),
          y*.356+.032*sin(1.47*horizontal+.32*y)+.23*(abs(n.getZ(i))>.5 ? z : x))
      }
      else if (abs(face)>.5) t.setXY(i, x*.48+.22,z*.48+.39)
      else t.setXY(i, u*uv[0]+(uv[2]||0), v*uv[1]+(uv[3]||0))
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    if (!batches.has(name)) batches.set(name,[])
    batches.get(name).push(g)
  }
  function panel(name,x,y,z,w,h,yaw,light=wallLight,uv,tint=pale) {
    const column = light === pillarLight
    const g = new T.PlaneGeometry(w,h,Math.ceil(w*(column?26:11)), Math.ceil(h*(column?23:14)))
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
    const g = new RoundedBoxGeometry(w,h,d,1,min(.015,.24*min(w,h,d)))
    g.rotateX(tilt).translate(x,y,z)
    bake(g,name,light,tint,[max(w,d,.15),h,.1,.17])
  }
  function beam(a,b,w,name='wood',l=woodLight,col=warm) {
    const p=new T.Vector3(...a), q=new T.Vector3(...b), axis=q.clone().sub(p)
    const g=new RoundedBoxGeometry(w,w,axis.length(),1,w*.27)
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
  plane('floor',0,0,(Z+stairTop)/2,2*X,Z-stairTop,true,floorLight,[2.8,1.49,0,0])
  plane('floor',(X+stairEdge)/2,0,(-Z+stairTop)/2,X-stairEdge,Z+stairTop,true,floorLight,[1.99,1.54,.81,1.49])
  plane('stars',0,H,0,2*X,2*Z,false,ceilingLight,undefined,pale)
  panel('measures',-X,H/2,0,2*Z,H,PI/2)
  panel('people',X,H/2,0,2*Z,H,-PI/2)
  // Raised threshold of Gate F. The lower strip under the boat, jambs
  // and opposite side lack continuous photographic coverage.
  const entryL=.56-1.05, entryR=.56+1.05
  panel('barque',(-X+entryL)/2,(.98+H)/2,Z,X+entryL,H-.98,PI)
  panel('limestone',(-X+entryL)/2,.49,Z,X+entryL,.98,PI)
  panel('limestone',(entryR+X)/2,H/2,Z,X-entryR,H,PI)
  panel('limestone',.56,(H+2.89)/2,Z,2.10,H-2.89,PI)
  panel('limestone',.56,.32,Z,2.10,.64,PI,.47)
  // Chamber F rear, from the covered descent to the right-hand corner.
  const faL=fa.x-.785, faR=fa.x+.785
  panel('back',(stairEdge-.51)/2,H/2,-Z,-.51-stairEdge,H,0,wallLight,[.355,1,.002,0])
  panel('osiris',(faL-.51)/2,H/2,-Z,faL+.51,H,0)
  for (const x of [-.51,faL]) box(x,H/2,-Z+.009,.026,H,.018,'',.82,iron)
  panel('offering',(X+faR)/2,H/2,-Z,X-faR,H,0)
  panel('limestone',fa.x,(H+2.34)/2,-Z,1.57,H-2.34,0)
  panel('limestone',stairEdge-1.22,(H-.18)/2,-Z,2.44,H+.18,0)
  for (const [x,s] of [[entryL,1],[entryR,-1]])
    panel('limestone',x,1.765,Z+.52,1.04,2.25,s*PI/2,.42)
  plane('limestone',.56,2.89,Z+.52,2.10,1.04,false,.16,[.81,.29])
  plane('floor',.56,.64,Z+.52,2.10,1.04,true,.27)
  // A recessed masonry closure and stone treads remain when the modern
  // entrance photograph, railings and timber covers are hidden.
  panel('limestone',.56,1.765,Z+1.06,2.10,2.25,PI,.19)
  panel('stair',.56,1.765,Z+1.04,2.10,2.25,PI,.92)
  for(let i=0;i<4;i++) {
    box(.56,.08*(i+1)-.006,3.33+.248*i,1.19,.16*(i+1),.25,'floor',.76,[1,.93,.82])
    box(.56,.08*(i+1),3.33+.248*i,1.20,.16*(i+1),.25)
    box(.56,.16*(i+1),3.33+.248*i,1.22,.027,.27,'wood',1.58)
    for (const x of [-.09,1.21])
      box(x,.08*(i+1)+.05,3.33+.248*i,.082,.16*(i+1)+.1,.25)
  }

  // Fa opens down three steps beyond a compound jamb. From the gate the
  // two unfinished pillars stand one behind the other, off to the right.
  const faLeft=-1.18, faRight=faLeft+7.86, faMid=(faLeft+faRight)/2
  const faY=-fa.lip+3.67/2, faTop=-fa.lip+3.67
  for (const sign of [-1,1]) {
    panel('limestone',fa.x+sign*.785,1.17,-Z-.25,.5,2.34,-sign*PI/2,.41)
    panel('limestone',fa.x+sign*.845,1.22,-Z-.5,.12,2.44,PI,.30)
    panel('limestone',fa.x+sign*.905,1.22,-Z-.745,.49,2.44,-sign*PI/2,.33)
    panel('limestone',sign<0?faLeft:faRight,faY,fa.start-4.31,8.62,3.67,-sign*PI/2,.16)
  }
  plane('limestone',fa.x,2.34,-Z-.25,1.57,.5,false,.18)
  plane('limestone',fa.x,2.44,-Z-.745,1.81,.49,false,.15)
  panel('limestone',fa.x,2.39,-Z-.5,1.57,.10,PI,.2)
  for(const sign of [-1,1])
    panel('limestone',fa.x+sign*.905,-fa.lip/2,-Z-1.10,1.2,fa.lip,-sign*PI/2,.21)
  plane('floor',fa.x,0,-Z-.25,1.57,.5,true,.23)
  for(let i=0;i<3;i++){
    const top=-i*fa.lip/3
    box(fa.x,top-fa.lip/6,-Z-.72-i*.395,1.81,fa.lip/3,.40,'floor',.31)
  }
  plane('floor',faMid,-fa.lip,fa.start-4.31,7.86,8.62,true,.21,[3,4])
  plane('limestone',faMid,faTop,fa.start-4.31,7.86,8.62,false,.115,[3,4])
  // Photograph 54 covers the left part of the back wall and both pillar
  // fronts. The unrecorded right part of that wall remains neutral.
  const faLight=(x,y,z)=>.28+.33*exp(-.20*(x-1.18)**2-.21*(y-.48)**2)
  panel('unfinished',faLeft+2.55,faY,fa.end,5.10,3.67,0,faLight)
  panel('limestone',faRight-1.38,faY,fa.end,2.76,3.67,0,.165)
  for (const [z,u] of [[fa.start-2.67,.683],[fa.start-5.96,.363]]) {
    const x=3.55
    panel('back',x,faY,z+.59,1.18,3.67,0,.39,[.314,1,u,0])
    for(const s of [-1,1]) panel('limestone',x+.59*s,faY,z,1.18,3.67,s*PI/2,.21)
    panel('limestone',x,faY,z-.59,1.18,3.67,PI,.14)
  }
  for(let i=0;i<=18;i++){
    const x=faL+.04+.082*i
    const h=1.02+.06*sin(i*PI/2)**2
    box(x,h/2,-Z+.05,.011,h,.011,'',.9,bronze)
  }
  for (const y of [.11,.93]) box(fa.x,y,-Z+.05,1.57,.026,.025,'',.71,bronze)
  for(let i=0; i<9; ++i) {
    for(let j=0; j<9; ++j) {
      const p = angle=>[faL+.122+.164*i-.082*cos(angle),1.02+.105*sin(angle),-Z+.05]
      beam(p(j*PI/9),p((j+1)*PI/9),.011,'',.94,bronze)
    }
  }

  // Eighteen risers to the sloping floor of Gate G. The last treads
  // disappear beneath the rear wall a little below chamber F floor level.
  const nose=stairEdge-1.22, pitch=4.98/18, drop=3.10/18
  const rail=stairEdge-.047, end=stairTop-4.98
  for(let i=0;i<18;i++){
    const z=stairTop-pitch*(i+.5), y=-drop*(i+1)
    box(nose,y-.098,z,2.44,.19,pitch+.002,'floor',(.56+.055*cos(i*2.87))*exp(y*.34),pale)
    // Bevel the exposed downhill lip. The real shadow at the riser
    // should still read from above once the timber deck is removed.
    box(nose,y-.016,z-.128,2.44,.029,.029,'floor',.098*exp(y*.34),pale,-.72)
    box(nose,y-.10,z,2.44,.20,pitch+.002,'wood',.57*exp(y*.34))
    box(nose,y,z,2.44,.022,pitch+.010,'wood',1.93*exp(y*.34))
    // A narrow exposed lip and the line of shadow at each riser keep the
    // separate visitor treads legible from directly above the flight.
    box(nose,y+.012,z-pitch*.43,2.43,.009,.026,'wood',1.05)
    box(nose,y+.012,z+pitch*.43,2.43,.008,.026,'wood',.53)
    if(i%4===0) box(rail,y+.49,z,.068,1.04,.063,'wood',1.78)
  }
  for (const h of [1,.90,.25]) beam([rail,h-drop/2,stairTop],[rail,h-3.10-drop/2,end],.054,'wood',2.3)
  for (let i=0;i<4;i++) beam([rail,-drop*(1+i*4),stairTop-pitch*(.5+i*4)],[rail,.90-drop*(5+i*4),stairTop-pitch*(4.5+i*4)],.048)
  for(const [x,s] of [[-X,1],[stairEdge,-1]])
    panel('limestone',x,-1.79,(stairTop+end)/2,4.98,3.58,s*PI/2,.24)
  panel('limestone',nose,-drop/2,stairTop,2.44,drop,PI,.28)
  plane('limestone',nose,-.18,(end-Z)/2,2.44,-Z-end,false,.069)
  // A short, dark throat hints at the descent continuing beyond the steps.
  for(const [x,s] of [[nose-1.045,1],[nose+1.045,-1]]){
    panel('limestone',x,-1.94,end-.55,1.10,3.40,s*PI/2,.115)
    panel('limestone',x-.0875*s,-1.64,end,.175,2.92,0,.17)
  }
  plane('floor',nose,-3.11,end-.55,2.09,1.10,true,.045)
  plane('limestone',nose,-.41,end-.55,2.09,1.10,false,.035)
  panel('limestone',nose,-.295,end,2.09,.23,0,.10)
  panel('limestone',nose,-1.76,end-1.10,2.09,2.7,0,.02)
  // Concealed lights in wood surrounds.
  trough(X-.23,0,.032,2*Z)
  trough(-X+.23,(Z+stairTop)/2,.032,Z-stairTop)
  for(const [a,b,z] of [[-X,-.14,Z],[1.25,X,Z],[stairEdge,faL,-Z],[faR,X,-Z]])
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
    else if(name && !['wood','floor','stair','stars','limestone'].includes(name)) {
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
    const mesh=new T.Mesh(mergeGeometries(geos.map(g=>g.index?g.toNonIndexed():g)),mat)
    mesh.name = 'KV17 · '+(name||'fixtures')
    mat.name = mesh.name
    const modern = !name || name==='wood' || name==='stair'
    mat.userData.artwork = !modern && name!=='floor' && name!=='limestone'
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
        // A translated Float32 plane can end a few nanometres below zero.
        } else if (y>=-1e-5 && abs(z)<=Z+.01) {
          const foot=.36+.64*(1-exp(-7*max(0,y)))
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
    at: [-0.81, 2.109, 1.73], normalAxis:'z', zoom: 1.53, view: [-.90, eye, 3.35],
    title: 'One more breath', label: 'Ptah · First pillar', kind: 'Three signs',
    translation: 'Ankh, “life”. Djed, “stability”. Was, “power”.',
    story: 'When Pharaoh Seti I died more than 3,200 years ago, embalmers prepared his body for burial. But how could he eat, speak or breathe again? Priests performed a ceremony called the Opening of the Mouth to restore those powers. Artists pictured it in a passage just beyond this hall.\n\nSeti is the man on the right. Facing him is Ptah, the god of craftsmen. Follow the staff in Ptah’s hands all the way up to the little loop that almost touches the king’s nostrils. It belongs to an ankh, the Egyptian sign for life. Ptah is offering Seti his next breath.\n\nThe sculptor has fitted two more gifts into the staff. The stack of short crossbars forms a djed pillar, a sign of stability. The long shaft below belongs to a sceptre called a “was”, which stood for power. One pair of hands can carry all three.\n\nIn the Opening of the Mouth, a priest touched the eyes and lips of an image with ritual tools. One was shaped like an adze, the blade a carpenter used to shape wood.\n\nWhy give a priest a craftsman’s tool? The Egyptians had a lovely expression for the person who carved a statue. A sculptor was “the one who causes to live”.\n\nThat’s exactly what Ptah, patron of sculptors, is doing on the pillar. By drawing the sign for life right up to the king’s nose, the artist has caught the instant before Seti breathes in.',
    source: 'Theban Mapping Project · Ptah’s staff', url: glossary('ptah'),
    related: [
      ['See Ptah and Hathor on two faces of this pillar', photo('udvvok00439')],
      ['See the priests opening the king’s mouth and eyes', photo('udvvok00473')],
    ],
  },
  {
    at: [-0.955, 0.904, 1.73], normalAxis:'z', zoom: 1.35, view: [-1.11, eye, 3.04], secondary:true,
    title: 'What the god stands on', label: 'Ptah’s pedestal · First pillar', kind: 'Word sign',
    translation: 'Maa kheru, “true of voice” or “justified”.',
    story: 'Why give the god of stoneworkers a platform with one end cut off at an angle? Follow the dark line just under Ptah’s toes. Where the foot of his staff meets the base, the edge slopes down like a little ramp.\n\nThe shape was also a sign in Egyptian writing. A scribe could use it in the word for truth. Artists often gave Ptah this base, and one of his titles was Lord of Truth.\n\nTruth had a special importance for a man about to face the gods. In Egyptian pictures of judgement, the heart of the dead person goes into one pan of a balance. In the other lies a feather belonging to Maat, the goddess of truth and justice.\n\nSomeone who passed that test earned the right to go on living. After their name a scribe could add the words maa kheru, “true of voice”. The first word could be written with a little sloping platform like the one here.\n\nTo see the difference in scale, open the example of a name below. What takes up enough room to support the feet of a god on this pillar can fit neatly beneath a single name in a column of writing.',
    source: 'Ancient Egypt Online · The shape of Ptah’s pedestal', url: 'https://ancientegyptonline.co.uk/ptah/',
    related: [
      ['See the sign under an Egyptian name', 'https://en.wikipedia.org/wiki/Maa_Kheru'],
      ['Explore the titles of Ptah, Lord of Truth', 'https://en.wikipedia.org/wiki/Ptah#Epithets'],
    ],
  },
  {
    at: [-0.69, 3.014, 1.73], normalAxis:'z', zoom: 2.15, view: [-0.74, eye, 3.55], secondary:true,
    title: 'A house built of reeds', label: 'Reed border · First pillar', kind: 'Architecture',
    translation: 'Kheker, a frieze of tied bundles of reeds.',
    story: 'Imagine trying to build a wall with plants from a riverbank. You could bind the reeds into mats, tie the loose ends into neat bundles, then coat them with mud and paint. What would the top edge look like?\n\nFollow the row of narrow shapes just under the stars. Each swells at the top and pinches in where a cord would hold the bundle together. Egyptologists call this border a kheker frieze. At each upright the painter had to stop, mark the binding and leave enough room for the next bundle. Turn the corner of the pillar and the row starts up again over a different pair of figures.\n\nPeople along the Nile knew the shapes of river plants well enough to recognise them even when a builder changed the material and the scale. In temples, a stone column could take the form of a whole sheaf of papyrus. The stems ran up the shaft and the flowers opened out under the roof.\n\nHere the roof and its supports are part of the mountain. High above the king’s head, the painters have kept a small reminder of how to build a shelter from plants you could cut on the banks of the Nile.',
    source: 'Theban Mapping Project · The kheker frieze', url: glossary('kheker-frieze'),
    related: [
      ['See the border continue around the corner of the pillar', photo('udvvok00439')],
      ['See how bundles of reeds gave stone columns their shape', 'https://en.wikipedia.org/wiki/Ancient_Egyptian_architecture#Columns'],
    ],
  },
  {
    at: [.56, 1.765, Z+1.02], normalAxis:'z', zoom: 1.13, view: [.54, eye, 2.17],
    title: 'A door painted shut', label: 'Entrance steps', kind: 'Field account',
    translation: '“Anyone would conclude, that the tomb ended with the pit.”',
    story: 'In October 1817, Egyptian workers digging in the Valley of the Kings cleared a way into this tomb. The Italian explorer Giovanni Belzoni squeezed along a passage so full of rubble that he had to enter just under the ceiling. Farther along, he came to the edge of a deep shaft.\n\nBelzoni was lucky to have got even this far. The dig began under a channel where water poured down the hillside when it rained. According to Belzoni, the experienced diggers doubted anyone would have chosen such a spot for a tomb. They reached the entrance more than five metres below the surface.\n\nThe shaft just beyond these steps drops about nine metres. The builders had sealed the doorway on its far side, plastered it and painted it to match the walls. Someone had broken a small hole through it. An old rope hung from the opening.\n\nOn 19 October the party used a long beam to get one man up to the hole. Then they bridged the pit with two beams and crossed. At one side of the shaft, exposed to rainwater, a rope and its wooden support crumbled at a touch. Behind the painted wall another rope was still strong.\n\nThe opening was barely sixty centimetres wide. When the explorers squeezed through they could finally stand up and see how much room there was on the other side. They were here, among the four pillars.',
    source: 'Belzoni’s account of crossing the pit, pp. 72–75', url: book(74),
    related: [
      ['See the modern bridge over the shaft', photo(16232)],
      ['How a circus strongman came to excavate in Egypt', glossary('belzoni-giovanni-battista')],
    ],
  },
  {
    at: [1.54, 1.48, 1.73], normalAxis:'z', zoom: 0.84, view: [0.58, eye, 3.01], secondary:true,
    title: 'The rock they left behind', label: 'Corner of the first pillar', kind: 'Survey',
    translation: 'The pillars average 99 centimetres across.',
    story: 'How did the builders get four enormous blocks through that narrow doorway? They never had to move them. As the workmen cut the hall into the mountain, they left four squares of rock standing to hold up the roof.\n\nThat took planning. Cut too far into one side and you could hardly push the pillar back into place. The modern survey gives an average width of 99 centimetres, close to two Egyptian royal cubits.\n\nYou can try the smaller divisions of the measuring stick with your own hand. Four finger widths made a palm. Seven palms made a cubit. At a little over 52 centimetres to the cubit, the distance round an average pillar works out to about 53 palms.\n\nThe measurements let us test an attractive guess. Did the quarrymen simply mark out a square two cubits on each side? A pair of royal cubits would come to almost 105 centimetres. That’s about three finger widths more than we measure today. We have the finished pillars. We don’t have the lines that first marked their edges.\n\nWhatever size the builders aimed for, each square they spared gave the next team four upright surfaces. The artists had room for sixteen encounters between a king and his gods.',
    source: 'Theban Mapping Project · Dimensions of chamber F', url: 'https://thebanmappingproject.com/tombs/kv-17-sety-i#chamber--5629',
    related: [
      ['Convert fingers and palms into royal cubits', glossary('cubit')],
      ['Visit the village where the tomb builders lived', 'https://en.wikipedia.org/wiki/Deir_el-Medina#Village'],
    ],
  },
  {
    at: [-0.28, 2.512, 1.29], zoom: 1.78, view: [.76, eye, 1.36],
    title: 'Two names, one king', label: 'Hathor · First pillar', kind: 'Royal names',
    translation: 'Menmaatre, “The order of Ra endures”. Seti Merenptah, “Seti, beloved of Ptah”.',
    story: 'In his temple at Abydos, Seti stands beside his son, the future Ramesses II. The young prince holds rolls of papyrus, ready to recite an offering for the kings of Egypt. Two long rows of royal names face him. The last of the 76 names belongs to his father.\n\nTo find it, start with the two ovals on this pillar. Each oval, called a cartouche, encloses a royal name. The one on the left gives Seti’s personal name. The right holds Menmaatre, the name he took when he became king. That’s the one the prince would read at Abydos.\n\nInside it, a red sun disk stands for Ra, the sun god. Below sits Maat, the goddess of truth and justice. Her presence spells out a king’s duty to keep the world in order.\n\nNow imagine being the prince reading down the long list. You might expect to meet every king who had held that office. But whole generations are missing. The rulers associated with the royal city at Amarna, including Akhenaten, have been left out.\n\nWhat did a missing king lose?\n\nAbove the names at Abydos runs a list of gifts. For each king, the prince could recite an offering of a thousand loaves of bread, a thousand cattle, a thousand birds and much more. For a king left off the list, there would be silence.',
    source: 'Peter Lundström · Seti’s names in hieroglyphs', url: 'https://pharaoh.se/pharaohs/Seti-I/',
    related: [
      ['Find Seti at the end of the Abydos king list', 'https://pharaoh.se/kinglists/abydos/'],
      ['Meet Maat, goddess of justice and order', glossary('maat')],
    ],
  },
  {
    at: [-0.619, 2.761, 0.67], normalAxis:'z', zoom: 2.12, view: [-0.86, eye, -0.48], secondary:true,
    title: 'Which way is the bird looking?', label: 'Bird over the king’s name · First pillar', kind: 'Reading direction',
    translation: 'A bird facing right usually marks a text read from the right.',
    story: 'You can find the beginning of an Egyptian inscription before you know a single word. Start with the little bird perched above the oval frame. Find its beak and the much longer sweep of its tail.\n\nA scribe could arrange the same words from left to right or right to left. The trick is to approach the animals and people in the writing face to face. If a bird looks right, start on the right. In a vertical column, begin at the top.\n\nThere’s a reason for learning this before trying to pick out the words. A long string of Egyptian signs usually comes without the spaces we leave between words. Some signs are tall and thin. A bird can be wide enough to shelter two smaller signs under its breast and tail.\n\nHere a bird and a red disk fit into the space above a royal name. Compare the signs on each side of the scene. The king faces the jackal god Anubis. On Seti’s side the little duck faces the same way as the king. The signs over Anubis are lost from this photograph.\n\nThat habit can help us put a broken monument back together. On a fragment from the city of Amarna the figures of King Akhenaten and Queen Nefertiti have broken away. Part of the sun disk and several lines of writing survive.\n\nFrom those lines alone we can put the king and queen back on the left and turn them towards the sun. Their captions still tell us where to look.',
    source: 'Egyptian hieroglyphs · Direction of writing', url: 'https://en.wikipedia.org/wiki/Egyptian_hieroglyphs#Phonetic_reading',
    related: [
      ['Try reading the columns over Seti and Hathor', photo(10066)],
      ['Compare the direction of the birds above Isis', photo(10067)],
    ],
  },
  {
    at: [-0.28, 2.188, 1.045], zoom: 1.09, view: [.95, eye, 1.25],
    title: 'The West has arms', label: 'Hathor · First pillar', kind: 'Divine name',
    translation: 'Imentet, “She of the West”.',
    story: 'Once a year, during the Beautiful Feast of the Valley, a procession crossed the Nile at Thebes, the city we now call Luxor. People carried statues of gods and kings from the east bank to visit the temples of dead rulers on the west bank.\n\nEvery evening the sun made a journey in the same direction, disappearing behind the hills where families buried their dead. Every morning it returned. Egyptians hoped the people they loved could also come back to life.\n\nThe woman holding Seti wears a tiny bird on a tall stand above her hair. This is the emblem of the West. Here the place itself has come to meet him in the form of Hathor, a goddess who welcomes the dead as her children.\n\nAt Thebes there was another way of picturing that welcome. Artists drew the steep slopes of the western burial ground and showed a cow coming out of the mountain. The animal was Hathor too. A traveller arriving by river would have seen those hills long before reaching any particular tomb.\n\nCome back to the two faces on the pillar. The king is close enough for Hathor to put her hand on his shoulder. A journey that took a boat, a procession and a walk inland has come down to the distance between two people in an embrace.',
    source: 'Hathor’s welcome to the dead', url: 'https://en.wikipedia.org/wiki/Hathor#Afterlife',
    related: [
      ['See Seti in Hathor’s embrace on the original pillar', photo(10066)],
      ['Follow the festival procession across the Nile', glossary('beautiful-feast-valley')],
    ],
  },
  {
    at: [-0.28, 1.144, 1.04], zoom: 1.35, view: [0.51, eye, 1.09], secondary:true,
    title: 'A dress made of beads', label: 'Hathor’s dress · First pillar', kind: 'Dress',
    translation: 'A repeating pattern like a net of beads.',
    story: 'If Hathor stepped away from the king, would her dress make a sound? The tiny circles covering her skirt run in orderly rows. One way to get that effect in real life was to string hundreds of beads together.\n\nAt a site called Qau, archaeologists found a remarkable outfit in grave 978. Long before Seti’s reign, someone had threaded little blue and black cylinders of glazed material into a net that could fit over a body.\n\nIt took several kinds of skill to make such a garment. The beads were made of Egyptian faience. A craftsperson could start with crushed quartz or quartz sand, mix it with other ingredients and shape tiny cylinders with holes for the thread. Firing gave the surface a glossy glaze.\n\nNow imagine threading the skirt. A row of loose cylinders will slide down a string. To spread them out across the hips and keep the pattern even, the maker had to join the strands into a network. A single broken thread could disturb a whole patch of the design.\n\nThe even pattern down Hathor’s legs is all the artist has given us to go on. It might also represent a design worked into cloth. The dress from Qau lets us imagine the weight and rustle of one possibility.',
    source: 'The beaded dress from grave 978 at Qau', url: 'https://en.wikipedia.org/wiki/Clothing_in_ancient_Egypt#Women',
    related: [
      ['Examine the full length of Hathor’s dress', photo(10066)],
      ['Discover how quartz sand became glazed faience', glossary('faience')],
    ],
  },
  {
    at: [-0.613, 2.062, 0.67], normalAxis:'z', zoom: 1.46, view: [-0.9, eye, -0.40], secondary:true,
    title: 'Stripes that turn a corner', label: 'Headcloth · First pillar', kind: 'Royal dress',
    translation: 'Nemes, the striped cloth worn by a king.',
    story: 'Follow the stripes down the side of Seti’s head. Behind his ear they turn a corner and run down over his shoulder. If you’ve seen the gold mask of Tutankhamun, you’ve seen this trick before.\n\nArtists show both kings in a royal headcloth called a nemes. It covered the forehead and tied behind the head. Two flaps hung in front, one on either side of the chest.\n\nTake a closer look at the fabric behind the ear. Over the rounded part of the head the lines spread out like the ribs of a fan. Where the flap hangs down the chest, they form a much more regular ladder. You can almost feel the change from tight cloth to a loose end.\n\nAt the shoulder two sets of stripes meet. Seti wears a banded collar too. Follow one band of the collar round the neck and see where it disappears under the flap. That tiny interruption tells you which item sits on top.\n\nTutankhamun’s goldsmith faced a different problem. How do you make a sheet of solid gold look like folded fabric? On the burial mask, strips of blue glass pick out each change of direction against the gold.',
    source: 'Theban Mapping Project · How a nemes was worn', url: glossary('nemes'),
    related: [
      ['Compare the headcloths of several kings', 'https://en.wikipedia.org/wiki/Nemes'],
      ['See the blue glass stripes on Tutankhamun’s mask', 'https://en.wikipedia.org/wiki/Mask_of_Tutankhamun#Design_and_composition'],
    ],
  },
  {
    at: [-X+.02, 1.539, -0.422], zoom: 1.01, view: [.55, eye, .05],
    title: 'The river between the lines', label: 'Book of Gates · Stair wall', kind: 'Scene layout',
    translation: 'Far bank above, river in the middle, near bank below.',
    story: 'In Seti’s Egypt a boat could carry you between towns, past fields and temples, with people going about their business on both banks. Egyptians gave the sun god Ra a river to travel on, too.\n\nAt sunset Ra entered the world of the dead by boat. He had twelve hours to get back to the eastern horizon. With every hour came a new gate, guarded by snakes. At one gate the instructions survive on Seti’s stone coffin. A member of the crew calls to the guardian to open up and let Ra bring light into the darkness.\n\nThe photograph of the entrance wall below shows four men at a towrope. At the other end of the rope rides a splendid boat with a little shelter on deck. Now trace the line beneath their feet round the corner of the room. The boat goes out of sight but you’re still following the river.\n\nTry drawing that river from the deck. Face one bank and you turn your back on the other. Here the artists have tipped both banks up so that you can see who lives along each shore.\n\nThat gives us a way to read the story we call the Book of Gates. In the middle row you meet the beings who share the waterway with Ra. The ground above belongs to the far bank. The figures below are on the bank nearest you.',
    source: 'Sir John Soane’s Museum · Reading the river scenes', url: soane,
    related: [
      ['Meet Ra and his crew in their boat', photo(10072)],
      ['See the guarded gate on the entrance wall', photo(15497)],
    ],
  },
  {
    at: [-X+.02, 2.461, 0.513], zoom: 1.38, view: [-2.22, eye, .72],
    title: 'A field of your own', label: 'Book of Gates · Upper register', kind: 'Parallel text',
    translation: '“Take the cord, draw it tight and mark out the fields of the West.”',
    story: 'What would you eat if you had to live forever? People who depended on the harvest along the Nile had a practical answer. First, you needed some good land.\n\nThe men in this row are surveyors. Between each pair, the painter has shown the slack in a measuring cord rolled into a spiral. In a second version of the scene carved on Seti’s stone coffin, the sun god Ra tells them to pull that line tight and mark out fields for the dead. The crops will supply their food.\n\nThen came the question of who would work those fields. Living Egyptians could be called up for labour. What if the officials in the next world kept a list too?\n\nAn ingenious answer turns up in Egyptian graves. Little figures called shabtis carry the name of the person who might be called to work. Many have a short spell written across their bodies. It instructs the figure to answer the summons on the owner’s behalf.\n\nSome even came with digging tools and baskets. In Seti’s day a wealthy person might have several of these workers. A few centuries later the arrangements could be more ambitious.\n\nSome families provided a worker for every day of the year and thirty-six overseers to keep an eye on them. The people packing the grave had thought about the duty roster as well as the harvest.',
    source: 'Book of Gates · The surveyors, pp. 149–150', url: book(150),
    related: [
      ['Trace the cord above the coils of the serpent', photo('udvvok00432')],
      ['Explore the tools and servants packed for the next life', 'https://thebanmappingproject.com/articles/funerary-equipment'],
    ],
  },
  {
    at: [-X+.02, 2.248, -2.082], zoom: 1.73, view: [-2.15, eye, 0.42], secondary:true,
    title: 'A fair measure', label: 'Feathers · Stair wall', kind: 'Parallel text',
    translation: '“What is right is the cord in Ament.”',
    story: 'One farmer moves a boundary a hand’s width. His neighbour loses a strip of land all the way down a field. To decide what belongs to whom, you need an honest person at each end of the measuring line.\n\nBelow the coiled rope are three shapes like upright feathers. A feather could stand for Maat, the Egyptian idea of justice. A passage on Seti’s stone coffin makes the connection between measuring and judging unusually clear.\n\nThe sun god Ra gives the men holding the rope a series of instructions. Pull the line tight. Mark out the boundaries. Then comes a startling claim about Ament, the western land of the dead. The cord itself is what is right.\n\nTry the experiment in your mind. Hold one end of a cord still and walk away with the other, letting the middle sag. How far have you gone when you run out of line? A second person with the same cord, pulled taut, would get a bigger field.\n\nA little farther along in the text Ra assures the inhabitants that their homes and possessions belong to them. The promise means something because the artists have shown how the boundary will be set. You can see the hands responsible all the way down the line.',
    source: 'Seti’s coffin · Justice and the measuring cord, p. 150', url: book(150),
    related: [
      ['Find the coiled measuring rope on the tomb wall', photo('udvvok00432')],
      ['Meet Maat, the goddess who wore a feather', glossary('maat')],
    ],
  },
  {
    at: [-X+.024, 1.509, -1.339], zoom: 1.29, view: [-2.18, eye, .49],
    title: 'The last coil', label: 'Book of Gates · Middle register', kind: 'Parallel text',
    translation: '“Give the serpent no way to escape, so that I may pass.”',
    story: 'Every night the sun god Ra sails through the world of the dead. At each gate along the way he needs help from the gods who live there. The pale figures in this scene must let Ra’s boat through and keep a giant snake from following it.\n\nTrace the dark line from one figure to the next. Each of those great loops belongs to the same animal. Notice how much of its body the painter has packed into the space between two people. Pull those bends straight and the snake would stretch far beyond its guards.\n\nOn Seti’s stone coffin, nine gods carry it. The inscription gives the animal a precise limit. It may travel as far as the gateway. There it has to stop. As Ra approaches, he tells the bearers to hold it fast and leave it no way to escape.\n\nYet the sun god has brought another snake along for the ride. The creature called Mehen, “the Coiled One”, curves protectively over the shelter on Ra’s boat. You can see its loops on the entrance wall. Position matters if you want to tell the protector from the prisoner.\n\nThe inscription on the coffin also explains how the nine survive down here. They live on the sound of Ra’s voice. The moment they hear their orders is also the moment they are fed.',
    source: 'Book of Gates · The nine bearers, pp. 144–145', url: book(144),
    related: [
      ['Study the snake’s scales in a close photograph', photo('udvvok00433')],
      ['Meet Mehen, a snake who protected the sun god', glossary('mehen-serpent')],
    ],
  },
  {
    at: [-X+.02, 1.469, -3.463], zoom: 2.09, view: [-2.08, eye, 0.38], secondary:true,
    title: 'A reward for telling the truth', label: 'Beyond the serpent · Stair wall', kind: 'Parallel text',
    translation: '“There shall be breath to your nostrils.”',
    story: 'Just past the end of the snake a row of figures waits for the sun god to go by. What would you want from him if you had spent the night underground?\n\nA version of this procession on Seti’s coffin gives a surprisingly homely answer. Ra, the sun god, addresses people who spoke the truth while they were alive. He promises them air to breathe and a place to live near those who weigh people’s words.\n\nThe passage even gives a menu. There will be little cakes of bread to eat. Someone will pour out an offering of cool water for them.\n\nWhere would the meal come from? The inscription takes us briefly out of the world beneath the earth. People still living above ground are to make offerings for the dead. A gift left by a member of the family could reach someone living on the banks of this other river.\n\nThe figures nearest the snake stand so close that their arms almost touch. The different shapes of their heads are easier to pick out than their individual identities. The passage on the coffin gives us no roll of names for this group. A visitor arriving at a family grave with a loaf of bread, though, would have known exactly whom they meant to feed.',
    source: 'Seti’s coffin · A promise for those who spoke the truth, p. 145', url: book(145),
    related: [
      ['Find the waiting figures beyond the snake', photo(15491)],
      ['Explore the twelve gates the sun must pass', glossary('book-gates')],
    ],
  },
  {
    at: [-X+.02, 0.567, -3.245], zoom: 1.89, view: [-2.14, eye, .48],
    title: 'How long is a life?', label: 'Book of Gates · Lower register', kind: 'Parallel text',
    translation: '“Those who make firm the span of life.”',
    story: 'In the top row of this wall a team of surveyors stretches a cord to measure fields. The men down here have taken up what looks like another cord. Follow it under the red disks to the right. Just beyond the last pair of hands, a snake lifts its head.\n\nA second version of this scene, carved on Seti’s stone coffin, explains what these gods do with a living measuring line. They set the number of days certain souls may live in the world of the dead.\n\nIn that version twelve figures have a grip on the animal. Here you can follow the line across their bodies almost without interruption. Then watch what happens where the painter has run out of men. The line dips, rises and bends forward into a narrow head.\n\nThe text gives the serpent a name, Meterui in one English spelling. It also tells us whose future hangs on the measurement. These gods have power over the place where the enemies of Ra, the sun god, face destruction. When the allotted time runs out those souls will cease to exist.\n\nImagine seeing this beneath the picture of the surveyors. A share of good land on the upper bank makes it possible to live for ever. On the lower bank the same familiar act of drawing out a line can put an end to that hope.',
    source: 'Book of Gates · Measuring a lifespan, pp. 155–156', url: book(155),
    related: [
      ['Find the snake’s head on the original wall', photo(15491)],
      ['See how the gods hold the measuring line', photo('udvvok00435')],
    ],
  },
  {
    at: [-X+.02, 0.557, -1.054], zoom: 1.76, view: [-2.34, eye, 0.51], secondary:true,
    title: 'Where the red came from', label: 'Red disks · Stair wall', kind: 'Paint',
    translation: 'Red ochre gets its colour from iron oxide.',
    story: 'How can a painter make red last for three thousand years? The round shapes in this row still hold a deep rusty red. That resemblance to rust gives us a clue to an Egyptian paint recipe.\n\nPainters used an earth called red ochre. Its colour comes from haematite, a mineral made of iron and oxygen. Ground into a powder and mixed with a binder to help it stick, the earth became paint.\n\nThe red grains already had their colour when the painter dug them up. As long as they clung to the surface they could keep it for a very long time. Follow the rim of one circle. Where pale flecks break into the red, it can be hard to tell whether the colour has changed or a little of the painted surface has come away.\n\nEgyptians found uses for ochre far beyond the tomb. At the granite quarries of Aswan, workmen left ochre lines on stone near an enormous obelisk they never finished. The same family of pigments could colour a woman’s lips.\n\nA photograph can suggest which earth to investigate. To identify the mineral in this particular circle a conservator would need to examine the paint itself. For another example near Thebes, see the ochre paintings in the tomb of Nakht.',
    source: 'Ochre · Egyptian wall paintings at Thebes', url: 'https://en.wikipedia.org/wiki/Red_ochre#Ancient_Egypt',
    related: [
      ['Find the disks in a photograph of this wall', photo('udvvok00432')],
      ['Explore the materials painters used on tomb walls', 'https://en.wikipedia.org/wiki/Art_of_ancient_Egypt#Painting'],
    ],
  },
  {
    at: [2.906, 2.613, -Z+.02], normalAxis:'z', zoom: 1.60, view: [2.82, eye, -2.51],
    title: 'Where hours are born', label: 'Book of Gates · Rear wall', kind: 'Parallel text',
    translation: '“The place where the hours are born.”',
    story: 'In the nearby tomb of Ramesses VI there’s a chart of the night sky with a seated man beneath it. It suggests a way to tell the time. One person sat still while another watched the stars line up with his head and shoulders. At a particular hour a star might appear just above his left eye.\n\nYou’d need to know the date as well as the star. A star reaches the same point in the sky about four minutes earlier each night. After a fortnight your clock could be nearly an hour out. The tables give different alignments for different dates.\n\nSeti’s artists worked more than a century earlier. They gave the stars a part in the story of the sun god’s voyage through the night. See the little star in front of each man, just above the rope in his hands.\n\nThe version on Seti’s stone coffin shows how the men are linked. Two ropes twist together and then open out into a loop around each of twelve gods. Each god has a star in front of him. As the sun god arrives, the text calls this the place where the hours are born.\n\nThe two tombs offer quite different views of the same long night. One asks you to sit very still and wait for a star to move. In the other you can follow a rope to the birthplace of the hours.',
    source: 'Book of Gates · The rope and the hours, pp. 205–210', url: book(209),
    related: [
      ['Learn how a seated observer helped tell the time', 'https://en.wikipedia.org/wiki/Egyptian_astronomy#New_Kingdom_Period'],
      ['See the seated men on the star chart in KV9', photo(16636)],
    ],
  },
  {
    at: [3.177, 2.414, -Z+.02], normalAxis:'z', zoom: 1.78, view: [3.09, eye, -2.68], secondary:true,
    title: 'Three strokes and a star', label: 'Below the rope · Rear wall', kind: 'Grammar',
    translation: 'Three strokes can mark a plural.',
    story: 'There’s a tiny star between each pair of men. Now go just below the rope at their waists. Three short strokes stand side by side. Would you read them as a number?\n\nSuppose a scribe is drawing up an account. Three upright strokes would be a perfectly good way to write three. Add a picture of a coil of rope in front of them and you could have a hundred and three. Each little coil in the Egyptian number system stands for a hundred.\n\nOn the next line the scribe describes a group of people. The very same three strokes could do a job English often gives to the letter s. One picture and three little marks can tell you that a word stands for a whole group. There might be dozens of people in it. There was even a special form of a word for two things that went together, what grammarians call a dual. A scribe could mark a pair with two strokes.\n\nHere the marks fit into a gap between two sets of legs. All along this line the artists have tucked other signs into the same narrow space. Before turning the strokes into a head count, we would need to read the words on either side of them.',
    source: 'Egyptian hieroglyphs · How scribes marked a plural', url: 'https://en.wikipedia.org/wiki/Egyptian_hieroglyphs#Grammatical_signs',
    related: [
      ['Compare the strokes with sign Z2', 'https://en.wikipedia.org/wiki/List_of_Egyptian_hieroglyphs'],
      ['See a coil of rope stand for the number one hundred', 'https://en.wikipedia.org/wiki/Egyptian_numerals'],
    ],
  },
  {
    at: [-0.98, 2.34, -0.89], normalAxis:'z', zoom: 1.38, view: [-.98, eye, .25],
    title: 'A falcon wears the sun', label: 'Solar god · Rear pillar', kind: 'Possible identification',
    translation: 'Ra-Horakhty, “Ra, Horus of the Two Horizons”.',
    story: 'In the room where Seti was buried, the sun god sails in a boat with a crew of two. There he wears the horns of a ram. Here on the pillar the king comes face to face with a bird of prey.\n\nThe hooked beak is a clue to Horus, the falcon god of the sky. The disk balanced on his head belongs to Ra, the sun. Together they suggest a form called Ra-Horakhty. The two horizons in his name mark the places where the sun rises and sets.\n\nAn Egyptian watching the sun go down behind the cliffs at Thebes had to account for a remarkable journey. How could a light that had vanished in the west reappear on the opposite side of the river in the morning?\n\nIn the story painted down here, the sun travels back east through the world of the dead. Artists could change a god’s appearance to show what he was doing. The falcon belongs to the open sky. The ram is the form Ra takes on his night voyage.\n\nA falcon and a disk alone can leave some doubt about a god’s exact name. In the photograph below, Seti offers wine to a falcon god in the burial chamber. The tomb survey identifies the god receiving the gift as Ra-Horakhty.',
    source: 'Theban Mapping Project · Two forms of Ra', url: glossary('ra'),
    related: [
      ['See Seti offering wine to the falcon god', photo(16198)],
      ['Compare Ra’s appearance on the night boat', photo(15490)],
    ],
  },
  {
    at: [-0.77, 1.332, -0.89], normalAxis:'z', zoom: 1.35, view: [-0.88, eye, 0.22], secondary:true,
    title: 'Folding linen into a fan', label: 'Linen kilt · Rear pillar', kind: 'Dress',
    translation: 'Rows of fine pleats spread out from the waist.',
    story: 'A handful of fine lines fans out from the king’s waist. Trace them down to the hem. A painter could draw those folds in a few strokes. Getting real cloth to fall like that took a great deal more work.\n\nStart with a flax plant. The long fibres that make linen lie between the skin of the stalk and its woody core. Egyptian workers pulled up the whole plant, often while it was still green, and took the fibres out in flat strips.\n\nWe can pick up the work halfway through, thanks to a find at the ancient town of Lahun. Four little bundles of strips survive, each strip about a millimetre wide. To make a thread much longer than a single plant, workers overlapped the ends of one strip with the next and twisted them together.\n\nHow fine a fabric could you make that way? In 1977 conservators sorting through a bundle of old cloth from a cemetery at Tarkhan realised they were holding a linen dress. In a single centimetre they could count more than twenty threads running lengthwise.\n\nEven in Seti’s day that dress would have been nearly two thousand years old. Some of the little pleats across the top are still in place.',
    source: 'Ancient Egyptian clothing · Kilts and aprons', url: 'https://en.wikipedia.org/wiki/Clothing_in_ancient_Egypt#Men',
    related: [
      ['Follow the making of linen from flax to thread', 'https://en.wikipedia.org/wiki/Linen#Production_method'],
      ['See a surviving Egyptian linen dress from Tarkhan', 'https://en.wikipedia.org/wiki/Tarkhan_dress'],
    ],
  },
  {
    at: [-0.28, 2.633, -1.26], zoom: 1.95, view: [.91, eye, -1.38],
    title: 'When a bird means “son”', label: 'Isis · Rear pillar', kind: 'Royal title',
    translation: 'Sa Ra, “Son of Ra”.',
    story: 'Seti’s father was a soldier named Paramessu. He rose through the army, became a chief minister and eventually ruled Egypt as Ramesses I. When his son inherited the throne, royal tradition gave Seti a second father.\n\nYou can read the claim yourself. Find the duck and the little red disk just above the oval on the left. That oval is a cartouche, the frame around a king’s name. The two pictures outside it tell you how to introduce him.\n\nThe Egyptian word for a certain kind of duck sounded like the word for “son”. A scribe could borrow the sound of one word to write the other. We usually say it aloud as sa. The red disk stands for Ra, the sun god. Together they give us “Son of Ra”.\n\nThe title was already over a thousand years old when Seti came to the throne. It introduced his personal name, the one he had before he became king.\n\nAnd that name takes us straight back to his ordinary family. Paramessu’s own father was a troop commander from the eastern Nile Delta. His name was Seti too. In a few inches of writing you can trace the king’s ancestry both to the sun and to his grandfather.',
    source: 'How the duck and sun spell the royal title', url: 'https://en.wikipedia.org/wiki/Ancient_Egyptian_royal_titulary#Personal_name_(nomen)',
    related: [
      ['Read the signs above Seti and Isis in the tomb', photo(10067)],
      ['Trace the rise of Seti’s father through the army', glossary('rameses-i')],
    ],
  },
  {
    at: [-0.28, 2.335, -1.66], zoom: 1.55, view: [0.75, eye, -1.62], secondary:true,
    title: 'The throne on her head', label: 'Isis · Rear pillar', kind: 'Divine name',
    translation: 'The throne gives the sounds st in the Egyptian name of Isis.',
    story: 'The little black shape above this woman’s hair is a seat viewed from the side. The back rises straight up from a low seat. The Egyptians used a picture of a throne to write part of the name Isis.\n\nHer son Horus had a claim to the real throne. His father, the god Osiris, had been killed by his own brother. Isis hid the little boy in the papyrus thickets of the Nile Delta until he was old enough to challenge his uncle.\n\nOn a monument made centuries after Seti’s burial, Isis tells a story about another mother. The woman sees the goddess coming down the road with seven scorpions for company. Terrified, she shuts her doors against them.\n\nThe scorpions decide to take revenge. They pool their venom on the tail of one called Tefen. He slips underneath the door and stings the woman’s little boy. His mother runs through the town calling for help. Nobody comes.\n\nIsis hears her. The child has done nothing wrong. The goddess goes to him, lays both hands on him and speaks a spell to draw out the poison.\n\nFollow the sweep of the arm around Seti on this pillar. A king has come to the mother who kept a future ruler alive and would cross a threshold to save a stranger’s child.',
    source: 'Isis · The throne in her name', url: 'https://en.wikipedia.org/wiki/Isis#Name_and_origins',
    related: [
      ['See Isis holding her son Horus in a bronze statuette', 'https://www.clevelandart.org/art/1993.110'],
      ['Read how Isis protected Horus as a child', 'https://en.wikipedia.org/wiki/Isis#Mother_goddess'],
    ],
  },
  {
    at: [-0.28, 1.894, -1.191], zoom: 1.26, view: [0.45, eye, -1.27], secondary:true,
    title: 'How to make a collar curve', label: 'Beadwork · Rear pillar', kind: 'Jewellery',
    translation: 'Usekh, a broad collar.',
    story: 'Try laying a string of beads around the base of your neck. Now lay a second row below it. By the time you reach the outside edge of the king’s collar you’ll need a much longer string.\n\nAn Egyptian jeweller had to solve that problem over and over. A broad collar called a usekh could have many rows of brightly coloured beads. Even its name tells you what mattered about the shape. The Egyptian word means “breadth”.\n\nSee how the horizontal bands run up against a straight edge on either side. On a real collar, fittings at the ends could gather all those separate strings together. Some collars even had a weight hanging down the back to balance the pull on the chest.\n\nTwo discoveries let us follow the work from a bench to a burial. Elsewhere at Thebes, the tomb of a royal official named Rekhmire has a picture of craftspeople drilling and threading beads. Each tiny hole had to be wide enough to take the thread without splitting the bead.\n\nAnd centuries earlier, a man named Wah went to his grave with a collar of blue glazed beads. Even the linen thread survived. The photograph of Wah’s collar below lets you count how many beads it took to make one smooth line of colour.',
    source: 'The broad collar of Wah · Beads on linen thread', url: 'https://en.wikipedia.org/wiki/Usekh_collar',
    related: [
      ['Examine Seti’s collar beside the matching one worn by Isis', photo(10067)],
      ['Explore the glazed material used for the beads', glossary('faience')],
    ],
  },
  {
    at: [-1.34, 2.27, .99], zoom: 1.4, view: [-2.83, eye, 1.04],
    title: 'The son takes the crown', label: 'Crowned falcon · First pillar', kind: 'Symbol',
    translation: 'The double crown of Upper and Lower Egypt.',
    story: 'When Seti died, his son Ramesses inherited a kingdom that Egyptians called the Two Lands. Upper Egypt lay upstream, to the south. Lower Egypt spread out into the marshes of the Nile Delta in the north. Each had its own crown.\n\nThe falcon here wears both at once. The tall white crown of the south fits inside the red crown of the north. You can even see the delicate curl that projects from the front.\n\nHorus, the falcon god, had fought to win the throne after his uncle killed his father Osiris. For an Egyptian prince that story carried an obligation. When he became Horus, the living king, what would he do for his dead father?\n\nSeti left his son a lesson in stone at his temple at Abydos. In a long gallery the young Ramesses stands in front of his father with rolls of papyrus to read from. They face row after row of the names of earlier kings. Seti promises to do for them what Horus did for Osiris by making offerings in their memory.\n\nWhen his turn came, Ramesses helped finish the very temple in which the two appear together. He would wear the double crown as Ramesses II for more than sixty years.',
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
    story: 'Seti is being brought before a king who has already died. In the full scene on the back wall, the falcon god Horus leads him towards Osiris and the goddess Hathor. Here you can see Osiris up close. His body is wrapped like a mummy, but his hands still hold the emblems of a ruler, a curved staff and a flail.\n\nFollow the curve of the staff beside his shoulder. Then trace the other handle across it. The two arms meet high on the chest. The rest of the body makes one continuous white shape, with no separate legs for walking.\n\nHow could a king in that condition govern anybody?\n\nThe answer lay in a family quarrel. Egyptians told how Osiris’s brother Seth killed him and took his throne. Isis, the wife of Osiris, gathered the pieces of her husband’s body and restored him to life.\n\nWhen their son Horus won back the kingdom, there were two generations of kings alive in the same story. Each had a place to rule. Horus took charge of Egypt, while his father became the sovereign of the dead.\n\nSeti’s burial brought that arrangement home to his family. His son Ramesses now occupied the throne in Egypt. Here, in the hands of the wrapped figure waiting to receive Seti, the artists showed what authority a dead king could still possess.',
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
    story: 'To see a dead god come back to life, you needed a little river mud, a handful of barley and a few days to wait.\n\nEgyptians made shallow frames of wood or pottery in the shape of Osiris, the murdered god who became king of the dead. They filled the outline with silt and let seeds sprout in it. Soon the figure that had lain flat and still was putting out green shoots.\n\nOne of these figures lay in a black box underneath a pile of chests and model boats in the nearby tomb of Tutankhamun. The excavation records let us unwrap it almost layer by layer.\n\nThe figure was as tall as a man. There was an outer sheet of linen with bands knotted underneath. More wrappings followed, right down to the ankles. Beneath the last thin layer lay a rough wooden frame lined with cloth and filled with river silt.\n\nIn the silt the excavators could still see where the barley had grown. The shoots had reached a height of nearly eight centimetres.\n\nSee how dark the god’s face appears against his white crown on Seti’s wall. Egyptian artists could give Osiris the black of fertile river soil or the green of growing plants. In that wooden frame the two colours would have followed one another, just as they did in the fields along the Nile.',
    source: 'Theban Mapping Project · Germinating Osiris', url: glossary('germinating-osiris'),
    related: [
      ['See Horus lead Seti up to Osiris and Hathor', photo(14300)],
      ['Follow Osiris through the rituals of the grain harvest', 'https://en.wikipedia.org/wiki/Osiris#The_God_of_Grain'],
    ],
  },
  {
    at: [2.659, 0.82, -Z+.02], normalAxis:'z', zoom: 1.35, view: [2.63, eye, -2.58], secondary:true,
    title: 'Getting dressed for the next world', label: 'Dark hair · Rear wall', kind: 'Daily life',
    translation: '“Ye have put on your wigs.”',
    story: 'The man bending forward has a sweep of dark hair that curves in at his neck. It’s hard to tell from a painting whether someone grew hair like that or put it on in the morning.\n\nIn Seti’s Egypt, wealthy men and women wore wigs. A maker could use real human hair, sometimes adding fibres from a date palm, and work it into tight curls or fine braids. The smoothly rounded outline here gives little away about how this particular head of hair was made.\n\nThere is a lovely clue to the importance of getting dressed on the stone coffin made for Seti. As the sun god makes his nightly voyage across the sides of the coffin, a voice addresses a group of gods in the land of the dead.\n\nThey have gathered up their bones. The separate parts of their bodies have knit together. They can feel a sweet breeze in their nostrils again. Then, in the same breath, the speaker congratulates them on getting into their clothes and putting on their wigs.\n\nThis is a different group from the figures on the wall. But the sequence on the coffin helps explain the care given to a detail as ordinary as a hairdo. Once the gods could breathe, they still had to get ready to be seen.',
    source: 'Seti’s coffin · Dressing after waking, p. 200', url: book(200),
    related: [
      ['Explore how Egyptian wigs were made', 'https://en.wikipedia.org/wiki/Clothing_in_ancient_Egypt#Wigs'],
      ['See a sleeping figure with its wig still in place', photo(15495)],
    ],
  },
  {
    at: [1.36, .99, fa.end+.025], normalAxis:'z', zoom: 2.55, view: [1.29, eye, -3.18],
    title: 'The drawing room', label: 'Gate to chamber Fa', kind: 'Field account',
    translation: '“You would think they had been drawn only the day before.”',
    story: 'In 1817 the explorer Giovanni Belzoni walked through this doorway, went down three steps and found a room full of drawings. He called it the “drawing-room”. The lines on the walls looked so fresh, he wrote, that you would think the artists had only just put down their brushes.\n\nA visitor entering that room faced a choice. There were two more square pillars ahead and drawings all around. To go deeper into the tomb you had to turn round, come back through this doorway and find the stairs in the hall behind you.\n\nBelzoni followed those stairs and immediately noticed how much the work changed. Farther down, the colours had a gloss to them. In one small room the figures stood out from the wall in shallow relief. To get that effect, sculptors had cut away the stone around them.\n\nBack in the room of drawings you can still see what the sculptors started with. One scene shows a seated figure on each side of a sun disk. Along the edges of their arms a second, fainter outline survives.\n\nSomeone thought those arms needed adjusting. A sculptor cutting away the background might have removed the old lines for ever. The unfinished room has preserved both the first attempt and the correction.',
    source: 'Belzoni’s account of the unfinished room, p. 75', url: book(75),
    related: [
      ['Spot an artist’s correction in a drawing next door', photo(15488)],
      ['See an unfinished portrait of Seti offering incense', photo(15485)],
    ],
  },
  {
    at: [1.90, 2.273, fa.end+.025], normalAxis:'z', zoom: 4.20, view: [1.27, eye, -3.48], secondary:true,
    title: 'Why copy a book onto a wall?', label: 'Sun disk · Unfinished chamber Fa', kind: 'Parallel text',
    translation: 'A copy of the pictures can help the dead travel with Ra.',
    story: 'In the faint drawing through the doorway, a little round sun sits high above a line of writing. A passage from another copy of this Egyptian book gives us a rare glimpse of the instructions for using it.\n\nThe book is called the Amduat. It follows the sun god Ra through twelve hours of darkness. At the tenth hour a passage tells the reader to make a copy of the pictures and to learn the names of the gods in them.\n\nConsider how much information a handful of lines can carry. Find the fainter disk to the left of this one, between another pair of seated figures. The account of the tenth hour describes two snakes standing on their tails. Their bodies cross low down, then rise straight up to support the disk of the sun.\n\nIn that account the two figures wear the crowns of northern and southern Egypt. Each goddess holds a finger to her mouth, a gesture Egyptian artists gave to children. Even if the colours have gone, you can start matching shapes to a story about a sun soon to be born again.\n\nWhat was the reward for getting all that detail right? The passage promises that a person who knows these pictures and names can travel through the world of the dead. Nobody will turn him back when he tries to join Ra.',
    source: 'The Amduat · Instructions for the tenth hour, p. 215', url: 'https://archive.org/details/the-egyptian-heaven-and-hell-vol-1/page/215/mode/1up',
    related: [
      ['Examine the drawing of the disk and two goddesses', photo(15488)],
      ['Explore the ancient title of the Amduat', glossary('imydwat')],
    ],
  },
  {
    at: [-0.94, 1.793, 0.67], normalAxis:'z', zoom: .86, view: [-.85, eye, -.48],
    title: 'The jackal’s embrace', label: 'Anubis · First pillar', kind: 'Symbol',
    translation: 'Ankh, “life”.',
    story: 'Before a royal tomb could be closed, embalmers had to prepare the king’s body for burial. Egyptians placed those workers and the body in their care under the protection of Anubis. Here the god has a man’s arms and the long dark muzzle and pointed ears of a jackal.\n\nSee how close the two faces come. Follow the two arms where they cross and then separate. Beneath the elbow on the right hangs an ankh, the looped cross that means life. All the work of preserving the body had a purpose. Seti was going to need it again.\n\nIf you passed the same god on the way out, would you recognise him? In an unfinished drawing higher up the stairs, the human arms and legs have gone. The long ears remain. Anubis is lying down on a shrine, a jackal from head to tail.\n\nIt’s the way you might find a dog lying across a threshold. In this valley officials sealed tomb entrances with a stamp showing the animal lying above nine bound captives. Anyone who broke through the seal would leave evidence that someone had disturbed the burial.\n\nThere is a fine change in the god’s manner between the two pictures. A thief coming in would meet the captor of nine men. Here, inside, Seti meets someone who can hold him.',
    source: 'Theban Mapping Project · Anubis and the tomb seals', url: glossary('anubis'),
    related: [
      ['Find the two jackals inside a singer’s coffin', 'https://www.clevelandart.org/art/1914.714'],
      ['See a sketch of the recumbent jackal in Seti’s tomb', photo(16240)],
    ],
  },
  {
    at: [-0.725, 1.317, 0.67], normalAxis:'z', zoom: 0.81, view: [-.94, eye, -.40], secondary:true,
    title: 'Can you stand like Seti?', label: 'The king’s stride · First pillar', kind: 'Drawing',
    translation: 'One body viewed from several angles.',
    story: 'Take one step forward and hold still. Keep your knees pointing straight ahead. Now turn both shoulders towards someone standing beside you and try to keep your head pointing the way you’re walking.\n\nSeti makes it look easy. His artist could choose the clearest angle for each part of the body. Seen from the side, the legs show the length of his stride. Seen from the front, the shoulders show their full width.\n\nNow cover the bottom half of the king with your hand. How much of the pillar would you leave for the legs if someone asked you to finish the drawing? Another artist, working round the corner, might have quite a different answer.\n\nEgyptian artists had a way to settle the question. They could draw a grid on the wall and measure the figure in squares. In one widely used scheme a standing man measured eighteen fists from the ground to his hairline. That left room to change his headdress without changing his height.\n\nUsually a coat of paint hid the arithmetic. In the nearby tomb of Thutmose IV some squares show through the background of another scene with Anubis. Open the photograph below and you can see the guidelines that helped make a king’s impossible pose look so natural.',
    source: 'Egyptian art · Proportion and the human figure', url: 'https://en.wikipedia.org/wiki/Art_of_ancient_Egypt#Characteristics',
    related: [
      ['Find the grid showing through paint in the tomb of Thutmose IV', photo(15555)],
      ['Compare the poses in another embrace on Seti’s pillars', photo('udvvok00440')],
    ],
  },
  {
    at: [X-.02, 2.451, .019], zoom: 1.45, view: [2.16, eye, -.04],
    title: 'Heads without bodies', label: 'Book of Gates · Upper register', kind: 'Parallel text',
    translation: '“Drive back Apep when the heads emerge from him.”',
    story: 'There’s a face at the height of the men’s hands. A little farther along there’s another. At first they seem to belong to people standing behind the row. Follow the patterned line under their chins and you’ll see that they share one long body.\n\nThe sun god Ra is passing through the underworld by boat. Apep, a giant serpent, is trying to stop him. Until Ra reaches the eastern horizon, nobody on earth can see the next sunrise.\n\nWhat are the men doing with their hands so close to those heads? On Seti’s stone coffin a longer version of the picture shows twelve gods lifting the snake clear of the ground. Twelve human heads grow out of him, the first from his own head and the other eleven along his back.\n\nRa gives the order to strike as the heads emerge. He wants them swallowed up again inside the coils of the serpent. The gods have to get close enough to make it happen.\n\nEven that is only one encounter. Later the artists show a chain fastened to Apep’s neck. Sixteen figures take hold of it, and where the chain starts to rise again a single enormous hand reaches in to pull it down. Each sunrise meant Ra’s defenders had succeeded for one more night.',
    source: 'Book of Gates · The heads of Apep, pp. 203–205', url: book(205),
    related: [
      ['Study the forked weapons of Ra’s defenders', photo(15494)],
      ['See another battle with Apep in the burial chamber', photo('16201glossaryjpg')],
    ],
  },
  {
    at: [X-.02, 2.264, .53], zoom: 1.71, view: [2.98, eye, .30], secondary:true,
    title: 'A house with legs', label: 'Mouth sign · Upper register', kind: 'Sound sign',
    translation: 'A mouth can write the sound r.',
    story: 'A pair of red lips floats between the legs of two men holding a serpent. An Egyptian scribe could draw those lips for the word “mouth”, or borrow the first sound of the word, r, to help spell something else.\n\nHere’s a word you can build with that sound. Draw a tiny floor plan, a rectangle with a gap in one of the long sides for a doorway. Put a short upright stroke below it to signal that the picture stands for the thing itself. You’ve written “house”.\n\nTake away the stroke. Now you can borrow the two consonants in the Egyptian word for house, p and r. Draw the mouth underneath. It confirms the final r, a little like a helpful spelling hint. You still say it only once.\n\nFinally add a pair of walking legs. This last sign is silent. It tells you that the word has something to do with movement. With that last stroke of the brush the word you’ve written means “to go out”.\n\nThe house and legs are an example to try for yourself. Here on the wall we have only picked out the mouth. To find out what the scribe meant by it, we would have to follow the neighbouring signs just as closely.',
    source: 'Egyptian hieroglyphs · The house and the mouth', url: 'https://en.wikipedia.org/wiki/Egyptian_hieroglyphs#Simple_examples',
    related: [
      ['Find the mouth under sign D21', 'https://en.wikipedia.org/wiki/List_of_Egyptian_hieroglyphs'],
      ['See the mouth itself being opened in a ritual for Seti', photo('udvvok00473')],
    ],
  },
  {
    at: [X-.02, 1.56, .51], zoom: 1.18, view: [2.40, eye, .17],
    title: 'The keepers of a secret', label: 'Book of Gates · Middle register', kind: 'Parallel text',
    translation: '“Those whose hands and arms are hidden.”',
    story: 'In the story on this wall, a team of gods tows the sun god Ra through the underworld by boat. The team needs strong arms and a good grip on the rope. Yet these figures walking ahead have no hands in sight. Follow each shoulder down to the waist and the outline closes around the body.\n\nYou can find the same procession carved into the sides of Seti’s stone coffin. The inscription calls twelve of the figures the keepers of the sun god’s mystery. As he comes alongside, Ra himself tells them to cover their arms.\n\nWhat they say in reply takes us to three places at once. They ask for his soul to be in the sky, his shadow to enter a hidden place and his body to rest in the earth.\n\nStand outside in sunlight and your shadow goes wherever you go. Egyptians could imagine a time after death when a person’s shadow might make a journey of its own. Down the stairs in the next corridor an artist even gave the shadow of a dead person a separate figure, with arms and legs.\n\nSeti’s family faced much the same puzzle as the keepers of the secret. How could a king travel across the sky with the sun when they were about to leave his body deep in the ground?',
    source: 'Book of Gates · The hidden hands, pp. 195–196', url: book(196),
    related: [
      ['See the procession between two rows of gods', photo(15493)],
      ['Find the solitary shadow painted in the next corridor', photo(16221)],
    ],
  },
  {
    at: [X-.02, 1.445, -2.65], zoom: 1.04, view: [2.48, eye, -2.91], secondary:true,
    title: 'Who ate the temple dinner?', label: 'Gods in procession · Middle register', kind: 'Parallel text',
    translation: '“My nourishment is from your nourishment.”',
    story: 'Every morning in an Egyptian temple, a priest brought a meal to a statue. The god who lived in the temple could take the essence of the meal. That left the food itself. Where did it go?\n\nA loaf might go on to another statue and then to a chapel where a family kept the memory of someone who had died. At the end of the journey a priest could eat the bread. Egyptologists call this passing on of a meal the reversion of offerings.\n\nWe know a great deal about what went on around that meal. One of our best records is carved on the walls of Seti’s own temple at Abydos. A second, written on papyrus for the god Amun, follows the priest from the moment he lights the incense. When he leaves the shrine he even sweeps away his own footprints.\n\nSee the men here with their hands hanging straight down. In the version of this scene on Seti’s stone coffin, the position of their arms distinguishes eight gods of the temples from a second group of eight who hold their arms out in front.\n\nThe gods holding out their arms bring the provisions. When the sun god Ra speaks, he tells the gods that what feeds them feeds him too. A visitor to a temple might have understood exactly how that could work.',
    source: 'Seti’s coffin · The gods share their meal, p. 200', url: book(200),
    related: [
      ['Compare the arms of the two groups on Seti’s coffin', book(198)],
      ['Follow an offering through a temple’s daily rituals', 'https://en.wikipedia.org/wiki/Egyptian_temple#Daily_rituals'],
    ],
  },
  {
    at: [X-.02, 0.608, -.29], zoom: 1.05, view: [2.25, eye, .04],
    title: 'The bed with twenty-four legs', label: 'Book of Gates · Lower register', kind: 'Parallel text',
    translation: '“Gather your bones … Open your eyes and see the light.”',
    story: 'The figure lying down still has his feet wrapped together. Beneath him is a curved animal leg with a paw. It could belong to a wooden bed. But follow that spotted line past the sleeper’s feet. The bed keeps going.\n\nOn Seti’s stone coffin the full picture shows a serpent named Nehep stretching beneath twelve sleeping gods. Twenty-four lion legs support them, two for each sleeper. A god named Tuati stands nearby leaning on a long staff. His job is to wake them up.\n\nOrdinarily you might start by asking a sleeper to open his eyes. Tuati has to begin much earlier. He tells the gods to gather their bones and bring the pieces of their bodies together. Only then can they undo their bandages, take off their wigs and look at the light.\n\nHere the familiar signs of a funeral begin to run in reverse. The strips of linen that kept the body together can come off. The legs that have been held side by side will soon have to walk.\n\nTuati has a particularly good reason for them to get up. There are fields waiting for them to take possession of, with water to make the land productive. The account even tells us what the sleepers will eat and drink. There will be bread cakes and beer.',
    source: 'Book of Gates · The sleepers, pp. 210–217', url: book(217),
    related: [
      ['Examine a sleeper and the paw beneath his head', photo(15495)],
      ['Follow the serpent’s body under the next bed', photo('udvvok00437')],
    ],
  },
  {
    at: [X-.02, 0.844, -3.48], zoom: 1.45, view: [2.79, eye, -3.20], secondary:true,
    title: 'The workers put it in writing', label: 'Columns of text · Lower register', kind: 'From the Strike Papyrus',
    translation: '“Take note of our words.”',
    story: 'How fast could you draw one of these birds? Give it a beak, an eye and a folded wing. Now imagine trying to keep up with a roomful of people who all want you to write something down.\n\nEgyptian scribes had a much faster way to write. In the flowing script we call hieratic, a few strokes of a brush could stand for a carefully drawn picture. On a roll of papyrus now kept in Turin you can see how a scribe named Amennakht used it on a particularly noisy occasion.\n\nAbout a century after Seti, the people who built the royal tombs were waiting to be paid. They received food for their labour and the supplies had failed to arrive. On the tenth day of the month, Amennakht records, the crew passed the checkpoint shouting “We are hungry!”\n\nThe workers sat down behind the temple of a king who had died long before. Officials tried for days to settle the dispute. The workers wanted the matter taken to the highest authority in Egypt.\n\n“Write to the pharaoh our perfect lord, take note of our words,” they insisted. They wanted a letter sent to his chief minister too.\n\nMost of the voices we hear in this hall belong to gods and kings. On that roll of papyrus, the people who made rooms like this one got to put their own demands on record.',
    source: 'Museo Egizio · Amennakht’s report of the strike', url: 'https://collezioni.museoegizio.it/en-GB/material/Cat_1880/',
    related: [
      ['See a government letter written on limestone', 'https://en.wikipedia.org/wiki/Hieratic#Uses_and_materials'],
      ['Explore the tomb builders’ village and the strike', 'https://en.wikipedia.org/wiki/Deir_el-Medina#Strikes'],
    ],
  },
  {
    at: [1.47, 1.813, 1.17], zoom: .96, view: [.42, eye, 1.22],
    title: 'The price of a souvenir', label: 'Damaged relief · First pillar', kind: 'Conservation',
    translation: 'A “squeeze” was a mould taken directly from a relief.',
    story: 'In 1821 Londoners could step inside a copy of Seti’s tomb in a building on Piccadilly. The explorer Giovanni Belzoni had taken wax moulds of the walls in Egypt. Back in London, artists painted plaster casts to match watercolours made in the tomb.\n\nSoon visitors to the valley wanted copies of their own. They pressed damp paper, plaster or wax into the reliefs and peeled it away. The impression of a face could travel thousands of miles. Sometimes the paint travelled with it.\n\nWe know because a few of these moulds survive with ancient colour still clinging to them. In places where people took copy after copy the wall lost all its paint. You can see how much of a face can disappear along the ragged edge here, although we don’t know what caused this particular loss.\n\nTwo centuries later, a team faced the same problem Belzoni had tackled. How could you take away the shape of a carving, right down to the marks left by a chisel, while keeping the surface intact?\n\nIn 2001 a pilot project recorded sixteen square metres of this tomb in three dimensions at a resolution of a tenth of a millimetre. Egyptian operators trained in Luxor can now record the rise and fall of the painted surface without ever pressing anything against it.',
    source: 'Factum Foundation · The cost of making copies', url: 'https://factumfoundation.org/our-projects/digitisation/the-theban-necropolis-preservation-initiative/the-tomb-of-seti-i/',
    related: [
      ['See where wet moulds stripped paint from this hall', photo(16230)],
      ['Watch a team record the walls without touching them', 'https://factumfoundation.org/our-projects/digital-restorations/the-theban-necropolis-preservation-initiative/the-tomb-of-seti-i/recording/'],
    ],
  },
  {
    at: [1.47, 2.218, -1.59], zoom: 1.17, view: [.19, eye, -1.53],
    title: 'A name worn as a crown', label: 'Nephthys · Rear pillar', kind: 'Divine name',
    translation: 'Nebet-hut, “Lady of the House”.',
    story: 'When the god Osiris was murdered, two sisters searched for the scattered pieces of his body. They were Isis and Nephthys. In Egyptian accounts they gathered the pieces, mourned their brother and helped make it possible for him to live again.\n\nOne of those sisters is standing here with Seti. To tell which one, read the shape on her head. The little basket gives you the word for lady. The tall enclosure underneath supplies the word for house. Together they spell Nebet-hut, Lady of the House.\n\nOur name Nephthys comes from the Greek form of that title. Even after we can read the signs, a question remains. Which house? The word can also mean a temple, and scholars still disagree about what the name originally meant.\n\nHer duties are easier to see, especially in a painting in the nearby tomb of a later king, Siptah. The jackal god Anubis bends over the king’s wrapped body on a bed. Two women kneel at opposite ends. One guards the head while the other guards the feet.\n\nBetween them Isis and Nephthys have the whole length of the king’s body in their care. What the sisters once did for their brother, the family burying a pharaoh could hope they would do for him.',
    source: 'How Nephthys wears the signs of her name', url: 'https://en.wikipedia.org/wiki/Nephthys#Symbolism',
    related: [
      ['Compare the headdresses of Nephthys and Neith', photo('udvvok00441')],
      ['Find the two sisters keeping watch in Siptah’s tomb', photo(15609)],
    ],
  },
  {
    at: [1.47, 2.408, -1.32], zoom: 1.84, view: [0.21, eye, -1.35], secondary:true,
    title: 'A rope to keep a name safe', label: 'Rope frames · Rear pillar', kind: 'Protection',
    translation: 'A cartouche is a lengthened shen ring.',
    story: 'At the foot of each oval around Seti’s names is a little straight bar. To see what it’s doing there, imagine making the shape yourself with a piece of rope.\n\nBend the rope into a circle. Bring the ends together along one side and bind them into a straight line. You’ve made a shen ring. The Egyptian word shen means to encircle, and the unbroken loop offered protection that could last for ever.\n\nA falcon can carry a little ring like this in its claws. Now try fitting all the signs of a king’s name into the circle. Stretch the two sides apart to make room and you have the long oval we call a cartouche. That little bar at the bottom still marks the join in the rope.\n\nHere you can see the promise of protection working beautifully. After more than three thousand years the two names are still side by side. One belonged to Seti before he took the throne. The other marked the day he became king.\n\nDown the stairs the surveyors of the next corridor found place after place where someone had cut entire cartouches out of the rock. At the doorway an expedition led by the scholars Champollion and Rosellini removed two whole scenes of Seti with the goddess Hathor.\n\nThe two carvings once faced each other across a doorway barely two metres wide. To see both today you would have to travel from Paris to Florence.',
    source: 'The shen ring · A circle of protection', url: 'https://en.wikipedia.org/wiki/Shen_ring',
    related: [
      ['Compare the rope around the name of Ramesses IX', glossary('cartouche')],
      ['See the survey of the damaged corridor beyond the hall', 'https://thebanmappingproject.com/tombs/kv-17-sety-i#chamber--5634'],
    ],
  },
  {
    at: [1.94, 2.127, -1.95], normalAxis:'z', zoom: 1.68, view: [1.93, eye, -3.36],
    title: 'A cobra at eye level', label: 'Royal headdress · Rear pillar', kind: 'Symbol',
    translation: 'Iaret, “rearing cobra”, also called the uraeus.',
    story: 'The woman on the left reaches towards Seti’s chin. Just above his nose, between their faces, a tiny cobra lifts its head. Egyptologists call this rearing cobra a uraeus. It gave the goddess Wadjet, protector of northern Egypt, a place on the king’s forehead.\n\nWhat would one of these cobras look like in your hand? At Lahun, far north of this valley, excavators who entered the pyramid of an earlier king, Senusret II, found that robbers had got there first. A heavy stone coffin and an offering table remained.\n\nIn 1920 a team went back to clear the debris. Within half an hour of starting, the excavators had uncovered a treasure that both the robbers and the first excavators had missed. It was a royal cobra made of gold.\n\nStudy the photograph of the find below. The jeweller cut the head from deep blue lapis lazuli and set dark eyes into it. Two pieces of reddish carnelian sit just below the flared hood. Two loops tucked into the curving tail could fasten the snake to a crown.\n\nThat cobra belonged to a king who lived centuries before Seti. But it explains something about the placement of the one here. The fastening stayed hidden. Anyone coming face to face with the king met the gaze of his protector first.',
    source: 'Theban Mapping Project · The cobra and Wadjet', url: glossary('uraeus'),
    related: [
      ['Read the excavator’s account of the golden cobra', 'https://archive.org/details/lahun-ii/page/12/mode/2up'],
      ['See the gold and lapis cobra from Lahun', 'https://egypt-museum.com/uraeus-of-senusret-ii/'],
    ],
  },
  {
    at: [1.879, 1.859, -1.95], normalAxis:'z', zoom: 2.02, view: [1.93, eye, -3.36], secondary:true,
    title: 'A beard fit for a queen', label: 'Seti’s chin · Rear pillar', kind: 'Royal dress',
    translation: 'A false beard marked the wearer as pharaoh.',
    story: 'A dark strip runs down from the king’s chin. See how neatly it ends, as if someone could take the whole thing off? A pharaoh could do just that.\n\nA false beard was one of the ways a sculptor could tell you what office a person held. Two centuries before Seti, a woman named Hatshepsut took the throne of Egypt. Some of her statues show her in a royal kilt with just such a beard.\n\nA goldsmith making a burial mask faced a practical question. How do you keep that long narrow beard attached to the chin? On the famous gold burial mask of Tutankhamun, the beard alone weighs about two and a half kilos. Blue glass gives it the look of plaited hair.\n\nIn 2014 the beard came away as the mask was being taken out of its case for cleaning. A hurried repair with quick-setting glue left it crooked. The Egyptian and German team who put it back in place the following year chose a material the ancient Egyptians themselves knew well, beeswax.\n\nSeen from the side on Seti’s pillar, it takes just a few inches of dark paint to give a king the same unmistakable profile.',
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
    story: 'As night wears on, many stars disappear behind the hills at Luxor. Face north and watch long enough, though, and you’ll notice something different. Close to the point around which the sky seems to turn, a few stars trace circles that never dip below the horizon.\n\nTry the experiment on two clear nights. Pick one of those northern stars and note its position above a fixed point on the ground. Come back a few hours later and it will have moved. Return at about the same time the following night and it will be almost exactly where you first saw it.\n\nEgyptians had a name for stars that could make that circuit without setting. They called them the Imperishable Stars. Centuries before Seti, words carved inside royal pyramids described the dead king rising to join the company of earlier kings among them.\n\nThe regular rows overhead here turn a room inside a mountain into a piece of the night sky. They give us little chance of picking out any individual star. To see what Seti’s artists made of the northern sky in particular, you would have to go deeper underground.\n\nOn the curved ceiling above his burial place the artists gave groups of stars distinct figures. Open the photograph of that ceiling below. Imagine lying beneath that ceiling. The part of the sky that seemed to promise a life without end would have been there every time you opened your eyes.',
    source: 'The stars in Egypt’s earliest royal funerary texts', url: 'https://en.wikipedia.org/wiki/Egyptian_astronomy#Ancient_Egypt',
    related: [
      ['See the northern stars on Seti’s burial chamber ceiling', photo(15457)],
      ['Learn why Egyptians called these stars imperishable', 'https://en.wikipedia.org/wiki/The_Indestructibles#Terminology'],
    ],
  },
  {
    at: [-2.63, -.153, -.49], normalAxis:'y', zoom: 0.96, view: [-2.52, eye, 1.26], secondary:true,
    title: 'The turn in the mountain', label: 'Top of the descent', kind: 'Architecture',
    translation: 'The descent to corridor G runs for 4.98 metres.',
    story: 'Walk straight between the pillars and through the opening beyond them and you’ll miss the burial chamber altogether. The route to Seti’s coffin slips under the floor to one side of the hall.\n\nThe builders cut a descent almost five metres long. Farther down, the new corridor bends a little to the right of the line you followed into this room. Compared with the sharp turns in some earlier royal tombs, it’s a small change. On a plan you might barely notice it.\n\nWhen Giovanni Belzoni explored this hall in 1817, he became convinced that the builders had wanted visitors to miss these stairs altogether. He describes a wall at the bottom of the flight, the space filled with rubble and large paving stones laid across the top.\n\nImagine standing between the pillars with an uninterrupted floor under your feet. There is a doorway straight ahead and a room full of beautiful drawings beyond it. Why would you think of pulling up the paving?\n\nThat was Belzoni’s explanation for the arrangement. He even suspected that the people who found their way through before him had help from someone who knew the tomb. His account tells us how to hide a staircase. Who first saw through the deception is still a mystery.',
    source: 'Theban Mapping Project · The descent from chamber F', url: 'https://thebanmappingproject.com/tombs/kv-17-sety-i#chamber--5630',
    related: [
      ['Follow the bend in the next corridor', 'https://thebanmappingproject.com/tombs/kv-17-sety-i#chamber--5634'],
      ['Compare changing tomb plans across the valley', 'https://en.wikipedia.org/wiki/Valley_of_the_Kings#Architecture'],
    ],
  },
  {
    at: [-2.22, -1.524, -2.71], normalAxis:'y', zoom: .90, view: [-3.13, eye, .54],
    title: 'One last name in the stone', label: 'Descent to the burial chamber', kind: 'Later inscription',
    translation: 'G BELZONI, carved into the rim of Seti’s sarcophagus.',
    story: 'Beyond these stairs, past more corridors and another room full of painted gods, Giovanni Belzoni found Seti’s stone coffin in 1817. It was almost three metres long. In places the carvers had made the sides so thin that light shone through from inside.\n\nAll around its sides ran scenes of the sun god’s journey through the night. You could follow the men carrying the serpent and the sleeping gods on their extraordinary bed, just as you can on the walls of this hall.\n\nThe name of the owner proved much harder to follow. A mummified bull found in the tomb led him to call it the tomb of Apis, the sacred bull. Later he thought it belonged to a king called Psammis. The French scholar Jean-François Champollion announced his breakthrough in reading hieroglyphs in 1822, five years after the tomb opened.\n\nThe coffin travelled to England on a ship called Diana. After an attempt to sell it to the British Museum fell through, the architect John Soane bought it for £2,000. In 1825 he held three parties so his guests could see the carvings by lamplight.\n\nYou can still follow the story around the coffin in Soane’s house in London. At one end, on the rim, another name appears in Roman letters. Belzoni had cut his own name into the stone. Nobody knows why he carved the N backwards.',
    source: 'Sir John Soane’s Museum · The inscription on the rim', url: soane,
    related: [
      ['Read what Belzoni saw in the burial chamber', book(78)],
      ['Follow the coffin from Luxor to London', 'https://factumfoundation.org/our-projects/facsimiles/the-theban-necropolis-preservation-initiative/the-tomb-of-seti-i/setis-sarcophagus-recording-and-facsimile/'],
    ],
  },
  {
    at: [-1.71, 1.35, Z-.02], focus: [-1.39, 1.47, Z-.02], normalAxis:'z', zoom: 1.53, view: [-1.63, eye, 2.16],
    title: 'Who opens the gate?', label: 'Entrance wall · Bow of the sun boat', kind: 'Parallel scene',
    translation: 'Sia, the power of perception, stands in the bow. Heka, the power of magic, travels at the stern.',
    story: 'Only three passengers are aboard. The one in the middle is the sun. When the boat comes to a closed gate in the dark, which of them speaks?\n\nFind the upturned end of the boat nearest the towrope. The small figure standing there has the best view ahead. A second man stands behind the coils that shelter the sun god Ra. The two look much alike. A carving on Seti’s stone coffin tells us what each brings to the voyage.\n\nThe man at the back is Heka. His name is the Egyptian word for magic. In front stands Sia, the power to recognise what lies before you. At one gate, Sia sees a great serpent standing upright on its tail. He knows its name.\n\nSia calls to the serpent by name and orders it to open the way. Ra can now send his light into a place deep underground where the inhabitants have been waiting for him.\n\nThe account on the coffin lingers for a moment after the boat has gone. From inside the gateway, the ones who welcomed the sun can hear the door closing behind him. They begin to cry.',
    source: 'Seti’s sarcophagus · The gatekeeper and the sound of the door', url: book(140),
    related: [
      ['Locate all three passengers on the entrance wall', photo(10072)],
      ['Meet Sia, the god of perception', 'https://en.wikipedia.org/wiki/Sia_(god)'],
      ['Explore the carving around Seti’s coffin', soane],
    ],
  },
  {
    at: [-3.04, 1.27, Z-.02], focus: [-2.74, 1.58, Z-.02], normalAxis:'z', zoom: .94, view: [-2.52, eye, 1.42], secondary:true,
    title: 'Four men to move the sun', label: 'Entrance wall · Towrope', kind: 'Parallel text',
    translation: 'In the coffin version, Ra asks for strong ropes, steady hands, swift legs and glad hearts.',
    story: 'Try to find the sail. Then try to find a row of oarsmen. The sun has an entire night’s journey ahead and the power to move the boat is all outside it.\n\nTrace the fine line from the high prow. It climbs from the bow to the waist of the nearest man and passes through four pairs of hands. Each man grips the line on either side of his body. The four of them look ready to take the next step together.\n\nWhen boats had to travel against a current, people could walk the bank and haul them along. On the stone coffin that once lay below this room, the sun god Ra gives his own towing crew a remarkably detailed set of instructions.\n\nHe starts with the strength of the cords. Then he works his way through the bodies of the men pulling them. He wants firm arms and hands, quick legs and determination. There is one more requirement. The four men are to be happy.\n\nLook up a little from the rope. That compact block of writing between two rows of people can carry a voice. In the parallel passage Ra asks the crew to sing to him as they pull.',
    source: 'Book of Gates · Ra’s instructions to the tow crew', url: book(144),
    related: [
      ['Compare the line drawing on the coffin', book(142)],
      ['Follow the rope in the tomb photograph', photo(10072)],
    ],
  },
  {
    at: [-2.50, 2.59, Z-.02], focus: [-2.21, 2.27, Z-.02], normalAxis:'z', zoom: 1.15, view: [-2.25, eye, 1.58], secondary:true,
    title: 'A song with a reply', label: 'Entrance wall · Above the boat', kind: 'Parallel text',
    translation: 'In the matching passage on Seti’s coffin, Ra promises offerings to the people who once fed him.',
    story: 'Imagine setting out breakfast every morning for someone you can never sit down with. Then one day, a long way from home, your guest sets out a meal for you.\n\nAbove the boat a row of people lean forward with their hands out. The men below have a rope to pull. These hands are empty. We know what their owners are doing because a second copy of the scene survives on Seti’s coffin. They are singing.\n\nThe coffin text takes us back to their lives in Egypt. They knew the sun god Ra when they were alive and brought offerings to him. Now they live in the West, the land of the dead. As he sails past, they invite him to travel on through their sacred places.\n\nThen the speaker changes. Ra answers that he remembers what they did for him when he shone in the eastern sky and when he sank to rest. The passage even gives a menu. There are bread cakes, a drink from the god’s own supplies and cool water for pouring out.\n\nThere is no table in this little stretch of painting. It takes the words above those empty hands to put a meal in them.',
    source: 'Book of Gates · The singers and Ra’s reply', url: book(149),
    related: [
      ['Read how the singers knew Ra during their lives', book(148)],
      ['Find the upper row above the crew', photo(10072)],
    ],
  },
  {
    at: [-1.12, 1.69, -Z+.02], focus: [-1.06, 1.69, -Z+.02], normalAxis:'z', zoom: 1.06, view: [-.94, eye, -2.76],
    title: 'People made of tears', label: 'Rear wall · Four men facing Horus', kind: 'Parallel text',
    translation: 'The words for people and for tears sound alike in Egyptian. The speech of Horus brings the two together.',
    story: 'Four men stand in single file before a god with the head of a falcon. In a longer version of their encounter, the god tells these men where people come from. His answer begins with a tear.\n\nLook at the narrow strip beside the stairs, in the middle of its three rows. The paint changes abruptly from the brown faces of the men to the dark head of Horus. He is speaking to people from Egypt and from lands beyond its borders.\n\nSeti’s stone coffin gives us a second version. There, four men can stand for a whole people. Four groups together represent Egyptians and three groups of neighbours, from western Asia, Nubia and Libya. These are the categories an Egyptian artist chose for his picture of humanity.\n\nIn his speech Horus asks for their wrappings to come loose and for air to reach their nostrils. When he addresses the Egyptians he plays on the similar sounds of the words for people and tears. He can call them the tears of a divine eye.\n\nFor anyone listening in Egyptian, an ordinary word for the people standing beside you could suddenly hold a whole account of how they came into the world.',
    source: 'Book of Gates · Horus addresses the four groups', url: book(154),
    related: [
      ['Compare the four men in the Theban Mapping Project record', photo(14306)],
      ['Follow the next part of the speech', book(155)],
      ['See where the second version was carved', soane],
    ],
  },
  {
    at: [1.47, 1.23, -1.79], zoom: 1.53, view: [.19, eye, -1.48], secondary:true,
    title: 'Putting a backbone upright', label: 'Nephthys · Below the elbow', kind: 'Ritual',
    translation: 'Ankh and djed, “life” and “stability”. The little pillar could also stand for the backbone of Osiris.',
    story: 'How many people does it take to stand a single hieroglyph on end? In one Egyptian ceremony the king needed a rope and a team of helpers.\n\nLook under the arm of the woman on the left. A looped cross sits on a narrow upright with a stack of short bars at its top. The two signs give Seti a blessing. The loop offers him life. The upright, called a djed, offers him the ability to stand firm.\n\nThat second gift had a very physical meaning for a family preparing a body for burial. The god Osiris had been killed and his body taken apart. His sisters gathered the pieces. One of those sisters, Nephthys, is the woman above the little pillar. The pillar itself came to represent his backbone.\n\nAt Memphis, a wooden version of the sign could be big enough for priests to help the king haul it upright with ropes. Think of the moment when the weight shifts and the pole can finally stand by itself. Now a god who had been laid out for burial could stand again.\n\nA small amulet buried with one person could do the same job. You could hold it between two fingers.',
    source: 'The ceremony of raising the djed', url: 'https://en.wikipedia.org/wiki/Djed',
    related: [
      ['See a small djed amulet in the Metropolitan Museum', 'https://www.metmuseum.org/art/collection/search/552795'],
      ['Locate Nephthys on the rear pillar', photo('udvvok00441')],
      ['Compare the resting figure of Osiris on the rear wall', photo(14300)],
    ],
  },
  {
    at: [2.26, 2.74, .67], focus: [2.19, 2.36, .67], normalAxis:'z', zoom: 1.29, view: [2.22, eye, -.37], secondary:true,
    title: 'A portrait in two sizes', label: 'Damaged pillar · Falcon above the crown', kind: 'Reading a name',
    translation: 'The small falcon writes the name Horus. A duck below it can write “son”.',
    story: 'Suppose all you had was the surviving paint on the left. A tall crown, a dark eyebrow and a little of the face survive. Could you still tell the person who stood here from all the other gods in the room?\n\nLook in the column just above the crown. A small falcon sits sideways, high in a column of signs. Here the bird gives the name Horus. The duck beneath it can write the word for son. The damaged signs farther down make it harder to follow the rest of the title.\n\nNow look back at the ragged edge of the plaster. You can still make out the curve of a hooked bill. The sculptor gave the large figure the head of the same bird used to write his name.\n\nThere is a way to check that reading without leaving the hall. Go round to the stair side of the other front pillar. There a falcon wearing a tall double crown faces Seti, and above him sits another small falcon.\n\nIt would be risky to copy every lost line from the second scene. But between the surviving bird, the crown and that little piece of beak, we can give the first figure back his name.',
    source: 'Horus and the falcon used to write his name', url: 'https://en.wikipedia.org/wiki/Horus',
    related: [
      ['Compare the duck in the title “Son of Ra”', glossary('sa-ra')],
      ['Inspect the two parts of the double crown', glossary('double-crown')],
      ['Find the original photograph of the damaged pillar', 'https://commons.wikimedia.org/wiki/File:KV17,_the_tomb_of_Pharaoh_Seti_I_of_the_Nineteenth_Dynasty,_Pillared_chamber_F,_Valley_of_the_Kings,_Egypt_%2849846645747%29.jpg'],
    ],
  },
]
