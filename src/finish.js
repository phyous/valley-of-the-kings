import * as T from 'three'

// WebGL 2 guarantees 16 fragment units. Reserve six for room textures.
// Use constant sampler indices so the fragment shader runs on mobile Safari.
export const slots=10
const samples=Array.from({length:slots},(_,i)=>
  `if (number == tileIds[${i}]) return reconstruct(closeTiles[${i}], local, dx, dy, size, border, feather[${i}], original);`).join('\n')

// Encode the whole neighbourhood once when residency changes. In left,
// bottom, right, top order, +1 fades an edge and -1 fades only the corner
// with the next edge. A missing edge already covers both its corners.
export function tileFeather(ids,mask,columns,rows,repeat){
  for(let slot=0;slot<ids.length;slot++){
    const n=ids[slot]
    if(n<0)continue
    function missing(dx,dy){
      let x=n%columns+dx,y=Math.floor(n/columns)+dy
      // A clamped or mirrored photo ends on itself. Only ordinary repeat
      // has another page beyond its perimeter.
      if(repeat){x=(x+columns)%columns;y=(y+rows)%rows}
      return x>=0&&x<columns&&y>=0&&y<rows&&!ids.includes(x+y*columns)
    }
    const left=missing(-1,0),bottom=missing(0,1),right=missing(1,0),top=missing(0,-1)
    const k=slot*4
    mask[k]=left?1:!bottom&&missing(-1,1)?-1:0
    mask[k+1]=bottom?1:!right&&missing(1,1)?-1:0
    mask[k+2]=right?1:!top&&missing(1,-1)?-1:0
    mask[k+3]=top?1:!left&&missing(-1,-1)?-1:0
  }
}

// UV addressing is identical for the feedback pass and the colour pass.
// Textures are flipped by Three.js, but tile numbers count from the top.
export const addressing=`
uniform vec4 plateSize;
uniform float wrapping;
vec2 pagePosition(vec2 uv){
  vec2 xy=clamp(uv,0.,1.);
  if(wrapping>1.5)xy=1.-abs(mod(uv,2.)-1.);
  else if(wrapping>.5)xy=fract(uv);
  return min(vec2(xy.x,1.-xy.y)*plateSize.xy,plateSize.xy-.125);
}
// On Metal an exact grid such as 3960 / 1320 can round just above 3.
// Count the cell containing the final texel. Both passes use this stride.
vec2 gridSize(float scale){
  return floor((plateSize.xy*scale-.5)/plateSize.zw)+1.;
}
float pageIndex(vec2 page){
  vec2 grid=gridSize(1.);
  page=min(page,grid-1.);
  return page.x+page.y*grid.x;
}
`

