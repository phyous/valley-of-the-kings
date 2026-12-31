import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {defineConfig} from 'vite'
import {hdTour} from './tools/hd-build.mjs'
// The filenames of numbered tiles stay fixed when a photograph is
// re-registered. Keep the atlas, its manifest, light fields and the tile
// pyramid in one browser cache generation on static hosts.
const data=createHash('sha256')
for(const name of ['src/detail.json','src/hall.json','src/entries.json'])
  data.update(readFileSync(name))
for(const dir of ['kv9','kv17','kv62','light','valley','close']){
  for(const file of readdirSync('public/'+dir,{recursive:dir==='close'}).sort())
    if(/\.(webp|bin)$/.test(file))data.update(readFileSync('public/'+dir+'/'+file))
}

const dataset='?v='+data.digest('hex').slice(0,12)
export default defineConfig({
  plugins:[hdTour(dataset)],
  // VITE_TELEMETRY=1 builds the private preview. The constant is folded
  // here, so an ordinary build drops the whole module.
  define:{
    'import.meta.env.VITE_DATASET':JSON.stringify(dataset),
    'import.meta.env.VITE_TELEMETRY':JSON.stringify(process.env.VITE_TELEMETRY||'')
  },
  base: './',
  server: {watch:{ignored:['**/work/**']}},
  // Keep the engine cacheable across changes to readings and controls.
  build: {
    chunkSizeWarningLimit:650,
    rollupOptions:{output:{manualChunks:{three:['three']}}}
  }
})
