// Read a small render target a frame after it was drawn. Three's own reader
// allocates a buffer and an array for each probe and polls its fence every
// 4 ms, and in Safari every poll is a round trip to the GPU process. Reuse
// both and ask once per frame, before the frame that needs the answer. At
// 60 Hz the answer is rarely there in the very next frame, so don't ask then.
const waiting=new Set()
let epoch=0
// Buffers and fences die with their context. Keep count here: asking the
// context itself is one more wait for that process.
export function contextLost(){epoch++}
export function collect(){
  for(const job of waiting){
    const gone=job.epoch!==epoch
    if(!gone&&performance.now()-job.asked<20)continue
    const {gl,sync}=job,status=gone?gl.WAIT_FAILED:gl.clientWaitSync(sync,0,0)
    if(status===gl.TIMEOUT_EXPIRED)continue
    waiting.delete(job)
    // After a lost context the fence belongs to nobody.
    if(status===gl.WAIT_FAILED){job.reject(Error('Readback interrupted'));continue}
    gl.deleteSync(sync)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,job.slot.buffer)
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,job.slot.pixels)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
    job.resolve(job.slot)
  }
}
export function readback(renderer,target){
  const {width,height}=target,bytes=width*height*4,free=[]
  let gl,alive=true
  return {
    // Resolves to {pixels}. Hand it back with done() to use its storage again.
    read(){
      gl??=renderer.getContext()
      let slot=free.pop()
      while(slot&&slot.epoch!==epoch)slot=free.pop()
      if(!slot){
        slot={buffer:gl.createBuffer(),pixels:new Uint8Array(bytes),epoch}
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER,slot.buffer)
        gl.bufferData(gl.PIXEL_PACK_BUFFER,bytes,gl.STREAM_READ)
      }else gl.bindBuffer(gl.PIXEL_PACK_BUFFER,slot.buffer)
      const previous=renderer.getRenderTarget()
      renderer.setRenderTarget(target)
      gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,0)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
      renderer.setRenderTarget(previous)
      const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
      gl.flush()
      return new Promise((resolve,reject)=>waiting.add({gl,sync,slot,resolve,reject,epoch,asked:performance.now()}))
    },
    done(slot){
      if(alive)free.push(slot)
      else gl.deleteBuffer(slot.buffer)
    },
    dispose(){
      alive=false
      for(const slot of free.splice(0))gl.deleteBuffer(slot.buffer)
    }
  }
}
