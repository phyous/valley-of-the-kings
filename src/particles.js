import * as T from 'three'

// A small cloud in world space wraps around the moving camera. Both near
// and far particles fade, so moving through the dust never hides a caption.
export function dust(scene,outside) {
  const cloud=new T.BufferGeometry()
  const position=new Float32Array(3*(outside?590:560))
  for(let i=0;i<position.length;i++)position[i]=Math.random()-.5
  cloud.setAttribute('position',new T.BufferAttribute(position,3))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{clock:{value:0},radius:{value:outside?16:4.3},density:{value:1}},
    vertexShader:`
    uniform float clock, radius, density;
    varying float strength;
    void main(){
      float t=clock*(.2+abs(position.x)*.4);
      vec3 flow=vec3(-t*.013+.024*sin(t+position.z*64.),.027*cos(t*.4+position.x*36.),.016*sin(t+position.y*45.));
      vec3 offset=fract(position+flow-cameraPosition/(radius*2.))-.5;
      vec3 p=offset*radius*2.;
      float d=length(offset);
      strength=(1.-smoothstep(.25,.48,d))*smoothstep(.045,.13,d)*(.36+.3*sin(1.6*t+position.z*80.));
      gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
      gl_PointSize=density*(1.8+3.*abs(position.y)+.28/(.03+d));
    }`,
    fragmentShader:`varying float strength;
    void main(){
      float alpha=1.-smoothstep(.04,.5,distance(gl_PointCoord,vec2(.5)));
      gl_FragColor=vec4(1.,.78,.45,strength*alpha);
    }`})
  const points=new T.Points(cloud,material)
  points.frustumCulled=false;points.renderOrder=1000
  scene.add(points)
  return (seconds,dpr)=>{
    material.uniforms.clock.value=seconds
    material.uniforms.density.value=dpr
  }
}
