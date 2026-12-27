// Check the deployable files with Node alone, including the edges of each
// multi-tile image. A missing tile should fail the build before publication.
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const root='public/'
const plates=JSON.parse(readFileSync('src/detail.json','utf8'))
const maps={'kv62/front':[2557,1250],'kv62/end':[1330,1250],'kv62/rock':[1280,1280]}

function dimensions(file){
  const data=readFileSync(root+file+'.webp')
  assert.equal(data.readUInt32LE(4)+8,data.length,file)
  assert.equal(data.toString('ascii',8,12),'WEBP',file)
  const type=data.toString('ascii',12,16)
  if(type==='VP8X')return [data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1]
  if(type==='VP8L')return [(data.readUInt16LE(21)&16383)+1,((data.readUInt32LE(21)>>>14)&16383)+1]
  assert.equal(type,'VP8 ',file)
  return [data.readUInt16LE(26)&16383,data.readUInt16LE(28)&16383]
}

const files=(dir)=>readdirSync(root+dir,{recursive:true}).filter(f=>f.endsWith('.webp'))
let tiles=0,medium=0,pixels=0
for(const room of ['kv9','kv17','kv62']){
  const keys=files(room).filter(f=>f!=='thumb.webp').map(f=>room+'/'+f.slice(0,-5))
  const known=[...Object.keys(plates),...Object.keys(maps)].filter(k=>k.startsWith(room+'/'))
  assert.deepEqual(keys.sort(),known.sort())
  for(const key of keys){
    const [baseW,baseH]=maps[key]||dimensions(key)
    const [w,h,a,b]=plates[key]||dimensions(key)
    assert(w>=baseW*2&&h>=baseH*2,key)
    if(!plates[key])continue
    const count=Math.ceil(w/a)*Math.ceil(h/b)
    pixels+=w*h
    assert(count<=256&&a<=1408&&b<=1408,key)
    for(let i=0;i<count;i++){
      const tile='close/'+key+'/'+i
      assert.deepEqual(dimensions(tile),[a+24,b+24],tile)
      tiles++
    }
    if(count>8){
      const half=Math.ceil(w/(2*a))*Math.ceil(h/(2*b))
      for(let i=0;i<half;i++){
        const tile='close/'+key+'/m'+i
        assert.deepEqual(dimensions(tile),[a+24,b+24],tile)
        medium++
      }
    }
  }
  console.log(room,keys.length,'surface textures at least 2× in both dimensions')
}
assert.equal(files('close').length,tiles+medium)
console.log(Object.keys(plates).length,'plates,',tiles,'detail tiles,',medium,'intermediate tiles,',Math.round(pixels/1e6),'megapixels before tile padding')
for(const file of files('finds')){
  const preview=dimensions('finds/'+file.slice(0,-5))
  const object=dimensions('objects/'+file.slice(0,-5))
  assert(object.every((d,i)=>d>=preview[i]*2),file)
}
console.log(files('finds').length,'full-size object and excavation photographs')
