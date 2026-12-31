import * as T from 'three'
import {cover,coverTest} from './still.js'

// Metres, relative to the visitor lights. Dust only catches light in the
// wash above each strip. Nothing follows the eye or wraps across the lens.
function sources(room,id){
  const lights=[]
  if(id==='kv9'){
    for(const x of [-1.24,1.24]){
      for(const z of [44.6,41,36.6,32,28.7,24,20,16,11.8,8,4.4,1.6,-.7,-2.25,-4.96,-6.65,-9,-11.9,-15,-18.5,-22,-26,-29.5,-32]){
        lights.push([x,room.move(0,z)[1]-1.65,z])
      }
    }
  }else if(id==='kv17'){
    for(const [x,z] of [[-.9,1.28],[1.94,1.28],[-.9,-1.44],[1.94,-1.44]]){
      for(const s of [-.63,.63])lights.push([x,.06,z+s],[x+s,.06,z])
    }
    lights.push([-3.6,0,2.31],[3.6,0,-.16],[.18,0,-3.89])
  }else if(id==='kv62'){
    for(const [x,z,y=0] of room.lights)lights.push([x,y+.08,z])
  }else{
    for(const [x,z] of [[-70,45],[-66,50],[-79,50],[-59,34],[-49,35],[-47,42],[-26,88],[-21,92],[-14,30]]){
      lights.push([x,room.ground(x,z),z])
    }
  }
  return lights
}

export function dust(room,id){
  const outside=id==='valley'
  const anchors=sources(room,id)
  let seed=431
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const time={value:0},opacity={value:0},density={value:1}
  const positions=[],seeds=[]
  for(const at of anchors){
    for(let i=0;i<(outside?54:18);i++){
      positions.push(...at)
      seeds.push(random(),random(),random(),random())
    }
  }
  const cloud=new T.BufferGeometry()
  cloud.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  cloud.setAttribute('seed',new T.Float32BufferAttribute(seeds,4))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time,opacity,density,...cover},defines:outside?{WIND:1}:{},
    vertexShader:`
    uniform float time, opacity, density;
    attribute vec4 seed;
    varying float strength;
    void main(){
      float a=6.283185*seed.y;
      float t=time*(.27+seed.w*.18);
      vec3 p=position;
      #ifdef WIND
        float progress=fract(seed.x+time*(.045+.035*seed.w));
        p+=vec3(7.*progress-3.5,.18+seed.z*1.25+.11*sin(a+t),4.*seed.y-2.+.31*cos(t));
        float light=.25*sin(3.14159*progress);
      #else
        float h=fract(seed.x+time*(.007+.009*seed.w));
        float r=sqrt(seed.z)*(.22+.42*h);
        p+=vec3(r*cos(a),h*2.56,r*sin(a))
          +vec3(.063*cos(t+a),.042*sin(t*.72+a),.085*sin(t*.52+a*2.));
        float beam=length(p.xz-position.xz)/(.27+.28*h);
        float light=exp(-beam*beam)*smoothstep(.0,.12,h)*(1.-smoothstep(.36,1.,h));
      #endif
      float d=distance(cameraPosition,p);
      #ifdef WIND
        float focus=smoothstep(.6,2.,d)*(1.-smoothstep(7.,18.,d));
      #else
        float focus=smoothstep(.54,1.45,d)*(1.-smoothstep(4.,10.,d));
      #endif
      strength=opacity*focus*light*(.21+.51*seed.w);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      gl_PointSize=density*clamp((3.35+5.1*seed.w)/max(d,1.),1.8,4.15);
    }`,
    fragmentShader:`varying float strength;
    ${coverTest}
    void main(){
      hideBehindScene();
      vec2 v=gl_PointCoord-.5;
      float alpha=exp(-21.*dot(v,v));
      gl_FragColor=vec4(1.,.81,.53,strength*alpha);
    }`})
  const motes=new T.Points(cloud,material)
  motes.frustumCulled=false
  room.scene.add(motes)

  // A faint column of scattered light rises from each uplight. Soft depth-
  // tested profiles, batched into one draw, with a wide penumbra at the top.
  let haze
  if(!outside){
    const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
    geo.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(anchors.flat()),3))
    geo.instanceCount=anchors.length
    haze=new T.Mesh(geo,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
      uniforms:{opacity,...cover},
      vertexShader:`attribute vec3 origin;
        varying vec2 q;
        varying float falloff;
        void main(){
          vec3 v=cameraPosition-origin;
          float d=length(v.xz);
          vec3 side=vec3(v.z,0.,-v.x)/max(d,.001);
          q=vec2(uv.x*2.-1.,uv.y);
          vec3 world=origin+side*q.x*(.38+.73*q.y)+vec3(0.,q.y*2.35,0.);
          falloff=smoothstep(.5,1.9,d)*(1.-smoothstep(5.,11.,d));
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`uniform float opacity;
        varying vec2 q;
        varying float falloff;
        ${coverTest}
        void main(){
          hideBehindScene();
          float core=exp(-5.8*q.x*q.x-4.5*q.y)*smoothstep(0.,.045,q.y);
          gl_FragColor=vec4(1.,.63,.31,.105*opacity*falloff*core);
        }`
    }))
    haze.frustumCulled=false
    room.scene.add(haze)
  }
  motes.visible=false
  if(haze)haze.visible=false
  const drift=(seconds,dpr,zoom,enabled)=>{
    time.value=seconds
    density.value=dpr
    opacity.value=enabled?1-T.MathUtils.smoothstep(zoom,1,1.8):0
    motes.visible=opacity.value>0
    if(haze)haze.visible=motes.visible
  }
  drift.layers=haze?[motes,haze]:[motes]
  return drift
}
