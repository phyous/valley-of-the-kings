import { readdirSync,writeFileSync } from 'node:fs'
import {execFileSync} from 'node:child_process'
const dir='public/kv9/'
const names=readdirSync(dir).filter(name=>name.endsWith('.webp')&&name!=='thumb.webp')
const cells=288,cols=Math.ceil(Math.sqrt(names.length))
execFileSync('magick',['montage',...names.map(n=>dir+n),'-geometry',cells+'x'+cells+'!+0+0','-tile',cols+'x','-quality','78','public/hall.webp'])
writeFileSync('src/hall.json',JSON.stringify({cells,cols,names:names.map(n=>n.slice(0,-5))})+'\n')
