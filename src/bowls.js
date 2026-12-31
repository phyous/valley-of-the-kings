import * as T from 'three'
import {lamps} from './oil.js'
import {cover,coverTest} from './still.js'

// One lathed section from the foot of the earthenware bowl, over the lip,
// across the oil surface and up the wick. Positions also drive the ray bake.
export function bowls(room,id){
  const group=new T.Group()
  group.visible=false
  group.userData.period=true
  const sources=lamps(room,id)
  const profile=[[0,-.02],[.046,-.02],[.052,.004],[.086,.041],[.101,.062],
    [.099,.067],[.092,.068],[.088,.062],[.083,.054],[.006,.054],[.004,.083],[0,.084]]
  const shape=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),28)
  const clay=new T.ShaderMaterial({
    vertexShader:`varying vec3 n,p;
      void main(){
        p=position;n=normal;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 n,p;
      void main(){
        float radius=length(p.xz);
        float oil=step(.94,n.y)*step(radius,.082)*step(p.y,.055);
        float glow=smoothstep(.025,.07,p.y);
        vec3 light=vec3(.155,.053,.021)*(.78+.47*n.z)+
          vec3(.93,.35,.064)*glow*(.45+.53*n.y);
        if(radius<.006)light*=.08;
        light=mix(light,vec3(.21,.061,.006)+vec3(1.,.51,.13)*exp(-43.*radius),oil);
        gl_FragColor=vec4(light,1.);
        #include <colorspace_fragment>
      }`
  })
  const dishes=new T.InstancedMesh(shape,clay,sources.length)
  const matrix=new T.Matrix4()
  sources.forEach(([x,y,z],i)=>dishes.setMatrixAt(i,matrix.makeTranslation(x,y-.114,z)))
  dishes.userData.period=true
  const phase={value:0}
  const quad=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  quad.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(sources.flat()),4))
  quad.instanceCount=sources.length
  const flame=new T.Mesh(quad,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{phase,...cover},
    vertexShader:`attribute vec4 source;
      varying vec2 q;
      varying float offset;
      void main(){
        vec4 v=viewMatrix*vec4(source.xyz,1.);
        q=position.xy*.65;
        offset=source.x+source.z;
        v.xy+=q;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`uniform float phase;
      varying vec2 q;
      varying float offset;
      ${coverTest}
      void main(){
        hideBehindScene();
        float pulse=.62*sin(offset+phase*6.8)+.38*sin(phase*11.3-3.*offset);
        float height=q.y+.032;
        float reach=max(0.,height);
        float w=.014-.13*min(reach,.072);
        vec2 uv=vec2((q.x-.11*pulse*reach)/w,(height-.029)/(.036+.004*pulse));
        float edge=max(.05,fwidth(uv.x)*.54);
        float core=1.-smoothstep(1.-edge,1.+edge,length(uv));
        float sheen=exp(-length(q)*17.)*(.54+.045*pulse);
        vec3 glow=vec3(1.,.45,.09)*sheen+vec3(1.,.95,.65)*core;
        gl_FragColor=vec4(glow,1.);
      }`
  }))
  flame.frustumCulled=false
  group.add(dishes,flame)
  room.scene.add(group)
  return {flame,get lit(){return group.visible},era(on){group.visible=on},update(t){phase.value=t}}
}
