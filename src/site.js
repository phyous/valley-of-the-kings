import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Key, number, lip centre, direction into hill, approach length and width
import entries from './entries.json'
export {entries}


function randomSequence(){
  let state=719
  return ()=> (state=Math.imul(1664525,state)+1013904223>>>0)/4294967296
}
const C=(r,g=r,b=r)=>new T.Color(r,g,b)
const cream=C(1.08,1.08,1.105), coping=C(1.23,1.25,1.3), wood=C(.53,.417,.34), iron=C(.23,.235,.23), shadow=C(.077,.06,.052)
export function buildSite(scene,ground,path,props,rocks){
  const random=randomSequence(), statics=[], modern=[], signs=[], barriers=[], points=[]
  let X,Z,Y,dx,dz,gate, visitor=false, past=false, close=false
  function frame(x,z,a,b){
    X=x;Z=z;Y=ground(x,z);dx=a;dz=b
  }
  function local(x,y,z){return [X+dz*x+dx*z,Y+y,Z-dx*x+dz*z]}
  const stone=C(1,.994,.978), joint=C(.67,.64,.61), detail=randomSequence()
  function box(x,y,z,w,h,l,tone=cream,solid=false,tilt=0){
    // Colour denotes the finish, not the age. Only round small furniture
    // near the walkable stairways. Keep distant shelters inexpensive.
    const kind=tone===wood?1:tone===iron?2:tone===cream?0:3
    const cut=kind===3 && tone!==shadow
    const radius=Math.min(Math.min(w,h,l)*.28,[.026,.014,.009,.019][kind])
    const bevel=(close||(!visitor&&w>.35))&&tone!==joint&&tone!==shadow
    const geo=bevel?new RoundedBoxGeometry(w,h,l,1,radius):new T.BoxGeometry(w,h,l).toNonIndexed()
    const {position:pos,uv}=geo.attributes
    const colors=[], seed=detail(),albedo=cut?.938+seed*.113:1
    const surface=new Float32Array(pos.count).fill(kind)
    for(let i=0;i<uv.count;i++){
      const u=pos.getX(i),v=pos.getY(i),t=pos.getZ(i)
      const face=Math.floor(3*i/uv.count)
      const across=face===0?l:w,up=face===1?l:h
      const edge=albedo*(v>0?1:kind===1||kind===2?.92:.81)
      colors.push(edge*tone.r,edge*tone.g,edge*tone.b)
      // Preserve the grain along the longest axis of a rail or a post.
      const a=across*uv.getX(i),b=up*uv.getY(i)
      if(kind===1)uv.setXY(i,Math.max(across,up)===across?a/2.4:b/2.4,(across>=up?b:a)/.215+seed)
      else uv.setXY(i,a/3.5+x*.217+seed,b/3.5+z*.216+seed*.53)
      if(cut&&bevel){
        const chip=.0036*Math.cos(seed*22+u*28+t*39+v*30)
        pos.setXYZ(i,u+chip,v+.7*chip,t-chip)
      }
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setAttribute('surfaceType',new T.BufferAttribute(surface,1))
    const [cx,cy,cz]=local(x,y,z)
    geo.rotateX(tilt)
    geo.rotateY(Math.atan2(dx,dz))
    geo.translate(cx,cy,cz)
    const recent=visitor||tone===iron||tone===wood
    const batch=recent?modern:statics
    batch.push(geo)
    if(solid) barriers.push({recent,cx,cz,dx,dz,w:w/2+.3,l:l/2+.3})
  }
  function shade(w,l){
    for(const side of [-1,1]){
      for(let i=0;i<=3;i++) box((w/2-.29)*side,.98,l/3*i,.14,3.72,.14,wood,true)
      box((w/2-.29)*side,2.77,l*.5,.22,.29,l+1,wood)
      if(l>9)box(side*(w/2-.29),.12,l*.5,.22,.9,l,cream)
    }
    for(let j=0;j<=6;j++)box(0,2.94,l*j/6,w+.5,.2,.14,wood)
    for(let j=0;j<w/.139;j++){
      box(j*.139-w/2+.06,3.08,l*.5,.115,.085,l+.63,C(.76+random()*.18,.687,.54))
    }
  }
  function sign(k,w){
    const sx=w*.5+.76
    box(sx,.3,-.42,.095,1.81,.11,iron,true)
    box(sx,1.34,-.49,1.09,.68,.103,iron)
    const canvas=document.createElement('canvas')
    canvas.width=512;canvas.height=320
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#372b24';ctx.fillRect(0,0,512,320)
    ctx.strokeStyle='#ceb993';ctx.lineWidth=3;ctx.strokeRect(12,12,488,296)
    ctx.textAlign='center'
    ctx.fillStyle='#e9d3ac';ctx.font='34px sans-serif'
    ctx.fillText('وادي الملوك',256,72)
    ctx.font='100px Georgia';ctx.fillText('KV '+k,256,190)
    ctx.font='26px sans-serif';ctx.fillText(({62:'TUTANKHAMUN',9:'RAMESSES V & VI',17:'SETI I'})[k]||'VALLEY OF THE KINGS',256,263)
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
    const face=new T.Mesh(new T.PlaneGeometry(1.08,.67),new T.MeshBasicMaterial({map:tex}))
    face.position.set(...local(sx,1.34,-.546))
    face.rotation.y=Math.atan2(dx,dz)+Math.PI
    signs.push(face)
    scene.add(face)
  }
  for(const [key,k,x,z,a,b,l,w] of entries){
    frame(x,z,a,b)
    close=!!key
    const covered=k===62
    if(key) points.push({key,at:local(0,covered?3.3:1.9,l*.66),focus:local(0,-.68,l*.71),view:local(0,1.69,key==='kv9'?-4.8:-6.2)})
    const half=w/2
    const depth=3.16
    const slope=Math.atan(depth/l)
    const steps=Math.ceil(l/.43)
    for(let i=0;i<steps;i++){
      const drop=depth*i/steps
      const value=.89-.48*i/steps
      box(0,-.054-drop,(i+.5)*l/steps,w-.34,.205,l/steps+.006,C(value,value*.98,value*.94))
    }
    for(const side of [-1,1]){
      if(close){
        // Recessed core keeps mortar visible through narrow bed joints.
        box(side*half,-1.66,l/2,.46,4.14,l-.04,joint,true)
        for(let row=0;row<=10;row++){
          const cap=row===10
          const span=cap?1.19:.82
          let at=cap?-.05:0
          const end=l-at
          while(at<end){
            let length=span*(.85+.30*detail())*(row%2&&at===0?.53:1)
            if(end-at-length<.35)length=end-at
            const h=cap?.132:.416
            const v=cap?.48:.415-h*.5-(9-row)*.417
            box(side*(half+.009*(detail()-.5)),v,at+length*.5,cap?.56:.51+.012*detail(),h,length-.003,cap?coping:stone)
            at+=length
          }
        }
      }else{
        box(side*half,-1.66,l/2,.51,4.19,l,cream,true)
        box(side*half,.48,l/2,.55,.13,l+.1,coping)
      }
      box(side*(half-.42),.45-depth/2,l/2,.056,.052,Math.hypot(l,depth),iron,false,slope)
      box(side*(half-.42),.94-depth/2,l/2,.082,.085,Math.hypot(l,depth),wood,false,slope)
      for(let j=0;j<=10;j++){
        const x=side*(half-.42),z=l*j/10,y=-depth*j/10
        box(x,y+.31,z,.065,1.22,.065,iron)
        if(close){
          box(x,y+.84,z,.092,.073,.108,iron)
          box(x,y+.065,z,.139,.041,.137,iron)
          box(x-side*.047,y+.84,z,.014,.028,.028,coping)
        }
      }
    }
    Y-=depth
    const doorW=key==='kv9'?2.82:w*.61
    const doorH=key==='kv9'?3.60:2.72
    for(const side of [-1,1]){
      box(side*(w+doorW)*.25,doorH/2,l,(w-doorW)*.5+.15,doorH+1.93,.88,cream,true)
      const n=close?7:1,unit=(doorH+.38)/n
      for(let j=0;j<n;j++)box(side*(doorW/2+.08),-.19+unit*(j+.5),l-.5,.24,unit-.002,.21,coping)
    }
    box(0,doorH+.36,l,w+.3,.78,1.11,coping)
    if(key==='kv9'){
      const origin=local(0,doorH/2+.14,l-.68)
      gate={origin,width:doorW-.06,height:doorH,yaw:Math.atan2(-a,-b)}
      // Leave both iron leaves open against the stone returns.
      for(const s of [-1,1]){
        const offset=(doorW*.5-.07)*s
        for(let i=0;i<9;i++)box(offset,1.48,l-.7-i*.17,.033,2.64,.036,iron)
        for(const y of [.2,1.3,2.76])box(offset,y,l-1.4,.054,.067,1.46,iron)
        box(offset,1.84,l-.65,.12,3.65,.16,wood)
        for(const y of [.32,1.3,2.52]){
          box(offset,y,l-.65,.15,.118,.178,iron)
          for(const j of [-1,1])box(offset+.04*j,y,l-.744,.022,.022,.016,coping)
        }
      }
      box(0,doorH+.18,l-.66,doorW+.18,.17,.16,wood)
      box(0,.08,l-.8,doorW+.04,.15,.54,wood)
    }else{
      box(0,1.2,l+.15,doorW+.25,3.24,.16,shadow,true)
    for(let i=0;i<6;i++)box(0,.17+i*.463,l-.04,doorW,.047,.04,iron)
    for(let i=0;i<=13;i++)box(doorW*(i/13-.5),1.27,l-.09,.034,2.81,.046,iron)
    }
    Y+=depth
    visitor=true
    sign(k,w)
    if(covered)shade(w+1.35,l+.65)
    visitor=false
  }
  close=false
  visitor=true
  // Modern visitor shelters at the junction and near KV8.
  for(const [x,z,a,b,w,l] of [[-39,46,-.286,.958,6,23],[-83,16,.961,.276,4.2,7.8],[-93.7,84,.998,.07,3.65,6]]){
    frame(x,z,a,b)
    shade(w,l)
    for(const side of [-1,1]){
      for(let j=.7;j<l-2.6;j+=3.35){
        box(side*(w/2-.76),.46,j+1.35,.52,.13,2.9,wood)
        for(const off of [.27,2.38])box(side*(w/2-.76),.13,j+off,.4,.56,.16,iron,true)
      }
    }
  }
  // Retaining walls along the walking routes.
  for(const way of [
    [[-97,4],[-80,13],[-65,20],[-59,19]],[[-132,79],[-116,74],[-108,72],[-96,66]],
    [[-111,68],[-105,59],[-98,47],[-94,36],[-87,31]],
    [[-11,103],[-3,107],[-1,108]], [[-69,82],[-63,84],[-46,91]],
    [[-46,43],[-50,58],[-57,72]],[[-66,11],[-72,7],[-90,1],[-100,-3]],
    [[-45,15],[-26,4],[-7,-8],[13,-22],[28,-39]],
    [[-12,14],[2,5],[20,-10],[32,-27]],
    [[-8,91],[10,96],[18,101]],[[-22,85],[-33,81],[-43,78]],
    [[-95,79],[-104,82]], [[-63,41],[-66,52],[-68,62]]
  ]){
    for(let j=1;j<way.length;j++){
      const [ax,az]=way[j-1], [bx,bz]=way[j], len=Math.hypot(bx-ax,bz-az)
      const n=Math.ceil(len/1.9),seg=len/n
      for(let i=0;i<n;i++){
        const f=(i+.5)/n
        frame(ax+(bx-ax)*f,az+(bz-az)*f,(bx-ax)/len,(bz-az)/len)
        box(0,-.14,0,.49,1.55,seg+.02,cream,true)
        box(0,.68,0,.54,.11,seg+.02,coping)
      }
    }
  }
  const structures=new T.Mesh(mergeGeometries(statics),props)
  const facilities=new T.Mesh(mergeGeometries(modern),props)
  scene.add(structures,facilities)
  for(const geo of [...statics,...modern])geo.dispose()
  function era(on){
    past=on
    for(const obj of [facilities,...signs])obj.visible=!on
  }
  scatter(scene,rocks,ground,path,random)
  const valid=(x,z,ox,oz)=>{
    if(Math.abs(x+60)>114 || Math.abs(z-65)>114)return false
    for(const {cx,cz,dx:a,dz:b,w,l,recent} of barriers){
      if(recent&&past)continue
      const dist=(px,pz)=>Math.max(Math.abs((px-cx)*b-(pz-cz)*a)-w,Math.abs((px-cx)*a+(pz-cz)*b)-l)
      if(dist(x,z)<Math.min(0,dist(ox,oz)))return false
    }
    return true
  }
  function move(x,z,ox,oz){
    if(!valid(x,z,ox,oz)){
      if(valid(x,oz,ox,oz))z=oz
      else if(valid(ox,z,ox,oz))x=ox
      else {x=ox;z=oz}
    }
    const rx=x-gate.origin[0],rz=z-gate.origin[2]
    const side=rx*Math.cos(gate.yaw)-rz*Math.sin(gate.yaw)
    const depth=rx*Math.sin(gate.yaw)+rz*Math.cos(gate.yaw)
    if(Math.abs(side)<1.94&&depth>-.44&&depth<11.78){
      const lip=gate.origin[1]-gate.height/2-.14
      const floor=lip+.11+(depth+.68)*3.16/12.4
      return [x,floor+1.64,z]
    }
    return [x,ground(x,z)+1.66,z]
  }
  return {points,move,gate,era}
}

// Fractured outcrops, loose scree and individual path-edge chips.
function scatter(scene,mat,ground,path,rnd){
  const obj=new T.Object3D()
  for(let tier=0;tier<3;tier++){
    const geo=new T.IcosahedronGeometry(1,[0,1,5][tier])
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      const v=.921+.092*Math.cos(x*8.24+y*2.13-z*5.196)+.058*Math.sin(z*9+y*11+x*3)
      pos.setXYZ(i,x*v+.13*y,Math.min(.74+.062*x-.025*z,y*v),z*v+.1*x)
    }
    geo.computeVertexNormals()
    {
      const n=geo.attributes.normal
      for(let i=0;i<pos.count;i++){
        const normal=new T.Vector3().fromBufferAttribute(n,i)
        normal.lerp(new T.Vector3().fromBufferAttribute(pos,i).normalize(),tier===2?.77:.63).normalize()
        n.setXYZ(i,...normal.toArray())
      }
    }
    const count=[innerWidth<700?6000:21000,4150,380][tier]
    const mesh=new T.InstancedMesh(geo,mat,count)
    let used=0
    for(let i=0;i<count*4 && used<count;i++){
      const x=rnd()*220-170,z=rnd()*191-30, y=ground(x,z)
      const slope=Math.hypot(ground(x+.6,z)-ground(x-.6,z),ground(x,z+.6)-ground(x,z-.6))
      if(y<-.5 && slope>.2) continue
      if(path(x,z)>.22 && (tier!==0||rnd()<.968))continue
      if(tier===2 && (slope<.82||y<4))continue
      if(tier===1 && slope<.14 && rnd()<.97)continue
      if(tier===0 && slope<.11 && rnd()<.54)continue
      const size=tier===0?.025+rnd()**3*.155:tier===1?.13+rnd()**3*.78:.94+rnd()**3*1.47
      const s=size*(slope<.11?.36:1)
      obj.position.set(x,y-s*(tier===2?.63:.06),z)
      obj.rotation.set(rnd()*.49,rnd()*Math.PI,rnd()*.38)
      obj.scale.set(s*(.78+.6*rnd()),s*(tier===2?1.08+rnd()*.76:.36+rnd()*.6),s)
      obj.updateMatrix()
      mesh.setMatrixAt(used,obj.matrix)
      const brightness=.83+rnd()*.31
      mesh.setColorAt(used++,C(brightness,brightness*.97,brightness*.91))
    }
    mesh.count=used
    scene.add(mesh)
  }
}
