import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Selected finds from KV62, reconstructed in local coordinates in metres.
// Each vignette is one static draw. Surface type is a separate attribute
// so a single draw can combine linen, stucco, black resin and gold leaf.
const gold=0xeaa342, light=0xffcf67, bronze=0x99501d, ebony=0x201b1b, resin=0x16161a
const red=0xad3923, ivory=0xe3c894, white=0xffebba, blue=0x174277, turquoise=0x27938d
const pi=Math.PI
const axis=new T.Vector3(0,1,0)
const v=(...a)=>new T.Vector3(...a)
const vertexShader=`
  attribute vec4 finish;
  varying vec4 paint;
  varying vec3 p,n;
  varying vec2 coords;
  void main(){
    paint=finish;
    vec4 world=modelMatrix*vec4(position,1.);
    p=world.xyz;
    n=mat3(modelMatrix)*normal;
    coords=uv;
    gl_Position=projectionMatrix*viewMatrix*world;
  }`
// A broad doorway reflection, two oblique warm sources and narrow glints.
// Noise sampled in world units breaks up the highlights on the beaten foil.
const fragmentShader=`
  uniform sampler2D grain, shrine, jackalPanel;
  uniform float panelReady, cutaway;
  varying vec4 paint;
  varying vec3 p,n;
  varying vec2 coords;
  float high(vec3 r, vec3 l,float power){return pow(max(dot(r,normalize(l)),.001),power);}
  void main(){
    // A moving section reveals the chest as the visitor descends.
    if(p.x<3. && p.z<2. && p.y>cutaway)discard;
    vec3 N=normalize(n), V=normalize(cameraPosition-p);
    vec2 u=vec2(p.x+.765*p.y,p.z+.88*p.y);
    vec3 grain0=texture2D(grain,u*.69).rgb;
    vec3 grain1=texture2D(grain,u*2.7).rgb;
    float a=grain0.r-.49,b=grain1.r-.48;
    float type=paint.w;
    float metal=step(.5,type)*(1.-step(1.5,type))+step(2.5,type)*(1.-step(3.5,type));
    vec3 c=paint.rgb;
    float gleam=type<.5?.07:(type>3.5?.16:1.);
    if(type>2.5&&type<3.5){
      if(type>3.12){
        // Low relief in gold leaf. Surface gradients in world units allow
        // the highlights to rake across both sides as the eye passes.
        float h=texture2D(jackalPanel,coords).r;
        c*=.24+.91*h;
        vec3 dx=dFdx(p),dy=dFdy(p);
        vec3 r1=cross(dy,N),r2=cross(N,dx);
        float det=dot(dx,r1);
        vec3 slope=(dFdx(h)*r1+dFdy(h)*r2)*sign(det)/max(abs(det),1e-9);
        N=normalize(N-.0021*slope);
      }else{
        vec3 stamp=texture2D(shrine,coords).rgb;
        c=mix(c,stamp*vec3(1.84,1.61,1.52),panelReady);
      }
    }
    if(type>3.5&&type<4.5){
      vec2 threads=abs(fract(u*vec2(140.,102.))-.5);
      c*=.8+.35*(threads.x+threads.y);
    }
    N=normalize(N+vec3(b,a,b+a)*(.035+.084*metal));
    vec3 R=reflect(-V,N);
    vec3 L=normalize(vec3(-.45,.85,.42)+.37*vec3(sin(p.y*2.),0.,cos(p.x)));
    float edge=pow(1.-abs(clamp(dot(V,N),-1.,1.)),3.);
    float illumination=.16+.56*max(dot(N,L),0.)+.15*max(dot(N,-L),0.);
    float hf=abs(R.y+.047*sin(R.x*9.));
    float room=.06+.26*smoothstep(-.1,.93,R.y)+.43*exp(-hf*8.);
    float soft=high(R,vec3(-.46,.35,.72),14.)+high(R,vec3(.89,.28,-.6),19.);
    float spec=high(R,vec3(.42,.75,.65),78.)+high(R,vec3(-.35,.5,-.62),124.);
    float shine=.16*edge+soft*.36+spec;
    float variation=max(.52,.966+.81*a+.53*b);
    float warmth=1.-.13*abs(sin(p.z*2.37+p.x*.91));
    float reflection=smoothstep(.63,.9,cos(R.x*6.2+R.z*3.+a*.12));
    variation*=warmth;
    room*=.65+.52*reflection;
    if(type>1.5&&type<2.5){
      // Burnished black resin picks up elongated highlights at grazing angles.
      shine+=.17*edge+.11*reflection*exp(-abs(R.y)*3.9);
    }
    float base=p.z>3.? (p.x>-.6?.939:-.13) : (p.x>3.1?-.163:0.);
    float ao=.39+.61*smoothstep(0.,.33,p.y-base);
    vec3 result=(c*illumination*(1.-metal*.24)+metal*c*(room+shine*1.45))*variation;
    result+=gleam*mix(vec3(.43,.395,.36),vec3(1.,.69,.29),metal)*(shine*.67+room*.086);
    // Distinct, low, warm highlights reflected in rubbed gold leaf. Darken
    // the raised cornice away from the light at the foot of the shrine.
    vec3 toWick=vec3(2.47,.114,1.48)-p;
    vec3 toBowl=vec3(-2.34,.114,1.27)-p;
    float glint=high(R,toWick,35.)+high(R,toBowl,42.);
    float warm=max(dot(N,normalize(toWick)),0.)/(1.+dot(toWick,toWick)*.34)
              +max(dot(N,normalize(toBowl)),0.)/(1.+dot(toBowl,toBowl)*.34);
    float rimLight=.49+.27*smoothstep(.92,2.48,p.y)+.15*edge;
    result*=mix(vec3(.81,.75,.70),vec3(1.,.87,.73)*rimLight,metal);
    result+=vec3(1.,.66,.28)*(c*warm*1.41+metal*glint*.61);
    gl_FragColor=vec4(result*ao,1.);
    #include <colorspace_fragment>
  }`

