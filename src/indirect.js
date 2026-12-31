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
  // Keep only one set of GPU attributes. Each era has its own occluders.
  // Cache decoded fields on the CPU and ignore late fetches after a toggle.
  const fields=new Map()
  let active
  async function load(id){
    const res=await fetch(import.meta.env.BASE_URL+'light/'+id+'.bin'+import.meta.env.VITE_DATASET,{signal:controller.signal})
    if(!res.ok)throw Error(res.status)
    const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    return data
  }
  async function era(on){
    if(active===on)return
    active=on
    const key=id+(on?'-ancient':'')
    const canvas=document.querySelector('#world')
    delete canvas.dataset.lit
    lampMix.value=0
    age=Infinity
    if(!fields.has(key))fields.set(key,load(key))
    let data
    try{
      data=await fields.get(key)
    }catch(error){
      fields.delete(key)
      if(!controller.signal.aborted)console.warn('Using analytic lights',error)
      return
    }
    if(controller.signal.aborted||on!==active)return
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
    if(applied!==words[0]||(!on&&applied!==registry.size))console.warn('Rebake lights for '+key)
    age=performance.now()
    scene.userData.refresh=true
    canvas.dataset.lit=applied+'/'+words[0]
  }
  return {
    lampMix,era,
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
    // An encoded unit direction (including the neutral .5 sentinel)
    // always has energy. Unbound buffers contain zero. Testing the light
    // intensity instead split dim triangles across a hard threshold.
    float fixedLight=lampMix*step(.01,dot(incident.rgb,incident.rgb));
    float study=step(.5,inspection.w);
    vec3 indirect=bounced.rgb*bounced.rgb;
    float power=4.*incident.a*incident.a;
    vec3 L=normalize(incident.rgb*2.-1.+vec3(.00001));
    vec3 H=normalize(L+V);
    float AO=1.-.55*bounced.w;
    float kindStone=step(.5,surfaceClass)*(1.-step(1.5,surfaceClass));
    float wood=step(1.5,surfaceClass)*(1.-step(2.5,surfaceClass));
    float fig=1.-step(.5,surfaceClass);
    #if defined(MASONRY) && !defined(BEDROCK)
      // The exposed foot of a painted surface and the adjacent limestone
      // share both a colour and a lighting response at their common edge.
      fig=coverage;
      kindStone=1.-coverage;
    #endif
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
    #if defined(KV9) && defined(FRAGMENT)
      // Let the side light catch the same mineral texture as the colour.
      // Derivatives of the continuous surface avoid a UV seam on a bevel.
      vec3 dx=dFdx(p),dy=dFdy(p);
      vec3 across=cross(dy,N),along=cross(N,dx);
      float height=(broad+.39*chips)*mix(.004,.012,cut)*amplitude;
      vec3 tilt=(across*dFdx(height)+along*dFdy(height))/max(dot(dx,across),1e-8);
      normalRaised=normalize(N-tilt*inversesqrt(1.+3.*dot(tilt,tilt)));
    #endif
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
    // Shoulder on the uplight itself, before it multiplies the pigment.
    // This preserves the difference between paint and pale limestone.
    float flux=power/(1.+.22*max(0.,power-.68));
    vec3 direct=keyTint*flux*(.86+clamp(rake,-.47,.48));
    vec3 radiance=pigment*(fill+direct)*AO;
    radiance+=keyTint*min(spec*NoL*power,.22)*(.42+wood*.79);
    // Keep the original edge lights and the secondary cues on
    // furnishings, skylights and the changing sections of the corridor.
    float weight=mix(.29,.72,fig);
    weight=mix(weight,.36,kindStone);
    weight*=1.-.68*study;
    if(surfaceClass>2.5)weight=0.;
    #if defined(KV9) && !defined(TRIM)
      // J opens into a high vault. Keep reflected fill in the foreground,
      // letting the raking lights pick out the recess and the cut floor.
      float chamber=smoothstep(34.4,36.9,-p.z)*(1.-.82*study);
      weight=mix(weight,.84,chamber);
      #ifdef FRAGMENT
        radiance+=pigment*vec3(.082,.079,.076)*AO*(.66+.34*N.y);
        // Let the inclined faces of granite fall away from the key.
        radiance*=.67+.41*max(0.,dot(N,normalize(vec3(.51,.78,.34))));
      #endif
      #ifdef COFFIN
        // Neutral light on the conserved stone, warm on the wall behind.
        float stone=smoothstep(-46.,-44.6,p.z);
        radiance*=mix(vec3(1.09,1.07,1.045),vec3(1.45,1.75,2.27),stone);
      #endif
      #ifdef REAR_BAYS
        // The fronts of the two piers face away from the illuminated cut.
        float piers=step(1.239,abs(p.x))*step(abs(p.x),2.391)*step(.96,N.z);
        radiance*=mix(vec3(1.),vec3(.58,.65,.77),piers);
      #endif
    #endif
    #ifdef PHOTOLIT
      // The lamps of today are already in the photograph.
      if(ancient<.5)weight=0.;
    #endif
    if(ancient<.5){
      roomLight=mix(roomLight,radiance,weight*fixedLight);
      roomLight*=1.+clamp(rake,-.4,.4)*kindStone*.49;
    }else{
      // Warm direct lamplight and a softer return from the plaster. Keep
      // occluded faces cool and let the brighter side light skim the stone.
      vec3 fire=mix(vec3(1.07,.657,.342),vec3(.91,.978,1.075),daylight);
      vec3 wash=vec3(.06,.081,.126)*AO+indirect*vec3(.31,.46,.84);
      float facing=.80+clamp(rake,-.44,.46);
      float roll=power/(1.+.5*power);
      vec3 arc=fire*roll*facing;
      vec3 light=pigment*(wash+arc)*AO;
      light+=fire*min(.18,spec*NoL*roll)*.66;
      roomLight=mix(roomLight*.69,light,fixedLight*mix(.75,.95,fig));
      roomLight*=1.+.51*clamp(rake,-.4,.4)*kindStone;
    }
  #endif
`

// Signed distance to the dominant blockers. Fold each symmetric pair of
// pillars onto a single box, stopping just short of the receiving surface.
export function carriedLight(id){
  const blocker=id==='kv9'?`
    vec3 q=vec3(abs(p.x)-2.10,p.y-1.84,abs(p.z+3.605)-1.385);
    return boxDistance(q,vec3(.532,1.83,.532));`:id==='kv17'?`
    vec3 q=vec3(abs(p.x-.595)-1.405,p.y-1.58,abs(p.z+.11)-1.31);
    return boxDistance(q,vec3(.488,1.574,.488));`:`
    return boxDistance(p-vec3(-.075,.775,0.),vec3(1.267,.765,.65));`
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
