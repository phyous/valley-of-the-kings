import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {defineConfig} from 'vite'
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

export default defineConfig({
  define:{'import.meta.env.VITE_DATASET':JSON.stringify('?v='+data.digest('hex').slice(0,12))},
  base: './',
  server: {watch:{ignored:['**/work/**']}},
  // Keep the engine cacheable across changes to readings and controls.
  build: {
    chunkSizeWarningLimit:650,
    rollupOptions:{output:{manualChunks:{three:['three']}}}
  }
})
