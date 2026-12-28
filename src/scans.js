// These viewers remain at the recording institutions. Do not copy scan tiles.
export function scan(id,point,wall='North'){
  if(id==='kv62'){
    const side=point?.label.match(/^(North|South|East|West) wall/)?.[1]||wall
    return ['Factum · '+side.toLowerCase()+' wall in colour and measured 3D','https://highres.factum-arte.org/Tutankhamun_html/shared/viewer.html?p=Tut-'+side]
  }
  if(id==='kv17')return ['Factum · High-resolution tour of Seti’s tomb','https://www.highres.factum-arte.org/SETI_VR/index.html']
  if(id==='kv9'){
    if(/visitors in Roman Egypt/.test(point?.label))return ['Compare the same wall in the panorama','https://describingegypt.com/tours/ramessesvi/kv9_lower_corridor_g_end/231/0/32']
    if(/Thoth|Ptah/i.test((point?.label||'')+(point?.translation||'')+(point?.title||'')))return ['Explore the pillars in photogrammetric 3D','https://sketchfab.com/3d-models/pillars-in-tomb-of-rameses-v-vi-valley-of-kings-6d91adc01197478d894e2e1285197b9f']
    return ['Theban Mapping Project · Plans and photographs','https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi']
  }
  return ['Theban Mapping Project · Valley atlas','https://thebanmappingproject.com/']
}
