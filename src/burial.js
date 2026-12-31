// KV9, the burial chamber J and the recess K beyond it. One unit is a metre.
// Every surface was measured from registered panoramas of the tomb. The walls,
// the vault, the rock and the broken stones come from burial.bin, together
// with the plates that were photographed on exactly the same vertices. This
// file adds what belongs to the visit: the ramp, the landing and the lights.
// See notes/chamber-j.md.
const {cos,sin,PI,abs,min,max,ceil,hypot}=Math
const lerp=(a,b,t)=>a+(b-a)*t

// The boards leave the corridor level in gate J, run down between the two
// inner pillars and stop at a railed landing above the court.
// Heights are those of the footings, as in the corridors. The boards lie on top.
const brink=-33.83, slope=.34, landing=-6.88
export const deckJ=z=>max(landing,-5.66+(z-brink)*slope)
// Bare rock below the boards, for the footings and for the older tomb.
export const floorJ=z=>max(-7,-5.92+(z+34.32)*.32)

// Plan of the handrail. The ramp opens slightly to the right as it descends.
const ramp=[[-33.83,-.975,.975],[-37.5,-.973,1.136]]
const rampAt=(z,s)=>{
  const [[a,l,r],[b,m,n]]=ramp,t=min(1,max(0,(z-a)/(b-a)))
  return s<0?lerp(l,m,t):lerp(r,n,t)
}
const rail={left:-2.79,right:2.60,front:[-38.563,-38.696],back:[-37.453,-37.605]}
const frontAt=x=>lerp(...rail.front,(x-rail.left)/(rail.right-rail.left))
const backAt=x=>lerp(...rail.back,(x-rail.left)/(rail.right-rail.left))

// Where a visitor can stand. Slide along the return rail until back at the
// ramp. Never snap sideways across the deck when backing up.
export function moveJ(x,z,oldX=0){
  z=max(z,-38.27)
  if(abs(oldX)>.79)z=min(z,-37.86)
  return z<=-37.86?[min(2.27,max(-2.46,x)),z]:[min(.79,max(-.79,x)),z]
}

async function survey(){
  const buffer=await fetch(new URL('./burial.bin',import.meta.url)).then(r=>r.arrayBuffer())
  const size=new DataView(buffer).getUint32(0,true)
  const {plates,...meta}=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
  let at=4+size
  const read=(Type,n)=>{
    const a=new Type(buffer,at,n)
    at+=a.byteLength
    return a
  }
  return {...meta,plates:plates.map(([key,points,indices])=>({
    key,xyz:read(Int16Array,points*3),uv:read(Uint16Array,points*2),ix:read(Uint16Array,indices)
  }))}
}

