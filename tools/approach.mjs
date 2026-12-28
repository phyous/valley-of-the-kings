// Pack a scalar material map for Entryway A. The calibration is in pixels
// of a 1400 x 1050 reference frame. See notes/valley-verification.md.
import {execFileSync} from 'node:child_process'

const W=5712,H=4284,w=3072,h=2048,scale=W/1400
const raw=execFileSync('magick',['work/kv9/full113.jpg','-auto-orient','-colorspace','gray','-depth','8','gray:-'],{maxBuffer:W*H*2})
if(raw.length!==W*H)throw Error('Unexpected KV9 reference dimensions')
// Summed area table for local contrast. Omit the cast of the afternoon
// light, especially the diagonal sun boundary across the northern wall.
const integral=new Uint32Array(W*H)
for(let y=0;y<H;y++){
  let row=0
  for(let i=y*W;i<(y+1)*W;i++){
    row+=raw[i]
    integral[i]=row+(y?integral[i-W]:0)
  }
}
const saturate=n=>Math.max(0,Math.min(1,n))
const atlas=Buffer.alloc(w*h,128)
function sample(x,y,r,gain,weight=1){
  const a=Math.round(x*scale),b=Math.round(y*scale)
  if(a<1||a>=W-1||b<1||b>=H-1||weight<=0)return 128
  const l=Math.max(0,a-r-1),t=Math.max(0,b-r-1),right=Math.min(W-1,a+r),bot=Math.min(H-1,b+r)
  const avg=(integral[bot*W+right]-integral[bot*W+l]-integral[t*W+right]+integral[t*W+l])/((right-l)*(bot-t))
  return Math.round(255*saturate(.502+gain*weight*(raw[b*W+a]/Math.max(23,avg)-1)))
}
for(let i=0;i<w;i++){
  const along=1.8+(i+.5)*11.15/w
  const mag=14.40/(along+1.45)
  for(const left of [true,false]){
    const x=left?713-160*mag:707+119*mag
    const coping=left?184+(553-x)*.385:193+(x-826)*.329
    for(let j=0;j<768;j++){
      const down=(j+.5)*4/768
      const y=coping+69.2*mag*down
      const shadow=left?100:Math.abs(y-(1.116*x-621))
      const clearance=Math.min(y-coping-4,1045-y,x-1,1398-x,shadow-2)
      // The curb and visitors are outside the usable wall.
      if(y>602&&x>505&&left||y>1140-x*.696&&left||y>745+(x-810)*.54&&!left)continue
      if(!left&&along>11)continue
      const radius=Math.min(46,Math.max(4,Math.floor(clearance*1.65)))
      atlas[((left?0:768)+j)*w+i]=sample(x,y,radius,1.28,saturate(clearance/13))
    }
  }
}
for(let j=0;j<512;j++)for(let i=0;i<w;i++){
  const v=(j+.5)/512
  // Recessed lintel, overhang and the long retaining wall above it.
  const value=i<768?sample(585+i*205/768,462+v*66,19,1.18):
    i<1408?sample(569+(i-768)*240/640,190+v*215,40,1.24):
    sample(304+(i-1408)*751/1664,144+v*36,28,.76)
  atlas[(1536+j)*w+i]=value
}
execFileSync('magick',['-size',w+'x'+h,'-depth','8','gray:-','-quality','91','public/valley/approach.webp'],{input:atlas})

execFileSync('magick',['-size',w+'x'+h,'-depth','8','gray:-','-resize','768x512','-quality','87','public/valley/start/approach.webp'],{input:atlas})

// Low spatial frequencies for the *uninscribed* cheeks only. Dark mortar
// tends to be recessed. Treat that as a bounded relief cue in millimetres,
// never a depth measurement or a way to assign height to a painted sign.
const cols=448, rows=56,face=Buffer.alloc(4+2*(cols+1)*(rows+1))
face.writeUInt16LE(cols)
face.writeUInt16LE(rows,2)
const smooth=t=>saturate(t)**2*(3-2*saturate(t))
let offset=4
for(let side=0;side<2;side++)for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const z=12.95*i/cols,drop=j*.026
  const u=.008+(.84+z)*(side?.728:.943)/13.79
  const x=Math.floor(w*u),y=Math.floor(768*side+drop*192)
  let total=0,weight=0
  for(let yy=-4;yy<=4;yy++)for(let xx=-5;xx<=5;xx++){
    const k=(6-Math.abs(xx))*(5-Math.abs(yy))
    const value=atlas[Math.max(0,y+yy)*w+x+xx]
    total+=k*Math.min(58,Math.max(-92,value-128))
    weight+=k
  }
  const mortar=Math.tanh(total/weight*.029)
  const variation=5*Math.sin(21*z+.7*side+10*drop)+4*Math.cos(14*drop-17*z)
  const strength=smooth((drop-.015)/.12)*smooth((1.43-drop)/.54)
  face.writeInt8(Math.round((mortar*36+variation)*strength),offset++)
}
const {gzipSync}=await import('node:zlib')
const {writeFileSync}=await import('node:fs')
writeFileSync('public/valley/rubble.bin',gzipSync(face))
