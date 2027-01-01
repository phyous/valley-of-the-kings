import { valleyCull } from './valley-cull.js'
import * as T from 'three'
import {pavingShader} from './paving.js'
import { buildSite } from './site.js'
import { banks,bankWalk } from './entry-stone.js'
import { photograph, upload } from './photographs.js'
import {night,glow,nightLight,nightDome,starField,goddess,gateGlow} from './night.js'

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
uniform float dawn, glare;
${nightLight}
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
  if(night>.5){
    d/=ds;
    c=mix(c,nightHaze(vec3(d.x,max(d.y,.02),d.z)),1.-exp(-ds*.0021));
    return min(c,vec3(.72))+.28*(1.-exp(-max(c-.72,0.)/.28));
  }
  float light=pow(max(dot(sun,d/ds),0.),8.);
  vec3 fog=mix(vec3(.91,.836,.743),vec3(1.08,.87,.64),light);
  c=mix(c,fog,1.-exp(-ds*(.0018+light*.0013)));
  c*=mix(vec3(1.14,1.17,1.21),vec3(1.34,1.12,.95),dawn);
  c+=vec3(.015,.026,.044)*(1.-smoothstep(.18,.65,c.g));
  c=min(c,vec3(.72))+.28*(1.-exp(-max(c-.72,0.)/.28));
  return c+vec3(.32,.18,.082)*pow(light,4.)*min(ds*.019,1.);
}
`
// Daylight in the open gate, as an eye used to the passage sees it.
const exposure=`
void overexpose(inout vec4 c){
  if(glare>.5&&night<.5)c=linearToOutputTexel(clamp(c,0.,1.));
}
`
const groundFS=shared+exposure+`
uniform sampler2D surface, cliff, stone, debris, sand, stone9;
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
  if(night>.5)result=(NIGHT_KEY*sunlit+nightFill(n)*(.35+.65*field.g)+lamps(wp,perturbed))*albedo*vec3(1.,.93,.84);
  // Pale spoil washed downslope from the cut. It crosses the boundary
  // of the added relief so the two surfaces share a mineral colour.
  vec2 local9=wp.xz-vec2(-83.21,58.6);
  float t=dot(local9,vec2(-.9376836,-.3474903));
  float u=abs(dot(local9,vec2(-.3474903,.9376836)));
  float shoulder=smoothstep(-.93,2.,t)*(1.-smoothstep(17.4,22.1,t))
    *smoothstep(2.,2.84,u)*(1.-smoothstep(4.,12.1,u));
  if(shoulder>.001){
    vec2 p=vec2(u,t)+vec2(wash.r,chips.g)*.28;
    vec2 a=abs(fract(p*vec2(.137,.19)+vec2(.1,.04))-.5);
    vec2 b=abs(fract(mat2(.103,-.174,.137,.113)*p+vec2(.72,.33))-.5);
    vec3 first=texture2D(stone9,vec2(.003,.746)+a*vec2(.987,-.482)).rgb;
    vec3 other=texture2D(stone9,vec2(.003,.746)+b*vec2(.987,-.482)).rgb;
    result*=mix(vec3(1.),vec3(1.12,1.19,1.31)*(.6+.81*mix(first,other,smoothstep(.295,.63,wash.b))),shoulder);
  }
  gl_FragColor=vec4(atmosphere(result),1.);
  overexpose(gl_FragColor);
}`
const propFS=shared+exposure+`
uniform sampler2D blocks, cliff, grain, cedar, approach, stone9;
#ifdef ROCK
  uniform sampler2D surface;
