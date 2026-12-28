import * as T from 'three'

// Model the irregular face of the retaining wall separately from its
// structural core. The two height strips come from different sides of
// the ramp. No painted surfaces or inscriptions use this displacement.
export function cheek(side,half,brow,local,top,field){
  const [cols,rows]=new Uint16Array(field,0,2)
  const heights=new Int8Array(field,4)
  const count=(cols+1)*(rows+1)
  const offset=side>0?0:count
  const pos=[],index=[],colors=[],uv=[]
  const triangle=(a,b,c)=>index.push(a,side<0?b:c,side<0?c:b)
  const edge=z=>.008*Math.cos(4.2*z+side)+.0027*Math.sin(32*z+2*side)
  const total=rows+32
  for(let j=0;j<=total;j++){
    for(let i=0;i<=cols;i++){
      const z=brow*i/cols
      const crown=top(z)+edge(z)
      const transition=rows*.026
      const drop=j<=rows?j*.026:transition+(crown+.14*z+.072-transition)*(j-rows)/(total-rows)
      // Decompress near-field sampling in step with the diffuse map.
      const f=i*(1+.31*(1-i/cols)),lo=Math.floor(f),k=offset+j*(cols+1)+lo
      const rise=j<=rows?.001*(heights[k]+(heights[lo===cols?k:k+1]-heights[k])*(f-lo)):0
      const wear=.0065*Math.sin(5*z+drop*2)+.004*Math.cos(8*drop-3*z+side)
      const inner=half-wear-rise
      // Returns run back into the wall core. Hide the transition below
      // the last paving slab and inside the blade of the overhang.
      const x=i===0||i===cols?half+.105:inner
      pos.push(...local(side*x,crown-drop,z))
      const cavity=1+Math.min(0,rise)*4
      colors.push(1.035*cavity,1.018*cavity,.99*cavity)
      uv.push(z,drop)
      if(i&&j){
        const d=j*(cols+1)+i,c=d-1,b=d-cols-1,a=b-1
        triangle(a,b,c)
        triangle(c,b,d)
      }
    }
  }
  const g=new T.BufferGeometry()
  for(const [name,array,n] of [['position',pos,3],['uv',uv,2],['color',colors,3],
    ['surfaceType',new Float32Array(pos.length/3).fill(6),1]]){
    g.setAttribute(name,new T.Float32BufferAttribute(array,n))
  }
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Localized refinements in Entryway A only. All distances are in metres.
// The wall and bank measurements use the same coordinate frame as site.js.
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const hash=(x,y)=>{
  let n=Math.imul(x,0x626a6e27)^Math.imul(y,0x7a542dc7)
  n=Math.imul(n^(n>>>15),0x9e3779b1)
  return ((n^(n>>>13))>>>0)/2147483648-1
}
function grain(x,y){
  const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j)
  return (1-b)*((1-a)*hash(i,j)+a*hash(i+1,j))+b*((1-a)*hash(i,j+1)+a*hash(i+1,j+1))
}

function stonework(){
  const pos=[],uv=[],surface=[],index=[],color=[]
  function vertex(p,u,v,kind,value=1){
    pos.push(...p)
    uv.push(u,v)
    surface.push(kind)
    color.push(value,value,value)
    return surface.length-1
  }
  function patch(cols,rows,flip,fn){
    const start=surface.length
    for(let j=0;j<=rows;j++){
      for(let i=0;i<=cols;i++){
        fn(i/cols,j/rows,i,j)
        if(!i||!j)continue
        const d=start+j*(cols+1)+i,c=d-1,b=c-cols,a=b-1
        if(flip)index.push(a,c,b,c,d,b)
        else index.push(a,b,c,c,b,d)
      }
    }
  }
  function finish(){
    const g=new T.BufferGeometry()
    for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['color',color,3],['surfaceType',surface,1]]){
      g.setAttribute(name,new T.Float32BufferAttribute(data,size))
    }
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }
  return {vertex,patch,finish,index}
}

