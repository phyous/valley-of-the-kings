import {defineConfig} from 'vite'
export default defineConfig({
  base: './',
  server: {watch:{ignored:['**/work/**']}},
  // Keep the engine cacheable across changes to readings and controls.
  build: {
    chunkSizeWarningLimit:650,
    rollupOptions:{output:{manualChunks:{three:['three']}}}
  }
})