#endif
${pavingShader}
// Rectified bands of the two retaining walls and three separate faces.
// All coordinates are local metres along or across the KV9 approach.
vec4 record(float along,float across,float y,vec3 n){
  if(along<-.05||along>16.1||abs(across)>5.29)return vec4(1.,1.,1.,0.);
  float height=1.58+4.96*min(1.,along/12.95)-y;
  float lateral=abs(dot(n.xz,vec2(-.3474903,.9376836)));
  vec2 uv;
  float weight;
  vec3 chalk=vec3(1.);
  float stoneMix=0.;
  if(along<12.949&&(abs(across)<1.99||along<.06)&&abs(across)>1.65){
    float north=1.-step(0.,across);
    // Use the same parameter for rubble and plaster. Varying it with
    // height would pull bottom stones sideways at the material boundary.
    float rubble=1.-smoothstep(1.02,2.4,height);
    float corner=along<.06?max(0.,abs(across)-1.825):0.;
    float z=along*(1.+.31*(1.-along/12.95));
    float u=.008+(.84+z-corner)*mix(.943,.728,north)/13.79;
    uv=vec2(clamp(u,.002,.998),.375*(north+clamp(height*.25,.003,.997)));
    weight=smoothstep(1.8,2.55,along)*(1.-smoothstep(mix(11.4,9.25,north),mix(12.8,10.9,north),along))
      *smoothstep(.005,.09,height)*(1.-smoothstep(3.3,3.98,height));
    weight=mix(weight,(1.-smoothstep(12.68,13.0,along))*smoothstep(.01,.06,height),rubble);
    // Match the two walls to the same source coordinates as the relief.
    // Suppress the directional light already present in the photograph.
    vec2 faceUv=vec2(clamp(u/mix(.96,.795,north),.003,.997),
      1.-(.5+.25*(north+clamp(height/1.72,.012,.986))));
    vec3 stone=texture2D(stone9,faceUv).rgb;
    chalk=clamp(.112+1.74*stone,.185,1.56);
    stoneMix=1.-smoothstep(.91,1.33,height);
    // The source image already had a diagonal cast across the plaster.
    // Mask its penumbra before the renderer applies the moving shadow.
    if(north>.5){
      float penumbra=1.3535+.2047*(1.8+11.15*u+1.45)/14.4;
      weight*=smoothstep(.012,.072,abs(height-penumbra));
    }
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
  }else return vec4(1.,1.,1.,0.);
  float plaster=clamp(.20+1.59*texture2D(approach,vec2(uv.x,1.-uv.y)).r,.28,1.59);
  return vec4(mix(vec3(plaster),chalk,stoneMix),weight);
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
    }else if(finishId>6.5){
      vec4 secondary=projections(cliff,wp*.41,base);
      if(finishId<7.5){
        // One continuous chalk cap per side, with its own photographed
        // strip, and higher frequencies fixed in metres on the stone.
        float right=step(0.,dot(wp.xz-vec2(-83.21,58.6),vec2(.3474903,-.9376836)));
        float along=clamp(vUv.x/12.95,.004,.996);
        float across=clamp(vUv.y/.79,.035,.96);
        vec2 st=vec2(.5+.5*mix(along,1.-along,right),.75-.0625*(right+across));
        vec3 mortar=texture2D(stone9,st).rgb;
        float age=.11*(secondary.w-.47)+.39*(relief.w-.46);
        albedo*=vec3(1.09,1.16,1.24)*(.74+mortar*.49+age);
        n=normalize(n+.83*relief.xyz+.24*secondary.xyz);
      }else if(finishId<8.5){
        // Two differently oriented footprints avoid rows of identical
        // chips. Both sample the sloping apron, away from the masonry.
        vec2 p=vUv+vec2(.32*secondary.w,.20*relief.w);
        vec2 a=abs(fract(p*vec2(.137,.19)+vec2(.1,.04))-.5);
        vec2 b=abs(fract(mat2(.103,-.174,.137,.113)*p+vec2(.72,.33))-.5);
        vec3 patchA=texture2D(stone9,vec2(.003,.746)+a*vec2(.987,-.482)).rgb;
        vec3 patchB=texture2D(stone9,vec2(.003,.746)+b*vec2(.987,-.482)).rgb;
        vec3 mixStone=mix(patchA,patchB,smoothstep(.29,.63,secondary.w));
        float shoulder=smoothstep(-.7,2.,vUv.y)*(1.-smoothstep(4.,11.4,abs(vUv.x)));
        vec3 dust=mix(vec3(.88,.87,.848),vec3(.96,.986,1.04),shoulder);
        albedo*=dust*(.486+.84*mixStone+.21*(relief.w-.43));
        n=normalize(n+.74*relief.xyz+.28*secondary.xyz);
      }else if(abs(finishId-10.)<.5){
        albedo*=vec3(.965,.948,.933)*(.76+.48*relief.w);
        n=normalize(n+relief.xyz*.72);
      }else{
        float right=step(10.5,finishId);
        vec2 p=vec2(.5*(right+clamp(vUv.x,.004,.996)),1.-.25*clamp(vUv.y,.012,.987));
        vec3 cliffFace=texture2D(stone9,p).rgb;
        float head=smoothstep(.002,.062,vUv.y)*(1.-smoothstep(.70,.93,base.y));
        albedo*=vec3(.89,.888,.902)*(.78+.47*secondary.w)
          *mix(vec3(1.),.34+cliffFace*1.27,head);
        n=normalize(n+.73*secondary.xyz+.64*relief.xyz);
      }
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
        vec3(.094,.078,.064)*returnLight)*(1.-.38*threshold);
      cut=ramp;
      // Cool skylight reflected from a sunlit plaster wall. The minerals
      // stay pale even where the sun washes the exposed rubble.
      albedo*=mix(vec3(1.),vec3(.973,1.,1.061),ramp);
      ambientCut*=vec3(.934,.972,1.042);
      vec4 plate=paving?vec4(1.,1.,1.,0.):record(along,across,wp.y-.15,base);
      albedo*=mix(vec3(1.),plate.rgb,plate.a*.83);
      if(finishId>5.5&&ramp>.5){
        vec2 p=vec2((along+across)*.38,wp.y*.89)+.32*weather.xz;
        vec2 panel=vec2(.752,.56)+.42*vec2(1.,.24)*(abs(fract(p)-.5)-.25);
        vec3 plaster=texture2D(stone9,panel).rgb;
        albedo*=.82+.36*plaster;
      }
      if(paving && base.y>.8){
        vec2 pos=vec2(across,along)*mix(vec2(1.),vec2(.762,.84),ramp);
        pavingFinish(albedo,n,pos,relief,weather);
      }
      if(finishId>4.5&&finishId<5.5&&plate.a<1.){
        vec2 p=paving?vec2(across*2.88,along*3.22):vec2((along+across)*2.58,wp.y*4.6);
        vec2 pair=courses(p+relief.xy*.35+weather.xy*.36);
        float edge=pair.x;
        float blur=max(fwidth(edge)*.7,.016);
        float seam=1.-smoothstep(.022-blur,.035+blur,edge);
        vec2 gradient=vec2(dFdx(edge),dFdy(edge));
        vec3 facet=normalize(dFdx(wp)*gradient.x+dFdy(wp)*gradient.y+vec3(.0000001));
        n=normalize(n-.56*facet*(1.-smoothstep(.01,.13,edge))*(1.-plate.a));
        albedo*=mix((.875+.25*pair.y)*(1.-(paving?.27:.41)*seam),1.,plate.a);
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
  vec3 direct=mix(vec3(.625,.49,.30),vec3(.49,.425,.34),cut)*sunlit;
  float gloss=pow(max(dot(normalize(sun+v),n),0.),48.);
  float rim=pow(1.-facing,4.);
  vec3 specular=shine*(vec3(1.,.79,.56)*gloss*sunlit+vec3(.36,.37,.41)*rim);
  if(night>.5){
    // The same shelter as by day, without the day's colours.
    #ifndef ROCK
      if(abs(finishId-1.)<.5)albedo=mix(albedo,vec3(dot(albedo,vec3(.5,.35,.15)))*vec3(1.,.82,.66),.6)*.72;
    #endif
    float open=dot(shade,vec3(.42));
    direct=NIGHT_KEY*1.06*sunlit;
    shade=nightFill(n)*(.3+1.6*open)+lamps(wp,n);
    specular*=.25;
  }
  gl_FragColor=vec4(atmosphere((direct+shade)*albedo+specular),1.);
  overexpose(gl_FragColor);
}`

function sunMap(size,radius,precision){
  const camera=new T.OrthographicCamera(-radius,radius,radius,-radius,1,490)
  const target=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size,precision),format:T.RedFormat})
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

export async function createValley(renderer,progress,entry=false) {
  const loader=new T.TextureLoader()
  const tex=async (name,detail=false)=>{
    const file=prefix+name+'.webp'+import.meta.env.VITE_DATASET
    let t=detail?await photograph(file):null
    // Flip during asynchronous decode. Uploading a large DOM image
    // directly can force an extra synchronous conversion on the GL thread.
    if((name.startsWith('start/')||name.includes('night/'))&&typeof createImageBitmap==='function'){
      try{
        const response=await fetch(file)
        if(response.ok){
          const data=await createImageBitmap(await response.blob(),{
            imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'
          })
          t=new T.Texture(data)
          t.flipY=false
          t.needsUpdate=true
          // Previews can be uploaded again after the GPU allocation is
          // released. Keep their decoded bitmap until the scene is gone.
        }
      }catch{/* A browser without WebP bitmap support can still use img. */}
    }
    t??=await loader.loadAsync(file)
    if(name!=='surface'&&!name.endsWith('approach')&&!name.endsWith('kv9-field')) t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=8
    return t
  }
  const initial=[
    unpack('valley'), unpack('ground'), unpack('rubble'), ...['surface','start/cliff_side','start/rock_face_03','start/dry_ground_rocks','start/gravelly_sand','start/blocks',night?'../night/milkyway':'sky','start/sandstone_cracks','../kv9/cedar','start/approach','start/kv9-field'].map(name=>tex(name))]
  let loaded=0
  const [data,grid,relief,surface,cliff,stone,debris,sand,blocks,sky,grain,cedar,approach,stone9]=await Promise.all(initial.map(async task=>{
    const result=await task
    progress?.(.5*(++loaded/initial.length))
    return result
  }))
  const scene=new T.Scene()
  // An open iPhone Duo is as wide as a small laptop, with a phone's memory.
  // Keep its shadows as sharp and store the broad map in 16 bits: a step of
  // 7 mm over 490 m, well inside the 8 cm bias.
  const compact=matchMedia('(pointer:coarse)').matches||navigator.deviceMemory<=4
  const size=Math.min(renderer.capabilities.maxTextureSize,innerWidth<700?2048:4096)
  const broad=sunMap(size,112,compact?T.UnsignedShortType:undefined), close=sunMap(size===2048?1280:2048,11)
  const uniforms=Object.fromEntries(Object.entries({sun:(night?glow:sun).clone(),dawn:0,night:Number(night),lantern:1,lampAt:[0,1,2].map(()=>new T.Vector4()),lampOut:[0,1,2].map(()=>new T.Vector3()),glare:0,sky,surface,cliff,stone,debris,sand,blocks,grain,cedar,approach,stone9,
      contactMap:null,contact:new T.Vector3(),lightVP:broad.vp,nearVP:close.vp,nearShadow:close.target.depthTexture,shadowMap:broad.target.depthTexture
    }).map(([k,value])=>[k,{value}]))
  // Keep first paint cheap. Upload the near field first and never put
  // late results back into a scene the visitor has already left.
  // Keep the terrain mesh and shader programs for backtracking. Release
  // the large outdoor images and both shadow maps deep inside the tomb.
  // A generation prevents an old download overwriting a later visit.
  let disposed=false,dormant=false,receded=false,waking=false,generation=0
  const maps=Object.entries({approach:'approach',stone9:'kv9-field',grain:'sandstone_cracks',sand:'gravelly_sand',cliff:'cliff_side',
    blocks:'blocks',stone:'rock_face_03',debris:'dry_ground_rocks'})
  const previews=new Map(maps.map(([key])=>[key,uniforms[key].value]))
  // The two photographs of the entrance itself. The rest repeat every few
  // metres. From 3.4 m inside the gate their small versions change 310 of
  // 3.5 million pixels by more than 8/255, and from 7.4 m only five.
  const local=new Set(['approach','stone9'])
  // The close approach and KV9 entrance are required for the first frame.
  // Distant cliffs, gravel and masonry already have mipmapped startup maps.
  // Keep the very same full resolution set and stream it while stationary.
  const first=entry?2:maps.length
  let backlog=maps.slice(0,first)
  const distant=maps.slice(first)
  let busy=false,idle=false
  function refineScenery(still){
    idle=still
    if(!idle||disposed||dormant)return
    if(!busy&&distant.length){
      busy=true
      const [key,name]=distant.shift()
      const token=generation
      tex(name,true).then(map=>install(key,map,token,()=>idle?2:Infinity))
        .catch(()=>console.warn('Retaining terrain preview for '+key))
        .finally(()=>{busy=false})
    }
  }
  const waiting=new Set()
  async function install(key,map,token,rank){
    waiting.add(map)
    const resident=!disposed&&token===generation&&await upload(map,{rank})
    waiting.delete(map)
    if(!resident||disposed||token!==generation){map.dispose();return}
    uniforms[key].value.dispose()
    uniforms[key].value=map
    scene.userData.refresh=true
  }
  function releasePending(){
    for(const map of [...waiting])map.dispose()
    distant.length=0
  }
  async function refine(token=generation,complete){
    while(backlog.length&&!disposed&&token===generation){
      const [key,name]=backlog.shift()
      const map=await tex(name,true).catch(()=>null)
      // A cold arrival may not render again for a while. The shared budget
      // spreads these over frames whether or not anything is drawn.
      if(map)await install(key,map,token,()=>1)
      complete?.()
    }
  }
  const land=new T.Mesh(meshFromDEM(data),new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:groundFS}))
  scene.add(land)
  const {ground,path}=groundData(grid)
  const propMat=new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:propFS,vertexColors:true})
  const rubbleMat=new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:propFS,defines:{ROCK:1}})
  const {points,move,gate,era:facilities}=buildSite(scene,ground,path,propMat,rubbleMat,relief)
  const approachBanks=new T.Mesh(banks(ground),propMat)
  approachBanks.name='KV9 limestone and scree'
  scene.add(approachBanks)
  valleyCull(scene,gate)
  const skyGeo=new T.SphereGeometry(1600,40,22)
  const dome=new T.Mesh(skyGeo,night?nightDome(sky,Object.fromEntries(['night','lantern','lampAt','lampOut'].map(k=>[k,uniforms[k]]))):new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 d;
      void main(){d=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`uniform sampler2D sky; uniform vec3 sun;
