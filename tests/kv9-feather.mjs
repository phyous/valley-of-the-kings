// node tests/kv9-feather.mjs  (optionally ENGINE=webkit)
// Render white detail tiles on a black base. Any seam in the actual
// photograph shader is then visible even at a one-pixel corner.
import {chromium,webkit} from 'playwright'
import {fileURLToPath} from 'node:url'

const browser=process.env.ENGINE==='webkit'?await webkit.launch():await chromium.launch({args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  await page.route('http://test/',route=>route.fulfill({contentType:'text/html',
    body:'<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>'}))
  for(const name of ['finish.js','three.module.js','three.core.js']){
    const dir=name==='finish.js'?'../src/':'../node_modules/three/build/'
    await page.route('http://test/'+name,route=>route.fulfill({path:fileURLToPath(new URL(dir+name,import.meta.url))}))
  }
  await page.goto('http://test/')
  await page.evaluate(async()=>{
    const T=await import('three')
    const {finish,slots,tileFeather}=await import('/finish.js')
    const renderer=new T.WebGLRenderer()
    const camera=new T.Camera()
    const tile=192,w=363,h=373 // intentionally partial last row and column
    const target=new T.WebGLRenderTarget(w,h)
    renderer.setRenderTarget(target)
    const solid=v=>{
      const map=new T.DataTexture(Uint8Array.of(v,v,v,255),1,1)
      map.needsUpdate=true
      return map
    }
    const ids=new Float32Array(slots),mask=new Float32Array(slots*4)
    const mat=new T.ShaderMaterial({
      vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position,1.);}',
      fragmentShader:'varying vec2 tex;uniform sampler2D surface;void main(){gl_FragColor=texture2D(surface,tex);}'
    })
    const wrapping={value:0}
    finish(mat,{surface:{value:solid(0)},closeTiles:{value:Array(slots).fill(solid(255))},
      plateSize:{value:new T.Vector4(w,h,tile,tile)},tileIds:{value:ids},feather:{value:mask},
      detailed:{value:true},tileScale:{value:1},wrapping})
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat)
    const data=new Uint8Array(w*h*4)
    const pixel=(x,y)=>data[4*((h-y-1)*w+x)]
    for(const wrap of [0,1,2])for(let set=0;set<16;set++){
      wrapping.value=wrap
      ids.fill(-1)
      for(let i=0;i<4;i++)if(set&(1<<i))ids[8-2*i]=i // sparse, unordered slots
      tileFeather(ids,mask,2,2,wrap===1)
      renderer.render(mesh,camera)
      renderer.readRenderTargetPixels(target,0,0,w,h,data)
      function check(x,y,expected){
        const got=pixel(x,y)
        if(Math.abs(got-expected)>1)throw Error(`wrap=${wrap}, tiles=${set.toString(2)}, (${x},${y}) expected ${expected}, got ${got}`)
      }
      for(let i=0;i<4;i++){
        const x=i%2,y=i>>1,v=ids.includes(i)?255:0
        check(x*tile+80,y*tile+80,v)
        if(wrap!==1)check(x*(w-1),y*(h-1),v)
        check(tile-1+x,tile-1+y,set===15?255:0)
        // Shared spans stay sharp outside the corner. A missing neighbour
        // fades to half intensity about 34 pixels inside its border.
        check(tile-1+x,y*tile+80,ids.includes(i^1)?v:0)
        check(x*tile+80,tile-1+y,ids.includes(i^2)?v:0)
        if(v&&!ids.includes(i^1))check(tile-34+67*x,y*tile+80,125)
        if(v&&!ids.includes(i^2))check(x*tile+80,tile-34+67*y,125)
      }
      for(let y=0;y<h;y++){
        check(tile,y,pixel(tile-1,y))
        if(wrap===1)check(0,y,pixel(w-1,y))
      }
      for(let x=0;x<w;x++){
        check(x,tile,pixel(x,tile-1))
        if(wrap===1)check(x,0,pixel(x,h-1))
      }
    }
  })
  console.log('Tile joins passed for all 16 residency patterns in clamp, repeat and mirror modes.')
}finally{
  await browser.close()
}
