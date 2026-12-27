import * as T from 'three'

// A magnified texel can cover several pixels. Recover local contrast at
// that scale, limiting the correction to avoid halos at ink boundaries.
// Add the response of fine, matte plaster fixed to the wall in metres.
// The grain affects shading only. It's deliberately absent in source mode.
const closeUp=`
uniform bool closeDetail;
uniform sampler2D plaster;
vec4 pigmentSample(sampler2D plate,vec2 coords,vec3 world){
  vec4 raw=texture2D(plate,coords);
  if(!closeDetail)return raw;
  vec2 size=vec2(textureSize(plate,0));
  vec2 footprint=fwidth(coords*size);
  float weight=1.-smoothstep(.65,1.85,max(footprint.x,footprint.y));
  if(weight<=0.)return raw;
  vec2 d=1./size;
  vec3 a=textureLod(plate,coords+vec2(d.x,0.),0.).rgb;
  vec3 b=textureLod(plate,coords-vec2(d.x,0.),0.).rgb;
  vec3 c=textureLod(plate,coords+vec2(0.,d.y),0.).rgb;
  vec3 e=textureLod(plate,coords-vec2(0.,d.y),0.).rgb;
  vec3 col=raw.rgb;
  vec3 range=max(max(a,b),max(c,e))-min(min(a,b),min(c,e));
  vec3 local=col-.25*(a+b+c+e);
  vec3 bound=min(.12*range,.14*col);
  col+=clamp(.48*local,-bound,bound);
  vec2 surfaceUV=world.xy+vec2(.79,-.71)*world.z;
  vec2 coarse=textureLod(plaster,surfaceUV*1.18,0.).rg-.5;
  vec2 fine=textureLod(plaster,surfaceUV.yx*2.77,0.).rg-.5;
  col*=1.+dot(coarse+fine,vec2(.09,.14));
  return vec4(mix(raw.rgb,col,weight),raw.a);
}
`

export function finish(mat,plaster,active){
  const before=mat.onBeforeCompile
  const key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'-detail'
  mat.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer)
    shader.uniforms.plaster=plaster
    shader.uniforms.closeDetail=active
    shader.fragmentShader=closeUp+shader.fragmentShader
      .replace('#include <map_fragment>',T.ShaderChunk.map_fragment)
      .replace(/texture2D\(\s*(surface|pigment|map)\s*,\s*(tex|st|vMapUv)\s*\)/,
        'pigmentSample($1, $2, inscriptionPosition)')
  }
}
