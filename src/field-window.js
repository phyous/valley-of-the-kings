import visibility from './kv9-visibility.json'

const {origin,stations}=visibility

// Plaster and parallax affect the whole photograph, including the base
// level. Warm them before the wall is visible, then retain a longer tail
// for reversals and for detail pages still bound after a viewpoint jump.
export function fieldWindow({keys,fieldsFor,finishMap}){
  let index=-1,active=true,pending,keep=new Set()
  const held=new Set()
  function retire(plate){
    const u=plate.uniforms
    if(active&&(keep.has(plate.name)||u.detailed.value)){
      if(!keep.has(plate.name))held.add(plate)
      return
    }
    if(u.hasGround.value){
      u.plaster.value.dispose()
      u.plaster.value=null
      u.hasGround.value=false
      u.groundMix.value=0
      plate.plaster=null
    }
    if(u.hasParallax.value){
      if(u.parallax.value!==finishMap)u.parallax.value.dispose()
      u.parallax.value=finishMap
      u.hasParallax.value=false
      u.parallaxMix.value=0
      plate.parallax=null
    }
    // A jump can overtake an asynchronous decode. Keep its promise shared
    // until it settles, then release the result if it's still out of range.
    if(active&&(plate.plaster||plate.parallax))held.add(plate)
    else held.delete(plate)
  }
  function track(z){
    if(!active)return
    const i=Math.max(0,Math.min(stations.length-1,Math.round(origin-z)))
    if(i===index){
      for(const plate of held)retire(plate)
      return pending
    }
    const ahead=i>=index
    index=i
    const warm=new Set()
    keep=new Set()
    // They are small. Have them ready where the passage comes into view.
    for(let d=0;d<=17;d++){
      for(const j of d?[i+d,i-d]:[i]){
        if(!stations[j])continue
        for(const key of stations[j].plates){
          keep.add(key)
          if(d<=(j>=i===ahead?15:3))warm.add(key)
        }
      }
    }
    held.clear()
    for(const plate of keys.values())if(plate.plaster||plate.parallax)retire(plate)
    // Use the same cached promises as explicit requests from the live
    // visibility pass. Limit speculative decodes when walking into a hall.
    const queue=warm.values(),plan=keep
    async function worker(){
      while(active&&plan===keep){
        const {value,done}=queue.next()
        if(done)return
        const plate=keys.get('kv9/'+value)
        if(plate)await fieldsFor(plate)
      }
    }
    pending=Promise.all([worker(),worker(),worker()])
    return pending
  }
  function dispose(){
    active=false
    for(const plate of keys.values())retire(plate)
    held.clear()
    keep.clear()
  }
  return {track,dispose}
}
