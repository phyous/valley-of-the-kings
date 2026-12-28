// Pack four kinds of uninscribed stone for KV9. Input is Chabe01's
// 10 December 2025 frame 1, CC BY-SA 4.0. See notes/kv9-exterior.md.
// Run at the repository root with ImageMagick and the source photograph.
import {execFileSync} from 'node:child_process'

const W=5712,H=4284,N=2048
const raw=execFileSync('magick',['work/kv9/full113.jpg','-auto-orient','-depth','8','rgb:-'],{maxBuffer:W*H*4})
if(raw.length!==W*H*3)throw Error('Unexpected image dimensions')
const scale=W/1400
const atlas=Buffer.alloc(N*N*3)
const integral=new Float64Array(W*H)
for(let y=0;y<H;y++){
  let row=0
  for(let i=W*y;i<W*(y+1);i++){
    row+=.28*raw[i*3]+.57*raw[i*3+1]+.15*raw[i*3+2]
    integral[i]=row+(y?integral[i-W]:0)
  }
}
const clip=x=>Math.min(1,Math.max(0,x))
function sample(i,j,x,y,r,contrast,amount=1){
  const a=Math.round(x*scale),b=Math.round(y*scale)
  const l=Math.max(0,a-r-1),t=Math.max(0,b-r-1),right=Math.min(W-1,a+r),bot=Math.min(H-1,b+r)
  const avg=(integral[bot*W+right]-integral[bot*W+l]-integral[t*W+right]+integral[t*W+l])/((right-l)*(bot-t))
  const rgb=3*(a+b*W)
  const tone=.28*raw[rgb]+.57*raw[rgb+1]+.15*raw[rgb+2]
  for(let k=0;k<3;k++){
    const value=tone+.62*(raw[rgb+k]-tone)
    const ratio=value/Math.max(avg,24)
    atlas[(i+j*N)*3+k]=Math.round(255*clip(.5+amount*contrast*(ratio-1)))
  }
}
for(let i=0;i<1024;i++){
  const u=(i+.5)/1024
  // Measure the cliff skyline in the camera frame. Stop at the edge of
  // the closer bank. Do not include the sky, ridge equipment or visitors.
  for(const side of [0,1]){
    const x=side?1090+306*u:4+267*u
    const floor=side?175+61*u:246-65*u
    const a=Math.round(x*scale)
    let top=34
    while(top<floor-18){
      const rgb=3*(a+W*Math.round(top*scale))
      if(raw[rgb]-raw[rgb+2]>7)break
      top+=.25
    }
    for(let j=0;j<512;j++){
      const v=(j+.5)/512,y=top+3+(floor-top-3)*v
      const radius=Math.min(52,Math.max(3,Math.round((y-top)*scale-.5)))
      sample(i+1024*side,j,x,y,radius,.75)
    }
  }
  for(let j=0;j<512;j++){
    const v=(j+.5)/512
    // A patch of chalk fragments immediately above the left curb.
    sample(i,512+j,5+247*u,267-61*u+(76-37*u)*v,26,.94)
    if(j<128)sample(i+1024,512+j,4+246*u,391-93*u-(31-14*u)*v,29,1.2)
    else if(j<256)sample(i+1024,512+j,1125+267*u,283+83*u-(8+22*u)*(j-128)/128,22,1.03)
    else sample(i+1024,512+j,18+220*u,721+105*(j-256)/256,68,1.04)
  }
}
// Preserve the two runs of limestone separately. Coordinate the material
// with the mortar height estimates produced by tools/approach.mjs.
for(let i=0;i<N;i++){
  const s=(i+.5)/N
  for(const side of [0,1]){
    const along=1.8+11.15*(side?.795:.96)*s
    const mag=14.4/(along+1.45)
    const x=side?707+119*mag:713-160*mag
    const top=side?193+(x-826)*.329:184+(553-x)*.385
    for(let j=0;j<512;j++){
      const drop=(j+.5)*1.72/512
      const y=top+69.2*mag*drop
      const clear=Math.min(y-top,x-1,1398-x,side?Math.abs(y-(1.116*x-621)):200)
      sample(i,1024+j+512*side,x,y,Math.max(5,Math.min(90,Math.floor(clear*2.2))),
        side?.71:.92,clip(clear/9))
    }
  }
}
for(const [side,prefix] of [[2048,''],[640,'start/']]){
  execFileSync('magick',['-size',N+'x'+N,'-depth','8','rgb:-','-resize',side+'x'+side,
    '-quality','90','public/valley/'+prefix+'kv9-field.webp'],{input:atlas})
}
