// Check the deployable files with Node alone, including the edges of each
// multi-tile image. A missing tile should fail the build before publication.
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {passages} from '../src/passages.js'
import {gunzipSync} from 'node:zlib'

const root='public/'
const plates=JSON.parse(readFileSync('src/detail.json','utf8'))
const maps={'kv62/front':[2557,1250],'kv62/end':[1330,1250],'kv62/rock':[1280,1280]}
// Protect the larger camera-first grids against a generic texture rebuild.
for(const [key,width,height] of [
  ['kv9/upper-b-script',8960,4400],['kv9/upper-serpent',6912,6200],['kv9/upper-d-sky',5760,13360]
]){
  const [w,h]=plates[key]
  assert(w>=width&&h>=height,key+' lost its high-resolution registration')
}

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

// Every painted plate has a local illumination estimate for the reconstruction.
// No runtime request should depend on a private archive or a missing file.
for(const key of Object.keys(plates)){
  if(!/\/(limestone|floor|wood|stair|rock|planks|cedar)$/.test(key))dimensions('grounds/'+key)
}
const originals=JSON.parse(readFileSync('src/photos.json','utf8'))
for(const name of readdirSync(root+'parallax')){
  const key='kv9/'+name.replace(/\.png$/,'')
  assert.equal(originals[key]?.length,2,key)
  assert.equal(readFileSync(root+'parallax/'+name).toString('ascii',1,4),'PNG')
}
const archive=JSON.parse(readFileSync('src/archive.json','utf8'))
for(const [key,url] of Object.entries(archive)){
  assert.match(url,/^https:\/\//)
  dimensions('archive/'+key)
}
console.log(Object.keys(archive).length,'historical images and',Object.keys(originals).length,'surface photograph records')

// Fail if a deployment drops any of the binary lighting or survey data.
for(const [id,total] of [['kv9',92],['kv17',23],['kv62',19],['kv9-ancient',88],['kv17-ancient',20],['kv62-ancient',18]]){
  const data=gunzipSync(readFileSync(root+'light/'+id+'.bin'))
  assert.equal(data.readUInt32LE(0),total,id)
  const hashes=new Set()
  let at=4
  for(let i=0;i<total;i++){
    hashes.add(data.readUInt32LE(at))
    const end=at+8+8*data.readUInt32LE(at+4)
    // Lighting validity is encoded in the direction, including dark
    // vertices. Black is reserved for geometry without a baked field.
    for(let k=at+12;k<end;k+=8){
      if(data[k]**2+data[k+1]**2+data[k+2]**2<651)assert.fail(id+' missing light direction')
    }
    at=end
  }
  assert.equal(at,data.length,id)
  assert.equal(hashes.size,total,id)
}
for(const key of ['seti','canopic']){
  const data=readFileSync(root+'records/'+key+'.glb')
  assert.equal(data.toString('ascii',0,4),'glTF')
  assert.equal(data.readUInt32LE(8),data.length)
}
for(const name of ['cliff_side','gravelly_sand','dry_ground_rocks','rock_face_03','sandstone_cracks','blocks']){
  assert.deepEqual(dimensions('valley/'+name),[2048,2048])
  assert.deepEqual(dimensions('valley/start/'+name),[768,768])
}
const rubble=gunzipSync(readFileSync(root+'valley/rubble.bin'))
assert.equal(rubble.length,4+2*(rubble.readUInt16LE(0)+1)*(rubble.readUInt16LE(2)+1))
assert.deepEqual(dimensions('valley/approach'),[3072,2048])
assert.deepEqual(dimensions('valley/start/approach'),[768,512])
console.log('259 light fields and 2 local 3D studies verified')

// Each reading addresses an upright source image. Count source regions
// once, regardless of the number of times the plate appears in the model.
let total=0
const marked=new Set()
for(const id of ['kv9','kv17','kv62']){
  const rows=JSON.parse(readFileSync('src/readings/'+id+'.json','utf8'))
  const seen=new Set()
  const plainText=s=>s.toLowerCase().replace(/[^a-z]/g,'')
  const linked=passages(id,rows)
  for(const [row,{parts,chain,i}] of linked){
    assert(['text','name'].includes(row[5]),row[6])
    assert(chain.every(r=>r[0]===row[0]),row[6])
    assert(plainText(parts[i]).includes(plainText(row[6])),row[6])
  }
  for(const row of rows){
    const [plate,l,t,r,b,type,english,detail,source]=row
    const path=id+'/'+plate
    assert(plates[path],path)
    assert(row.length===9&&[l,t,r,b].every(Number.isFinite)&&l>=0&&l<r&&r<=1&&t>=0&&t<b&&b<=1,path)
    assert(['name','text','sign','scene','parallel','uncertain'].includes(type),type)
    assert(english.trim()&&detail.trim()&&new URL(source).protocol==='https:',english)
    const key=row.slice(0,5).join('/')
    assert(!seen.has(key),key)
    seen.add(key)
    marked.add(path)
    total++
  }
}
const plain=['kv9/rock','kv9/planks','kv9/cedar',
  'kv17/floor','kv17/stair','kv17/wood','kv62/floor','kv62/limestone']
for(const key of Object.keys(plates))assert(plain.includes(key)||marked.has(key),key)
console.log(total,'English readings on',marked.size,'decorated plates')