// The reference shows continuous pale mortar over the rubble, with a
// ragged inner lip. Keep shallow bedding changes under it instead of
// cutting regular dark joints through the crown of the wall.
export function cap(side,half,brow,local,top,beds){
  const {patch,vertex,finish,index}=stonework()
  const n=380
  const profile=[[.009,-.034],[.002,-.014],[.005,.007],[.016,.024],[.046,.045],
    [.13,.056],[.23,.059],[.35,.055],[.47,.053],[.63,.049],[.749,.038],
    [.78,.025],[.79,-.004],[.785,-.062]]
  patch(n,profile.length-1,side<0,(u,v,i,j)=>{
    const t=u*brow, [x,y]=profile[j]
    const bed=beds.find(b=>b.end>=t) || beds.at(-1)
    const edge=.009*grain(t*2,side)+.004*grain(t*8,side)+.002*grain(t*19,side)
    const chisel=grain(48*x,t*25)
    const worn=.011*grain(x*6,t*2.3)+.005*grain(x*13,t*9)+.004*chisel
    const rim=1-smooth(x/.16)
    const across=half+x-.022+edge*rim+.002*chisel-.003*bed.wear*rim
    const height=top(t)+bed.raise*.55+y+(.59+.32*bed.scale)*worn+.008*Math.cos(t*4.2+side)
    vertex(local(side*across,height,t),t,x,7,.971+.028*bed.tint+.045*chisel-.11*(1-smooth((y+.04)/.068)))
  })
  // Seal the outward-facing ends. Their lower edge sits inside the core.
  for(const i of [0,n]){
    const hub=vertex(local(side*(half+.35),top(i/n*brow)-.043,i/n*brow),i/n*brow,.35,7,.85)
    for(let j=0;j<profile.length;j++){
      const a=j*(n+1)+i,b=((j+1)%profile.length)*(n+1)+i
      if((i===0)===(side>0))index.push(hub,a,b)
      else index.push(hub,b,a)
    }
  }
  return finish()
}

export function banks(ground){
  const {patch,vertex,index,finish}=stonework()
  const place=(u,y,t)=>[-83.21-.9376836*t-.3474903*u,y+.15036,58.6-.3474903*t+.9376836*u]
  const bed=(u,t)=>{
    const [x,,z]=place(u,0,t)
    return ground(x,z)-.15036
  }
  const small=innerWidth<700
  // A low, broken scree layer that follows the existing surveyed ramp.
  // The edges sink back into the terrain. No shoulder spans the walkway.
  function shoulder(u,t){
    const x=Math.abs(u), grade=1.58+4.96*clamp(t/12.95)
    const start=smooth((t+.01)/3.2)
    const lip=grade-.12
    const edge=smooth((x-2.62)/.6), outer=smooth((6.2+4.2*smooth((t-2)/8.8)-x)/3)
    const fade=outer*start*smooth((17.55-t)/2.55)
    const relief=.152*grain(u*.91,t*.78)+.079*grain(u*2.26,t*1.53)
      +.041*grain(u*5.6,t*4.8)+.021*grain(u*15,t*12)
    const base=bed(u,t)
    const y=base+(1-edge)*fade*(lip-base)+fade*(.091+relief)-.24*(1-fade)
    return Math.min(y,grade-.029+.05*edge)
  }
  let count=0
  const random=()=>.5+.5*hash(++count,3221)
  // Sink every fragment into the same bank profile used by the terrain.
  // Irregular faces and partly buried chips cast short contact shadows.
  function chip(u,t,y,r){
    const thick=r*(.32+random()*.54)
    const grade=.44*grain(u,t)
    const tint=.67+random()*.5
    const apex=vertex(place(u,y+thick,t),0,0,10,tint)
    for(let i=0;i<5;i++){
      const angle=(i+.66*random())*Math.PI*.4
      const du=Math.cos(angle)*r,dt=Math.sin(angle)*r
      vertex(place(u+du,y-r*.58,t+dt),0,0,10,tint*.68)
      vertex(place(u+.81*du,y+thick*.52+grade*du,t+.81*dt),0,0,10,tint*(.85+.17*random()))
    }
    for(let i=0;i<5;i++){
      const a=apex+1+i*2,b=apex+1+(i+1)%5*2
      index.push(a,a+1,b,b,a+1,b+1,apex,b+1,a+1)
    }
  }
  for(const side of [-1,1]){
    patch(small?74:94,small?128:168,side>0,(x,y)=>{
      const u=side*(2.46+8.7*x),t=-.72+18.45*y
      vertex(place(u,shoulder(u,t),t),u,t,8)
    })
    const size=small?720:1480
    for(let i=0;i<size;i++){
      const u=side*(2.73+5.95*random()**1.85),t=.65+14.5*random()
      const r=(.020+.088*random()**3)*(.9+.33*grain(u,t))
      const y=shoulder(u,t)
      if(y>bed(u,t)-.06)chip(u,t,y,r)
    }
  }
  // Crest behind the short retaining wall. Its crown and the joint lines
  // on either side are estimated from the entrance image, not DEM samples.
  patch(88,44,true,(x,y)=>{
    const u=16*x-8,t=13.84+y*7.12
    const base=bed(u,t)
    const h=3.13*Math.exp(-u*u*.026-.21*(t-16.94)**2)
    const fade=smooth((19.05-t)/1.75)*smooth((8-Math.abs(u))/1.85)
    const slope=.19*grain(u*1.32,t)+.087*grain(u*3.3,t*3.8)+.038*grain(u*8,t*6)
    // Keep the full width of the roof above the opening. The DEM
    // correctly puts the bottom of the trench under the roof.
    const roof=6.39-1.25*Math.max(0,Math.abs(u)-4.9)
    vertex(place(u,base+fade*(Math.max(0,roof-base)+h+slope)-.18,t),u,t,8)
  })
  for(const side of [-1,1]){
    const skyline=side>0?[123,135,139,127,133,138,144,144,145,144,126,124,119,109,107]:
      [139,131,117,114,117,122,124,89,82,80,81,77,73,68,57,44]
    const splits=side>0?[.194,.378,.652,.818,.914]:[.21,.446,.628,.79,.90]
    // Scree fans under the cliffs soften the transition to the floor
    // while leaving the modern path and its retaining wall uncovered.
    patch(88,36,side>0,(u,v)=>{
      const x=side*(3+23*u),t=22.5+v*12.6
      const apron=smooth(v/.37)*smooth((1-v)/.45)*smooth(u*8)*smooth((1-u)*5)
      const ground=bed(x,t)
      const ledge=8.13+.78*grain(x*.32,11)+.40*grain(x,t)+.23*grain(x*2.42,t*3.22)
      const y=ground-.32+apron*Math.max(0,ledge-ground)
      vertex(place(x,y,t),x,t,8)
    })
    patch(192,56,false,(u,v)=>{
      const a=side>0?26.3-22.25*u:4.35+22.8*u
      const x=side*a
      const k=u*(skyline.length-1),i=Math.min(Math.floor(k),skyline.length-2)
      const horizon=skyline[i]+(skyline[i+1]-skyline[i])*(k-i)
      const fold=.6*grain(a*.54,side)+.30*grain(a*1.04,side+3)
      const crack=Math.min(...splits.map(j=>Math.abs(j-u+.009*grain(4*u,v*2.6))))
      const fissure=(1-smooth(crack/.012))*.40
      const rise=smooth(v/.72)
      const extent=smooth(u*3.9)*smooth((1-u)*3.9)
      const erosion=.21*grain(x*2.7,v*16)+.102*grain(x*9,v*47)
      const t=23.53+fold+.14*side+fissure+erosion+2.94*rise+7.0*smooth((v-.736)/.264)
      const h=12.10+(124-horizon)*.038-.26*fissure+.14*grain(x*2.2,side)
      const low=bed(x,t)
      const crest=h+erosion*.61+.095*grain(x*1.45,v*16)
      const front=1-Math.pow(1-clamp(v/.722),2.58)
      const back=1-smooth((v-.78)/.22)
      const y=low-1.2+(crest-low+1.2)*front*back*extent
      vertex(place(x,y,t),u,1-clamp(v/.720),side>0?9:11,(1-.32*fissure)*(.947+.056*fold))
    })
  }
  return finish()
}

