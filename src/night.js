import * as T from 'three'
import {cover,coverTest} from './still.js'

// The valley at night, under the goddess of the tomb's own ceiling. Nut leans
// over the western hills and swallows the evening sun, as she does above the
// king's coffin. The stars around her are the real ones over Luxor at seven
// on a December evening. Add ?day to the address for the daylight valley.
export const night=!new URLSearchParams(location.search).has('day')

// One clock for the sky, wherever it is seen from.
export const sky={time:{value:0},density:{value:1},twinkle:{value:1},shown:{value:0},arrive:{value:0},since:0}
const compass=(bearing,altitude)=>{
  const a=T.MathUtils.degToRad(bearing),h=T.MathUtils.degToRad(altitude)
  return new T.Vector3(Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h))
}
// Her light falls from the north-west, high over the gate of KV9.
export const glow=compass(338,47)
// Her painting is made for the first view, down the ramp of KV9, where a flat
// picture would do. Wrapped round a visitor who turns to face her, a flat
// picture gets too narrow at the sides. Go half way between the two.
// Her face and the sun fill the gap in the hills left of the gate. Her body
// clears the ridge above it, and her feet stand on the far end of that ridge.
const heading=290.3,start=-38,scale=.74,base=.185,lift=.28,aspect=3
const columns=(()=>{
  const steps=300,out=[];let turn=T.MathUtils.degToRad(start)
  for(let i=0;i<=steps;i++){
    out.push(turn)
    const c=Math.max(.2,Math.cos(turn))
    turn+=scale*aspect/steps*c**1.15
  }
  return out
})()
// Bearing and altitude of a point of the painting, u to the right, v up.
function wrap(u,v){
  const k=Math.min(u*300,299.999),i=Math.floor(k),turn=T.MathUtils.lerp(columns[i],columns[i+1],k-i)
  const h=(base+lift*u**4+scale*v)*Math.max(.2,Math.cos(turn))**(turn<0?.75:.95)
  const a=T.MathUtils.degToRad(heading)+turn
  return new T.Vector3(Math.sin(a),h,-Math.cos(a)).normalize()
}
// The evening sun, at her lips and half behind the hills.
export const sunset=wrap(.034,.305)

// Shared by the ground, the masonry and the rocks.
export const nightLight=`
uniform float night, lantern;
uniform vec4 lampAt[3];
uniform vec3 lampOut[3];
const vec3 ember=vec3(${sunset.toArray().map(v=>v.toFixed(4)).join()});
vec3 lamps(vec3 p,vec3 n){
  vec3 light=vec3(0.);
  // The lantern in the visitor's hand.
  vec3 l=cameraPosition+vec3(0.,-.55,0.)-p;
  float d=dot(l,l);
  if(d<230.){
    float facing=dot(n,l*inversesqrt(d));
    light+=lantern*vec3(1.,.60,.27)*1.55*(.26+.74*max(facing,0.))/(1.+.17*d)*smoothstep(230.,60.,d);
  }
  for(int i=0;i<3;i++){
    l=lampAt[i].xyz-p;
    d=dot(l,l);
    if(d>900.)continue;
    vec3 u=l*inversesqrt(d);
    float out1=smoothstep(-.05,.62,dot(-u,lampOut[i]));
    light+=vec3(1.,.57,.22)*lampAt[i].w*out1*(.36+.64*max(dot(n,u),0.))/(5.5+.15*d)*smoothstep(900.,200.,d);
  }
  return light;
}
#define NIGHT_KEY vec3(.205,.186,.158)
// Starlight from above, and gold from the side where she leans.
vec3 nightFill(vec3 n){
  return mix(vec3(.022,.027,.045),vec3(.072,.090,.142),n.y*.5+.5)
    +vec3(.085,.058,.026)*max(dot(n,vec3(${compass(292,20).toArray().map(v=>v.toFixed(3)).join()})),0.);
}
vec3 nightHaze(vec3 d){
  float low=exp(-max(d.y,0.)*5.5);
  float west=max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(ember.x,0.,ember.z))),0.);
  vec3 c=mix(vec3(.014,.029,.078),vec3(.046,.070,.142),low);
  c+=vec3(.40,.115,.025)*pow(west,9.)*exp(-max(d.y,0.)*8.5);
  c+=vec3(.62,.23,.055)*pow(max(dot(d,ember),0.),60.);
  return c;
}
`

const skyVertex=`varying vec3 d;
void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`

