// WebKit can run a substantial part of ImageBitmap decoding on the
// calling thread. Transfer ownership of the pixels, never a second copy.
self.onmessage=async({data:{id,blob,flip}})=>{
  try{
    const image=await createImageBitmap(blob,{
      imageOrientation:flip?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'
    })
    self.postMessage({id,image},[image])
  }catch{
    self.postMessage({id})
  }
}
