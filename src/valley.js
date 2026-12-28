import * as T from 'three'
import {pavingShader} from './paving.js'
import { buildSite } from './site.js'

const prefix = import.meta.env.BASE_URL + 'valley/'
const sun = new T.Vector3(-.72,.51,.44).normalize()
const center = new T.Vector3(-60, 3, 65)
const clamp = T.MathUtils.clamp

async function unpack(file) {
  const r = await fetch(prefix + file + '.bin'+import.meta.env.VITE_DATASET)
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
#ifdef USE_COLOR
 attribute float surfaceType;
 varying float finishId;
#endif
void main(){
  vec4 p=vec4(position,1.);
  norm=normal;
  tint=vec3(1.);
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    mat3 m=mat3(instanceMatrix);
    norm=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
  #endif
  #ifdef USE_INSTANCING_COLOR
    tint=instanceColor;
  #endif
  #ifdef USE_COLOR
    tint=color; finishId=surfaceType;
  #endif
  wp=p.xyz;
  vUv=uv;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const shared = `
uniform highp sampler2DShadow shadowMap, nearShadow;
uniform mat4 lightVP, nearVP;
uniform sampler2D contactMap;
uniform vec3 contact;
uniform vec3 sun;
uniform float dawn;
varying vec3 wp, norm, tint;
varying vec2 vUv;
float filterShadow(highp sampler2DShadow imageDepth,vec3 l,float bias){
  vec2 texel=1./vec2(textureSize(imageDepth,0));
  float result=0.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){
    vec2 d=vec2(float(x),float(y));
    float weight=(2.-abs(d.x))*(2.-abs(d.y));
    result+=weight*texture(imageDepth,vec3(l.xy+d*texel*.92,l.z-bias));
  }
  return result/16.;
}
float occlusion(vec3 p,vec3 n){
  vec3 local=(nearVP*vec4(p+n*.014,1.)).xyz*.5+.5;
  vec2 edge=abs(local.xy-.5);
  float blend=smoothstep(.38,.49,max(edge.x,edge.y));
  float detail=1.;
  if(blend<1.)detail=filterShadow(nearShadow,local,.000036);
  if(blend<=0.)return detail;
  vec3 l=(lightVP*vec4(p+n*.082,1.)).xyz*.5+.5;
  vec2 b=abs(l.xy-.5);
  float fade=smoothstep(.46,.49,max(b.x,b.y));
  return mix(detail,mix(filterShadow(shadowMap,l,.00017),1.,fade),blend);
}
// Project the same relief field onto three planes. Remove the component
// along the actual surface normal before applying it as a height gradient.
vec4 projections(sampler2D field,vec3 p,vec3 n){
  vec3 ax=pow(abs(n),vec3(4.));
  ax/=dot(ax,vec3(1.));
  vec3 a=texture2D(field,p.zy).rgb;
  vec3 b=texture2D(field,p.xz).rgb;
  vec3 c=texture2D(field,p.xy).rgb;
  vec3 g=vec3(0.,a.g-.5,a.r-.5)*ax.x+vec3(b.r-.5,0.,b.g-.5)*ax.y+vec3(c.r-.5,c.g-.5,0.)*ax.z;
  return vec4(g-n*dot(n,g),dot(ax,vec3(a.b,b.b,c.b)));
}
vec3 atmosphere(vec3 c){
  if(contact.z>0.){
    float shelter=texture2D(contactMap,gl_FragCoord.xy*contact.xy).r*contact.z;
    c*=1.-shelter*vec3(.56,.58,.59);
  }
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
  float dist=distance(cameraPosition,wp);
  float path=field.r*(1.-.85*dawn);
  float deposits=field.b;
  vec2 flatPos=wp.xz;
  vec3 dirt=texture2D(sand,flatPos*.36).rgb;
  vec3 chips=texture2D(debris,flatPos*.23).rgb;
  vec3 wash=texture2D(stone,flatPos*.045).rgb;

  vec3 a=texture2D(cliff,vec2(wp.x+.23*wp.z,wp.y)*vec2(.059,.075)).rgb;
  vec3 b=texture2D(cliff,vec2(wp.z-.19*wp.x,wp.y)*vec2(.063,.072)).rgb;
  float face=smoothstep(.25,.79,abs(n.x));
  vec3 wall=mix(a,b,face);
  vec4 boulder=projections(stone,wp*vec3(.325,.26,.325),n);
  float slope=1.-n.y;
  float strata=smoothstep(.1,.36,slope+.29*(wash.b-.45)+.21*(deposits-.5));
  float bed=smoothstep(.13,.73,deposits*.7+slope*.9)*(1.-path);
  vec3 silt=mix(dirt,chips,bed);
  vec3 cut=mix(wall,vec3(.5,.5,boulder.w),.42-.22*smoothstep(15.,70.,dist));
  vec2 groove=(cut.rg-.5)*vec2(1.45,1.35);
  vec3 perturbed=normalize(n+mix(vec3(silt.r-.5,0.,.5-silt.g)*1.28,
       vec3((1.-face)*groove.x,groove.y,face*groove.x)+boulder.xyz*.93,strata));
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
uniform sampler2D blocks, cliff, grain, cedar, approach;
#ifdef ROCK
  uniform sampler2D surface;
#endif
${pavingShader}
// Rectified bands of the two retaining walls and three separate faces.
// All coordinates are local metres along or across the KV9 approach.
vec2 record(float along,float across,float y,vec3 n){
  if(along<-.05||along>16.1||abs(across)>5.29)return vec2(1.,0.);
  float height=1.58+4.96*min(1.,along/12.95)-y;
  float lateral=abs(dot(n.xz,vec2(-.3474903,.9376836)));
  vec2 uv;
  float weight;
  if(along<12.949&&(abs(across)<1.99||along<.06)&&abs(across)>1.65){
    float north=1.-step(0.,across);
    // Stretch the continuous upper rubble run over the unseen ends.
    // Keep the lower plaster tied to the calibrated photograph.
    float rubble=1.-smoothstep(1.02,2.4,height);
    float corner=along<.06?max(0.,abs(across)-1.825):0.;
    float u=mix((along-1.8)/11.15,.008+(.84+along-corner)*mix(.943,.728,north)/13.79,rubble);
    uv=vec2(clamp(u,.002,.998),.375*(north+clamp(height*.25,.003,.997)));
    weight=smoothstep(1.8,2.55,along)*(1.-smoothstep(mix(11.4,9.25,north),mix(12.8,10.9,north),along))
      *smoothstep(.005,.09,height)*(1.-smoothstep(3.3,3.98,height));
    weight=mix(weight,(1.-smoothstep(12.68,13.0,along))*smoothstep(.01,.06,height),rubble);
    if(along>.06)weight*=1.-smoothstep(1.86,2.05,abs(across));
  }else if(abs(n.y)<.15 && along>12.7&&lateral<.25){
    float w=clamp(.5-across/3.65,.004,.996);
    if(y>6.54){
      uv=vec2(.458333+.541667*clamp(.5-across/10.43,.003,.997),.75+.25*clamp((7.3-y)/.76,.015,.985));
      weight=smoothstep(6.54,6.6,y);
    }else if(along<13.05){
      uv=vec2(.25+.208333*w,.75+.25*clamp((6.54-y)/3.44,.015,.985));
      weight=1.;
    }else{
      uv=vec2(.25*w,.75+.25*clamp((3.1-y)/1.72,.015,.985));
      weight=smoothstep(1.38,1.44,y);
    }
  }else return vec2(1.,0.);
  return vec2(clamp(.11+1.78*texture2D(approach,vec2(uv.x,1.-uv.y)).r,.24,1.8),weight);
}
// Two nearest irregular stones determine the width of the recessed joint.
// Coordinates follow the cut, so the courses continue over mesh boundaries.
vec2 courses(vec2 p){
  vec2 cell=floor(p),uv=fract(p);
  float a=8.,b=8.,tint=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 offset=vec2(float(i),float(j));
    vec3 h=fract((cell+offset).xyx*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yzx+33.33);
    vec3 r=fract((h.xxy+h.yzz)*h.zyx);
    vec2 d=offset+.11+.78*r.xy-uv;
    float ds=dot(d,d);
    if(ds<a){ b=a;a=ds;tint=r.z; }
    else b=min(b,ds);
  }
  return vec2(sqrt(b)-sqrt(a),tint);
}
#ifdef USE_COLOR
 varying float finishId;
#endif
void main(){
  vec3 base=normalize(norm),n=base;
  vec3 albedo=tint;
  float shine=.015;
  vec3 ambientCut=vec3(0.);
  float cut=0.;
  #ifdef ROCK
    vec4 detail=projections(cliff,wp*.36,n);
    albedo*=.61+detail.w*.67;
    n=normalize(n+detail.xyz*1.29);
  #else
    vec4 relief=projections(grain,wp*.82,n);
    if(finishId<.5){
      vec3 rock=texture2D(blocks,vUv).rgb;
      albedo*=mix(vec3(.74),rock,.87)*1.37;
      n=normalize(n+relief.xyz*.83);
    }else if(finishId<1.5){
      albedo*=mix(vec3(.87),texture2D(cedar,vUv).rgb*vec3(1.69,2.21,2.5),.69);
      shine=.135;
    }else if(finishId<2.5){
      albedo*=.83+.56*relief.w;
      shine=.28;
    }else if(finishId>3.5){
      bool paving=finishId<4.5;
      vec2 axis=vec2(-.9376836,-.3474903);
      vec2 delta=wp.xz-vec2(-83.21,58.6);
      float along=dot(axis,delta),across=dot(vec2(axis.y,-axis.x),delta);
      vec4 weather=projections(cliff,wp*.225,n);
      float stain=.63+.52*relief.w+.34*weather.w;
      float ramp=step(-.22,along)*step(along,16.1)*step(abs(across),5.3);
      float cover=ramp*smoothstep(8.,15.8,along)*(1.-smoothstep(2.7,6.5,wp.y));
      float contact=paving?smoothstep(1.36,1.85,abs(across)):1.-smoothstep(.0,.59,wp.y-.15+.14*along);
      albedo*=stain*(1.-.22*contact*ramp-.30*cover);
      n=normalize(n+relief.xyz*1.05+weather.xyz*.34);
      // Sky visibility narrows with depth. Sunlit limestone to the
      // north returns warm light to the opposite wall of the slot.
      float top=1.73+4.96*clamp(along/12.95,0.,1.);
      float depth=max(0.,top-wp.y);
      float sky=1./(1.+depth*.23);
      if(paving) sky+=.128*(1.-smoothstep(0.,12.,along));
      float returnLight=smoothstep(-1.,1.72,across)*(1.-smoothstep(4.,13.,along));
      float threshold=smoothstep(11.7,15.8,along)*(1.-smoothstep(2.9,5.3,wp.y));
      ambientCut=(vec3(.176,.138,.117)+vec3(.348,.289,.217)*sky+
        vec3(.094,.078,.064)*returnLight)*(1.-.47*threshold);
      cut=ramp;
      vec2 plate=paving?vec2(1.,0.):record(along,across,wp.y-.15,base);
      albedo*=mix(1.,plate.x,plate.y*.82);
      if(paving && base.y>.8) pavingFinish(albedo,n,vec2(across,along),relief,weather);
      if(finishId>4.5&&finishId<5.5&&plate.y<1.){
        vec2 p=paving?vec2(across*2.88,along*3.22):vec2((along+across)*2.58,wp.y*4.6);
        vec2 pair=courses(p+relief.xy*.35+weather.xy*.36);
        float edge=pair.x;
        float blur=max(fwidth(edge)*.7,.016);
        float seam=1.-smoothstep(.022-blur,.035+blur,edge);
        vec2 gradient=vec2(dFdx(edge),dFdy(edge));
        vec3 facet=normalize(dFdx(wp)*gradient.x+dFdy(wp)*gradient.y+vec3(.0000001));
        n=normalize(n-.56*facet*(1.-smoothstep(.01,.13,edge))*(1.-plate.y));
        albedo*=mix((.875+.25*pair.y)*(1.-(paving?.27:.41)*seam),1.,plate.y);
      }
    }else{
      albedo*=.69+.54*relief.w;
      n=normalize(n+relief.xyz*1.49);
    }
  #endif
  vec3 v=normalize(cameraPosition-wp);
  float facing=clamp(dot(n,v),0.,1.);
  float light=occlusion(wp,base);
  float sunlit=light*sqrt(max(0.,dot(n,sun)));
  vec3 shade=mix(vec3(.292,.218,.16),vec3(.457,.40,.37),n.y*.5+.5);
  #ifdef ROCK
    // The rock batches are within the linear 25 cm portion of the DEM.
    vec2 uv=(wp.xz-vec2(-60.,65.))*vec2(1.,-1.)/448.25+.5;
    shade*=.53+.47*texture2D(surface,uv).g;
  #endif
  shade=mix(shade,ambientCut,cut);
  vec3 direct=mix(vec3(.625,.49,.30),vec3(.59,.497,.385),cut)*sunlit;
  float gloss=pow(max(dot(normalize(sun+v),n),0.),48.);
  float rim=pow(1.-facing,4.);
  vec3 specular=shine*(vec3(1.,.79,.56)*gloss*sunlit+vec3(.36,.37,.41)*rim);
  gl_FragColor=vec4(atmosphere((direct+shade)*albedo+specular),1.);
}`

function sunMap(size,radius){
  const camera=new T.OrthographicCamera(-radius,radius,radius,-radius,1,490)
  const target=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size),format:T.RedFormat})
  target.depthTexture.compareFunction=T.LessEqualCompare
  target.depthTexture.minFilter=target.depthTexture.magFilter=T.LinearFilter
  const vp=new T.Matrix4()
  function align(focus,direction){
    camera.position.copy(focus).addScaledVector(direction,232)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  }
  return {target,camera,vp,align}
}

