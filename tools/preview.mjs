import { readdirSync,writeFileSync } from 'node:fs'
import {execFileSync} from 'node:child_process'
const dir='public/kv9/'
const names=readdirSync(dir).filter(name=>name.endsWith('.webp')&&name!=='thumb.webp')
const cells=288
execFileSync('magick',['montage',...names.map(n=>dir+n),'-geometry',cells+'x'+cells+'!+0+0','-tile','8x','-quality','78','public/hall.webp'])
writeFileSync('src/hall.json',JSON.stringify({cells,names:names.map(n=>n.slice(0,-5))})+'\n')