export function nightDome(milkyWay,uniforms){
  milkyWay.wrapS=T.RepeatWrapping
  return new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{...uniforms,milkyWay:{value:milkyWay}},
    vertexShader:skyVertex,
    fragmentShader:`uniform sampler2D milkyWay;
      varying vec3 d;
      ${nightLight}
      // Break the bands that a smooth dark gradient leaves in eight bits.
      float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5;}
      void main(){
        vec3 v=normalize(d);
        vec3 c=nightHaze(v);
        float bearing=atan(v.x,-v.z)/6.283185;
        float altitude=asin(clamp(v.y,-1.,1.))/1.5707963;
        vec3 band=textureLod(milkyWay,vec2(bearing,clamp(altitude,.002,.998)),0.).rgb;
        c+=band*band*vec3(.22,.23,.29)*smoothstep(.02,.24,altitude);
        // The sun is already red and dim enough to look at.
        float r=acos(clamp(dot(v,ember),-1.,1.))/.052;
        vec3 disc=mix(vec3(.98,.47,.13),vec3(.86,.20,.05),r*r);
        c=mix(c,disc,smoothstep(1.015,.985,r));
        gl_FragColor=vec4(c+grain(gl_FragCoord.xy)/255.,1.);
      }`})
}

export function starField(data){
  const packed=new Int16Array(data),n=packed.length/4
  const at=new Float32Array(n*3),look=new Float32Array(n*3)
  for(let i=0;i<n;i++){
    for(let k=0;k<3;k++)at[i*3+k]=packed[i*4+k]/32767*1500
    const bits=packed[i*4+3]&65535
    look[i*3]=(bits&255)/255*8-1.6
    look[i*3+1]=(bits>>8)/255*2.4-.4
    look[i*3+2]=(i*.61803)%1
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(at,3))
  geometry.setAttribute('look',new T.BufferAttribute(look,3))
  const {time,density,twinkle}=sky,uniforms={time,density,twinkle,...cover}
  const stars=new T.Points(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
    vertexShader:`attribute vec3 look;
      uniform float time, density, twinkle;
      varying vec4 tone;
      void main(){
        vec3 v=normalize(position);
        // Brightness by magnitude, dimmed by the air near the horizon.
        float flux=pow(2.512,-(look.x-2.2))*exp(-.24/max(v.y,.035));
        float size=clamp(1.5+1.15*pow(flux,.36),1.7,6.);
        float beat=sin(time*(1.9+3.1*look.z)+look.z*61.)*sin(time*(1.1+1.7*fract(look.z*7.))+look.z*23.);
        float strength=clamp(.40+.80*pow(flux,.40),0.,1.35)*(1.+twinkle*beat*(.16+.34*exp(-v.y*4.)));
        vec3 blue=vec3(.72,.83,1.),white=vec3(1.,.98,.95),red=vec3(1.,.74,.47);
        tone=vec4(look.y<.45?mix(blue,white,clamp((look.y+.2)/.65,0.,1.)):mix(white,red,clamp((look.y-.45)/1.15,0.,1.)),strength*smoothstep(.0,.05,v.y));
        gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
        gl_PointSize=size*density;
      }`,
    fragmentShader:`varying vec4 tone;
      ${coverTest}
      void main(){
        hideBehindScene();
        vec2 q=gl_PointCoord*2.-1.;
        float r=dot(q,q);
        gl_FragColor=vec4(tone.rgb,tone.a*(exp(-6.5*r)-.0015));
      }`}))
  stars.frustumCulled=false
  stars.renderOrder=1
  stars.name='stars'
  return stars
}

// First a galaxy lies over the hills. Then she comes out of it, from her lips
// along her body to her feet, and keeps a little of its light about her.
const pause=1.7,passage=4.2
export function reveal(dt){
  if(sky.shown.value>=1)return false
  sky.since+=dt
  const t=T.MathUtils.clamp((sky.since-pause)/passage,0,1)
  sky.shown.value=t
  sky.arrive.value=T.MathUtils.smoothstep(sky.since,0,1.1)
  return true
}