export async function createValley(renderer) {
  const loader=new T.TextureLoader()
  const tex=async name=>{
    const t=await loader.loadAsync(prefix+name+'.webp'+import.meta.env.VITE_DATASET)
    if(name!=='surface'&&!name.endsWith('approach')) t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=8
    return t
  }
  const [data,grid,relief,surface,cliff,stone,debris,sand,blocks,sky,grain,cedar,approach] = await Promise.all([
    unpack('valley'), unpack('ground'), unpack('rubble'), ...['surface','start/cliff_side','start/rock_face_03','start/dry_ground_rocks','start/gravelly_sand','start/blocks','sky','start/sandstone_cracks','../kv9/cedar','start/approach'].map(tex)])
  const scene=new T.Scene()
  const size=Math.min(renderer.capabilities.maxTextureSize,innerWidth<700?2048:4096)
  const broad=sunMap(size,112), close=sunMap(size===2048?1280:2048,11)
  const uniforms=Object.fromEntries(Object.entries({sun:sun.clone(),dawn:0,sky,surface,cliff,stone,debris,sand,blocks,grain,cedar,approach,
      contactMap:null,contact:new T.Vector3(),lightVP:broad.vp,nearVP:close.vp,nearShadow:close.target.depthTexture,shadowMap:broad.target.depthTexture
    }).map(([k,value])=>[k,{value}]))
  // Keep first paint cheap. Upload the near field first and never put
  // late results back into a scene the visitor has already left.
  let disposed=false
  const backlog=Object.entries({approach:'approach',grain:'sandstone_cracks',sand:'gravelly_sand',cliff:'cliff_side',
    blocks:'blocks',stone:'rock_face_03',debris:'dry_ground_rocks'})
  async function refine(){
    while(backlog.length&&!disposed){
      const [key,name]=backlog.shift()
      const map=await tex(name).catch(()=>null)
      if(!map)continue
      if(disposed){map.dispose();return}
      const slot=uniforms[key]
      slot.value.dispose()
      slot.value=map
      scene.userData.refresh=true
    }
  }
  const land=new T.Mesh(meshFromDEM(data),new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:groundFS}))
  scene.add(land)
  const {ground,path}=groundData(grid)
  const propMat=new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:propFS,vertexColors:true})
  const rubbleMat=new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:propFS,defines:{ROCK:1}})
  const {points,move,gate,era:facilities}=buildSite(scene,ground,path,propMat,rubbleMat,relief)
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
    bake()
  }
  function bake(){
    const portal=scene.getObjectByName('threshold')
    if(portal)portal.visible=false
    dome.visible=false
    scene.overrideMaterial=new T.MeshDepthMaterial()
    const stairs=new T.Vector3(...gate.origin).add(new T.Vector3(5.1*Math.sin(gate.yaw),1,5.1*Math.cos(gate.yaw)))
    for(const map of [broad,close]){
      map.align(map===broad?center:stairs,uniforms.sun.value)
      renderer.setRenderTarget(map.target)
      renderer.render(scene,map.camera)
    }
    renderer.setRenderTarget(null)
    scene.overrideMaterial.dispose()
    scene.overrideMaterial=null
    if(portal)portal.visible=true
    dome.visible=true
  }
  scene.add(dome)
  bake()
  for(let i=0;i<3;i++)refine()
  const spawn=[-4,ground(-4,24)+17,24]
  return {area:'East Valley',contactInputs:uniforms,era,gate,scene,spawn,points,move,ground,yaw:2.23,pitch:-.145,bake,dispose(){disposed=true;broad.target.dispose();close.target.dispose()},
    walk:[-53,ground(-53,34)+1.64,34]}
}