// Schematic relief of the long sides of Carter 261, separate from
// the blue inlay of the outer burial shrine. Two registers of alternating
// djed pillars and tyet knots above the dado. Leave text bands plain.
function jackalRelief() {
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=512
  const ctx=canvas.getContext('2d')
  const band=(x,y,w,h,c='#ddd')=>{
    ctx.fillStyle=c
    ctx.fillRect(x,y,w,h)
  }
  band(0,0,1024,512,'#aaa')
  band(48,39,928,426,'#555')
  for(const y of [39,210,381,454]){
    band(47,y,930,12,'#333')
    band(47,y+2,930,6)
  }
  for(const x of [47,968])band(x,39,9,422)
  for(let x=61;x<964;x+=26){
    band(x,399,19,48,'#aaa')
    band(x+2,401,15,44,'#777')
    band(x+3,404,13,37,'#aaa')
  }
  const pillar=new Path2D('M-8 4H8V84L18 145H-18L-8 84Z')
  const knot=new Path2D(
    'M-7 48C-29 -11 29 -11 7 48C28 52 19 90 26 111L14 107Q10 103 11 73L7 59L11 145H-11L-7 59L-11 73Q-10 103 -14 107L-26 111C-19 90 -28 52 -7 48Z M0 42C-19 -2 19 -2 0 42Z')
  ctx.lineJoin='round'
  for(const y of [54,225])for(let k=0;k<13;k++){
    ctx.save()
    ctx.translate(92+70*k,y)
    const shape=k%2?knot:pillar
    ctx.lineWidth=4
    ctx.strokeStyle='#333'
    ctx.stroke(shape)
    ctx.fillStyle='#eee'
    ctx.fill(shape,'evenodd')
    if(!(k%2))for(let j=0;j<4;j++){
      const w=54-j*4
      band(-w/2,5+13*j,w,12,'#555')
      band(-w/2,5+13*j,w,8,'#fff')
    }
    const belt=k%2?43:58
    for(let j=0;j<3;j++){
      band(-12,belt+j*5,24,5,'#888')
      band(-12,belt+j*5,24,3,'#eee')
    }
    ctx.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  return map
}

export function furnishings(scene, textures, modern,points) {
  const group=new T.Group()
  group.name='KV62 · Burial equipment'
  group.userData.period=true
  group.visible=false
  scene.add(group)
  const shader=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{
    grain:{value:textures.rock},shrine:{value:null},jackalPanel:{value:null},panelReady:{value:0},cutaway:{value:3}
  }})
  const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 t;
      void main(){t=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 t;
      void main(){
        vec2 q=abs(t);
        float d=length(max(vec2(0.),q-vec2(.436,.443)));
        gl_FragColor=vec4(.007,.002,.001,.77*(1.-smoothstep(0.,.548,d)));
      }`
  })
  const parts=[], obstacles=[]
  const add=(shape,x,y,z,color,type,rx=0,ry=0,rz=0)=>{
    const g=shape.index?shape.toNonIndexed():shape
    if(rx)g.rotateX(rx)
    if(ry)g.rotateY(ry)
    if(rz)g.rotateZ(rz)
    g.translate(x,y,z)
    const f=type??([gold,light,bronze].includes(color)?1:[resin,ebony].includes(color)?2:0)
    const data=new Float32Array(g.attributes.position.count*4)
    const c=new T.Color(color)
    for(let i=0;i<data.length;i+=4){
      data[i]=c.r;data[i+1]=c.g;data[i+2]=c.b;data[i+3]=f
    }
    g.setAttribute('finish',new T.BufferAttribute(data,4))
    parts.push(g)
  }
  const box=(x,y,z,w,h,d,c,r=0,rz=0)=>add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,c,undefined,0,0,rz)
  const oval=(x,y,z,w,h,d,c,rz=0)=>add(new T.SphereGeometry(1,14,9).scale(w,h,d),x,y,z,c,undefined,0,0,rz)
  const band=(x,y,z,r,h,c,depth=1)=>add(new T.CylinderGeometry(r,r,h,22).scale(1,1,depth),x,y,z,c)
  const ring=(x,y,z,r,width,c,rx=0)=>add(new T.TorusGeometry(r,width,7,38),x,y,z,c,undefined,rx)
  const rod=(a,b,r1,r2,c,n=12)=>{
    const start=v(...a),end=v(...b),u=end.clone().sub(start)
    const shape=new T.CylinderGeometry(r2,r1,u.length(),n)
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(axis,u.normalize()))
    add(shape,...start.lerp(end,.5).toArray(),c)
  }
  const curve=(a,r,c)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(a.map(p=>v(...p))),a.length*3,r,7),0,0,0,c)
  const lathe=(x,y,z,profile,c,depth=1,n=24)=>add(new T.LatheGeometry(profile.map(([h,r])=>new T.Vector2(r,h)),n).scale(1,1,depth),x,y,z,c)
  function place(name,x,y,z,angle,w,d,block=true) {
    const obj=new T.Mesh(mergeGeometries(parts),shader)
    parts.length=0
    obj.name=name
    obj.position.set(x,y,z)
    obj.rotation.y=angle
    obj.userData.period=true
    obj.userData.studyPeriod=true
    const shadow=new T.Mesh(new T.PlaneGeometry(w*1.36+.23,d*1.43+.18).rotateX(-pi/2),shade)
    shadow.position.y=.018
    shadow.userData.period=true
    obj.add(shadow)
    group.add(obj)
    if(block)obstacles.push({obj,x,z,w:w/2,d:d/2,cs:Math.cos(angle),sn:Math.sin(angle)})
    return obj
  }
  function cornice(x,y,z,w,d,h) {
    const g=new T.BoxGeometry(w,h,d,1,10,1), a=g.attributes.position
    for(let i=0;i<a.count;i++){
      const f=a.getY(i)/h+.5, lip=h*(1.-Math.sqrt(Math.max(0.,1.-f*f)))
      a.setX(i,a.getX(i)*(1.+1.38*lip/w));a.setZ(i,a.getZ(i)*(1.+1.38*lip/d))
    }
    g.computeVertexNormals()
    add(g,x,y+h*.5,z,gold)
    box(x,y,z,w+.023,.027,d+.023,light,.009)
    box(x,y+h,z,w+1.46*h,.018,d+1.46*h,light,.006)
  }
  function giltCase(w,h,d,y,sidePanels) {
    box(0,y+h*.50,0,w,h,d,bronze,.009)
    for(const s of [-1,1]){
      const z=s*(d*.5+.005)
      for(const t of [-1,1])box(t*(w/2-.027),y+h*.5,z,.05,h,.025,gold,.006)
      for(const t of [.05,.941])box(0,y+h*t,z,w,.025,.03,light,.006)
      if(sidePanels)add(new T.PlaneGeometry(w-.022,h-.033),0,y+h*.50,z+s*.001,gold,sidePanels,0,s===1?0:pi)
      for(const t of [-1,1]){
        const x=(w/2+.013)*s
        box(x,y+h*.5,t*d*.242,.026,h-.044,d*.46,gold,.008)
        box(x+.014*s,y+h*.5,t*d*.242,.008,h-.11,d*.397,bronze)
        box(x+.022*s,y+h*.5,t*d*.242,.012,h-.15,d*.353,gold)
        oval(x+.037*s,y+h*.48,t*.072,.026,.033,.033,light)
        for(const f of [.15,.83])box(x+.037*s,y+h*f,t*d*.24,.025,.026,d*.456,bronze,.005)
      }
    }
    cornice(0,y+h,0,w+.058,d+.033,h*.095)
  }
  // Carter 207, card 01. Only the outermost of the four shrines is
  // shown. Its cornice projected above the space left around the base.
  giltCase(4.88,2.36,3.27,.11,3)
  box(0,.055,0,5.02,.11,3.34,bronze,.02)
  box(0,2.729,0,5.014,.062,3.366,gold,.013)
  for(const i of [-1,1]){
    box(1.232*i,2.84,0,2.466,.18,3.318,gold,.018,.03*i)
    for(const side of [-1,1])box(1.232*i,2.94,side*1.63,2.466,.011,.031,light,.005,.03*i)
  }
  const burial=place('Gilded shrine · cutaway',-.075,0,0,0,5.02,3.34,false)

  // Treasury. A crouching jackal, the ivory palette between its paws,
  // and a narrow gilded carrying shrine on a pair of long runners.
  // The modern survey takes Ja 16.3 cm below J. This local support
  // keeps the low carrying poles above the lip of the higher floor.
  box(0,.0815,0,1.24,.163,.507,0x937455,.018)
  for(const s of [-1,1]){
    box(0,.195,s*.186,1.24,.064,.078,bronze,.012)
    rod([-1.3675,.195,s*.186],[1.3675,.195,s*.186],.032,.032,ebony)
  }
  box(0,.177,0,1.169,.091,.542,gold,.012)
  giltCase(1.054,.525,.461,.22,3.25)
  box(0,.803,0,1.235,.026,.579,gold,.008)
  // Model silhouette facing local -X. The profile sweeps continuously
  // from the muzzle to the forehead and the tips of the ears.
  oval(.067,.99,0,.39,.147,.114,resin,.04)
  oval(-.164,1.035,0,.146,.196,.125,resin,.23)
  rod([-.17,1.053,0],[-.236,1.36,0],.118,.072,resin,22)
  for(let j=0;j<5;j++)rod([-.21-j*.003,1.208+j*.014,0],[-.213-j*.003,1.222+j*.014,0],.105-j*.0026,.103-j*.0026,j===1||j===3?bronze:gold,22)
  oval(-.249,1.399,0,.118,.109,.088,resin,-.16)
  rod([-.277,1.391,0],[-.503,1.363,0],.081,.033,resin,22)
  oval(-.50,1.366,0,.026,.027,.038,ebony)
  for(const s of [-1,1]){
    rod([-.185,1.43,.059*s],[-.14,1.73,.089*s],.055,.004,resin,16)
    rod([-.20,1.47,.058*s],[-.146,1.713,.088*s],.038,.001,bronze)
    curve([[-.33,1.43,.053*s],[-.292,1.45,.078*s],[-.246,1.444,.091*s],[-.196,1.439,.081*s]],.0045,gold)
    oval(-.302,1.418,s*.073,.023,.012,.01,gold,-.08)
    oval(-.303,1.419,s*.08,.013,.009,.005,resin)
    oval(-.31,1.422,s*.085,.004,.003,.002,ivory)
    curve([[-.31,1.407,s*.07],[-.26,1.415,s*.09],[-.195,1.411,s*.076]],.0037,gold)
    curve([[-.50,1.35,s*.032],[-.426,1.338,s*.048],[-.344,1.335,s*.059]],.0025,bronze)
    rod([-.171,1.08,.077*s],[-.214,.863,.111*s],.074,.046,resin)
    rod([-.20,.867,.111*s],[-.509,.846,.115*s],.048,.031,resin)
    oval(-.22,.864,.112*s,.053,.045,.043,resin)
    oval(-.171,1.062,.079*s,.074,.095,.07,resin,.31)
    oval(-.521,.842,.116*s,.065,.031,.05,resin)
    oval(.354,.963,.076*s,.119,.146,.081,resin,-.32)
    oval(.307,.853,.086*s,.15,.043,.056,resin)
    for(let i=-1;i<=1;i++)oval(-.583,.841,.115*s+i*.022,.008,.008,.006,0xccc6be)
  }
  curve([[.393,1.01,0],[.558,.951,0],[.656,.823,0],[.66,.59,0],[.654,.385,0]],.024,resin)
  box(-.414,.826,0,.223,.009,.027,ivory)
  for(let j=0;j<6;j++)band(-.504+.019*j,.831,0,.006,.002,[red,blue,turquoise,light,ebony,white][j])
  // Carter 261. The 2.735 m poles enter J. Let the visitor pass this
  // low obstruction, cutting it away only inside the object's footprint.
  const jackal=place('Anubis and the palette',4.35,-.163,-1.32,0,1.24,.57,false)

  // The smaller chest stands inside a canopy on four corner posts.
  // The four gold figures face inward, with open hands protecting it.
  box(0,.095,0,1.246,.18,1.396,bronze,.012)
  box(0,.168,0,1.25,.041,1.399,gold,.008)
  box(0,.218,0,.881,.105,.955,ebony,.009)
  giltCase(.818,.984,.856,.266,false)
  for(const s of [-1,1])for(const t of [-1,1]){
    box(.57*s,.859,.627*t,.084,1.42,.094,gold,.006)
    for(const f of [1,-1]) {
      box(.612*s,.866,.627*t+.028*f,.006,1.346,.006,bronze)
      box(.57*s+.026*f,.862,.674*t,.006,1.345,.006,bronze)
    }
    for(const a of [.293,1.416])box(.57*s,a,.627*t,.093,.014,.102,light)
  }
  for(let j=0;j<4;j++){
    const start=parts.length
    const turn=j===1?-.02:.014
    lathe(0,0,0,[[.023,.098],[.05,.091],[.238,.074],[.33,.081],[.392,.076],[.467,.055],[.523,.07],[.567,.084],[.602,.079],[.624,.032],[.686,.029]],gold,.84)
    oval(0,.713,-.008,.065,.072,.071,gold)
    oval(turn,.689,.036,.052,.063,.048,light)
    oval(turn,.684,.08,.007,.011,.008,gold)
    band(0,.753,0,.066,.01,light,1.055)
    for(let k=0;k<16;k++){
      const a=k*pi/8
      rod([.096*Math.sin(a),.034,.083*Math.cos(a)],[.072*Math.sin(a),.248,.062*Math.cos(a)],.0025,.0015,light,5)
    }
    for(const s of [-1,1]){
      oval(.037*s,.017,.021,.026,.019,.054,gold)
      oval(.021*s+turn,.70,.078,.011,.004,.002,ebony)
      rod([s*.049,.738,-.022],[s*.076,.552,-.05],.023,.045,gold)
      rod([s*.057,.577,.01],[s*.187,.505,.016],.034,.019,gold)
      oval(s*.077,.575,.002,.034,.029,.028,gold)
      oval(s*.187,.505,.016,.022,.019,.02,gold)
      rod([s*.185,.506,.016],[s*.305,.48,.057],.02,.012,gold)
      oval(.334*s,.479,.061,.048,.015,.009,light,-s*.112)
      for(let k=0;k<4;k++)rod([.352*s,.491-k*.007,.061],[.398*s,.491-k*.007,.07],.003,.002,light,6)
    }
    // Raised throne emblem on the west figure of Isis.
    if(!j){
      box(0,.814,0,.036,.063,.065,gold,.004)
      box(0,.85,-.026,.036,.079,.013,gold,.003)
    }
    const angle=(1-j)*pi*.5
    const dist=j%2===0?.556:.58
    for(let k=start;k<parts.length;k++)parts[k].translate(0,.19,-dist).rotateY(angle)
  }
  box(0,1.542,0,1.224,.128,1.363,gold,.011)
  for(const h of [1.509,1.55,1.581])box(0,h,0,1.233,.007,1.367,h===1.55?bronze:light)
  cornice(0,1.605,0,1.241,1.376,.123)
  for(const side of [-1,1])for(const face of [true,false]){
    box(face?0:side*.559,1.817,face?side*.60:0,face?1.142:.027,.189,face?.027:1.228,0xb87928)
    for(let j=0;j<15;j++){
      const a=(j-7)*.083,x=face?a:side*.608,z=face?side*.652:a
      rod([x,1.726,z],[x,1.863,z],.014,.035,gold,7)
      for(const h of [1.79,1.828,1.859])rod([x,h-.008,z],[x,h+.006,z],.032,.033,h===1.79?turquoise:h===1.828?red:blue,8)
      rod([x,1.871,z],[x,1.906,z],.038,.013,light,8)
      rod([x,1.905,z],[x,1.942,z],.024,.012,red,8)
    }
  }
  const canopic=place('Canopic shrine',6.79,-.163,-1.59,0,1.234,1.373)
  function chest(x,y,z,w,d,h,frame=ebony,panel=ivory,accent=gold) {
    const edge=Math.min(.039,h*.083)
    for(const s of [-1,1])for(const t of [-1,1]){
      box(x+s*(w-edge)*.5,y+h*.44,z+t*(d-edge)*.5,edge,h*.88,edge,frame)
      box(x+s*(w-edge)*.5,y+edge*.5,z+t*(d-edge)*.5,edge+.008,edge,edge+.008,accent)
    }
    box(x,y+h*.51,z,w-.016,h*.573,d-.016,panel,.007)
    for(const f of [.214,.803,.958])box(x,y+h*f,z,w,edge,d,frame,.006)
    box(x,y+h*.877,z,w-.006,h*.12,d-.006,panel,.006)
    for(const f of [.272,.742])box(x,y+h*f,z,w-.008,.009,d-.009,accent)
    for(const s of [-1,1]){
      for(const f of [.711,.872])oval(x,y+h*f,z+s*d*.52,.019,.017,.021,accent)
      box(x,y+h*.789,z+s*(d*.52+.003),.007,h*.165,.008,frame)
      for(const t of [-1,1])box(x+t*(w*.49-edge*1.2),y+h*.51,z+s*(d*.5-.005),.011,h*.45,.008,accent)
    }
  }
  function pot(x,y,z,h,c=ivory) {
    const r=h*.32
    lathe(x,y,z,[[0,0],[0,.49],[.04,.51],[.16,.7],[.46,.97],[.68,1],[.78,.92],[.89,.52],[.91,.51],[.935,.57],[.952,.59],[.962,.34],[.99,.27],[1,0]].map(([f,t])=>[h*f,t*r]),c)
    for(const f of [.626,.688,.713])band(x,y+h*f,z,r*(1-(f===.626?.004:0)),.009,bronze)
    ring(x,y+.939*h,z,r*.556,.006,white,pi/2)
  }
  chest(0,0,0,1.29,.59,.714,ebony,ebony,gold)
  // The solar boat has a flattened bilge and its own small seat of gold.
  const keel=[[-.706,1.142],[-.638,1.049],[-.385,.935],[0,.902],[.385,.935],[.638,1.05],[.71,1.139]]
  const hull=new T.SphereGeometry(1,32,22),hp=hull.attributes.position
  for(let j=0;j<hp.count;j++){
    const a=hp.getX(j),b=hp.getY(j),c=hp.getZ(j)
    hp.setXYZ(j,a*.71,.897+.224*a*a+(b>0?b*.009:b*.134),c*.14)
  }
  hull.computeVertexNormals();add(hull,0,0,0,ivory)
  for(const s of [-1,1]){
    box(s*.264,.777,0,.053,.158,.171,ebony)
    for(const [yy,c] of [[0,gold],[-.022,red]]){
      curve(keel.map(([a,b],i)=>[a,b+yy,s*[.013,.062,.116,.139,.116,.062,.013][i]]),.008,c)
    }
    curve([[.654*s,1.086,0],[.741*s,1.153,0],[.732*s,1.26,0],[.704*s,1.298,0]],.014,gold)
    rod([.704*s,1.298,0],[.704*s,1.337,0],.013,.04,turquoise)
    rod([.551,.997,.09*s],[.559,1.18,.09*s],.01,.008,bronze)
    rod([.514,1.25,.092*s],[.697,.832,.133*s],.006,.008,gold)
    oval(.688,.84,.131*s,.022,.09,.01,gold,.422)
  }
  box(.04,.974,0,.125,.117,.125,gold,.006)
  box(.104,1.062,0,.022,.118,.129,gold,.009)
  place('Solar boat on its chest',6.653,-.163,.378,-.01,1.438,.604)

  chest(0,0,0,.927,.59,.616,ebony,ebony,gold)
  chest(.06,.612,0,.671,.452,.367,bronze,gold,blue)
  chest(-.988,0,0,.843,.655,.663,ebony,ebony,bronze)
  chest(-1.998,0,.052,.969,.673,.728,ebony,ebony,gold)
  chest(-2.04,.717,.036,.793,.51,.37,ebony,ivory,red)
  chest(-3.015,0,.042,.93,.533,.69,bronze,ebony,light)
  pot(-.994,.657,0,.393)
  pot(-1.222,.657,.064,.268)
  place('Treasury chests',6.842,-.163,-3.54,.002,1.106,.626)
  obstacles.push({obj:group,x:5.1,z:-2.45,w:1.12,d:.33,cs:1,sn:0})
  // The closed box in the southwest contained the seed bed.
  chest(0,0,0,1.78,.553,.45,ebony,ebony,bronze)
  chest(-.32,.45,.016,.942,.427,.437,ebony,gold,bronze)
  chest(.517,.45,-.014,.528,.466,.542,ebony,ebony,gold)
  place('Southwest storage',4.685,-.163,.432,0,1.81,.554)

  // Two standing royal figures. The long left stride, face, pleated kilt,
  // bead collar and sandals follow the photographs and cards for 22/29.
  function guard(second){
    box(0,.081,0,.346,.162,.986,ebony,.008)
    box(0,.157,0,.341,.014,.978,bronze)
    for(const s of [-1,1]){
      const x=.075*s,z=.245*s
      oval(x,.182,z+.048,.063,.018,.142,gold)
      oval(x,.206,z+.047,.055,.034,.126,resin)
      for(let i=0;i<5;i++)oval(x+(i-2)*.019,.199,z+.157,.01,.014,.023,resin)
      for(const m of [-1,1])rod([x+m*.056,.181,z-.017],[x,.244,z+.122],.007,.006,gold)
      rod([x,.209,z],[x,.603,z*.579],.036,.055,resin)
      oval(x,.454,z*.743,.053,.123,.057,resin)
      oval(x,.601,z*.571,.056,.065,.063,resin)
      rod([x,.602,z*.578],[x*.82,.82,z*.20],.065,.061,resin)
      band(x,.268,z*.948,.042,.027,gold)
    }
    lathe(0,.759,.056,[[0,0],[0,.202],[.014,.203],[.153,.17],[.313,.129],[.339,.125]],gold,1.32,38)
    for(let i=-9;i<=9;i++){
      const t=i*pi/21
      rod([Math.sin(t)*.203,.761,.056+Math.cos(t)*.269],[Math.sin(t)*.124,1.086,.056+Math.cos(t)*.163],.004,.002,light,6)
    }
    band(0,1.079,.048,.141,.048,bronze,1.21)
    for(let j=-1;j<=1;j++)band(0,1.078+j*.017,.048,.142,.008,j===0?blue:light,1.215)
    box(0,.901,.282,.096,.288,.025,bronze,.009)
    box(0,.902,.299,.062,.29,.019,gold,.004)
    for(let i=0;i<13;i++)box(0,.786+i*.017,.312,.056,.008,.006,[turquoise,blue,light,red][i%4])
    lathe(0,1.075,0,[[0,.126],[.096,.116],[.186,.141],[.273,.183],[.317,.19],[.377,.165],[.41,.094],[.426,.058],[.516,.061]],resin,.72)
    for(let i=0;i<8;i++){
      const r=.086+i*.0144
      band(0,1.488-i*.014,0,r,.018,[light,blue,light,turquoise,red,light,blue,light][i],.877)
    }
    box(0,1.355,.157,.081,.062,.018,gold,.007)
    oval(0,1.357,.169,.023,.025,.008,blue)
    for(const s of [-1,1]){
      const f=s===1?.185:.032, x=.216*s
      oval(x*.81,1.378,0,.068,.075,.088,resin)
      rod([x*.845,1.38,0],[x,1.138,-.062],.061,.039,resin)
      oval(x,1.139,-.062,.042,.045,.046,resin)
      const hand=[x*1.19,1.064+f,.167]
      rod([x,1.141,-.062],hand,.043,.026,resin)
      rod([x*.881,1.323,-.015],[x*.91,1.287,-.021],.062,.057,light)
      rod([x*1.128,1.084+f*.65,.085],[x*1.16,1.076+f*.81,.128],.036,.033,gold)
      oval(...hand,.04,.06,.047,resin)
      oval(hand[0]-s*.027,hand[1]+.018,.186,.018,.032,.022,resin)
      if(s===1){
        rod([x*1.2,.172,.152],[x*1.2,1.805,.171],.013,.016,gold)
        oval(x*1.2,1.794,.171,.025,.055,.026,light)
      }else{
        rod([x*1.24,1.019,.167],[x*1.24,1.394,.167],.012,.012,bronze)
        oval(x*1.24,1.414,.167,.049,.062,.046,gold)
      }
    }
    // Face, inlaid eyes and short ceremonial beard.
    lathe(0,1.504,.025,[[0,.033],[.028,.056],[.09,.094],[.152,.096],[.211,.092],[.241,.072],[.27,0]],resin,1.112)
    oval(0,1.569,.081,.055,.057,.045,resin)
    rod([0,1.602,.14],[0,1.672,.117],.016,.008,resin)
    oval(0,1.599,.14,.02,.012,.013,resin)
    oval(0,1.568,.124,.028,.006,.007,ebony)
    oval(0,1.578,.124,.025,.005,.009,ebony)
    for(const s of [-1,1]){
      oval(.036*s,1.638,.12,.024,.009,.008,gold)
      oval(.036*s,1.638,.124,.019,.006,.006,ivory)
      oval(.036*s,1.638,.128,.008,.008,.004,resin)
      curve([[.012*s,1.665,.13],[.041*s,1.671,.121],[.071*s,1.655,.102]],.0036,gold)
      oval(.09*s,1.605,.02,.016,.039,.023,resin)
    }
    if(!second){
      oval(0,1.724,-.016,.153,.121,.152,gold)
      for(const s of [-1,1]){
        rod([.109*s,1.743,-.04],[.144*s,1.485,-.042],.053,.084,gold)
        rod([.109*s,1.648,.045],[.122*s,1.375,.11],.039,.046,gold)
        box(.119*s,1.472,.119,.074,.237,.019,gold,.008,-s*.05)
        for(let j=0;j<13;j++)box(.119*s,1.371+j*.018,.139-(j*.0015),.073,.005,.005,bronze)
      }
    }else{
      oval(0,1.756,-.067,.141,.128,.169,gold)
      oval(0,1.635,-.101,.126,.152,.132,gold)
    }
    band(0,1.708,.015,.116,.02,light,1.15)
    oval(0,1.745,.142,.021,.033,.019,bronze)
    curve([[0,1.709,.143],[0,1.766,.139],[0,1.778,.166]],.008,light)
  }
  guard(false)
  place('Eastern guardian',2.641,.939,3.49,-pi/2,.577,.986)
  guard(true)
  place('Western guardian',.153,.939,3.49,pi/2,.564,.986)

  // Gold-covered animal couch. The back and seat of the smaller throne
  // are tucked underneath the bed as in the antechamber photographs.
  function couch() {
    for(const side of [-1,1]){
      const z=side*.347
      for(const sign of [-1,1]){
        const x=sign*.844
        box(x,.04,z,.215,.078,.142,bronze,.012)
        oval(x-.024,.118,z,.084,.05,.047,gold)
        rod([x,.12,z],[x-sign*.057,.587,z],.024,.046,gold)
        rod([x-sign*.057,.51,z],[x,.86,z],.047,.063,gold)
      }
      curve([[-.84,.84,z],[-.536,.819,z],[.114,.816,z],[.728,.87,z],[.88,.95,z]],.056,gold)
      curve([[.818,.9,z],[1.017,1.191,z],[.931,1.56,z],[.744,1.596,z],[.667,1.49,z]],.026,gold)
      rod([-.83,.838,z],[-.91,1.068,z],.069,.051,gold)
      oval(-.93,1.122,z,.113,.119,.08,gold)
      oval(-1.029,1.089,z,.07,.051,.065,light)
      oval(-1.074,1.1,z,.029,.016,.046,ebony)
      for(const s of [-1,1]){
        oval(-.907,1.213,z+.059*s,.039,.046,.026,light)
        oval(-.994,1.16,z+.06*s,.023,.012,.008,ebony)
      }
    }
    box(0,.82,0,1.677,.059,.658,bronze,.012)
    for(let j=-21;j<=21;j++)box(j*.037,.854,0,.03,.015,.63,ivory)
    // Burton 0032 shows the throne’s back just below the animal bed.
    // Extend the legs through the shins, leaving the paws and rail intact.
    for (const g of parts) {
      const pos=g.attributes.position
      for(let i=0;i<pos.count;i++) {
        const y=pos.getY(i)
        pos.setY(i,y+.312*T.MathUtils.clamp((y-.25)/.49,0,1))
        if(y>.25&&y<.74){
          const n=g.attributes.normal
          n.setY(i,n.getY(i)/1.637)
        }
      }
      g.normalizeNormals()
    }
    // Carter 091 and Burton 0154. A high back, curved gold legs, braces,
    // open sides and a small inverted footstool tucked onto the seat.
    const first=parts.length
    box(0,.492,0,.536,.049,.51,bronze,.008)
    box(.01,.521,0,.501,.012,.472,gold,.003)
    box(-.245,.765,0,.036,.506,.52,gold,.008,-.106)
    box(-.223,.765,0,.011,.453,.485,blue,.004,-.106)
    for(const y of [.568,.98])box(-.222-(y-.765)*.106,y,0,.014,.026,.491,light,.004,-.106)
    for(const side of [-1,1]){
      const z=.231*side
      for(const end of [-1,1]){
        const x=.236*end
        band(x,.036,z,.025,.054,bronze)
        oval(x+.009,.078,z,.042,.023,.026,gold)
        curve([[x,.078,z],[x-.012,.15,z],[x+.008,.32,z],[x,.478,z]],.019,gold)
        oval(x,.395,z,.027,.093,.025,gold)
        band(x,.458,z,.033,.021,light)
        rod([x,.226,z],[x,.226,0],.012,.012,bronze)
      }
      rod([-.234,.226,z],[.234,.226,z],.015,.015,gold)
      oval(.26,.529,z,.05,.047,.044,gold)
      oval(.294,.529,z,.022,.023,.023,light)
      for(const t of [-1,1])oval(.295,.54,z+.019*t,.008,.006,.005,ebony)
      curve([[.195,.503,z],[.19,.704,z],[.148,.757,z],[-.251,.78,z]],.017,gold)
      curve([[.196,.515,z],[.01,.551,z],[-.196,.731,z]],.036,bronze)
      curve([[.19,.532,z],[.01,.584,z],[-.196,.748,z]],.016,blue)
      for(let j=0;j<7;j++){
        const x=.127-j*.05
        rod([x,.565+.013*j+.002*j*j,z],[x,.759+.003*j,z],.008,.008,j%2===0?turquoise:light)
      }
      rod([-.217,.517,z],[-.281,1.025,z],.018,.016,light)
    }
    box(.065,.632,0,.315,.022,.388,bronze,.006)
    for(const end of [-1,1])box(.065,.606,.187*end,.322,.158,.018,ivory,.003)
    for(const end of [-1,1])box(.065+.154*end,.604,0,.017,.158,.388,gold,.003)
    for(const g of parts.slice(first))g.rotateZ(.094).translate(-.363,.02,-.034)
  }
  couch()
  place('Animal couch over the throne',.068,.939,7.826,-pi/2,2.116,.736)
  chest(0,0,0,1.423,.606,.52,ebony,ivory,bronze)
  chest(-.214,.531,0,.791,.422,.437,bronze,ebony,gold)
  pot(.476,.518,.055,.414)
  place('Storage by the couch',.052,.939,5.614,-pi/2,1.468,.621)
  chest(0,0,0,1.086,.599,.556,ebony,ivory,gold)
  place('White chest',2.736,.939,4.871,-pi/2,1.112,.602)

  // A tall storage jar and the animal couch's low companion box leave
  // the southern wall accessible from the entrance aisle.
  pot(0,0,0,.756,ivory)
  pot(.388,0,-.092,.413,0xad7442)
  place('Storage jars',.098,.939,4.34,.01,.699,.456)
  // Six-spoked wheels with bound joints and projecting hubs.
  for(let j=0;j<3;j++){
    const x=.34*(j-1), z=.174*(j-1), y=.512+j*.027
    ring(x,y,z,.487,.029,bronze)
    ring(x,y,z+.025,.486,.008,gold)
    ring(x,y,z,.453,.01,red)
    rod([x,y,z-.096],[x,y,z+.134],.078,.053,bronze)
    rod([x,y,z+.131],[x,y,z+.15],.059,.056,light)
    for(let i=0;i<6;i++){
      const f=i*pi/3+j*.381, sx=Math.cos(f),sy=Math.sin(f)
      const ray=r=>[x+r*sx,y+r*sy,z]
      rod(ray(.055),ray(.462),.024,.014,gold)
      for(const r of [.15,.403])rod(ray(r),ray(r+.027),.022,.021,red)
    }
  }
  chest(-1.118,0,0,.659,.482,.587,bronze,ivory,ebony)
  pot(-1.238,.587,.035,.405)
  place('Dismantled chariots',1.717,.939,10.559,pi,1.78,.516)
  obstacles.push({obj:group,x:2.85,z:10.56,w:.325,d:.235,cs:1,sn:0})
  // Annex storage including a small double-sided game box.
  chest(0,0,0,1.144,.586,.571,ebony,ivory,gold)
  chest(.144,.572,.015,.714,.526,.429,bronze,ebony,light)
  chest(1.04,0,0,.836,.524,.56,bronze,ebony,gold)
  chest(1.031,.551,.024,.592,.432,.343,ebony,ivory,red)
  place('Annex boxes',-2.892,-.13,7.435,.026,1.219,.616)
  obstacles.push({obj:group,x:-1.85,z:7.44,w:.4,d:.297,cs:1,sn:0})
  for(let j=0;j<5;j++)pot(-.64+j*.32,0,Math.sin(j*3.1+.26)*.246,.371+.152*Math.sin(j*1.34)**2,j%3===2?0xb96b44:ivory)
  place('Vessels in the annex',-1.943,-.13,10.925,.0,1.566,.405)
  // Carter 593, southwest corner. Its thirty upper squares had no marks.
  box(0,.027,0,.275,.054,.09,bronze,.003)
  for(let i=0;i<10;i++)for(let j=0;j<3;j++)box((i-4.5)*.0274,.056,(j-1)*.0298,.026,.004,.028,ivory)
  place('Game board',-3.332,-.13,11.042,-.12,.275,.09)
  const gap=(b,x,z)=>{
    const dx=x-b.x,dz=z-b.z
    return Math.max(Math.abs(dx*b.cs-dz*b.sn)-b.w,Math.abs(dx*b.sn+dz*b.cs)-b.d)
  }
  const clearance=(x,z)=>obstacles.reduce((dist,b)=>Math.min(dist,gap(b,x,z)),Infinity)
  // A switch or saved viewing position may put the visitor where a chest
  // now stands. Keep movement out of the object possible in all directions.
  function avoid(move){
    return (x,z,a,b)=>{
      if(!group.visible)return move(x,z,a,b)
      const limit=Math.min(.094,clearance(a,b))
      if(clearance(x,z)<limit){
        if(clearance(x,b)>=limit)z=b
        else if(clearance(a,z)>=limit)x=a
        else if(limit>=.094){x=a;z=b}
      }
      return move(x,z,a,b)
    }
  }
  // Reframe on the next reading launch. The camera itself is untouched
  // when toggling the furnishing layer in an already open story.
  const views=[
    ['A flame at the threshold',[1.68,1.6,-.81],[3.729,-.015,-1.236]],
    ['Eyes of black glass',[3.922,1.437,-.173],[4.1,1.19,-1.32]],
    ['A princess’s paints',[3.981,1.32313,-.593],[3.93,.67,-1.32]],
    ['Four more burials',[3.16,1.31,-1.29],[6.34,.985,-1.504]],
    ['A plait of hair',[4.39,1.437,-.21],[6.567,.797,-3.395]],
    ['Where did the room go?',[1.35,2.539,7],[.777,2.469,1.663]],
    ['A chariot in pieces',[.71,2.539,6.715],[1.835,1.844,10.72]],
    ['A mummy that sprouted',[5.11,1.437,-1.052],[4.65,.4,.24]],
    ['A throne on the river',[5.897,1.437,-.905],[6.66,.739,.35]],
    ['A guard as tall as a man',[1.294,2.539,5.211],[2.64,2.235,3.49]],
    ['A throne under a couch',[1.984,2.539,7.07],[.294,1.489,7.402]],
    ['Two games in one box',[-2.873,1.47,10.186],[-3.332,-.075,11.042],2.25]
  ].map(([title,view,focus,zoom])=>{
    const p=points.find(q=>q.title===title)
    return {p,then:{view,focus,zoom:zoom??p.zoom},today:{view:p.view,focus:p.focus,zoom:p.zoom}}
  })
  let loading=false
  function era(ancient){
    group.visible=ancient
    modern.visible=!ancient
    for(const shot of views)Object.assign(shot.p,ancient?shot.then:shot.today)
    if(ancient&&!loading){
      loading=true
      shader.uniforms.jackalPanel.value=jackalRelief()
      // Reuse Je-str's photograph of the replica. Only the decorated side
      // panel is uploaded. Attribution and the adaptation are in notes/kv62.md.
      const image=new Image()
      image.onload=()=>{
        const canvas=document.createElement('canvas')
        canvas.width=1330
        canvas.height=626
        canvas.getContext('2d').drawImage(image,81,188,1330,626,0,0,1330,626)
        const map=new T.CanvasTexture(canvas)
        map.colorSpace=T.SRGBColorSpace
        map.anisotropy=4
        shader.uniforms.shrine.value=map
        shader.uniforms.panelReady.value=1
        scene.userData.refresh=true
      }
      image.src=import.meta.env.BASE_URL+'objects/kv62-shrines.webp'
    }
    scene.userData.refresh=true
  }
  function update(time,camera,point){
    if(!group.visible)return
    const {x,z}=camera.position
    // Cut away the enclosure once inside, keeping every mural and the
    // sarcophagus visible. Its long decorated side faces the antechamber.
    const amount=T.MathUtils.smoothstep(z,2.09,3.06)
    burial.visible=amount>0&&x>-.43&&(!point||point===points[40]||point===points[47])
    shader.uniforms.cutaway.value=3.02*amount
    for(const b of obstacles){
      if(b.obj!==group)b.obj.visible=gap(b,x,z)>-.02
    }
    // From the low doorway the short sightline to the canopic shrine
    // should remain clear even when approaching the treasury off centre.
    jackal.visible=point!==points[36] && (Math.abs(x-4.35)>.74 || Math.abs(z+1.32)>.36)
    if(point===points[39])canopic.visible=false
  }
  return {era,update,avoid}
}
