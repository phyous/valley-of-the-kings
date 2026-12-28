import * as T from 'three'
import {bakeKey} from './bake-key.js'

// Use the same triangle positions as the headless bake. Geometry edits
// fall back to the analytic lights until the affected mesh is rebaked.
export function transport(scene,id){
  const controller=new AbortController()
  const registry=new Map()
  const lampMix={value:0}
  let age=Infinity
  const visible=[]
  scene.traverseVisible(mesh=>visible.push(mesh))
  for(const mesh of visible){
    if(!mesh.isMesh||mesh.material.transparent||mesh.userData.period)continue
    const g=mesh.geometry
    const buffer=new T.InterleavedBuffer(new Uint8Array(g.attributes.position.count*8),8)
    g.setAttribute('indirectField',new T.InterleavedBufferAttribute(buffer,4,0,true))
    g.setAttribute('directionField',new T.InterleavedBufferAttribute(buffer,4,4,true))
    registry.set(bakeKey(g),buffer)
  }
  async function load(){
    const res=await fetch(import.meta.env.BASE_URL+'light/'+id+'.bin',{signal:controller.signal})
    if(!res.ok)throw Error(res.status)
    const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    if(controller.signal.aborted)return
    const words=new Uint32Array(data)
    let cursor=1,applied=0
    for(let i=0;i<words[0];i++){
      const key=words[cursor++],vertices=words[cursor++]
      const buffer=registry.get(key)
      if(buffer&&buffer.count===vertices){
        buffer.array.set(new Uint8Array(data,cursor*4,8*vertices))
        buffer.needsUpdate=true
        applied++
      }
      cursor+=vertices*2
    }
    if(applied!==registry.size)console.warn('Rebake lights for '+id+': '+applied+'/'+registry.size)
    age=performance.now()
    scene.userData.refresh=true
    document.querySelector('#world').dataset.lit=applied+'/'+registry.size
  }
  load().catch(error=>{if(!controller.signal.aborted)console.warn('Using analytic lights',error)})
  return {
    lampMix,
    update(now){
      if(now<age||lampMix.value===1)return
      lampMix.value=T.MathUtils.smoothstep(now-age,0,330)
      scene.userData.refresh=true
    },
    dispose(){controller.abort();delete document.querySelector('#world').dataset.lit}
  }
}

