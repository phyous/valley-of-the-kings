import * as T from 'three'

// A soft inspection light falls on the selected inscription, in world metres.
// Apply it in linear space, after the room shader but before display encoding.
export function readingLight(scene) {
  const lamp = { value: new T.Vector4(0, 0, 0, 0) }
  const seen = new Set()
  scene.traverse(object=>{
    const material=object.material
    if (!object.isMesh || !material || material.transparent || seen.has(material)) return
    seen.add(material)
    const previous=material.onBeforeCompile
    const cacheKey=material.customProgramCacheKey()
    material.customProgramCacheKey=()=>cacheKey+'-inspection'
    material.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer)
      shader.uniforms.inspection=lamp
      shader.vertexShader='varying vec3 inscriptionPosition;\n'+shader.vertexShader.replace(
        /void main\s*\(\s*\)\s*\{/, `void main(){
          inscriptionPosition=(modelMatrix*vec4(position,1.)).xyz;`)
      shader.fragmentShader='uniform vec4 inspection;\nvarying vec3 inscriptionPosition;\n'+shader.fragmentShader.replace(
        '#include <colorspace_fragment>',`
        if(inspection.w>0.){
          vec3 offset=inscriptionPosition-inspection.xyz;
          float falloff=exp(-1.32*dot(offset,offset));
          vec3 incidence=normalize(cameraPosition-inscriptionPosition);
          vec3 plane=normalize(cross(dFdx(inscriptionPosition),dFdy(inscriptionPosition)));
          float beam=inspection.w*falloff*(.42+.58*abs(dot(incidence,plane)));
          vec3 pigment=gl_FragColor.rgb;
          gl_FragColor.rgb+=beam*vec3(1.,.94,.81)*pigment*max(vec3(0.),1.-pigment);
        }
        #include <colorspace_fragment>`)
    }
  })
  return point=>{
    if(point)lamp.value.set(...point.at,.82)
    else lamp.value.w=0
  }
}
