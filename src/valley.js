import * as T from 'three'
import { buildSite } from './site.js'

const prefix = import.meta.env.BASE_URL + 'valley/'
const sun = new T.Vector3(-.72,.51,.44).normalize()
const center = new T.Vector3(-60, 3, 65)
const clamp = T.MathUtils.clamp

async function unpack(file) {
  const r = await fetch(prefix + file + '.bin')
  if (!r.ok) throw new Error(file + ' data unavailable')
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

function meshFromDEM(buffer) {
  const [nv, nt] = new Uint32Array(buffer,0,2)
  const packed = new Uint16Array(buffer,8,nv*3)
  const pos = new Float32Array(nv*3), uv = new Float32Array(nv*2)
  const toM = i => { const v=(i-896)*.25; return v*(1+Math.max(0,Math.abs(v)-120)**3*.000003) }
  for(let i=0; i<nv; i++){
    const j=i*3
    pos[j]=toM(packed[j])-60
    pos[j+1]=packed[j+2]/135-100
    pos[j+2]=toM(packed[j+1])+65
    uv[i*2]=(packed[j]+.5)/1793
    uv[i*2+1]=1-(packed[j+1]+.5)/1793
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setIndex(new T.BufferAttribute(new Uint32Array(buffer.slice(8+nv*6),0,nt*3),1))
  geo.computeVertexNormals()
  return geo
}
function groundData(buf){
  const height=new Int16Array(buf,0,513**2)
  const path=new Uint8Array(buf,513**2*2)
  function sample(x,z,src=height){
    const u=clamp((x+60)*2+256,0,511.99), v=clamp((z-65)*2+256,0,511.99)
    const i=Math.floor(u)+513*Math.floor(v), a=u%1, b=v%1
    return ((src[i]*(1-a)+src[i+1]*a)*(1-b)+(src[i+513]*(1-a)+src[i+514]*a)*b)/(src===height?200:255)
  }
  return {ground:(x,z)=>sample(x,z), path:(x,z)=>sample(x,z,path)}
}
const vs = `
varying vec3 wp, norm;
varying vec2 vUv;
varying vec3 tint;
void main(){
  vec4 p=vec4(position,1.);
  norm=normal;
  tint=vec3(1.);
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    norm=normalize(mat3(instanceMatrix)*normal);
  #endif
  #ifdef USE_INSTANCING_COLOR
    tint=instanceColor;
  #endif
  #ifdef USE_COLOR
    tint=color;
  #endif
  wp=p.xyz;
  vUv=uv;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const shared = `
uniform highp sampler2DShadow shadowMap;
uniform mat4 lightVP;
uniform vec3 sun;
uniform float dawn;
varying vec3 wp, norm, tint;
varying vec2 vUv;
float occlusion(vec3 p,vec3 n){
  vec3 l=(lightVP*vec4(p+n*.082,1.)).xyz*.5+.5;
  vec2 b=abs(l.xy-.5);
  float edge=smoothstep(.46,.49,max(b.x,b.y));
  float result=0.;
  vec2 texel=1./vec2(textureSize(shadowMap,0));
  // Hardware depth comparisons interpolate four neighbouring samples.
  // Weight the centre more strongly to keep the handrails legible.
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){
    vec2 d=vec2(float(x),float(y));
    float weight=(2.-abs(d.x))*(2.-abs(d.y));
    result+=weight*texture(shadowMap,vec3(l.xy+d*texel*.95,l.z-.00017));
  }
  return mix(result/16.,1.,edge);
}
vec3 atmosphere(vec3 c){
  vec3 d=wp-cameraPosition;
  float ds=length(d);
  float light=pow(max(dot(sun,d/ds),0.),8.);
  vec3 fog=mix(vec3(.91,.836,.743),vec3(1.08,.87,.64),light);
  c=mix(c,fog,1.-exp(-ds*(.0018+light*.0013)));
  c*=mix(vec3(1.14,1.17,1.21),vec3(1.34,1.12,.95),dawn);
  c+=vec3(.015,.026,.044)*(1.-smoothstep(.18,.65,c.g));
  c=min(c,vec3(.72))+.28*(1.-exp(-max(c-.72,0.)/.28));
  return c+vec3(.32,.18,.082)*pow(light,4.)*min(ds*.019,1.);
}
`
const groundFS=shared+`
uniform sampler2D surface, cliff, stone, debris, sand;
void main(){
  vec3 field=texture2D(surface,vUv).rgb;
  vec3 n=normalize(norm);
  vec3 geom=normalize(cross(dFdx(wp),dFdy(wp)));
  n=normalize(mix(n,geom,.24));
  float dist=distance(cameraPosition,wp);
  float path=field.r*(1.-.85*dawn);
  float deposits=field.b;
  vec2 flatPos=wp.xz;
  vec3 dirt=texture2D(sand,flatPos*.36).rgb;
  vec3 chips=texture2D(debris,flatPos*.23).rgb;
  vec3 wash=texture2D(stone,flatPos*.045).rgb;
  vec2 vertical=vec2(wp.x+wp.z,wp.y);
  vec3 a=texture2D(cliff,vec2(wp.x+.23*wp.z,wp.y)*vec2(.059,.075)).rgb;
  vec3 b=texture2D(cliff,vec2(wp.z-.19*wp.x,wp.y)*vec2(.063,.072)).rgb;
  vec3 wall=mix(a,b,smoothstep(.28,.78,abs(n.x)));
  vec3 boulder=texture2D(stone,vertical*vec2(.328,.255)).rgb;
  float slope=1.-n.y;
  float strata=smoothstep(.1,.36,slope+.29*(wash.b-.45)+.21*(deposits-.5));
  float bed=smoothstep(.13,.73,deposits*.7+slope*.9)*(1.-path);
  vec3 silt=mix(dirt,chips,bed);
  vec3 cut=mix(wall,boulder,.42-.22*smoothstep(15.,70.,dist));
  vec2 groove=(cut.rg-.5)*vec2(1.45,1.35);
  vec3 perturbed=normalize(n+mix(vec3(silt.r-.5,0.,.5-silt.g)*1.28,
       vec3(n.z*groove.x,groove.y,-n.x*groove.x),strata));
  float diffuse=max(0.,dot(perturbed,sun));
  float sunlit=occlusion(wp,n)*sqrt(diffuse)*smoothstep(-.1,.22,dot(n,sun));
  float value=mix(silt.b,cut.b,strata);
  float albedo=(.68+.62*value+.35*(wash.b-.5)+.2*(deposits-.5))*(1.+path*.13-.09*bed);
  vec3 sky=vec3(.435,.355,.31)*(.45+.55*n.y)*field.g;
  vec3 bounce=vec3(.19,.122,.067)*(1.-.62*n.y)*(.54+.46*field.g);
  vec3 direct=vec3(.625,.48,.274)*sunlit;
  vec3 result=(direct+sky+bounce)*albedo;
  gl_FragColor=vec4(atmosphere(result),1.);
}`
const propFS=shared+`
uniform sampler2D blocks, cliff;
void main(){
  vec3 n=normalize(norm);
  vec3 albedo=tint;
  #ifdef ROCK
    vec2 coords=vec2(wp.x+wp.z,wp.y+.4*wp.x)*.36;
    vec3 detail=texture2D(cliff,coords).rgb;
    albedo*=.66+detail.b*.56;
    n=normalize(n+vec3(detail.r-.5,detail.g-.5,0.)*.86);
  #else
    vec3 rock=texture2D(blocks,vUv).rgb;
    albedo*=mix(vec3(.74),rock,.87)*1.37;
  #endif
  float diffuse=max(0.,dot(n,sun));
  float sunlit=occlusion(wp,n)*sqrt(diffuse);
  vec3 shade=mix(vec3(.315,.239,.19),vec3(.44,.36,.31),n.y*.5+.5);
  vec3 direct=vec3(.625,.49,.30)*sunlit;
  gl_FragColor=vec4(atmosphere((direct+shade)*albedo),1.);
}`

export async function createValley(renderer) {
  const loader=new T.TextureLoader()
  const tex=async name=>{
    const t=await loader.loadAsync(prefix+name+'.webp')
    if(name!=='surface') t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=4
    return t
  }
  const [data,grid,surface,cliff,stone,debris,sand,blocks,sky] = await Promise.all([
    unpack('valley'), unpack('ground'), ...['surface','cliff_side','rock_face_03','dry_ground_rocks','gravelly_sand','blocks','sky'].map(tex)])
  const scene=new T.Scene()
  const sunCamera=new T.OrthographicCamera(-112,112,112,-112,1,490)
  sunCamera.position.copy(center).addScaledVector(sun,232)
  sunCamera.lookAt(center)
  sunCamera.updateMatrixWorld()
  const size=Math.min(renderer.capabilities.maxTextureSize,innerWidth<700?2048:4096)
  const depth=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size)})
  depth.depthTexture.compareFunction=T.LessEqualCompare
  depth.depthTexture.minFilter=depth.depthTexture.magFilter=T.LinearFilter
  const uniforms=Object.fromEntries(Object.entries({sun:sun.clone(),dawn:0,sky,surface,cliff,stone,debris,sand,blocks,
      lightVP:new T.Matrix4().multiplyMatrices(sunCamera.projectionMatrix,sunCamera.matrixWorldInverse),
      shadowMap:depth.depthTexture}).map(([k,value])=>[k,{value}]))
  const land=new T.Mesh(meshFromDEM(data),new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:groundFS}))
  scene.add(land)
  const {ground,path}=groundData(grid)
  const propMat=new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:propFS,vertexColors:true})
  const rubbleMat=new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:propFS,defines:{ROCK:1}})
  const {points,move,gate,era:facilities}=buildSite(scene,ground,path,propMat,rubbleMat)
  const skyGeo=new T.SphereGeometry(1600,40,22)
  const dome=new T.Mesh(skyGeo,new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 d;
      void main(){d=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`uniform sampler2D sky; uniform vec3 sun;
uniform float dawn; varying vec3 d;
      void main(){
        vec3 v=normalize(d);
        float u=atan(v.z,v.x)/6.283185-.415+.59;
        vec3 c=textureLod(sky,vec2(u,clamp(asin(v.y)*.57+.055,.015,.999)),0.).rgb;
        float s=max(dot(sun,v),0.);
        c=mix(c,vec3(1.,.865,.68),.43*exp(-max(0.,v.y)*5.));
        c=mix(c,vec3(.23,.55,.87),.42*smoothstep(.06,.52,v.y));
        c=mix(c,c*vec3(1.27,1.04,.84),dawn*exp(-max(0.,v.y)*3.));
        c+=vec3(.32,.19,.06)*pow(s,8.)+vec3(.93,.64,.26)*pow(s,190.)+vec3(1.)*smoothstep(.99991,.99998,s);
        gl_FragColor=vec4(c,1.);
      }`}))
  // Recompute shadows only on a change of era or a context restoration.
  function era(on){
    if(!!uniforms.dawn.value===on)return
    facilities(on)
    uniforms.dawn.value=Number(on)
    const direction=uniforms.sun.value
    if(on)direction.set(-.69,.36,.74).normalize()
    else direction.copy(sun)
    sunCamera.position.copy(center).addScaledVector(direction,232)
    sunCamera.lookAt(center)
    sunCamera.updateMatrixWorld()
    uniforms.lightVP.value.multiplyMatrices(sunCamera.projectionMatrix,sunCamera.matrixWorldInverse)
    bake()
  }
  function bake(){
    const portal=scene.getObjectByName('threshold')
    if(portal)portal.visible=false
    dome.visible=false
    scene.overrideMaterial=new T.MeshDepthMaterial()
    renderer.setRenderTarget(depth)
    renderer.render(scene,sunCamera)
    renderer.setRenderTarget(null)
    scene.overrideMaterial.dispose()
    scene.overrideMaterial=null
    if(portal)portal.visible=true
    dome.visible=true
  }
  scene.add(dome)
  bake()
  const spawn=[-4,ground(-4,24)+17,24]
  return {area:'East Valley',era,gate,scene,spawn,points,move,ground,yaw:2.23,pitch:-.145,bake,dispose:()=>depth.dispose(),
    walk:[-53,ground(-53,34)+1.64,34]}
}
