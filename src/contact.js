import * as T from 'three'

// Reuse a view-space contact pass while the observer is still. This keeps
// dust and changes of the torch independent of the cost of tracing horizons.
// Full projection inverse handles the asymmetric crop beside an open story.
const vertexShader=`
  void main(){gl_Position=vec4(position.xy,0.,1.);}`
const fragmentShader=`
  uniform highp sampler2D depths;
  uniform mat4 unproject;
  uniform vec2 size;
  uniform float extent;
  vec3 point(vec2 pixel){
    vec2 uv=pixel/size;
    vec4 p=unproject*vec4(2.*uv-1.,texture2D(depths,uv).r*2.-1.,1.);
    return p.xyz/p.w;
  }
  // Use the neighbour closest in depth at discontinuities, e.g. rail posts.
  vec3 tangentAt(vec2 pixel,vec2 d,vec3 p){
    vec3 a=p-point(pixel-d),b=point(pixel+d)-p;
    return abs(a.z)<abs(b.z)?a:b;
  }
  void main(){
    vec2 q=gl_FragCoord.xy;
    vec3 p=point(q);
    vec3 x=tangentAt(q,vec2(1.,0.),p),y=tangentAt(q,vec2(0.,1.),p);
    vec3 n=normalize(cross(x,y));
    float radius=clamp(-p.z*.11,.105,extent);
    float reach=clamp(radius/max(.0001,min(length(x),length(y))),4.,64.);
    float obscured=0.;
    vec2 axis=vec2(.92388,.38268);
    for(int i=0;i<8;i++){
      float horizon=0.;
      for(int j=0;j<4;j++){
        float t=(float(j)+.42)*.271;
        vec2 at=q+round(axis*(1.25+t*t*reach));
        vec3 d=point(at)-p;
        float distanceTo=length(d);
        float slope=dot(n,d)/max(distanceTo,.0001);
        float weight=1.-smoothstep(.08*radius,radius,distanceTo);
        if(all(greaterThan(at,vec2(0.)))&&all(lessThan(at,size)))
          horizon=max(horizon,(slope-.065)*weight);
      }
      obscured+=horizon;
      axis=mat2(.707107,.707107,-.707107,.707107)*axis;
    }
    float occlusion=clamp(obscured*.157,0.,.56);
    gl_FragColor=vec4(occlusion,0.,0.,1.);
  }`

export function contactLight(renderer,scene,uniforms,compact,outdoors){
  const depths=new T.WebGLRenderTarget(1,1,{format:T.RedFormat,depthTexture:new T.DepthTexture(1,1)})
  const shade=new T.WebGLRenderTarget(1,1,{format:T.RedFormat,depthBuffer:false})
  const plain=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
  const section=new T.ShaderMaterial({
    side:T.DoubleSide,colorWrite:false,uniforms:{cutaway:{value:0}},
    vertexShader:`varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 p;uniform float cutaway;
      void main(){
        if(p.x<1.4&&p.z<1.&&p.y>cutaway)discard;
        gl_FragColor=vec4(1.);
      }`
  })
  const pass=new T.ShaderMaterial({vertexShader,fragmentShader,depthTest:false,depthWrite:false,uniforms:{
    depths:{value:depths.depthTexture},size:{value:new T.Vector2()},unproject:{value:new T.Matrix4()},extent:{value:outdoors?1.16:.39}
  }})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),pass)
  quad.frustumCulled=false
  const ortho=new T.Camera()
  const screen=new T.Vector2()
  const {contactMap,contact}=uniforms
  let valid=false
  function render(camera){
    renderer.getDrawingBufferSize(screen)
    const factor=Math.min(.73,Math.sqrt((compact?415000:990000)/(screen.x*screen.y)))
    const w=Math.round(screen.x*factor),h=Math.round(screen.y*factor)
    depths.setSize(w,h)
    shade.setSize(w,h)
    pass.uniforms.size.value.set(w,h)
    pass.uniforms.unproject.value.copy(camera.projectionMatrixInverse)
    const drawn=[],hidden=[]
    const previous=renderer.getRenderTarget()
    try{
      scene.traverseVisible(mesh=>{
        if(!mesh.material)return
        const old=mesh.material
        if(!mesh.isMesh||old.transparent||!old.depthWrite){
          mesh.visible=false
          hidden.push(mesh)
          return
        }
        drawn.push([mesh,old])
        if(old.uniforms?.cutaway){
          section.uniforms.cutaway.value=old.uniforms.cutaway.value
          mesh.material=section
        }else mesh.material=plain
      })
      renderer.setRenderTarget(depths)
      renderer.render(scene,camera)
      pass.uniforms.depths.value=depths.depthTexture
      renderer.setRenderTarget(shade)
      renderer.render(quad,ortho)
    }finally{
      renderer.setRenderTarget(previous)
      for(const [mesh,old] of drawn)mesh.material=old
      for(const mesh of hidden)mesh.visible=true
    }
    contactMap.value=shade.texture
    valid=true
  }
  return {
    invalidate(){valid=false;contact.value.z=0},
    update(camera,stillTime){
      if(stillTime<.11){valid=false;contact.value.z=0;return}
      if(!valid)render(camera)
      renderer.getDrawingBufferSize(screen)
      contact.value.set(1/screen.x,1/screen.y,T.MathUtils.smoothstep(stillTime,.11,.36))
    },
    dispose(){
      for(const resource of [plain,section,depths,shade,quad.geometry,pass])resource.dispose()
    }
  }
}