// The base elevation grid predates the bank. Build a small conservative
// upper envelope for free walkers so they cannot enter the new outcrops.
// The centre of the cutting still belongs to the ramp and portal solver.
export function bankWalk(geometry,move){
  const p=geometry.attributes.position,kind=geometry.attributes.surfaceType
  const N=256,height=new Float32Array(N*N).fill(-100)
  const u=x=>(x+132)*4,v=z=>(z-16)*4
  const indices=geometry.index.array
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(kind.getX(a)===10)continue
    const x=u(p.getX(a)),y=u(p.getX(b)),z=u(p.getX(c))
    const l=v(p.getZ(a)),m=v(p.getZ(b)),n=v(p.getZ(c))
    const top=Math.max(p.getY(a),p.getY(b),p.getY(c))
    for(let k=Math.floor(Math.min(l,m,n));k<=Math.max(l,m,n);k++)
      for(let j=Math.floor(Math.min(x,y,z));j<=Math.max(x,y,z);j++)
        height[j+k*N]=Math.max(height[j+k*N],top)
  }
  function sample(x,z,base){
    const a=u(x)-.5,b=v(z)-.5
    if(a<0||a>=N-1||b<0||b>=N-1)return -100
    const dx=x+83.21,dz=z-58.6
    if(-.9376836*dx-.3474903*dz<16.36&&Math.abs(-.3474903*dx+.9376836*dz)<2.39)return -100
    const k=Math.floor(a)+N*Math.floor(b),du=a%1,dv=b%1
    const edge=i=>(1-du)*Math.max(base,height[i])+du*Math.max(base,height[i+1])
    return (1-dv)*edge(k)+dv*edge(k+N)
  }
  return (x,z,ox,oz)=>{
    const at=move(x,z,ox,oz)
    const h=sample(at[0],at[2],at[1]-1.66)
    // Keep visitors at the foot of the steep cliff, on walkable ground.
    if(h>at[1]-.36){
      const previous=move(ox,oz,ox,oz)
      const old=sample(ox,oz,previous[1]-1.66)
      if(h>old){
        previous[1]=Math.max(previous[1],old+1.32)
        return previous
      }
    }
    at[1]=Math.max(at[1],h+1.32)
    return at
  }
}