// The precomputed light fields are in linear space. Their dominant
// direction drives the changing half-vector as the viewer walks.
export const surfaceResponse=`
  #ifdef PAINTED_SURFACE
    vec3 N=normalize(cross(dFdx(inscriptionPosition),dFdy(inscriptionPosition)));
    vec3 V=eyeVector/max(.001,eyeDistance);
    float fixedLight=lampMix*step(.01,dot(bounced.rgb,bounced.rgb)+incident.w);
    float study=step(.5,inspection.w);
    vec3 indirect=bounced.rgb*bounced.rgb;
    float power=4.*incident.a*incident.a;
    vec3 L=normalize(incident.rgb*2.-1.+vec3(.00001));
    vec3 H=normalize(L+V);
    float AO=1.-.55*bounced.w;
    float kindStone=step(.5,surfaceClass)*(1.-step(1.5,surfaceClass));
    float wood=step(1.5,surfaceClass)*(1.-step(2.5,surfaceClass));
    float fig=1.-step(.5,surfaceClass);
    // Surface finish is independent of a painted sign. No height from
    // pigment. Suppress the general masonry finish in study mode.
    vec3 p=inscriptionPosition;
    vec3 w=abs(N);
    vec2 uv=w.y>.7?p.xz:w.x>.7?p.zy:p.xy;
    vec3 tangent=w.y>.7||w.x<.7?vec3(1,0,0):vec3(0,0,1);
    vec3 bitangent=w.y>.7?vec3(0,0,1):vec3(0,1,0);
    vec3 field=vec3(.5);
    if(!hasParallax&&hasFinish){
      field=texture2D(parallax,uv*vec2(.68,.83)).rgb;
      vec3 fine=texture2D(parallax,mat2(1.86,1.22,-1.22,1.86)*uv).rgb;
      field=mix(field,fine,.34);
    }
    float fade=(1.-study)*(1.-smoothstep(3.4,8.,eyeDistance));
    vec3 slope=tangent*(field.r-.5)+bitangent*(field.g-.5);
    vec3 normalRaised=normalize(N+slope*fade*(.165*fig+1.2*kindStone));
    float rough=clamp(.78-.33*wood+.12*(field.b-.48),.37,.88);
    float NoV=clamp(dot(normalRaised,V),.03,1.);
    float NoL=max(dot(normalRaised,L),0.);
    float NoH=max(dot(normalRaised,H),0.);
    float f=.036+.28*pow(1.-max(0.,dot(V,H)),5.);
    float a2=rough*rough*rough*rough;
    float denom=1.+NoH*NoH*(a2-1.);
    float spec=f*a2/(max(.01,denom*denom)*4.*(.35+.65*NoV)*(.35+.65*NoL));
    float rake=dot(normalRaised-N,L)*smoothstep(.02,.3,NoL);
    // Progressively remove broad capture lighting. Never alter the
    // comparison image in the Daylight inspection.
    vec3 pigment=clay*mix(vec3(1.),captureBalance,fig*.66);
    vec3 keyTint=mix(vec3(1.,.789,.562),vec3(.875,.969,1.095),daylight);
    vec3 fill=vec3(.065,.081,.12)*AO+indirect*vec3(.425,.586,.91);
    vec3 direct=keyTint*power*(.86+clamp(rake,-.47,.48));
    vec3 radiance=pigment*(fill+direct)*AO;
    radiance+=keyTint*min(spec*NoL*power,.22)*(.42+wood*.79);
    // Keep the original edge lights and the secondary cues on
    // furnishings, skylights and the changing sections of the corridor.
    float weight=mix(.29,.72,fig);
    weight=mix(weight,.36,kindStone);
    weight*=1.-.68*study;
    if(surfaceClass>2.5)weight=0.;
    if(ancient<.5){
      roomLight=mix(roomLight,radiance,weight*fixedLight);
      roomLight*=1.+clamp(rake,-.4,.4)*kindStone*.49;
    }else{
      roomLight*=1.+.67*clamp(dot(normalRaised-N,V),-.37,.37)*kindStone;
    }
  #endif
`

// Signed distance to the dominant blockers. Fold each symmetric pair of
// pillars onto a single box, stopping just short of the receiving surface.
export function carriedLight(id){
  const blocker=id==='kv9'?`
    vec3 q=vec3(abs(p.x)-2.10,p.y-1.84,abs(p.z+3.605)-1.385);
    return boxDistance(q,vec3(.532,1.83,.532));`:id==='kv17'?`
    vec3 q=vec3(abs(p.x-.52)-1.42,p.y-1.56,abs(p.z+.08)-1.36);
    return boxDistance(q,vec3(.488,1.554,.488));`:`
    return boxDistance(p-vec3(-.43,.775,-.09),vec3(1.267,.765,.65));`
  return `
    float boxDistance(vec3 q,vec3 halfSpan){
      vec3 d=abs(q)-halfSpan;
      return length(max(d,0.))+min(max(max(d.x,d.y),d.z),0.);
    }
    float obstacle(vec3 p){${blocker}}
    float visibility(vec3 from,vec3 delta){
      float reach=length(delta);
      if(reach<.18||obstacle(from)>reach)return 1.;
      vec3 ray=delta/max(reach,.0001);
      float t=.042,lit=1.;
      for(int i=0;i<10;i++){
        if(t>=reach-.032)break;
        float d=obstacle(from+t*ray);
        lit=min(lit,9.*max(0.,d)/t);
        if(lit<.025)break;
        t+=max(d,.024);
      }
      return .12+.88*smoothstep(0.,1.,lit);
    }
  `
}
