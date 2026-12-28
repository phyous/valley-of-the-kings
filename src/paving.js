// The walk down to KV9 has pale modern paving. Dimensions and colour
// follow the entrance photograph. Individual slab outlines are illustrative.
export const pavingShader = `
// Return a jittered centre and a stable mineral tone for one paving stone.
vec3 flagSite(vec2 id){
  vec3 s=fract(id.xyx*vec3(.1437,.1971,.1517));
  s+=dot(s,s.yzx+33.33);
  return fract((s.xxy+s.yzz)*s.zyx);
}

void pavingFinish(inout vec3 albedo,inout vec3 n,vec2 pos,vec4 relief,vec4 weather){
  // Use the existing stone microrelief at two oblique scales. Its low
  // frequencies break up long edges. Tiny chips disappear below pixel size.
  vec2 pitch=vec2(3.48,3.81);
  float footprint=max(length(dFdx(pos)),length(dFdy(pos)));
  float nearDetail=1.-smoothstep(.006,.065,footprint);
  // Keep both filters fixed in metres as the preview texture is replaced.
  vec2 lod=log2(max(vec2(.012,.035),footprint*vec2(.5,.83))*float(textureSize(grain,0).x));
  vec3 flake=textureLod(grain,mat2(.27,-.41,.41,.27)*pos,lod.x).rgb;
  vec3 bed=textureLod(grain,mat2(.48,.67,-.67,.48)*pos+vec2(.2,.1),lod.y).rgb;
  vec2 p=pos*pitch+vec2(3.43,1.64)+.43*(flake.xy-.53)+.85*(bed.xy-.535)
    +.044*weather.xz+.045*relief.xz;
  vec2 cell=floor(p),uv=fract(p);
  // Power distance gives both larger flags and smaller infill pieces.
  // Keep three neighbours to soften the corners where two joints meet.
  vec3 first=vec3(0.,0.,8.),second=first,third=first;
  vec2 tone=vec2(.5);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 off=vec2(float(i),float(j));
    vec3 r=flagSite(cell+off);
    vec2 delta=off+.084+.832*r.xy-uv;
    vec3 site=vec3(delta,dot(delta,delta)+.225*(r.z-.5));
    if(site.z<first.z){
      third=second; second=first; first=site; tone=r.zx;
    }else if(site.z<second.z){
      third=second; second=site;
    }else if(site.z<third.z)third=site;
  }
  vec2 ab=second.xy-first.xy,ac=third.xy-first.xy;
  float b=max(.02,length(ab)),c=max(.02,length(ac));
  float db=.5*(second.z-first.z)/b,dc=.5*(third.z-first.z)/c;
  float rounding=.13+.16*tone.y;
  float weight=clamp(.5+.5*(dc-db)/rounding,0.,1.);
  float edge=mix(dc,db,weight)-rounding*weight*(1.-weight);
  vec2 outward=mix(ac/c,ab/b,weight);

  float wear=1.-smoothstep(.40,1.63,abs(pos.x));
  float chip=clamp((.46-relief.w)*1.58+(.44-flake.b)*3.7,-.32,.85);
  float dust=clamp(.17*wear+.27*smoothstep(7.,13.8,pos.y)+.31
                 +1.50*(bed.b-.45)+.65*(weather.w-.42),.04,.85);
  edge-=.029+.034*tone.x+.038*chip+.073*(.45-weather.w);
  float filterSize=clamp(footprint*2.,.005,.13);
  float slab=smoothstep(-.012-filterSize,.016+filterSize,edge);
  float rim=(1.-smoothstep(.003,.060+filterSize,abs(edge)))*nearDetail;
  float groove=(1.-smoothstep(.0,.017+filterSize,abs(edge+.012)))*nearDetail;
  vec2 dir=mat2(-.3474903,.9376836,-.9376836,-.3474903)*outward;
  vec3 bevel=vec3(dir.x,0.,dir.y);
  // Extra roughness in the mortar, smoother crowns on the walked line.
  n=normalize(n+bevel*(.38+.24*chip)*rim
               +relief.xyz*mix(.29,-.39-.15*wear,slab)-.22*weather.xyz);
  float pits=1.-smoothstep(.17,.34,relief.w);
  float mortar=.917+.53*(relief.w-.45)+.78*(flake.b-.45);
  float crown=1.07+.091*(tone.x-.5)+.032*wear-.11*pits;
  float value=mix(mortar,crown,slab)-.156*groove;
  // Diffuse light from the open end also reaches bevels in full shade.
  value+=rim*(.186*dot(outward,vec2(.46,-.89))-.025-.095*chip);
  // Dust pools in joints between the slabs as people walk the route.
  value=mix(value,1.037+.16*(relief.w-.45),.76*dust);
  albedo*=vec3(1.109,1.165,1.263)*value;
}
`