uniform float dawn, glare, night; varying vec3 d;
      ${exposure}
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
        overexpose(gl_FragColor);
      }`}))
  let heavens=null,lampAir=null,paintings=[]
  // Recompute shadows only on a change of era or a context restoration.
  function era(on){
    if(!!uniforms.dawn.value===on)return
    facilities(on)
    uniforms.dawn.value=Number(on)
    const direction=uniforms.sun.value
    if(night)direction.copy(glow)
    else if(on)direction.set(-.69,.36,.74).normalize()
    else direction.copy(sun)
    if(!dormant)bake()
  }
  const depthOnly=new T.MeshDepthMaterial(),baked=new Set()
  function bake(list=[broad,close]){
    const portal=scene.getObjectByName('threshold')
    if(portal)portal.visible=false
    dome.visible=false
    const airy=[...(heavens||[]),lampAir].filter(o=>o?.visible)
    for(const layer of airy)layer.visible=false
    scene.overrideMaterial=depthOnly
    const stairs=new T.Vector3(...gate.origin).add(new T.Vector3(5.1*Math.sin(gate.yaw),1,5.1*Math.cos(gate.yaw)))
    for(const map of list){
      if(baked.has(map))map.target.dispose()
      map.align(map===broad?center:stairs,uniforms.sun.value)
      renderer.setRenderTarget(map.target)
      renderer.render(scene,map.camera)
      renderer.setRenderTarget(null)
      // Three insists on a colour attachment that nothing ever reads. Free
      // it and its framebuffer, leaving the depth texture for the shaders.
      // Disposing the target before the next bake clears up the rest.
      const gl=renderer.getContext(),{properties}=renderer
      gl.deleteFramebuffer(properties.get(map.target).__webglFramebuffer)
      gl.deleteTexture(properties.get(map.target.texture).__webglTexture)
      baked.add(map)
    }
    scene.overrideMaterial=null
    if(portal)portal.visible=true
    dome.visible=true
    for(const layer of airy)layer.visible=true
  }
  // Drop handles that died with a graphics context, before a new one exists.
  function forget(){
    broad.target.dispose()
    close.target.dispose()
    baked.clear()
  }
  function suspend(){
    if(disposed||dormant&&!waking)return
    dormant=receded=true
    generation++
    releasePending()
    for(const [key,preview] of previews){
      uniforms[key].value.dispose()
      uniforms[key].value=preview
    }
    broad.target.dispose()
    close.target.dispose()
  }
  // Walking in, the small maps return one at a time. This frees 116 MB
  // before the tiles of the next corridor arrive.
  async function recede(){
    if(receded||dormant||disposed)return
    receded=true
    const token=++generation
    releasePending()
    for(const [key,preview] of previews){
      if(local.has(key)||uniforms[key].value===preview)continue
      if(!await upload(preview,{rank:()=>token===generation?2:undefined}))return
      uniforms[key].value.dispose()
      uniforms[key].value=preview
    }
  }
  // Rebuild the outdoor shadows over a few frames, before the gate comes
  // into view on the way out.
  async function wake(){
    if(!dormant||waking||disposed)return
    waking=true
    const token=generation,current=()=>dormant&&!disposed&&token===generation
    const frame=()=>new Promise(requestAnimationFrame)
    for(const preview of previews.values())if(current())await upload(preview,{rank:()=>current()?1:undefined})
    for(const map of [broad,close]){
      await frame()
      if(current())bake([map])
    }
    if(current()){dormant=false;scene.userData.refresh=true}
    waking=false
  }
  function resume(near=true){
    if(disposed)return
    if(dormant){
      dormant=false
      bake()
      scene.userData.refresh=true
    }
    if(!near||!receded)return
    receded=false
    generation++
    backlog=maps.filter(([key])=>uniforms[key].value===previews.get(key))
    refine()
  }
  scene.add(dome)
  if(night){
    points.filter(p=>p.lamp).forEach(({key,lamp:[at,out]},i)=>{
      uniforms.lampAt.value[i].set(...at,key==='kv9'?9:6)
      uniforms.lampOut.value[i].set(out[0],0,out[1]).normalize()
    })
    const [stars,art,galaxy]=await Promise.all([
      fetch(import.meta.env.BASE_URL+'night/stars.bin'+import.meta.env.VITE_DATASET).then(r=>r.arrayBuffer()),
      tex('../night/nut'),tex('../night/galaxy')
    ])
    paintings=[art,galaxy]
    for(const map of paintings){map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.needsUpdate=true}
    heavens=[starField(stars),goddess(art,galaxy)]
    lampAir=gateGlow(gate)
    scene.add(...heavens,lampAir)
  }
  bake()
  let refined=0
  const complete=()=>progress?.(.5+.5*(++refined/first))
  const ready=Promise.all(Array.from({length:3},()=>refine(generation,complete)))
  const spawn=[-4,ground(-4,24)+17,24]
  return {area:'East Valley',heavens,ready,suspend,resume,recede,wake,forget,get dormant(){return dormant},refineScenery,contactInputs:uniforms,era,gate,scene,spawn,points,move:bankWalk(approachBanks.geometry,move),ground,yaw:night?1.93:2.23,pitch:night?.10:-.145,bake,dispose(){
      disposed=true
      releasePending()
      for(const preview of previews.values())preview.image.close?.()
      for(const map of paintings)map.image.close?.()
      depthOnly.dispose()
      broad.target.dispose()
      close.target.dispose()
    },
    walk:[-53,ground(-53,34)+1.64,34]}
}
