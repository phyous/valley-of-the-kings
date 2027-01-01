import * as T from 'three'
import {transport,surfaceResponse,carriedLight} from './indirect.js'
import {night} from './night.js'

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
      const label=material.defines?.FRAGMENT?'rock':object.userData.plate?.split('/')[1]
      const kind=object.userData.modern&&!['cedar','planks'].includes(label)?3:
        ['wood','cedar','planks','stair'].includes(label)?2:['rock','sand','floor','limestone'].includes(label)?1:0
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
        #define DAYLIGHT vec3(1.01,1.16,1.46)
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
        #ifdef PHOTOLIT
          // The camera recorded the lamps, their falloff and every contact
          // shadow. Today shows that light. Only the grade is ours.
          // The eye opens up in a dim passage: lift the middle, hold the whites.
          if(ancient<.5){
            clay*=1.+.06*smoothstep(34.1,34.9,-inscriptionPosition.z);
            float Y=dot(clay,vec3(.2126,.7152,.0722));
            clay=max(mix(vec3(Y),clay,1.02),vec3(0.));
            clay*=1.30/(1.+.30*max(Y,max(clay.r,max(clay.g,clay.b))));
            // A touch of contrast around the tone of lit plaster.
            clay*=mix(.86,1.06,smoothstep(.0,.42,Y));
            // The plates carry the yellow of the lamps they were taken under.
            // Daylight takes most of it out, so chalk looks like chalk.
            roomLight=clay*(studyMode==1?DAYLIGHT:vec3(1.,.965,.905));
          }
        #endif
        { ${surfaceResponse} }
        vec3 rightHand=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        vec3 lampOffset=eyeVector+.33*rightHand-vec3(0.,.44,0.);
        float lampShadow=1.;
        if(ancient>.5||studyMode==2)
          lampShadow=visibility(inscriptionPosition,lampOffset);
        if(ancient>.5){
          // A pool of oil-lamp light travels with the visitor. Leave some
          // ambient light so the long views and footsteps remain legible.
          vec3 delta=lampOffset;
          vec3 n=normalize(cross(dFdx(inscriptionPosition),dFdy(inscriptionPosition)));
          float nDotL=abs(dot(n,normalize(delta)));
          float lamp=(.045+.57*nDotL*lampShadow)/(1.+.63*dot(delta,delta));
          roomLight+=clay*vec3(1.06,.83,.55)*lamp;
          roomLight+=clay*vec3(.25,.33,.46)*daylight${night?'*.08':''};
        }
        if(inspection.w<.5){
          // A camera-relative beam has no depth discontinuity when the
          // centre ray passes a pier. Keep direct entrance daylight intact.
          vec3 V=eyeVector/max(.01,eyeDistance);
          vec3 plane=normalize(cross(dFdx(inscriptionPosition),dFdy(inscriptionPosition)));
          float incidence=abs(dot(V,plane));
          float inside=1.-smoothstep(42.,47.,cameraPosition.z);
          vec3 viewDir=mat3(viewMatrix)*V;
          float angle=max(0.,1.-viewDir.z);
          float nearWall=1./(1.+.055*eyeDistance*eyeDistance);
          if(studyMode==0){
            // Light held just below and to the right of the eye. Core and
            // return have different footprints and both fall away with depth.
            float side=abs(dot(plane,normalize(lampOffset)));
            float pool=exp(-7.6*angle)*nearWall;
            float wash=(.112*nearWall+.53*pool)*(.37+.63*side);
            #if defined(KV9) && defined(FRAGMENT)
              // Preserve shadows beneath the lid and between the blocks.
              wash*=.41;
            #endif
            float shade=inside*(1.-.74*pool);
            #ifdef PHOTOLIT
              if(ancient<.5){shade*=.34;wash*=.8;}
            #endif
            roomLight*=1.-shade*mix(vec3(.23,.205,.16),vec3(.385,.34,.255),ancient);
            roomLight+=inside*clay*vec3(1.12,.815,.51)*wash*(1.-.41*ancient)*max(vec3(0.),1.-roomLight);
          }else if(studyMode==1){
            #ifdef PHOTOLIT
              vec3 neutral=clay*(ancient<.5?DAYLIGHT:vec3(1.03));
            #else
              vec3 neutral=clay*vec3(1.06,1.08,1.11)*(.86+.26*incidence);
            #endif
            roomLight=mix(roomLight,neutral,.8*nearWall*inside);
          }else{
            #ifdef KV9
              // Through the lens the beam keeps its size on the screen, or the
              // whole picture would lie in its glare.
              vec2 lens=(gl_FragCoord.xy-.5*viewportSize)/viewportSize.y*1.274;
              angle=max(angle,1.-1./sqrt(1.+dot(lens,lens)));
            #endif
            float halo=exp(-4.2*angle),beam=exp(-16.*angle)*(.54+.46*incidence);
            #ifdef KV9
              // Evenly lit plates stay bright on their own. Let the passage go
              // dark around the beam and keep just enough to walk by.
              roomLight*=1.-inside*mix(.905-.15*halo,.86-.18*halo,ancient);
              roomLight+=inside*clay*vec3(1.41,1.03,.60)*nearWall*(.25*halo+mix(1.85,1.3,ancient)*beam*lampShadow);
            #else
              roomLight*=1.-inside*(.71-.24*halo);
              roomLight+=inside*clay*vec3(1.41,1.07,.67)*nearWall*(.48*halo+1.41*beam*lampShadow);
            #endif
          }
        }else{
          vec3 d=inscriptionPosition-inspection.xyz;
          float nearWall=1.-smoothstep(3.,7.,eyeDistance);
          float falloff=exp(-.84*dot(d,d));
          vec3 plane=normalize(cross(dFdx(inscriptionPosition),dFdy(inscriptionPosition)));
          float incidence=abs(dot(eyeVector/max(.01,eyeDistance),plane));
          float wash=(.36*nearWall+.59*falloff)*(.66+.34*incidence);
          if(studyMode==0){
            // Broad soft box centred on the subject. Keep the dark outlines
            // and the colour of the ground under the painted figures.
            #ifdef PHOTOLIT
              wash*=.42;
            #endif
            roomLight+=vec3(1.04,.89,.73)*clay*wash*max(vec3(0.),1.-roomLight);
          }else if(studyMode==1){
            #ifdef PHOTOLIT
              vec3 daylight=clay*(ancient<.5?1.02*DAYLIGHT:vec3(1.05));
            #else
              vec3 daylight=clay*vec3(1.06,1.08,1.11)*(.86+.26*incidence);
            #endif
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
          if(studyMode==2){
            vec2 aim=inspection.w>0.?lightTarget:vec2(.5);
            lightAxis=normalize((aim*viewportSize-gl_FragCoord.xy)+vec2(.001));
          }
          float strength=studyMode==1?0.:studyMode==2?1.42:inspection.w==0.?.60:.72;
          roomLight*=1.+clamp(dot(reliefSlope,lightAxis)*strength,-.24,.24);
        #endif
        // Contact shadows affect indirect light. The daylight study
        // setting should leave the evidence in the photograph alone.
        #ifdef PHOTOLIT
          if(ancient>.5)
        #endif
        if(contact.z>0. && !(inspection.w>0. && studyMode==1)){
          float shelter=texture2D(contactMap,gl_FragCoord.xy*contact.xy).r*contact.z;
          roomLight*=1.-shelter*vec3(.70,.78,.88);
        }
        // Cool scattered light recedes into the long passage. Exposure
        // settles gradually after descending from the sunlit threshold.
        if(inspection.w<.5){
          float deep=1.-exp(-max(eyeDistance-3.2,0.)*.019);
          vec3 air=mix(vec3(.143,.106,.083),vec3(.095,.081,.084),ancient);
          #ifdef PHOTOLIT
            deep*=mix(.32,1.,ancient);
          #endif
          roomLight=mix(roomLight,air,deep*.41);
          #ifndef PHOTOLIT
            roomLight*=1.-.28*smoothstep(39.,46.,cameraPosition.z);
          #endif
        }
        // Smooth highlight roll-off instead of per-channel clipping.
        vec3 above=max(vec3(0.),roomLight-.66);
        vec3 mapped=min(vec3(.66),roomLight)+above/(1.+above*2.95);
        // Preserve ochre and red under the beam by compressing part of
        // the peak equally across channels. Keep daylight neutral.
        float peak=max(roomLight.r,max(roomLight.g,roomLight.b));
        float over=max(peak-.66,0.);
        float shoulder=(min(.66,peak)+over/(1.+over*2.95))/max(.0001,peak);
        gl_FragColor.rgb=mix(mapped,roomLight*shoulder,studyMode==1?0.:.35);
        #include <colorspace_fragment>`)
    }
  })
  return {
    contactMap,contact,update:live.update,dispose:live.dispose,
    era(on){ancient.value=Number(on);return live.era(on)},
    point(p){if(p)focus.value.set(...p.at,1);else focus.value.w=0},
    setMode(n){mode.value=n},
    aim(x,y){cursor.value.set(x,1-y)},
    resize(renderer,target){
      if(target)resolution.value.set(target.width,target.height)
      else renderer.getDrawingBufferSize(resolution.value)
    }
  }
}
