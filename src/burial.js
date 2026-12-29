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
      if(tone){
        const [red,green,blue,k=0]=typeof tone==='function'?tone(u,v):tone
        b.tint.push(red,green,blue,k)
      }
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
    front('rock',edge,3.24*s,X,bank,y0)
    front('rock',edge,1.34*s,3.24*s,y0,low)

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
    front('rock',rear,2.39*s,X,bank,low)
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
  front('rock',-42.67,-1.24,1.24,-6.45,low)

  // The board sits on the limestone shelf continuous with both sides of
  // the court. Share each chipped lip between the top and its cut face.
  // Measurements from the registered cameras, see notes/chamber-j.md.
  const shelf=-5.98, toe=-41.38, near=-38.58, pit=low-1.03
  const chalk=[.47,.408,.342,3],flake=[.39,.326,.264,3]
  patch('grit',40,64,(u,v)=>[lerp(-1.24,1.24,u),lerp(shelf,-5.97,v),lerp(-42.68,-47.28,v)],chalk)
  // A fixed, angular fracture field. The exported light samples and
  // geometry on the visitor's device must agree vertex for vertex.
  function chip(x,y){
    let h=Math.imul(x,374761393)+Math.imul(y,668265263)
    h=Math.imul(h^(h>>>13),1274126177)
    return h/2147483648
  }
  function faults(u,v){
    const x=Math.floor(u),y=Math.floor(v)
    return lerp(lerp(chip(x,y),chip(x+1,y),u-x),lerp(chip(x,y+1),chip(x+1,y+1),u-x),v-y)
  }
  function relief(u,v){
    return .64*faults(3*u+.6*v,4*v)+.36*faults(8*u,11*v-u)+.25*faults(19*u+3*v,26*v)
  }
  const ends=u=>Math.min(1,u*12,(1-u)*12)
  // Parameterise the full lower floor as a U. At the two inside corners
  // the natural ledge and the face below must agree down to the vertex.
  const wing=(z,s)=>1.57+.07*sin(3*z+s)+.053*relief(z,s)
  const end=x=>toe+.109*relief(x,1)+.04*sin(6*x)
  const shelfAt=(x,z)=>shelf+(.05*relief(x,z)+.012*sin(5*x-z))*
    Math.min(1,Math.max(0,(z+42.35)*2))
  const cut=(u,v)=>{
    const x=lerp(-wing(toe,-1),wing(toe,1),u)
    const z=lerp(end(x),-42.68,v)
    return [x,shelfAt(x,z),z]
  }
  const gouge=(p,u,v,dx,dz)=>{
    const [x,y,z]=p
    const d=.112*relief(x+z,v*1.58)+.069*relief(.31*(x+z),v*4+.085*(x+z))
    const k=(1-v)*Math.min(1,10*v)*d*ends(u)
    return [x+k*dx,lerp(y,pit,v),z+k*dz]
  }
  patch('grit',82,25,cut,chalk)
  patch('grit',82,42,(u,v)=>gouge(cut(u,0),u,v,0,1),flake)
  lid('rock',-3.56,3.56,edge,near,low,low,'floor')
  lid('rock',-1.92,1.92,near,toe-.24,pit,pit,'floor')
  front('rock',near,-1.92,1.92,low,pit)
  for(const s of [-1,1]){
    const back=end(s*wing(toe,s))
    const side=(u,v)=>{
      const z=lerp(near,back,v)
      const x=s*lerp(wing(lerp(near,toe,v),s),3.14+.42*Math.max(0,1-4*v),u)
      return [x,shelfAt(x,z),z]
    }
    patch('grit',32,60,side,chalk)
    patch('grit',32,25,(u,v)=>{
      const [x,,a]=side(u,1)
      const z=lerp(a,-42.68,v)
      return [x,shelfAt(x,z),z]
    },chalk)
    patch('grit',60,42,(u,v)=>gouge(side(0,u),u,v,-s,0),flake)
    patch('grit',32,42,(u,v)=>gouge(side(u,0),u,v,0,1),flake)
    // Rock returns the last half metre alongside the pilasters.
    lid('rock',2.39*s,3.14*s,-42.68,rear,shelf,shelf,'floor')
    // Step back from the fractured riser to the higher, level bench.
    // Vary its width, fracture lines and setback down the length of J.
    const rim=(u)=>{
      const z=lerp(edge,rear,u)
      const fall=.116+.088*relief(z,s)+.071*faults(z,2*s)
      // Leave the two ends of the visitor landing clear of the return.
      const landing=.4*Math.min(1,Math.max(0,(z+39.03)/.59))
      return [s*(2.84+landing+(.15-.09*landing)*relief(z,s)*ends(u)),bank-fall*ends(u),z]
    }
    patch('grit',132,42,(u,v)=>{
      const [x,y,z]=rim(u)
      const depth=.11*relief(z,v*1.83)+.076*relief(z*.29,v*3.4+z*.086)
      return [x+s*(depth*Math.min(1,12*v)-.106*v)*ends(u),lerp(y,low-.01,v),z]
    },flake)
    patch('grit',132,44,(u,v)=>{
      const [x,y,z]=rim(u)
      const t=Math.min(1,v*4)
      return [lerp(x,s*6.52,v),lerp(y,bank,t)+.067*relief(v*3.68,z)*t*(1-v)*ends(u),z]
    },chalk)
    // Skirting and light channels run along the floor of the rear bays.
    for(const [a,b,z] of [[2.39,3.94,-43.125],[3.94,5.16,-42.58],[5.16,6.41,-43.125]]){
      sweep('cedar',trim,[s*a,bank+.057,z],[s*b,bank+.057,z],{axis:'x',ends:true})
      luminaire([s*a,bank+.103,z],[s*b,bank+.103,z],'x')
    }
    sweep('cedar',trim,[s*6.39,bank+.08,-37],[s*6.39,bank+.08,-43.04],{ends:true})
    luminaire([s*6.31,bank+.12,-37.04],[s*6.31,bank+.12,-42.97])
    sweep('cedar',trim,[s*1.19,shelf+.048,-42.61],[s*2.40,shelf+.048,-42.61],{axis:'x',ends:true})
  }

  // A box with independent faces allows the mounting board, blocks and
  // supports to cast shadows. Their material has no writing on it.
  const support=[.51,.45,.375], dark=[.145,.126,.111,1]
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
  // The low conservation board projects beyond the front of K. The
  // yellow support inside the left break and the rear crosspiece carry
  // the lid. Neither fills the opening in the chest.
  block(0,-5.947,-43.29,1.27,.074,2.76,support)
  block(-.337,-5.553,-43.486,.106,.725,.628,[.51,.36,.179])
  block(0,-5.355,-44.16,.75,1.114,.392,[.111,.076,.044])
  for(const s of [-1,1]){
    block(s*.604,-5.887,-43.29,.048,.063,2.77,[.32,.242,.184])
    block(s*1.047,-5.683,-43.75,.218,.595,3.372,[.432,.204,.078,4],'display')
    for(const x of [.972,1.125]){
      sweep('cedar',trim,[x*s,-5.391,-42.04],[x*s,-5.391,-45.44],{ends:true})
    }
    luminaire([s*1.045,-5.329,-42.06],[s*1.045,-5.329,-45.43])
    sweep('cedar',trim,[s*1.201,-5.953,-42.64],[s*1.201,-5.953,-42.022],{ends:true})
    sweep('cedar',trim,[s*1.201,-5.953,-42.022],[s*1.201,-5.801,-42.022],{axis:'y',ends:true})
    // Recessed fasteners on the end grain of the lighting channel.
    for(const x of [.977,1.116])for(const y of [-5.434,-5.651,-5.874]){
      block(s*x,y,-42.062,.016,.017,.006,[.056,.031,.013],'display')
    }
  }
  // Two adjustable heads just inside the south pier.
  block(-1.164,-4.442,-42.814,.052,1.974,.057,[.119,.058,.027],'display')
  for(const [x,y] of [[-1.10,-3.526],[-1.08,-3.734]]){
    block(x,y,-42.814,.148,.018,.017,[.083,.064,.052],'display')
    block(x+.076,y,-42.814,.058,.08,.066,[.113,.101,.091],'display')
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
    [366,146,.114,431,144,.279],
    [323,187,.185,499,183,.492],
    [303,217,.238,465,231,.442],
    [261,244,.327,412,325,.341],
    [189,332,.413,409,340,.448],
    [123,415,.457],[105,494,.481]
  ]
  function skin(i,t,s,u){
    const [z,h,l,a,m,b,r,c,w,drop]=rows[i].map((x,k)=>lerp(x,rows[i+1][k],t))
    const cut=i<6?[m,b,0]:cuts[i-6].slice(s<0?0:3).map((x,k)=>lerp(x,cuts[i-5][k+(s<0?0:3)],t))
    const jagged=Math.min(1,Math.max(0,i+t-6)*2)*(1-u)*relief(z*1.9,s+z*.64)
    const x=s*lerp(cut[2],w,u)+.031*jagged,q=abs(x)/w
    const ridge=(y,dx,dy)=>exp(-(((z-y)/dy)**2+(x/dx)**2))
    const face=.058*ridge(-44.223,.045,.069)+.025*ridge(-44.32,.147,.034)
       +.036*ridge(-43.964,.083,.045)+.021*ridge(-44.1,.047,.03)
    const wrist=s>0?Math.max(0,i+t-8)*.5:0
    const chest=.164*ridge(-43.09,.464,.643)
    const y=h+face-drop*(.42*q*q+.58*q**5)-.187*wrist+.026*jagged-chest
    const U=lerp(cut[0],s<0?l:r,u),V=lerp(cut[1],s<0?a:c,u)
    return [x,y,z+.021*jagged+wrist*(.248-.136*u),U/750,(V+390)/1000]
  }
  for(const s of [-1,1]){
    const last=s>0?10:13
    for(let i=0;i<last;i++){
      const pos=(u,t)=>skin(i,t,s,u)
      patch('j-lid',23,6,pos)
      const broken=(u,t,v)=>{
        const [x,y,z]=pos(u,t)
        const d=.206+.062*relief(z*2,x*2)+.014*sin(x*37+z*17)
        return [x*(1-.057*v)+.012*relief(x,z)*v,Math.max(-5.91,y-v*d),z,x+z,v*.17]
      }
      for(const u of (i<6?[1]:[0,1]))patch('grit',6,3,(t,v)=>broken(u,t,v),dark)
      if(i===last-1)patch('grit',23,3,(u,v)=>broken(u,1,v),dark)
      if(!i)patch('grit',23,3,(u,v)=>broken(u,0,v),dark)
      patch('grit',23,6,(u,t)=>broken(u,t,1),dark)
      // The outer flank turns down onto the mounting board.
      patch('grit',6,8,(t,v)=>{
        const [x,y,z]=broken(1,t,1)
        return [x-.015*s*v,lerp(y,-5.91,v),z,z,v*.33]
      },[.175,.157,.135,1])
    }
  }
  // Isolated piece at the lower right toe.
  const toePiece=(u,v)=>[.387+.214*u,-5.91+(.17+.035*v)*sqrt(1-u*u),-42.19+.24*v+.027*relief(u,v),
    lerp(lerp(383,350,v),lerp(436,407,v),u)/750,(390+lerp(429,470,v)+u*u*53)/1000]
  patch('j-lid',12,7,toePiece)
  const toeCut=(u,v,t)=>{
    const [x,y,z]=toePiece(u,v)
    return [x+.106*t*(1-u),lerp(y,-5.91,t),z]
  }
  for(const v of [0,1])patch('grit',12,4,(u,t)=>toeCut(u,v,t),dark)
  patch('grit',7,4,(v,t)=>toeCut(0,v,t),dark)
  // Granite corner at camera left. Sections run clockwise from the
  // rough outer fracture across the lip, down into the concave return
  // and out to the back. This is one deep stone, with a narrow foot.
  const granite=[.213,.165,.129,1]
  function corner(u,v){
    const a=Math.min(1,v*10),b=Math.min(1,(1-v)*9)
    const face=-40.04+.07*v+.068*sin(5*v)+.064*(1-a)+.032*(1-b)
    const left=-2.73-.081*sin(3.6*v)+.158*(1-b)+.112*(1-a)
    const lip=-1.63+.087*v-.076*sin(5*v)-.135*faults(6*v,1)
    const foot=.282*Math.max(0,1-6*v)
    const side=-1.525+.104*v+foot-.178*(1-b)-.235*sin(PI*v)
    const section=[
      [left+.143,face-.018],[lerp(left,lip,.55),face+.025],[lip-.127,face],
      [lip-.04-.091*(1-b),face-.051],[side+.023,face-.335],[side+.112,face-.798],
      [side+.176,face-1.248],[side+.096,face-1.502],[left+.15,face-1.387],
      [left+.016,face-1.24],[left-.035,face-.34],[left+.025,face-.099]
    ]
    const i=Math.floor(u)%section.length,t=u-Math.floor(u)
    const p=section[i],q=section[(i+1)%section.length]
    const x=lerp(p[0],q[0],t)
    const z=lerp(p[1],q[1],t)-.083*(1-b)
    const weather=relief(x+z,v*1.95)
    const y=lerp(-6.012,-3.72,v)-.143*(x+2.5)+.078*(z+40.3)+.035*weather
    return [x+.038*weather,y,z+.045*relief(z-x,v*1.90)]
  }
  for(let i=0;i<12;i++){
    patch('grit',9,48,(u,v)=>corner(i+u,v),(u,v)=>{
      const t=i+u,inside=Math.max(0,Math.min(t-2.61-.29*relief(v,1),7.8-t,1))
      const shade=1-inside*(.68+.21*sin(PI*v))*Math.min(1,(1-v)*10)
      return [granite[0]*shade,granite[1]*shade,granite[2]*shade,1]
    })
    for(const v of [0,1])patch('grit',9,12,(u,t)=>{
      const [x,y,z]=corner(i+u,v)
      return [lerp(x,-2.2,t),lerp(y,v?-3.69:-6.114,t),lerp(z,-40.81,t)]
    },granite)
  }
  // The second piece lies diagonally in the socket in the foreground.
  // Trace an angular section across the broken faces. The near ridge
  // rises towards the rail, exposing the wider face to the right.
  const profile=[[.97,-.87],[1,-.42],[.963,.64],[.942,.94],[.864,1],
    [.02,.99],[-.73,.914],[-.96,.812],[-1,-.074],[-.86,-.983],[.816,-1]]
  function fragment(cx,cy,cz,w,h,d,angle,tone,drift){
    const count=profile.length*9
    const section=(u,v)=>{
      const t=u*profile.length,i=Math.floor(t)
      const p=profile[i%profile.length],q=profile[(i+1)%profile.length]
      const shoulder=1-.034*(abs(2*v-1)**10)
      const x=lerp(p[0],q[0],t-i)*w*shoulder*.5,y=lerp(p[1],q[1],t-i)*h*shoulder*.5
      const j=relief(x+v,y-v)
      const height=y*cos(angle)+x*sin(angle)
      return [cx+x*cos(angle)-y*sin(angle)+drift*v+.019*j,
        cy+height+1.13*drift*(v-.5)+.028*j+Math.min(0,height)*.5,
        cz+(v-.5)*d+.018*j+.089*x-.116*y]
    }
    patch('grit',count,34,section,tone)
    for(const v of [0,1])patch('grit',count,15,(u,t)=>{
      const [x,y,z]=section(u,v)
      return [lerp(x,cx+drift*v,t),lerp(y,cy,t),lerp(z,cz+(v-.5)*(d+.079),t)]
    },tone)
  }
  fragment(-.91,-6.063,-39.595,2.14,2.19,2.116,.724,[.365,.293,.228,2],.207)
  fragment(-1.514,-5.831,-42.109,.44,.32,.88,-.33,[.45,.384,.324,2],-.06)
  fragment(-1.78,-5.926,-41.346,.643,.395,.461,.39,granite,.02)
  const shale=[.225,.16,.117,1]

  // Hollow fragments on the north bench. Trace the two walls separately
  // in DD54. Coordinates are percent of crop width and rows out of 167.
  // Each entry gives the surviving top edge, then the two margins of
  // the hole where present. The rear stones show through this opening.
  const ledge=bank+.096
  block(4.79,bank+.039,-39.47,1.86,.114,3.33,support)
  const nearWall=[
    [0,130],[3,120],[5,117],[9,78],[11,77],[12,87],[16,97],[18,102],
    [23,95],[24,101],[28,68],[31,30],[36,30],[38,35],[38.4,63],
    [39,97],[39.3,108],[40,110],[43,109],[43.5,95],
    [44,91],[44.4,79],[45,49],[48,49],[52,52],
    [54,48,131,131],[59,48,123,134],[62,49,117,138],[65,52,111,145],
    [66,48,103,148],[68,47,105,152],[70,49,103,147],[74,54,101,140],
    [78,59,94,136],[80,64,97,132],[81,64,95,120],[85,64,110,117],
    [89,65,114,114],[91,80],[94,79],[97,76],[98,35],[100,30]]
  const farWall=[
    [21,88,92],[23,54,69],[25,51,63],[29,39,46],[31,28,29],[36,28,29],
    [41,25,33],[43,22,33],[48,4,26],[51,4,22],[51.5,31,36],[55,31,37],
    [56,6,41],[60,6,43],[66,7,41],[72,8,43],[73,23,46],[75,20,48],
    [76,16,50],[78,14,52],[80,24,54],[83,11,46],[91,12,16]]
  function boxWall(outline,x,z0,length,scale,thickness,rear){
    const core=rear?[.068,.045,.03,1]:[.143,.094,.063,1]
    // Divide the entire front at the same number of vertices. The two
    // strips meet below the shoulder wherever no opening survives.
    const levels=outline.map(([u,top,a,b])=>{
      const seam=a??lerp(top,159,.57)
      return [u,top,seam,b??seam,159]
    })
    function point(i,t,v,k){
      const p=levels[i],q=levels[i+1]
      const u=lerp(p[0],q[0],t)
      const edge=n=>lerp(p[n],q[n],t)
      const row=lerp(edge(k),edge(k+1),v)
      const height=(159-row)*scale
      const z=z0+u*.01*length
      const grain=relief(z,height)
      const rim=Math.max(0,1-Math.abs(row-edge(1))/6)
      const fracture=Math.max(0,1-Math.min(abs(row-edge(2)),abs(row-edge(3)))/4)
      const gap=Math.min(1,(edge(3)-edge(2))/9)
      const offset=.058*grain+.02*faults(z*7,height*5)+.044*rim+.041*fracture*gap
      return [x+.0016*u+offset,ledge+height,z,.004+.00659*u,.747+.251*row/167]
    }
    for(let i=0;i<levels.length-1;i++){
      const a=levels[i],b=levels[i+1]
      const hole=a[2]!==a[3]||b[2]!==b[3]
      const n=Math.max(2,Math.ceil(Math.abs(b[0]-a[0])*1.9))
      for(const k of [1,3]){
        const face=(u,v)=>point(i,u,v,k)
        const back=(u,v,d)=>{
          const [x,y,z]=face(u,v)
          return [x+thickness*d,y,z]
        }
        if(rear&&k===3)patch('grit',n,15,face,core)
        else patch('j-west',n,15,face)
        patch('grit',n,15,(u,v)=>back(u,v,1),core)
        if(k===1)patch('grit',n,5,(u,t)=>back(u,0,t),granite)
        if(hole)patch('grit',n,5,(u,t)=>back(u,k===1?1:0,t),core)
        if(!i||i===levels.length-2)patch('grit',15,5,(v,t)=>back(i?1:0,v,t),core)
      }
    }
  }
  boxWall(nearWall,4.142,-40.74,2.68,.00694,.188,false)
  boxWall(farWall,5.265,-41.43,3.34,.00824,.16,true)
  // Unphotographed short returns are broken granite, without inscriptions.
  for(const s of [-1,1]){
    const z=s<0?-40.69:-38.14
    const lip=(u,v)=>{
      const step=s<0?.19+.123*faults(u*4,2):.68-.37*u+.114*faults(u*7,3)
      return [4.33+u*1.14,ledge+step,z-s*.17*v+.024*relief(u,v)]
    }
    patch('grit',31,6,lip,granite)
    for(const t of [0,1])patch('grit',31,14,(u,v)=>{
      const [x,y,z]=lip(u,t)
      return [x,lerp(y,ledge,v),z]
    },shale)
    const end=-39.47+s*1.62
    block(4.79,ledge+.047,end,1.84,.115,.056,[.35,.155,.061,4],'display')
    luminaire([3.92,ledge+.036,end-.081*s],[5.66,ledge+.036,end-.081*s],'x')
  }
  for(const x of [3.89,5.68]){
    block(x,ledge+.047,-39.47,.056,.115,3.21,[.35,.155,.061,4],'display')
    const a=x+(x>5?-.08:.08)
    luminaire([a,ledge+.036,-37.99],[a,ledge+.036,-40.97])
  }
}