export function goddess(art,galaxy){
  const wide=96,tall=14
  const at=[],uv=[],index=[]
  for(let j=0;j<=tall;j++)for(let i=0;i<=wide;i++){
    at.push(...wrap(i/wide,j/tall).multiplyScalar(1480).toArray());uv.push(i/wide,j/tall)
    if(i<wide&&j<tall){const k=j*(wide+1)+i;index.push(k,k+1,k+wide+1,k+1,k+wide+2,k+wide+1)}
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(at,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(index)
  const {time,twinkle,shown,arrive}=sky
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    // Light is added to the sky, paint covers it.
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{art:{value:art},galaxy:{value:galaxy},time,twinkle,shown,arrive,...cover},
    vertexShader:`varying vec2 q;varying vec3 d;
      void main(){q=uv;d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`#define SUNSET ${sunset.toArray().map(v=>v.toFixed(4)).join()}
      uniform sampler2D art, galaxy;
      uniform float time, twinkle, shown, arrive;
      varying vec2 q;varying vec3 d;
      ${coverTest}
      float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      void main(){
        hideBehindScene();
        vec4 c=texture2D(art,q);
        vec3 v=normalize(d);
        vec2 rim=smoothstep(vec2(0.),vec2(.03,.07),q)*smoothstep(vec2(0.),vec2(.03,.07),1.-q);
        float edge=rim.x*rim.y;
        vec3 stars=texture2D(galaxy,q).rgb;
        float cloud=dot(textureLod(galaxy,q,4.).rgb,vec3(.34));
        // How far along her body, and how far the change has come.
        float along=length((q-vec2(.055,.40))*vec2(3.,1.))/2.98;
        float ragged=along+.09*(.5-cloud)+.035*(hash(floor(q*vec2(900.,300.)))-.5);
        float front=shown*1.24-.06;
        float here=shown>=1.?1.:1.-smoothstep(front-.11,front,ragged);
        // The air near the hills takes some of her strength.
        float warmth=exp(-9.*(1.-dot(v,vec3(SUNSET))));
        vec3 paint=c.rgb*mix(vec3(.86,.87,.95),vec3(1.1,.95,.80),warmth);
        paint=mix(vec3(.05,.068,.125),paint,.60+.40*smoothstep(.03,.30,v.y));
        float a=c.a*here;
        // Gilding glows in the dark: a little light in the air around her.
        float aura=.55*textureLod(art,q,6.).a+.45*textureLod(art,q,7.5).a;
        vec3 light=vec3(.95,.62,.24)*aura*aura*.20*edge*here*(1.-c.a);
        // The galaxy, breathing a little, stays behind her as a faint cloud.
        float level=arrive*mix(1.,.20,here)*(.94+.06*twinkle*sin(time*.7+q.x*9.));
        light+=stars*level*smoothstep(-.01,.10,v.y);
        // Gold dust where the paint is forming.
        float seam=exp(-pow((ragged-front+.05)/.045,2.))*step(shown,.999)*step(.001,shown);
        vec2 cell=floor(q*vec2(1500.,500.));
        float speck=step(.93,hash(cell))*(.5+.5*sin(time*9.+60.*hash(cell+7.)));
        light+=vec3(1.,.74,.34)*seam*textureLod(art,q,3.).a*(.16+1.5*speck);
        gl_FragColor=vec4(paint*a+light*(1.-.75*a),a);
      }`}))
  mesh.frustumCulled=false
  mesh.renderOrder=2
  mesh.name='goddess'
  return mesh
}

// Lamplight in the dusty air before the open gate, gone at its threshold.
export function gateGlow({origin,yaw}){
  const mesh=new T.Mesh(new T.PlaneGeometry(9,7.6),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p;varying float far;
      void main(){p=(uv-.5)*vec2(9.,7.6);vec4 w=modelMatrix*vec4(position,1.);
        far=distance(cameraPosition,(modelMatrix*vec4(0.,0.,0.,1.)).xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec2 p;varying float far;
      void main(){
        float d=length(max(abs(p)-vec2(1.05,1.45),0.));
        float inside=1.-smoothstep(0.,.5,d);
        float fade=smoothstep(2.,8.,far)*(1.-.5*smoothstep(30.,90.,far));
        gl_FragColor=vec4(vec3(1.,.56,.20)*fade*(.17*inside+.30*exp(-d*1.5)*(1.-smoothstep(1.9,3.1,d))),1.);
      }`}))
  mesh.position.fromArray(origin)
  mesh.position.x+=Math.sin(yaw)*.25
  mesh.position.z+=Math.cos(yaw)*.25
  mesh.rotation.y=yaw
  mesh.name='gate glow'
  mesh.raycast=()=>{}
  return mesh
}
