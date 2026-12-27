import * as T from 'three'

// WebGL 2 guarantees 16 fragment units. Reserve six for room textures.
// Use constant sampler indices so the fragment shader runs on mobile Safari.
export const slots=10
const samples=Array.from({length:slots},(_,i)=>
  `if (number == tileIds[${i}]) return textureGrad(closeTiles[${i}], local, dx, dy);`).join('\n')

// UV addressing is identical for the feedback pass and the colour pass.
// Textures are flipped by Three.js, but tile numbers count from the top.
export const addressing=`
uniform vec4 plateSize;
uniform float wrapping;
vec2 pagePosition(vec2 uv){
  vec2 xy=clamp(uv,0.,1.);
  if(wrapping>1.5)xy=1.-abs(mod(uv,2.)-1.);
  else if(wrapping>.5)xy=fract(uv);
  return min(vec2(xy.x,1.-xy.y)*plateSize.xy,plateSize.xy-.001);
}
float pageIndex(vec2 page){
  return page.x+page.y*ceil(plateSize.x/plateSize.z);
}
`

const closeUp=addressing+`
uniform sampler2D closeTiles[${slots}];
uniform float tileIds[${slots}];
uniform bool detailed;
uniform float tileScale;
#define PAINTED_SURFACE
vec3 photograph;
vec4 readTile(sampler2D plate, vec2 coords){
  vec4 original=texture2D(plate,coords);
  if(!detailed)return original;
  vec2 pixel=pagePosition(coords)*tileScale;
  vec2 page=floor(pixel/plateSize.zw);
  float number=page.x+page.y*ceil(plateSize.x*tileScale/plateSize.z);
  // The 12-pixel gutter, including real neighbours, supports anisotropic
  // mip filtering. Differentiate the continuous UV before wrapping it.
  vec2 size=plateSize.zw+24.;
  vec2 local=(pixel-page*plateSize.zw+12.)/size;
  local.y=1.-local.y;
  vec2 dx=dFdx(coords)*plateSize.xy*tileScale/size;
  vec2 dy=dFdy(coords)*plateSize.xy*tileScale/size;
  ${samples}
  return original;
}
vec4 pigmentSample(sampler2D imageMap,vec2 pointUV){
  vec4 sampled=readTile(imageMap,pointUV);
  photograph=sampled.rgb;
  return sampled;
}
`

export function finish(mat,uniforms){
  const before=mat.onBeforeCompile
  const key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'-photographs'
  mat.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer)
    Object.assign(shader.uniforms,uniforms)
    shader.fragmentShader=closeUp+shader.fragmentShader
      .replace('#include <map_fragment>',T.ShaderChunk.map_fragment)
      .replace(/texture2D\(\s*(surface|pigment|map)\s*,\s*(tex|st|vMapUv)\s*\)/,
        'pigmentSample($1, $2)')
  }
}
