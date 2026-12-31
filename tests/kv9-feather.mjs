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
    const opacity=new Float32Array(slots),corners=new Float32Array(slots*4)
    const mat=new T.ShaderMaterial({
      vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position,1.);}',
      fragmentShader:`varying vec2 tex;uniform sampler2D surface;uniform int testField;
        void main(){
          gl_FragColor=texture2D(surface,tex);
          if(testField==1)gl_FragColor.r=captureBalance.r;
          if(testField==2)gl_FragColor.r=reliefSlope.r;
        }`
    })
    const wrapping={value:0},previousGrid={value:false},tileScale={value:1}
    const testField={value:0},groundMix={value:0},parallaxMix={value:0}
    const closeTiles={value:Array(slots).fill(solid(255))}
    finish(mat,{surface:{value:solid(0)},closeTiles,
      plateSize:{value:new T.Vector4(w,h,tile,tile)},tileIds:{value:ids},feather:{value:mask},
      tileOpacity:{value:opacity},tileCorners:{value:corners},
      plaster:{value:solid(255)},parallax:{value:solid(255)},hasGround:{value:true},hasParallax:{value:true},
      testField,groundMix,parallaxMix,
      detailed:{value:true},previousGrid,tileScale,wrapping})
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat)
    const data=new Uint8Array(w*h*4)
    const pixel=(x,y)=>data[4*((h-y-1)*w+x)]
    function draw(){
      renderer.render(mesh,camera)
      renderer.readRenderTargetPixels(target,0,0,w,h,data)
    }
    // Simulate four neighbours whose network/decode requests finished at
    // different times. Also keep the binary cases as settled regressions.
    for(const alpha of [[1,1,1,1],[.18,.86,.47,.69],[1,.35,0,.74]])
    for(const wrap of [0,1,2])for(let set=0;set<16;set++){
      wrapping.value=wrap
      ids.fill(-1)
      for(let i=0;i<4;i++){
        if(set&(1<<i))ids[8-2*i]=i // sparse, unordered slots
        opacity[8-2*i]=alpha[i]
      }
      tileFeather(ids,mask,2,2,wrap===1,opacity,corners)
      draw()
      function check(x,y,expected){
        const got=pixel(x,y)
        if(Math.abs(got-expected)>1)throw Error(`wrap=${wrap}, tiles=${set.toString(2)}, alpha=${alpha}, (${x},${y}) expected ${expected}, got ${got}`)
      }
      const value=i=>ids.includes(i)?255*alpha[i]:0
      for(let i=0;i<4;i++){
        const x=i%2,y=i>>1,v=value(i)
        check(x*tile+80,y*tile+80,v)
        if(wrap!==1)check(x*(w-1),y*(h-1),v)
        check(tile-1+x,tile-1+y,set===15?255*Math.min(...alpha):0)
        // Shared spans stay sharp outside the corner. A missing neighbour
        // fades to half intensity about 34 pixels inside its border.
        check(tile-1+x,y*tile+80,Math.min(v,value(i^1)))
        check(x*tile+80,tile-1+y,Math.min(v,value(i^2)))
        if(v&&!ids.includes(i^1))check(tile-34+67*x,y*tile+80,125*alpha[i])
        if(v&&!ids.includes(i^2))check(x*tile+80,tile-34+67*y,125*alpha[i])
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
    // Both directions of a grid switch. The four native pages have
    // different intensities so swapped slot numbers are detectable.
    wrapping.value=0
    previousGrid.value=true
    for(const native of [true,false]){
      tileScale.value=native?1:.5
      ids.fill(-1)
      opacity.fill(1)
      for(let i=0;i<4;i++){
        if(native||!i)ids[i]=i
        if(!native||!i)ids[9-i]=256+i
        closeTiles.value[i]=solid(60+i*10)
        closeTiles.value[9-i]=solid(150+i*20)
      }
      const width=native?2:1
      for(const amount of [0,.25,.5,.75,1]){
        // A partly faded previous grid also has to agree at its corners.
        for(let i=0;i<4;i++)opacity[9-i]=1-amount*(i+1)/4
        opacity.fill(amount,0,4)
        tileFeather(ids,mask,width,width,false,opacity,corners)
        tileFeather(ids,mask,3-width,3-width,false,opacity,corners,256)
        draw()
        for(let i=0;i<4;i++){
          const old=(native?150:150+i*20)*opacity[native?9:9-i],next=native?60+i*10:60
          const got=pixel(80+(i%2)*tile,80+(i>>1)*tile)
          if(Math.abs(got-(old+(next-old)*amount))>1)throw Error('Unexpected grid switch at '+i+' alpha '+amount+': '+got)
          if(!native){
            const corner=pixel(tile-1+(i%2),tile-1+(i>>1))
            const expected=(150+i*20)*opacity[6]*(1-amount)+60*amount
            if(Math.abs(corner-expected)>1)throw Error('Outgoing corner mismatch at '+i)
          }
        }
      }
    }
    previousGrid.value=false
    for(const amount of [0,.25,.5,.75,1]){
      groundMix.value=parallaxMix.value=amount
      testField.value=1
      draw()
      if(Math.abs(pixel(80,80)-255*(1-.155*amount))>1)throw Error('ground transition')
      testField.value=2
      draw()
      if(Math.abs(pixel(80,80)-255*.498*amount)>1)throw Error('parallax transition')
    }
  })
  console.log('Settled and fading tile joins passed for all 16 residency patterns in clamp, repeat and mirror modes. Grid switches, ground and parallax fades passed.')
}finally{
  await browser.close()
}
