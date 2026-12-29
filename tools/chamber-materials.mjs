// Mineral grain in J. Chabe01, CC BY-SA 4.0. See notes/chamber-j.md.
// Run from the project root with ImageMagick and the upright originals.
// Pixels below refer to a 1050-pixel-wide view. Sample unlettered stone
// only. Divide out the lamp falloff before re-lighting the material.
import {execFileSync} from 'node:child_process'

const size=768,pad=12,N=size*2
const atlas=Buffer.alloc(N*N)
function stone(slot,id,x,y,w,h,contrast){
  const file='work/multiview/originals/full'+id+'.jpg'
  const toPixels=Number(execFileSync('magick',['identify','-format','%w',file]))/1050
  const [W,H,X,Y]=[w,h,x,y].map(n=>Math.round(n*toPixels))
  const raw=execFileSync('magick',[file,'-auto-orient','-crop',W+'x'+H+'+'+X+'+'+Y,'+repage',
    '-colorspace','Gray','-depth','8','gray:-'],{maxBuffer:W*H+4096})
  if(raw.length!==W*H)throw Error(file)
  const stride=W+1,integral=new Float64Array(stride*(H+1))
  for(let j=0;j<H;j++){
    let row=0
    for(let i=0;i<W;i++){
      row+=raw[i+j*W]
      integral[(j+1)*stride+i+1]=row+integral[j*stride+i+1]
    }
  }
  const radius=Math.round(Math.min(W,H)*.19)
  function grain(x,y){
    const i=Math.floor(x*W),j=Math.floor(y*H)
    const l=Math.max(0,i-radius),r=Math.min(W,i+radius+1)
    const t=Math.max(0,j-radius)*stride,b=Math.min(H,j+radius+1)*stride
    const sum=integral[b+r]-integral[b+l]-integral[t+r]+integral[t+l]
    return raw[j*W+i]*(r-l)*(b-t)/(stride*sum)-1
  }
  // Blend opposite margins into a periodic field. Mip levels sample the
  // same material on both sides of every boundary through a padded apron.
  function axis(i){
    const u=((i-pad+.5)/(size-pad*2)+1)%1
    const f=Math.min(1,u*6)
    return [u*.85,f*f*(3-2*f)]
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const [u,a]=axis(i),[v,b]=axis(j)
    const z=(grain(u,v)*a+(a===1?0:grain(u+.85,v)*(1-a)))*b
    const s=b===1?0:(grain(u,v+.85)*a+(a===1?0:grain(u+.85,v+.85)*(1-a)))*(1-b)
    const p=(slot%2*size+i)+(Math.floor(slot/2)*size+j)*N
    atlas[p]=Math.min(255,Math.max(0,Math.round(128+contrast*128*(z+s))))
  }
}
stone(0,250,170,104,270,548,1.12)
stone(1,137,14,436,377,325,1.46)
stone(2,137,618,648,234,124,1.48)
stone(3,261,9,533,185,139,1.19)
execFileSync('magick',['-size',N+'x'+N,'-depth','8','gray:-','-quality','88','src/chamber-stone.webp'],{input:atlas})
