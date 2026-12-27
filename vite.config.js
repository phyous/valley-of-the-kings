import {defineConfig} from 'vite'
export default defineConfig({
  base: './',
  server: {watch:{ignored:['**/work/**']}},
  build: {chunkSizeWarningLimit:650}
})
