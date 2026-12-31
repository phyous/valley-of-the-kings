// WebKit can run a substantial part of ImageBitmap decoding on the
// calling thread. Transfer ownership of the pixels, never a second copy.
let canvas,ctx,running=0
// A turn can make a dozen queued photographs obsolete. Take two at a time
// and forget a cancelled one before it costs a decode.
const queue=[]
self.onmessage=({data})=>{
  if(data.cancel!==undefined){
    const i=queue.findIndex(job=>job.id===data.cancel)
    if(i>=0)queue.splice(i,1)
    return
  }
  queue.push(data)
  next()
}
function next(){
  while(running<2&&queue.length){
    running++
    decode(queue.shift()).finally(()=>{running--;next()})
  }
}
async function decode({id,blob,flip,raw,half}){
  try{
    const image=await createImageBitmap(blob,{
      imageOrientation:flip?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'
    })
    if(raw){
      try{
        const width=half?image.width>>1:image.width,height=half?image.height>>1:image.height
        canvas??=new OffscreenCanvas(width,height)
        if(canvas.width!==width)canvas.width=width
        if(canvas.height!==height)canvas.height=height
        ctx??=canvas.getContext('2d',{willReadFrequently:true})
        ctx.globalCompositeOperation='copy'
        ctx.imageSmoothingQuality='high'
        ctx.drawImage(image,0,0,width,height)
        const data=new Uint8Array(ctx.getImageData(0,0,width,height).data.buffer)
        self.postMessage({id,image:{data,width,height}},[data.buffer])
        image.close()
        return
      }catch{
        // Some WebKit versions support workers but not a readable 2D canvas.
        canvas=ctx=null
      }
    }
    if(half){
      const small=await createImageBitmap(image,{
        resizeWidth:image.width>>1,resizeHeight:image.height>>1,resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'
      })
      image.close()
      self.postMessage({id,image:small},[small])
      return
    }
    self.postMessage({id,image},[image])
  }catch{
    self.postMessage({id})
  }
}