const closeUp=addressing+`
uniform sampler2D closeTiles[${slots}];
uniform float tileIds[${slots}];
uniform vec4 feather[${slots}];
uniform bool detailed;
uniform float tileScale;
#define PAINTED_SURFACE
vec3 photograph;
uniform sampler2D plaster, parallax;
uniform bool hasGround, hasParallax, hasFinish;
vec3 captureBalance;
uniform float mineral;
vec2 reliefSlope;
vec3 restorePaint(vec3 ink,vec2 st){
  // Work in approximate perceptual space. Remove the local cast of the
  // plaster, then separate chalk, carbon, ochre and blue-green pigment.
  vec3 ground=hasGround ? texture2D(plaster,st).rgb : vec3(.91,.84,.74);
  vec3 c=sqrt(max(ink,vec3(0.)))*vec3(.96,.925,.85)/max(ground,vec3(.55));
  float density=dot(c,vec3(.25,.62,.13));
  float red=smoothstep(.055,.23,c.r-c.g);
  float gold=smoothstep(.064,.28,c.g-c.b);
  float blue=smoothstep(.015,.15,c.b-c.r);
  float turquoise=smoothstep(.03,.16,c.g-c.r);
  float ochre=max(red,gold);
  vec3 neutral=vec3(1.,.968,.878);
  float base=smoothstep(.24,.84,density);
  vec3 lime=mix(vec3(.071,.063,.059),neutral,base);
  vec3 rich=clamp(vec3(density)+(c-density)*1.42,0.,1.);
  rich=mix(rich,vec3(.83,.245,.107)*(.53+.74*density),red*.67);
  rich=mix(rich,vec3(.97,.68,.104)*(.35+.86*density),gold*(1.-red)*.83);
  rich=mix(rich,vec3(.052,.34,.69)*(.45+1.02*density),blue*.76);
  rich=mix(rich,vec3(.04,.613,.53)*(.56+.87*density),turquoise*(1.-blue)*.82);
  vec3 paint=mix(lime,rich,smoothstep(.0,.55,max(ochre,max(blue,turquoise))));
  // Preserve linework and changes of hand at every level of magnification.
  paint=mix(c,paint,mineral==2.?.32:.57);
  if(mineral==3.){
    // Two later red signatures over a lost patch in Corridor G. Leave
    // the underlying lacuna blank instead of conjecturing signs.
    vec2 q=vec2(st.x,1.-st.y);
    vec2 a=abs((q-vec2(.640,.523))/vec2(.094,.032));
    vec2 b=abs((q-vec2(.756,.594))/vec2(.062,.036));
    float edge=min(max(a.x,a.y),max(b.x,b.y));
    float mask=1.-smoothstep(.77,1.39,edge);
    // Neutralise the red pigment locally, preserving the stone around
    // and between strokes. Do not extend a smooth fill over the scene.
    float stroke=smoothstep(.045,.145,c.r-c.g)*(.43+.57*(1.-base));
    vec3 plasterColour=neutral*(.71+.24*density);
    paint=mix(paint,plasterColour,mask*(.24+.76*stroke));
  }
  return max(paint*paint,vec3(.001));
}
// Near the wall only. Work on perceptual luminance before lighting, so
// turning the torch cannot sharpen a shadow or create coloured fringes.
float lightness(vec3 c){
  return sqrt(max(.0001,dot(c,vec3(.2126,.7152,.0722))));
}
vec3 recoverContrast(sampler2D page,vec2 uv,vec2 size,float span,vec3 c){
  // All taps stay inside this page's gutter. At grazing angles hand
  // control back to the hardware anisotropic filter to avoid shimmer.
  vec2 radius=(1.55+.4*span)/size;
  vec2 x=vec2(radius.x,0.),y=vec2(0.,radius.y);
  vec4 around=vec4(lightness(textureLod(page,uv-x,0.).rgb),
                   lightness(textureLod(page,uv+x,0.).rgb),
                   lightness(textureLod(page,uv-y,0.).rgb),
                   lightness(textureLod(page,uv+y,0.).rgb));
  float centre=lightness(c);
  float lo=min(min(around.x,around.y),min(around.z,around.w));
  float hi=max(max(around.x,around.y),max(around.z,around.w));
  float contrast=max(centre,hi)-min(centre,lo);
  float strength=.5*smoothstep(.035,.14,contrast)*(1.-smoothstep(1.15,2.1,span));
  float delta=(centre-dot(around,vec4(.25)))*strength;
  // Stay close to local extrema. In particular, never put a bright rim
  // around dark ink, or drive an already dark stroke to solid black.
  delta=clamp(delta,max(-.036,min(lo-centre,0.)-.006),min(.036,max(hi-centre,0.)+.006));
  float ratio=1.+delta/max(centre,.1);
  return min(c*ratio*ratio,vec3(1.));
}
// Collapse the two positive Catmull-Rom weights into a linear tap.
// The four tiny negative-lobe corner products are omitted. Normalise
// the five remaining taps and bound overshoot close to painted strokes.
vec4 reconstruct(sampler2D page,vec2 uv,vec2 dx,vec2 dy,vec2 size,vec4 border,vec4 fade,vec4 base){
  vec4 raw=textureGrad(page,uv,dx*.9,dy*.9);
  vec2 span=vec2(length(dx*size),length(dy*size));
  float stepSize=max(span.x,span.y);
  vec4 value=raw;
  if(stepSize<1.){
    vec2 p=uv*size-.5;
    vec2 f=fract(p);
    vec2 l=-.5*f*(1.-f)*(1.-f);
    vec2 r=-.5*f*f*(1.-f);
    vec2 w=1.-l-r;
    vec2 t=(floor(p)+.5)/size;
    vec2 mid=t+(.5*f+f*f*(2.-1.5*f))/w/size;
    vec2 lo=t-1./size,hi=t+2./size;
    vec4 c=textureLod(page,mid,0.)*w.x*w.y;
    c+=textureLod(page,vec2(lo.x,mid.y),0.)*l.x*w.y;
    c+=textureLod(page,vec2(hi.x,mid.y),0.)*r.x*w.y;
    c+=textureLod(page,vec2(mid.x,lo.y),0.)*l.y*w.x;
    c+=textureLod(page,vec2(mid.x,hi.y),0.)*r.y*w.x;
    c/=w.x+w.y-w.x*w.y;
    value=mix(clamp(c,raw-.034,raw+.034),raw,smoothstep(.56,1.,stepSize));
  }
  if(stepSize<2.1)value.rgb=recoverContrast(page,uv,size,stepSize,value.rgb);
  // For a missing diagonal, the product of the adjacent edge weights
  // matches the fade on both neighbours exactly along the shared joins.
  vec4 weight=1.-smoothstep(vec4(0.),vec4(68.),border);
  vec4 edge=weight*max(fade,-fade*weight.yzwx);
  return mix(value,base,max(max(edge.x,edge.y),max(edge.z,edge.w)));
}
vec4 readTile(sampler2D plate, vec2 coords){
  vec4 original=texture2D(plate,coords);
  if(!detailed)return original;
  vec2 pixel=pagePosition(coords)*tileScale;
  vec2 grid=gridSize(tileScale);
  vec2 page=min(floor(pixel/plateSize.zw),grid-1.);
  float number=page.x+page.y*grid.x;
  // The 12-pixel gutter, including real neighbours, supports anisotropic
  // mip filtering. Differentiate the continuous UV before wrapping it.
  vec2 size=plateSize.zw+24.;
  vec2 offset=pixel-page*plateSize.zw;
  // Exclude padding on a partial last row or column before flipping Y.
  vec2 farEdge=min(plateSize.zw-offset,plateSize.xy*tileScale-pixel);
  vec4 border=vec4(offset.x,farEdge.y,farEdge.x,offset.y);
  vec2 local=(offset+12.)/size;
  local.y=1.-local.y;
  vec2 dx=dFdx(coords)*plateSize.xy*tileScale/size;
  vec2 dy=dFdy(coords)*plateSize.xy*tileScale/size;
  if(wrapping>1.5){
    vec2 signUV=1.-2.*step(vec2(1.),mod(coords,2.));
    dx*=signUV;dy*=signUV;
  }
  ${samples}
  return original;
}
vec4 pigmentSample(sampler2D imageMap,vec2 pointUV){
  vec4 sampled=readTile(imageMap,pointUV);
  vec2 st=pagePosition(pointUV)/plateSize.xy;
  st.y=1.-st.y;
  captureBalance=vec3(1.);
  if(hasGround&&mineral<.5){
    vec3 field=texture2D(plaster,st).rgb;
    captureBalance=clamp(vec3(.845,.725,.553)/max(field*field,vec3(.32)),.77,1.37);
  }
  reliefSlope=vec2(0.);
  if(hasParallax){
    vec3 slope=texture2D(parallax,st).rgb;
    reliefSlope=(slope.rg-.502)*slope.b;
  }
  if(mineral>.5)sampled.rgb=restorePaint(sampled.rgb,st);
  photograph=sampled.rgb;
  return sampled;
}
`

export function finish(mat,uniforms){
  mat.needsUpdate=true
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
