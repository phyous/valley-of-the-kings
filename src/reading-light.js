import * as T from 'three'
import {transport,surfaceResponse,carriedLight} from './indirect.js'

// All light calculations are in linear space, before display encoding.
// Preserve the photographic albedo independently of simulated room light.
export function readingLight(scene,id){
  const live=transport(scene,id)
  const contactMap={value:null},contact={value:new T.Vector3()}
  const ancient={value:0}
  const focus={value:new T.Vector4(0,0,0,0)}
  const mode={value:0}
  const cursor={value:new T.Vector2()}
  const resolution={value:new T.Vector2()}
  const seen=new Set()
  scene.traverse(object=>{
    const material=object.material
    if(!object.isMesh||!material||material.transparent||seen.has(material))return
    if(!object.userData.studyPeriod)for(let node=object;node;node=node.parent)if(node.userData.period)return
    material.needsUpdate=true
    seen.add(material)
    const previous=material.onBeforeCompile
    const cacheKey=material.customProgramCacheKey()
    material.customProgramCacheKey=()=>cacheKey+'-inspection'
    material.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer)
      const label=object.userData.plate?.split('/')[1]
      const kind=object.userData.modern&&!['cedar','planks'].includes(label)?3:
        ['wood','cedar','planks','stair'].includes(label)?2:['rock','floor','limestone','threshold'].includes(label)?1:0
      Object.assign(shader.uniforms,{lampMix:live.lampMix,surfaceClass:{value:kind},contactMap,contact,ancient:object.userData.studyPeriod?{value:0}:ancient,inspection:focus,studyMode:mode,lightTarget:cursor,viewportSize:resolution})
      shader.vertexShader=`
        attribute vec4 indirectField,directionField;
        varying vec4 bounced,incident;
        varying vec3 inscriptionPosition;
      `+shader.vertexShader.replace(
        /void main\s*\(\s*\)\s*\{/, `void main(){
          bounced=indirectField;incident=directionField;
          inscriptionPosition=(modelMatrix*vec4(position,1.)).xyz;`)
      shader.fragmentShader=`
        varying vec4 bounced,incident;
        ${carriedLight(id)}
        uniform float lampMix,surfaceClass;
        uniform sampler2D contactMap;
        uniform vec3 contact;
        uniform float ancient;
        uniform vec4 inspection;
        uniform int studyMode;
        uniform vec2 lightTarget,viewportSize;
        varying vec3 inscriptionPosition;
      `+shader.fragmentShader.replace('#include <colorspace_fragment>',`
        vec3 roomLight=max(vec3(0.),gl_FragColor.rgb);
        vec3 clay=roomLight;
        #ifdef PAINTED_SURFACE
          clay=photograph;
        #endif
        vec3 eyeVector=cameraPosition-inscriptionPosition;
        float eyeDistance=length(eyeVector);
        // Cooler skylight in recesses, warm grazing light on exposed surfaces.
        float value=dot(roomLight,vec3(.2126,.7152,.0722));
        vec3 bounce=vec3(.05,.075,.12)*clay*(1.-smoothstep(.03,.35,value));
        roomLight=roomLight*vec3(1.09,1.057,1.04)+bounce;
        float daylight=smoothstep(38.,46.,inscriptionPosition.z);
        { ${surfaceResponse} }
        vec3 rightHand=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        vec3 lampOffset=eyeVector+.33*rightHand-vec3(0.,.44,0.);
        float lampShadow=1.;
        if(ancient>.5||(inspection.w>.5&&studyMode==2))
          lampShadow=visibility(inscriptionPosition,lampOffset);
        if(ancient>.5){
          // A pool of oil-lamp light travels with the visitor. Leave some
          // ambient light so the long views and footsteps remain legible.
          vec3 delta=lampOffset;
          vec3 n=normalize(cross(dFdx(inscriptionPosition),dFdy(inscriptionPosition)));
          float nDotL=abs(dot(n,normalize(delta)));
          float lamp=(.08+.69*nDotL*lampShadow)/(1.+.51*dot(delta,delta));
          roomLight+=clay*vec3(1.06,.83,.55)*lamp;
          roomLight+=clay*vec3(.25,.33,.46)*daylight;
        }
        if(inspection.w>0.){
          vec3 d=inscriptionPosition-inspection.xyz;
          float nearWall=1.-smoothstep(3.,7.,eyeDistance);
          float falloff=exp(-.84*dot(d,d));
          vec3 plane=normalize(cross(dFdx(inscriptionPosition),dFdy(inscriptionPosition)));
          float incidence=abs(dot(eyeVector/max(.01,eyeDistance),plane));
          float wash=(.36*nearWall+.59*falloff)*(.66+.34*incidence);
          if(studyMode==0){
            // Broad soft box centred on the subject. Keep the dark outlines
            // and the colour of the ground under the painted figures.
            roomLight+=vec3(1.04,.89,.73)*clay*wash*max(vec3(0.),1.-roomLight);
          }else if(studyMode==1){
            vec3 daylight=clay*vec3(1.06,1.08,1.11)*(.86+.26*incidence);
            roomLight=mix(roomLight,daylight,.91*nearWall+.07);
          }else{
            // Soft elliptical cone, with a broad ring of reflected light.
            vec2 uv=(gl_FragCoord.xy-lightTarget*viewportSize)/min(viewportSize.x,viewportSize.y);
            float r=dot(uv,uv);
            float halo=exp(-4.6*r);
            float beam=exp(-17.*r)*(.54+.46*incidence);
            roomLight*=.19+.27*halo;
            roomLight+=vec3(1.41,1.07,.67)*clay*(.43*halo+1.27*beam*lampShadow);
          }
        }
        #ifdef PAINTED_SURFACE
          // A weak raking term from registered stereo pairs. Keep the
          // diffuse study light neutral and suppress low-confidence slopes.
          vec2 lightAxis=vec2(.72,-.58);
          if(inspection.w>0.&&studyMode==2){
            lightAxis=normalize((lightTarget*viewportSize-gl_FragCoord.xy)+vec2(.001));
          }
          float strength=inspection.w==0.?.48:studyMode==1?0.:studyMode==2?1.42:.72;
          roomLight*=1.+clamp(dot(reliefSlope,lightAxis)*strength,-.24,.24);
        #endif
        // Contact shadows affect indirect light. The daylight study
        // setting should leave the evidence in the photograph alone.
        if(contact.z>0. && !(inspection.w>0. && studyMode==1)){
          float shelter=texture2D(contactMap,gl_FragCoord.xy*contact.xy).r*contact.z;
          roomLight*=1.-shelter*vec3(.70,.78,.88);
        }
        // Cool scattered light recedes into the long passage. Exposure
        // settles gradually after descending from the sunlit threshold.
        if(inspection.w<.5){
          float deep=1.-exp(-max(eyeDistance-3.2,0.)*.019);
          vec3 air=mix(vec3(.143,.106,.083),vec3(.095,.081,.084),ancient);
          roomLight=mix(roomLight,air,deep*.41);
          roomLight*=1.-.28*smoothstep(39.,46.,cameraPosition.z);
        }
        // Smooth highlight roll-off instead of per-channel clipping.
        vec3 above=max(vec3(0.),roomLight-.73);
        gl_FragColor.rgb=min(vec3(.73),roomLight)+above/(1.+above*3.70);
        #include <colorspace_fragment>`)
    }
  })
  return {
    contactMap,contact,update:live.update,dispose:live.dispose,
    era(on){ancient.value=Number(on);live.era(on)},
    point(p){if(p)focus.value.set(...p.at,1);else focus.value.w=0},
    setMode(n){mode.value=n},
    aim(x,y){cursor.value.set(x,1-y)},
    resize(renderer){renderer.getDrawingBufferSize(resolution.value)}
  }
}
