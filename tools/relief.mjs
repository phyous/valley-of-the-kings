import sharp from 'sharp'
const col=n=>n<0?'none':`rgb(${n},${n},${n})`
for (const [name,width] of [['front',2557],['end',1330]]) {
  let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="1250"><rect width="100%" height="100%" fill="#777"/></svg>`.slice(0,-6)
  const path=(d,fill=155,stroke=74,sw=3)=>s+=`<path fill="${col(fill)}" stroke="${col(stroke)}" stroke-width="${sw}" d="${d}"/>`
  const rect=(x,y,w,h,rx=2,f=150,st=82,t=3)=>s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${col(f)}" stroke="${col(st)}" stroke-width="${t}"/>`
  const start=(t)=>s+=`<g transform="${t}">`
  const end=()=>s+='</g>'
  function djed(x,y,w,h){
    start(`translate(${x} ${y})scale(${w/100} ${h/200})`)
    path('M29 7 H71 V104 L88 201 H12 L29 104Z',169)
    for(let k=0;k<4;k++)rect(4,k*24+4,92,12,4,178,88,2)
    for(let k=0;k<4;k++)rect(24,k*6+98,52,4,1,156,93,1)
    end()
  }
  function tyet(x,y,w,h){
    start(`translate(${x} ${y})scale(${w/100} ${h/200})`)
    path('M31 90 Q-15 2 50 1 Q115 2 69 90 Q90 94 88 128 L80 197 H20 L12 128 Q10 94 31 90 M43 90 Q15 15 50 15 Q85 15 57 90Z',165)
    rect(20,86,60,11,3,173)
    rect(31,98,38,101,4,174)
    end()
  }
  const n=name==='front'?24:12
  let unit=(width-14)/n
  rect(0,0,width,1250,0,121,77,12)
  for(let i=0;i<n;i++) (i%2?djed:tyet)(8+i*unit,1004,unit-1,231)
  for(const y of [9,97,993,1237])rect(0,y,width,7,1,150,73,3)
  function nameplate(x,y,scale=1){
    start(`translate(${x} ${y})scale(${scale})`)
    rect(-53,0,106,251,48,116,77,13)
    rect(-53,251,106,9,3,156)
    rect(-26,15,52,52,25,164)
    rect(-27,83,54,90,22,166)
    path('M0 104 V171 M-26 103 H26 M-19 90 L-37 80 L-36 65 M19 90 L37 80 L36 65 M-26 118 L-44 109 L-44 138 M26 118 L44 109 L44 138 M-18 169 L-37 180 M18 169 L37 180',-1,78,4)
    path('M-33 208 H33 Q23 232 0 233 Q-23 232 -33 208Z',181)
    for(const d of [-1,0,1])rect(16*d-3,181,6,18,0,174)
    end()
  }
  for(let i=0;i<(name==='front'?1:5);i++){
    const d=width/2+116*(i-(name==='front'?0:2))
    rect(d-54,105,108,884,0,127,74,4)
    nameplate(d,724,.86)
    nameplate(d,119,.86)
  }
  for(const sign of [1,-1]) {
    start(sign===1?'':'translate('+width+' 0) scale(-1 1)')
    rect(82,108,116,881,0,118,82,6)
    nameplate(138,127,.9)
    if(name==='front'){
      start('translate(815 157)')
      path('M-2 2 Q59 25 128 3 Q194 -12 298 16 L292 31 Q189 12 135 23 T-2 12Z',67)
      path('M6 42 Q80 77 136 48 Q192 11 268 65 Q199 141 126 66 Q62 73 6 42Z',77)
      path('M156 59 Q171 52 184 47 Q182 75 198 81 Q169 80 156 59 M229 51 L253 67 L225 76Q238 65 229 51',177,99,2)
      path('M154 68 Q145 107 37 151 Q-10 166 28 127 Q20 148 45 136 Q127 97 132 60 M181 89 L207 146 L223 91',75,80)
      end()
    }
    // Wing feather relief.
    start(`scale(${name==='front'?1:.615} 1)`)
    path('M55 341 Q567 421 1214 139 L1217 434 Q955 589 75 771Z',173)
    for(let i=0;i<=20;i++){
      const t=i/20, x=t*775+70, y=325*(1-t)+177*t + 60*t*(1-t)
      path(`M${x} ${y+58} L1215 ${144+t*246} Q1198 ${190+t*246} ${x} ${y+94}Z`,158,95)
    }
    for(let i=0;i<48;i++){
      const t = i/48, x=t*1003+91, y=408 - 106*t**3
      path(`M${x} ${y}l18 -5 l${44+80*t} ${148-130*t}l-19 8Z`,161,90,2.3)
      path(`M${x+42+80*t} ${y+147-129*t}l16 -5 l${7+82*t} ${194-140*t}l-21 9Z`,168,92)
    }
    path('M55 357 Q581 454 1121 233 Q819 476 76 478Z',171)
    for(let i=0;i<56;i++)for(let j=0;j<7;j++){
      const x=73+i*16+(j%2)*7, y=367+69*j/6+57*Math.sin(Math.PI*x/1140)-.000155*x*x
      path(`M${x} ${y}q8 22 16 -1`,161,96,1.5)
    }
    end()
    // Raised arm and cuff.
    const reach=name==='front'?645:458
    start(`scale(${reach/650} 1)`)
    path('M0 280 Q228 332 412 302 L545 295 L584 278 L604 270 L593 290 L647 274 Q664 270 660 284 L570 339 L516 338 L214 379 L0 381Z',211,104,5)
    rect(121,301,55,80,3,182)
    rect(487,295,33,56,3,185)
    for (let i=0;i<4;i++)rect(134,309+16*i,31,10,1,134,102,1)
    end()
    end()
  }
  s+='</svg>'
  await sharp(Buffer.from(s),{density:144}).blur(1.1).webp({quality:95,effort:5}).toFile('public/kv62/'+name+'.webp')
}
