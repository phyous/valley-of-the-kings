import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join,relative} from 'node:path'

// The entry valley and the tracks used from KV9 are part of the walk.
// Skip unrelated tombs, museum models, scan viewers and QA material.
function included(path){
  if(/^assets\/(kv17|kv62|specimen)-/.test(path))return false
  return /^(assets|valley|kv9|close\/kv9|grounds\/kv9|parallax|music)\//.test(path)
    || /^(archive\/(kv9-\d+|ink|kv62-10)|kv(17|62)\/thumb|kv62\/limestone|hall)\.webp$/.test(path)
    || /^(light\/kv9(-ancient)?\.bin|scarab\.svg|notices\.txt)$/.test(path)
}
const digest=data=>createHash('sha256').update(data).digest('hex')
const entry=(file,data)=>[file,data.length,digest(data)]

export function hdTour(dataset){
  return {
    name:'kv9-offline-pack',apply:'build',enforce:'post',
    writeBundle({dir}){
      const files=readdirSync(dir,{recursive:true,withFileTypes:true})
        .filter(file=>file.isFile())
        .map(file=>relative(dir,join(file.parentPath,file.name)).replaceAll('\\','/'))
        .filter(included).sort().map(path=>entry(path,readFileSync(join(dir,path))))
      const worker=readFileSync('tools/kv9-worker.js','utf8')
      const html=readFileSync(join(dir,'index.html'),'utf8')
      const version=digest(JSON.stringify({dataset,files,worker,html})).slice(0,24)
      const size=files.reduce((n,[,bytes])=>n+bytes,0)+Buffer.byteLength(html)
      // A tiny descriptor keeps the manifest and worker off the startup path.
      const shell=Buffer.from(html.replace('</head>',`<meta name="kv9-pack" content="${version},${size}">\n</head>`))
      writeFileSync(join(dir,'index.html'),shell)
      files.unshift(entry('index.html',shell))
      writeFileSync(join(dir,`kv9-pack-${version}.json`),JSON.stringify({version,files}))
      writeFileSync(join(dir,`kv9-worker-${version}.js`),`const dataset=${JSON.stringify(dataset)}, version='${version}'\n`+worker)
    }
  }
}