export async function burial({batches,light,luminaire,sweep,section,upright,topRail,fixing,RAILTOP,BOARDS}){
  const {plates,boxes,poles=[],scale,origin}=await survey()
  for(const {key,xyz,uv,ix} of plates){
    const b={pos:[],uv:[],rgb:[],ix:Array.from(ix),margins:[]}
    batches.set(key,b)
    for(let i=0;i<xyz.length;i+=3){
      const x=xyz[i]/scale+origin[0],y=xyz[i+1]/scale+origin[1],z=xyz[i+2]/scale+origin[2]
      b.pos.push(x,y,z)
      b.rgb.push(...light(x,y,z,'burial'))
    }
    for(let i=0;i<uv.length;i+=2)b.uv.push(uv[i]/65535,1-uv[i+1]/65535)
  }

  // Pine boards stand in front of the painted feet of the walls. A bar of
  // lamps hangs just below the inner lip of each and lights the wall behind.
  const thick=.026
  const inward={left:[-1,0],'rear-l1':[0,-1],'rear-l2':[0,-1],'rear-l3':[0,-1],'rear-r1':[0,-1],'rear-r2':[0,-1],'rear-r3':[0,-1],
    right:[1,0],'ol-vault':[0,1],'ol-aisle':[-1,0],'il-outer':[1,0],'or-vault':[0,1],'or-aisle':[1,0],'ir-outer':[-1,0],
    'il-end':[0,1],'ir-end':[0,1],'il-gate':[0,-1],'ir-gate':[0,-1],'il-gate-end':[-1,0],'ir-gate-end':[1,0],
    'ol-aisle-end':[0,-1],'or-aisle-end':[0,-1],'k-l':[-1,0],'k-r':[1,0],'k-back':[0,-1]}
  function board(A,B,[ix,iz],lamps=true){
    const axis=abs(A[0]-B[0])>abs(A[2]-B[2])?'x':'z'
    const h=A[1]-A[3],g=h/2
    sweep('cedar',section(thick,h,.004,1),[A[0]+ix*thick/2,A[1]-g,A[2]+iz*thick/2],
      [B[0]+ix*thick/2,B[1]-(B[1]-B[3])/2,B[2]+iz*thick/2],{axis,ends:true,strength:1.7})
    if(!lamps)return
    // Lamps come in short lengths with a dark joint between them.
    const length=hypot(A[0]-B[0],A[2]-B[2]),n=max(1,Math.round(length/1.2)),d=thick+.062
    for(let i=0;i<n;i++){
      const at=t=>[lerp(A[0],B[0],t)+ix*d,lerp(A[1],B[1],t)-.036,lerp(A[2],B[2],t)+iz*d]
      luminaire(at((i+.04+.02/length)/n),at((i+.96-.02/length)/n),axis)
    }
  }
  for(const [key,run] of Object.entries(boxes))for(let i=1;i<run.length;i++)
    board(run[i-1],run[i],inward[key],!key.endsWith('-end')&&key!=='k-back')

  // Behind the lamps the boxes round the inner pillars have a second, lower plank.
  for(const key of ['il-outer','il-gate','ir-outer','ir-gate']){
    const [A,B]=boxes[key],[ix,iz]=inward[key],d=.168,h=.12,y=.075+h/2
    sweep('cedar',section(.02,h,.003,1),[A[0]+ix*d,A[1]-y,A[2]+iz*d],[B[0]+ix*d,B[1]-y,B[2]+iz*d],{axis:ix?'z':'x',ends:true,strength:1.3})
  }
  // Round poles lie on the ground from box to box.
  for(const [x,y,z,X,Y,Z,r] of poles){
    const round=Array.from({length:12},(_,i)=>{const a=PI*i/6;return [r*cos(a),r*sin(a),cos(a),sin(a)]})
    sweep('cedar',round,[x,y,z],[X,Y,Z],{axis:'x',ends:true,strength:1.15})
  }

  const stick=section(.044,.044,.004,1),leg=section(.05,.05,.004,1)
  // The boxes at the back of the inner pillars reach out over the court on legs.
  for(const [key,x,floor] of [['il-end',.54,-7.05],['ir-end',.16,-7.05],['il-gate-end',.6,-6.62]]){
    const [A,B]=boxes[key],gate=key==='il-gate-end'
    const px=lerp(A[0],B[0],x)+(gate?.027:0),pz=lerp(A[2],B[2],x)-(gate?0:.027)
    sweep('cedar',leg,[px,floor,pz],[px,A[3]-.006,pz],{axis:'y',ends:true})
  }
  // End boards of the two boxes that flank the coffin in K.
  for(const [key,x] of [['k-l',-1.19],['k-r',1.375]]){
    const run=boxes[key],E=key==='k-l'?run[0]:run[1]
    board([E[0],E[1],E[2],E[3]],[x,E[1],E[2],E[3]],[0,-1],false)
  }
  // A light frame of battens keeps feet away from the inner right pilaster.
  const frame=[[1.253,-6.835,-43.356],[2.71,-6.822,-43.441],[2.68,-5.655,-43.434]]
  sweep('cedar',stick,frame[0],frame[1],{axis:'x',ends:true})
  sweep('cedar',stick,frame[1],frame[2],{axis:'y',ends:true})
  sweep('cedar',stick,[frame[0][0],-6.86,frame[0][2]],[frame[0][0],-6.70,frame[0][2]],{axis:'y',ends:true})
  // A slim post with a mirrored ball stands at the left jamb of K.
  const post=[-1.126,-43.612]
  sweep('rim',section(.034,.034,.006,1),[post[0],-5.86,post[1]],[post[0],-4.70,post[1]],{axis:'y',ends:true,steps:1,colour:[.10,.045,.026]})
  ball(post[0],-4.617,post[1],.058)
  function ball(x,y,z,r){
    const b=batches.get('rim'),k=b.pos.length/3,n=12,m=8
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const a=PI*j/m,o=2*PI*i/n,nx=sin(a)*cos(o),ny=cos(a),nz=sin(a)*sin(o)
      const sky=ny>.25?1.7:ny>-.1?.6:.16
      b.pos.push(x+r*nx,y+r*ny,z+r*nz)
      b.normals.push(nx,ny,nz)
      b.uv.push(.5,.5)
      b.rgb.push(sky*.27,sky*.255,sky*.23)
      if(i&&j){const d=k+j*(n+1)+i;b.ix.push(d-n-2,d-1,d-n-1,d-n-1,d-1,d)}
    }
  }
  // The dark reassembled chest stands in a shallow tray with its own lamps.
  const tray={A:[4.005,-5.625,-38.69],B:[3.788,-5.612,-42.02],C:[5.80,-5.625,-38.55],D:[5.62,-5.612,-42.13],h:.12}
  const edge=(p,q,inner,lamps)=>board([...p,p[1]-tray.h],[...q,q[1]-tray.h],inner,lamps)
  edge(tray.B,tray.A,[1,0],false)
  edge(tray.A,tray.C,[0,-1],true)
  edge(tray.B,tray.D,[0,1],true)
  edge(tray.D,tray.C,[-1,0],false)

  // The ramp: short boards laid across the slope, with a batten at each joint.
  const plank=[
    [.5,-.035,1,0,.22],[.5,-.002,1,0,.62],[.48,0,0,1,1],
    [-.48,0,0,1,1],[-.5,-.002,-1,0,.58],[-.5,-.035,-1,0,.22]
  ]
  const wide=(w)=>plank.map(([u,h,a,b,t])=>[abs(u)===.5?u*w:u*(w-.006)/.96,h,a,b,t])
  const surface=z=>deckJ(z)+BOARDS
  const start=-33.83,foot=-37.46,columns=10
  for(let i=0;i<columns;i++){
    const at=z=>{const l=rampAt(z,-1)-.025,r=rampAt(z,1)+.025;return lerp(l,r,(i+.5)/columns)}
    for(let z=start;z>foot;){
      const b=max(foot,z-1.22-.16*((i*7+3)%5)/5)
      sweep('planks',wide(.201),[at(z),surface(z),z],[at(b),surface(b),b+.002],
        {row:(i+.5)/10,strength:.84+.16*((i*37%11)/11),steps:2,ends:true})
      z=b
    }
  }
  // Dark joists show through the joints where the ramp widens.
  sweep('planks',wide(2.02),[(rampAt(start,-1)+rampAt(start,1))/2,surface(start)-.012,start],
    [(rampAt(foot,-1)+rampAt(foot,1))/2,surface(foot)-.012,foot],{strength:.2,steps:2})
  const cleat=section(.052,.03,.004,1)
  for(let z=start-.17;z>foot+.05;z-=.335){
    const l=rampAt(z,-1)+.035,r=rampAt(z,1)-.035
    sweep('cedar',cleat,[l,surface(z)+.012,z],[r,surface(z)+.012,z],{axis:'x',strength:.72,steps:5})
    for(const x of [l+.09,r-.09])fixing(x,surface(z)+.0275,z,'y',1,.008)
  }
  // The landing, between the inner pillars and the leaning slab.
  const base=landing+BOARDS,span=rail.right-rail.left+.12,count=ceil(span/.2)
  for(let i=0;i<count;i++){
    const x=rail.left-.06+(i+.5)*span/count
    // Boards at the end of the ramp start where it stops.
    const back=x>-1.09&&x<1.26?foot+.004:backAt(x)+.05
    sweep('planks',wide(span/count),[x,base,back],[x,base,frontAt(x)-.05],
      {row:(i%10+.5)/10,strength:.84+.16*((i*53%13)/13),steps:2,ends:true})
  }
  // Handrails on square balusters.
  function guard(a,b,axis,gap=.62){
    const n=max(1,Math.round(hypot(a[0]-b[0],a[1]-b[1])/gap))
    const floor=([x,z])=>abs(x)>1.2||z<foot?landing:deckJ(z)
    const ya=floor(a),yb=floor(b)
    sweep('cedar',topRail,[a[0],ya+RAILTOP,a[1]],[b[0],yb+RAILTOP,b[1]],{axis,ends:true})
    for(let i=0;i<=n;i++){
      const t=i/n
      upright(lerp(a[0],b[0],t),lerp(ya,yb,t),lerp(a[1],b[1],t))
    }
  }
  for(const s of [-1,1]){
    const x=s<0?rail.left:rail.right,corner=rampAt(foot,s),z=backAt(corner)
    guard([rampAt(start,s),start],[corner,z],'z',.56)
    guard([corner,z],[x,backAt(x)],'x')
    guard([x,backAt(x)],[x,frontAt(x)],'z')
    for(const px of [.4,.96])sweep('cedar',leg,[x*px,-6.95,frontAt(x*px)],[x*px,base-.03,frontAt(x*px)],{axis:'y',ends:true})
    // Pale boards close the gap between the ramp and the foot of the pillars.
    // The lamps behind them are what lights the king on either side.
    const wall=s<0?-1.215:1.37,near=-35.63,far=-37.30
    const X=lerp(rampAt(near,s),wall,.62)
    sweep('cedar',section(.27,.022,.004,1),[rampAt(start,s)+s*.18,surface(start)-.012,start],[rampAt(foot,s)+s*.165,surface(foot)-.012,foot-.05],{ends:true,strength:2.9})
    luminaire([X+s*.06,surface(near)-.03,near-.03],[X+s*.06,surface(far)-.03,far+.03])
  }
  guard([rail.left,rail.front[0]],[rail.right,rail.front[1]],'x',.66)
  return plates.map(p=>p.key)
}
