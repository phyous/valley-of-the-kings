// KV9, the two levels of J and the unfinished cutting K. One unit is a metre.
// See the surveyed plan and the placement limits in notes/chamber-j.md.
const {sin,cos,PI,abs,sqrt,pow,exp}=Math
const lerp=(a,b,t)=>a+(b-a)*t
const slot=(i,n)=>[(i+.021)/n,.003,(i+.979)/n,.997]
const y0=-5.79, bank=-4.57, low=-6.76, spring=-1.24, rise=1.41
const entry=-34.32, edge=-36.95, rear=-43.22

// Extra curved and fractured surfaces use the same indexed batches, light
// bake, UV feedback and inscription picking as the rectilinear architecture.
export function burial({batches,front,wall,lid,light,luminaire,sweep,slot:trim}){
  function patch(name,n,m,vertex,tone){
    const b=batches.get(name)||{pos:[],rgb:[],uv:[],ix:[],margins:[]}
    batches.set(name,b)
    const start=b.pos.length/3
    if(tone&&!b.tint)b.tint=[]
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/m
      const [x,y,z,s=u,t=v]=vertex(u,v)
      b.pos.push(x,y,z)
      b.rgb.push(...light(x,y,z,'burial'))
      b.uv.push(s,1-t)
      if(name==='rock')b.margins.push(0,1,1,1)
      if(tone)b.tint.push(...tone)
      if(i&&j){
        const d=start+j*(n+1)+i,a=d-n-2
        b.ix.push(a,d-1,a+1,a+1,d-1,d)
      }
    }
  }
  // The curved roof spans the axis at right angles. The two side lunettes
  // follow its actual section. Use the developed distance around the vault
  // for the painted bands, so they stay evenly spaced near the springing.
  const vault=t=>spring+rise*pow(Math.max(0,1-pow(abs(2*t-1),3.6)),.82)
  const curve=[0],segments=124
  for(let j=1;j<=segments;j++)curve.push(curve[j-1]+Math.hypot((edge-rear)/segments,vault(j/segments)-vault((j-1)/segments)))
  patch('j-vault',152,segments,(u,v)=>[lerp(-6.52,6.52,u),vault(v),lerp(edge,rear,v),u,curve[Math.round(v*segments)]/curve[segments]])
  lid('rock',-6.52,6.52,entry,edge,spring)
  front('rock',entry,-1.49,1.49,spring,-2)
  for(const s of [-1,1]){
    const X=s*6.52
    front('rock',entry,s*1.49,X,spring,y0)
    wall('rock',X,entry,edge,spring,y0)
    lid('rock',s*1.34,X,entry,edge,y0,y0,'floor')
    wall('rock',s*1.34,entry,edge,y0,[-5.92,low])
    lid('rock',s*2.84,X,edge,rear,bank,bank,'floor')
    wall('rock',s*2.84,edge,rear,bank,low)
    front('rock',edge,2.84*s,X,bank,y0)
    front('rock',edge,1.34*s,2.84*s,y0,low)

    // Two inner piers and the two outer, only partly cut free.
    const a=-35.83,b=edge,i=s*1.34,o=s*2.46
    front('threshold',a,Math.min(i,o),Math.max(i,o),spring,y0,'burial',{uv:slot(s<0?0:3,4)})
    wall('threshold',i,a,b,spring,y0,'burial',{uv:slot(s<0?1:2,4)})
    wall('rock',o,a,b,spring,y0)
    front('rock',b,o,i,spring,y0)
    front('rock',a,s*3.94,s*5.06,spring,y0)
    wall('rock',s*3.94,a,b,spring,y0)
    front('rock',b,s*5.06,s*3.94,spring,y0)
    wall('rock',s*5.06,entry,b,spring,y0)

    // Sides face each other. The northern wall is partly hidden behind
    // an outer-box fragment in the reference. The missing area is stone.
    patch(s<0?'j-south':'j-north',segments,72,(u,v)=>{
      const t=s<0?u:1-u,h=vault(t)
      return [X,lerp(h,bank,v),lerp(edge,rear,t),u,(spring+rise-lerp(h,bank,v))/(spring+rise-bank)]
    })

    // Raised panels flanking the opening into K. Each is independent of
    // the ceiling and conceals the return wall as the visitor moves.
    const left=s<0
    const strip=(slot,u=.021,r=.979,t=.003,b=.743)=>[
      (2568+764*(slot+u))/8192,t,(2568+764*(slot+r))/8192,b]
    front('j-west',-42.67,left?-2.39:1.24,left?-1.24:2.39,spring,low,'burial',{uv:strip(left?0:1)})
    wall('rock',s*2.39,-42.67,rear,spring,low)
    // Two recessed bays, a pier and an inner return on each side.
    // Sample the photographic band in developed distance along the masonry.
    const bay=(a,b)=>{
      const x=left?4.68-b:a,y=left?4.68-a:b
      const u=d=>((left?0:5624)+2568*d/4.68)/8192
      return {uv:[u(x+.003),.001,u(y-.003),.744]}
    }
    front('j-west',rear,left?-3.94:2.39,left?-2.39:3.94,spring,bank,'burial',bay(0,1.55))
    wall('j-west',s*3.94,rear,-42.67,spring,bank,'burial',bay(1.55,2.1))
    front('j-west',-42.67,left?-5.16:3.94,left?-3.94:5.16,spring,bank,'burial',bay(2.1,3.32))
    wall('rock',s*5.16,-42.67,rear,spring,bank)
    front('j-west',rear,left?X:5.16,left?-5.16:X,spring,bank,'burial',bay(3.32,4.68))
    front('rock',rear,2.39*s,2.84*s,bank,low)
    wall('j-west',s*1.24,-42.67,-47.28,-2.05,[-6.45,-5.97],'burial',
      {uv:left?strip(2,.134,.848,.015,.713):strip(3,.082,.886,.015,.713)})
    wall('rock',s*1.24,-42.67,rear,-6.45,low)
  }
  // Rear recess. The scene of Nun lifting the boat comes from the part of
  // Achilli's photograph above the coffin. It is almost eight metres behind
  // the foot of the lid and has its own perspective and illumination.
  front('rock',-42.67,-1.24,1.24,spring,-2.05)
  lid('rock',-1.24,1.24,-42.67,-47.28,-2.05)
  front('j-lid',-47.28,-1.24,1.24,-2.05,-5.97,'burial',{uv:[.454,.031,.924,.397]})
  lid('rock',-1.24,1.24,-42.67,-47.28,-6.45,-5.97,'floor')
  front('rock',-42.67,-1.24,1.24,-6.45,low)

  // Lower court and rectangular socket. A wide ledge carries the
  // display platform above the deeper part of the cutting.
  lid('rock',-2.84,2.84,edge,-38.56,low,low,'floor')
  for(const s of [-1,1]){
    lid('rock',s*1.73,s*2.84,-38.56,rear,low,low,'floor')
    wall('rock',s*1.73,-38.56,-42.35,low,low-1.03)
  }
  for(const z of [-38.56,-42.35])front('rock',z,-1.73,1.73,low,low-1.03)
  lid('rock',-1.73,1.73,-38.56,-42.35,low-1.03,low-1.03,'floor')
  lid('rock',-1.73,1.73,-42.35,rear,low,low,'floor')
  // The remaining timber strips sit on the stone outside the socket.
  for(const s of [-1,1]){
    sweep('cedar',trim,[s*6.39,bank+.08,-37],[s*6.39,bank+.08,-43.04],{ends:true})
    luminaire([s*6.31,bank+.12,-37.04],[s*6.31,bank+.12,-42.97])
  }

  // A box with independent faces allows the mounting board, blocks and
  // supports to cast shadows. Their material has no writing on it.
  const support=[.62,.57,.50], dark=[.175,.158,.123]
  function block(x,y,z,w,h,d,color,material='grit'){
    for(const k of [0,1,2])for(const s of [-1,1]){
      const size=[w,h,d]
      const m=Math.ceil(size[(k+1)%3]*9),n=Math.ceil(size[(k+2)%3]*9)
      patch(material,m,n,(u,v)=>{
        const xyz=[x,y,z]
        xyz[k]+=s*size[k]*.5
        xyz[(k+1)%3]+=(u-.5)*size[(k+1)%3]
        xyz[(k+2)%3]+=(v-.5)*size[(k+2)%3]
        return [...xyz,u*size[(k+1)%3]*.45,v*size[(k+2)%3]*.45]
      },color)
    }
  }
  // The display is raised within the cutting. Blocks support both the
  // fragmented lid and the modern wooden light boxes in the visitor photos.
  block(0,-6.804,-42.76,2.29,1.686,2.84,[.64,.57,.51])
  block(0,-6.115,-44.14,2.31,.31,1.16,[.81,.71,.59])
  block(0,-5.949,-43.22,1.33,.078,2.65,support)
  block(-.28,-5.617,-43.09,.16,.59,.91,support)
  block(0,-5.535,-43.99,.781,.767,1.02,[.057,.042,.037])
  // Split underside along the broken chest. Preserve the opening while
  // blocking sight rays which would otherwise pass through the stone.
  block(0,-5.055,-43.646,.755,.265,.53,[.071,.056,.052])
  for(const s of [-1,1]){
    block(s*1.039,-5.667,-43.61,.173,.597,3.14,[.46,.238,.118],'display')
    for(const x of [.977,1.101]){
      sweep('cedar',trim,[x*s,-5.413,-42.04],[x*s,-5.413,-45.18],{ends:true})
    }
    luminaire([s*1.04,-5.328,-42.06],[s*1.04,-5.328,-45.15])
  }

  // Traced contours on Achilli's photograph (750 by 1000, crop starts at
  // y=390). Broad relief is constrained by the recovered multiview points.
  // Sections are irregular across the width because of the oblique view.
  // Each row: depth, crown, left/centre/right in image, half-width, drop.
  const rows=[
    [-44.51,-4.543,385,21,420,17,453,21,.143,.033],
    [-44.37,-4.542,353,40,411,27,495,42,.302,.082],
    [-44.21,-4.569,329,60,404,40,512,54,.401,.157],
    [-44.05,-4.642,304,76,398,57,531,74,.47,.181],
    [-43.86,-4.727,264,101,387,81,545,93,.558,.219],
    [-43.64,-4.785,232,129,385,101,548,111,.635,.311],
    [-43.43,-4.836,214,156,389,121,552,140,.676,.423],
    [-43.25,-4.886,201,181,354,139,564,161,.689,.471],
    [-43.08,-4.968,195,203,313,168,564,210,.686,.537],
    [-42.82,-5.081,177,246,272,202,538,253,.652,.549],
    [-42.63,-5.195,164,284,241,233,491,323,.625,.522],
    [-42.38,-5.321,132,351,188,319,476,366,.588,.478],
    [-42.17,-5.525,101,427,150,392,442,416,.579,.28],
    [-41.96,-5.702,73,488,101,472,410,521,.586,.166]
  ]
  // Each chipped edge, independently traced. Left and right fragments have
  // different lengths. Do not sample the board or the space between them.
  const cuts=[
    [389,121,0,389,121,0],
    [366,146,.049,431,144,.142],
    [323,187,.117,499,183,.338],
    [303,217,.165,465,231,.412],
    [261,244,.281,412,325,.426],
    [189,332,.393,409,340,.448],
    [123,415,.486],[105,494,.533]
  ]
  function skin(i,t,s,u){
    const [z,h,l,a,m,b,r,c,w,drop]=rows[i].map((x,k)=>lerp(x,rows[i+1][k],t))
    const cut=i<6?[m,b,0]:cuts[i-6].slice(s<0?0:3).map((x,k)=>lerp(x,cuts[i-5][k+(s<0?0:3)],t))
    const x=s*lerp(cut[2],w,u),q=abs(x)/w
    const ridge=(y,dx,dy)=>exp(-(((z-y)/dy)**2+(x/dx)**2))
    const face=.058*ridge(-44.223,.045,.069)+.025*ridge(-44.32,.147,.034)
       +.036*ridge(-43.964,.083,.045)+.021*ridge(-44.1,.047,.03)
    const y=h+face-drop*(.42*q*q+.58*q**5)
    const U=lerp(cut[0],s<0?l:r,u),V=lerp(cut[1],s<0?a:c,u)
    return [x,y,z,U/750,(V+390)/1000]
  }
  for(const s of [-1,1]){
    const last=s>0?10:13
    for(let i=0;i<last;i++){
      const pos=(u,t)=>skin(i,t,s,u)
      patch('j-lid',23,6,pos)
      const broken=(u,t,v)=>{
        const [x,y,z]=pos(u,t)
        const d=.168+.023*sin(z*72+x*39)+.018*cos(z*21)+.039*sin(x*37+z*17)
        return [x-s*v*.009,Math.max(-5.91,y-v*d),z,x+z,v*.17]
      }
      for(const u of (i<6?[1]:[0,1]))patch('grit',6,3,(t,v)=>broken(u,t,v),dark)
      if(i===last-1)patch('grit',22,4,(u,v)=>broken(u,1,v),dark)
      patch('grit',9,4,(u,t)=>broken(u,t,1),dark)
      // The outer flank turns down onto the mounting board.
      patch('grit',6,8,(t,v)=>{
        const [x,y,z]=broken(1,t,1)
        return [x-.015*s*v,lerp(y,-5.91,v),z,z,v*.33]
      },[.24,.211,.19])
    }
  }
  // Isolated piece at the lower right toe.
  patch('j-lid',12,7,(u,v)=>[.411+.19*u,-5.91+(.17+.035*v)*sqrt(1-u*u),-42.19+.24*v,
    lerp(lerp(383,350,v),lerp(436,407,v),u)/750,(390+lerp(429,470,v)+u*u*53)/1000])
  // Faceted fragments of the broken red granite box. The outline of the
  // tilted fragment is independent of the anthropoid lid and the stone dais.
  function chunk(cx,cy,cz,w,h,d,tilt,seed){
    const f=(u,v)=>{
      const a=u*2*PI,noise=sin(5*a+seed)*.056+.033*cos(a*3+seed*7)
      const radial=x=>Math.sign(x)*pow(abs(x),.43)
      const r=(1-.064*v+noise)*(1-.13*v*v)
      const x=radial(cos(a))*w*r/2
      const z=radial(sin(a))*d*r/2
      const y=h*(v-.5)+v*(.084*sin(3*a)+noise*1.7)
      return [cx+x*cos(tilt)+y*sin(tilt),cy+y*cos(tilt)-x*sin(tilt),cz+z]
    }
    const rust=[.42+.045*sin(seed),.343,.312]
    patch('grit',26,18,(u,v)=>[...f(u,v),u*1.6,v*.9],rust)
    for(const end of [0,1])patch('grit',26,8,(u,v)=>{
      const [x,y,z]=f(u,end),[a,b]=f(.5,end),[c,e]=f(0,end)
      return [lerp(x,(a+c)/2,v),lerp(y,(b+e)/2,v),lerp(z,cz,v),u,v*.5]
    },rust)
  }
  // The near end of the broken outer box is tilted across the pit.
  // The camera left flank is cut from DD 52, separate from the wall above.
  const fragment=(u,v)=>{
    const z=-40.16+.07*u-.09*v+.028*cos(13*u+2*v)
    const x=-2.71+1.6*u+.15*v-.064*v*v
    const y=-3.81-.18*u-1.68*v+.042*sin(3*u+.74)
    return [x,y,z,.668+.329*u,.748+.248*v]
  }
  patch('j-west',24,22,fragment)
  const shale=[.225,.16,.117]
  for(const u of [0,1])patch('grit',18,20,(a,v)=>{
    const [x,y,z]=fragment(u,v)
    return [x-a*.18,y-.2*a,z-a*.82]
  },shale)
  patch('grit',24,16,(u,v)=>{
    const [x,y,z]=fragment(u,0)
    return [x-v*.18,y-.2*v+.06*sin(v*PI),z-v*.82]
  },[.58,.438,.32])
  // The broken return rests below the tilted side. Keep its top lower
  // than the face of the lid and bed the heavy fragments into the pit.
  chunk(-1.92,-6.21,-40.43,1.78,2.21,1.08,.01,1)
  chunk(-1.25,-6.96,-39.78,1.71,1.68,1.05,.42,2)
  chunk(-2.1,-6.43,-39.64,.71,1.31,1.07,-.16,3)
  // Physical relief and the photographed silhouette of the fragments
  // displayed on the north ledge. Gaps in paint remain on the wall behind.
  const ledge=bank+.133, x0=4.62
  block(4.83,bank+.063,-39.99,1.84,.134,4.44,support)
  const contour=[[0,110],[.037,88],[.052,116],[.093,80],[.107,89],[.165,105],[.191,103],
    [.244,102],[.252,65],[.314,31],[.413,26],[.481,5],[.504,6],[.519,41],[.549,34],[.574,37],
    [.591,9],[.72,12],[.733,28],[.771,15],[.776,29],[.777,44],[.784,64],[.864,65],
    [.891,57],[.948,65],[.972,69],[.989,31],[1,28]]
  const edgeAt=t=>{
    const k=Math.min(contour.length-2,Math.floor(t))
    const [u,y]=contour[k].map((x,j)=>lerp(x,contour[k+1][j],t-k))
    return [u,y]
  }
  const slab=(t,v)=>{
    const [u,a]=edgeAt(t*(contour.length-1)),y=lerp(a,159,v)
    return [x0+.07*sin(14*u+v*6)+.021*sin(42*u-11*v),ledge+(159-y)*.00975,
      -41.98+u*3.94,.004+.659*u,.747+.251*y/167]
  }
  patch('j-west',112,28,slab)
  for(const t of [0,1])patch('grit',8,16,(u,v)=>{
    const [x,y,z]=slab(t,v)
    return [x+.6*u,y,z]
  },shale)
  patch('grit',112,9,(t,v)=>{
    const [x,y,z]=slab(t,0)
    return [x+.60*v,y+.035*sin(PI*v),z]
  },[.49,.36,.26])
  for(const x of [4.17,5.53])luminaire([x,ledge+.04,-38.03],[x,ledge+.04,-41.98])
}
