// Render a north-up orthographic relief from the same field as the valley.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
const grid=gunzipSync(readFileSync('public/valley/ground.bin'))
const data=new Int16Array(grid.buffer,grid.byteOffset,513**2)
const paths=JSON.parse(readFileSync('public/valley/paths.json'))
const W=1200,H=994
const pixels=Buffer.alloc(W*H*3)
const clamp=n=>Math.max(0,Math.min(255,n))
function sample(x,z){
  const a=(x/W-.5)*380+256,b=(z/H-.5)*315+256
  const i=Math.floor(b)*513+Math.floor(a),u=a%1,v=b%1
  return ((data[i]*(1-u)+data[i+1]*u)*(1-v)+(data[i+513]*(1-u)+data[i+514]*u)*v)/200
}
for(let i=0;i<W*H;i++){
  const x=i%W,z=Math.floor(i/W),h=sample(x,z)
  const dx=(sample(x+2,z)-sample(x-2,z))/.65, dz=(sample(x,z+2)-sample(x,z-2))/.65
  const light=(.55*dx+.66*dz+.51)/Math.hypot(dx,dz,1)
  const v=95+light*49+Math.min(h*.78,43)+Math.random()*12-6-(Math.abs(h/3-Math.round(h/3))<.018?22:0)
  pixels[i*3]=clamp(v*1.16);pixels[i*3+1]=clamp(v*.93);pixels[i*3+2]=clamp(v*.66)
}
const tmp='work/ext/map'
writeFileSync(tmp+'.ppm',Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),pixels]))
const d=paths.map(line=>'M'+line.map(([x,z])=>((x+155)*W/190).toFixed(1)+' '+((z+13.75)*H/157.5).toFixed(1)).join(' L')).join(' ')
writeFileSync(tmp+'.svg',`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><path d="${d}" stroke="#48321b" fill="none" stroke-width="10" stroke-linecap="round"/><path d="${d}" stroke="#f3cd91" fill="none" stroke-width="5" stroke-linecap="round"/></svg>`)
execFileSync('magick',[tmp+'.ppm','-background','none',tmp+'.svg','-composite','-quality','90','public/valley/map.webp'])
