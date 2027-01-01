import * as T from 'three'
import {cheek,cap} from './entry-stone.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Key, number, lip centre, direction into hill, approach length and width
import entries from './entries.json'
import {night} from './night.js'
export {entries}


function randomSequence(){
  let state=719
  return ()=> (state=Math.imul(1664525,state)+1013904223>>>0)/4294967296
}
const C=(r,g=r,b=r)=>new T.Color(r,g,b)
const cream=C(1.08,1.08,1.105), coping=C(1.23,1.25,1.3), wood=C(.53,.417,.34), iron=C(.23,.235,.23), shadow=C(.077,.06,.052)
export function buildSite(scene,ground,path,props,rocks,relief){
  const random=randomSequence(), statics=[], modern=[], signs=[], barriers=[], points=[]
  let X,Z,Y,dx,dz,gate, visitor=false, past=false, close=false
  function frame(x,z,a,b){
    X=x;Z=z;Y=ground(x,z);dx=a;dz=b
  }
  function local(x,y,z){return [X+dz*x+dx*z,Y+y,Z-dx*x+dz*z]}
  const stone=C(1,.994,.978), joint=C(.67,.64,.61), detail=randomSequence()
  const paving=C(.92,.90,.86), rubble=C(1,.97,.91), plaster=C(1.04,1.01,.96)
  function box(x,y,z,w,h,l,tone=cream,solid=false,tilt=0,profile){
    // Colour denotes the finish, not the age. Only round small furniture
    // near the walkable stairways. Keep distant shelters inexpensive.
    const kind=tone===wood?1:tone===iron?2:tone===cream?0:tone===paving?4:tone===rubble?5:tone===plaster?6:3
    const cut=kind===3 && tone!==shadow
    const radius=Math.min(Math.min(w,h,l)*.28,[.026,.014,.009,.019,.012,.023,.016][kind])
    const bevel=(close||(!visitor&&w>.35))&&tone!==joint&&tone!==shadow
    const geo=bevel?new RoundedBoxGeometry(w,h,l,1,radius):new T.BoxGeometry(w,h,l).toNonIndexed()
    const {position:pos,uv}=geo.attributes
    const colors=[], seed=detail(),albedo=cut?.938+seed*.113:1
    const surface=new Float32Array(pos.count).fill(kind)
    for(let i=0;i<uv.count;i++){
      const u=pos.getX(i),v=pos.getY(i),t=pos.getZ(i)
      if(profile){
        const [base,top]=profile(z+t)
        pos.setY(i,base+(.5+v/h)*(top-base))
      }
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
        pos.setXYZ(i,u+chip,pos.getY(i)+.7*chip,t-chip)
      }
    }
    if(profile)geo.computeVertexNormals()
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
    const face=new T.Mesh(new T.PlaneGeometry(1.08,.67),new T.MeshBasicMaterial({map:tex,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-14}))
    face.position.set(...local(sx,1.34,-.546))
    face.rotation.y=Math.atan2(dx,dz)+Math.PI
    signs.push(face)
    scene.add(face)
  }
  // The two detached tomb interiors have separate surveyed approaches.
  // Heights follow their own lip datum, shared with tools/terrain.py.
  const courts=[]
  function flight(width,from,to,level,drop,count,rails){
    const run=to-from, pitch=run/count, rise=drop/count
    for(let i=0;i<count;i++){
      const y=level-rise*(i+1),z=from+(i+.5)*pitch
      box(0,y-(rise+.07)*.5,z,width,rise+.07,pitch+.003,paving)
      box(0,y-.028,z+pitch*.5-.01,width-.024,.058,.038,stone)
    }
    visitor=true
    const angle=Math.atan(drop/run)
    for(const x of rails){
      const n=Math.ceil(run/1.23)
      for(let i=0;i<=n;i++){
        const y=level-rise*.5-drop*i/n,z=from+run*i/n
        box(x,y+.39,z,.065,1.24,.065,iron)
        box(x,y+.97,z,.084,.085,.085,wood)
      }
      for(const h of [.24,.98])box(x,level-(drop+rise)/2+h,(from+to)/2,.076,.07,Math.hypot(run,drop)+.08,h>.5?wood:iron,false,angle)
    }
    visitor=false
  }
  function closedGate(z,y,w,h,wallW){
    const jamb=(wallW-w)/2
    for(const s of [-1,1])box(s*(w+jamb)/2,y+h/2,z+.14,jamb,h+.08,.28,plaster,true)
    box(0,y+h+.19,z+.14,wallW,.39,.28,plaster)
    box(0,y+h/2,z+.29,w+.02,h+.02,.04,shadow,true)
    for(let j=0;j<=12;j++)box(w*(j/12-.5),y+h/2,z+.04,.026,h,.044,iron)
    for(const off of [.15,h*.47,h-.11])box(0,y+off,z+.03,w,.055,.055,iron)
  }
  function wallRun(s,half,from,to,base,cap){
    const z=(from+to)*.5,len=to-from,x=s*(half+.27)
    box(x,(base+cap)/2,z,.54,cap-base,len,plaster,true)
    // Each course stands a little proud at the ends too. Flush ends flicker.
    box(x,cap-.37,z,.574,.73,len+.02,rubble)
    box(x,cap+.014,z,.596,.086,len+.044,coping)
  }
  for(const [key,k,x,z,a,b,l,w] of entries){
    frame(x,z,a,b)
    close=!!key
    if(key==='kv17'||key==='kv62'){
      Y=.82*(.033*(z-65)-.017*(x+60))
      const half=w/2
      courts.push({key,x,z,a,b,l,half,y:Y})
      visitor=true
      sign(k,w+.55)
      visitor=false
      // A level sill covers the shallow DEM cut just before the first step.
      box(0,-.143,-.172,w+.04,.304,.37,stone)
      if(key==='kv17'){
        // A seven-step modern approach, benches on the intermediate
        // landing, then the 26-step descent beneath the rock overhang.
        points.push({key,lamp:[local(0,-5.05,l-.75),[-a,-b]],at:local(.10,1.3,7.06),focus:local(0,-1.33,6.7),view:local(0,1.69,-5.2)})
        flight(w,0,2.12,0,1.305,7,[-1.225,1.225])
        box(0,-1.493,4.085,w,.376,3.932,paving)
        for(const s of [-1,1]){
          wallRun(s,half,0,l+.28,-8.28,.86)
          visitor=true
          const bx=s*(half-.24)
          box(bx,-.85,3.59,.47,.10,2.29,wood,true)
          box(s*(half-.058),-.59,3.59,.086,.42,2.29,wood)
          for(const p of [2.65,4.54])box(bx,-1.105,p,.34,.42,.145,iron)
          visitor=false
        }
        flight(w,6.05,14.45,-1.305,6.498,26,[-1.21,0,1.21])
        box(0,-7.998,15.13,w,.39,1.366,paving)
        box(0,0,14.045,w+.03,5,3.53,plaster,false,0,t=>[-2.59-.42*(t-12.28),.14])
        box(0,.475,14.18,w+.03,.73,3.796,rubble)
        box(0,.865,14.18,w+.035,.085,3.804,coping)
        closedGate(l,-7.803,2.07,2.48,w)
        box(0,-4.28,l+.14,w,1.38,.28,plaster)
        box(0,0,l+.573,w+1.07,3.7,.64,rubble,false,0,t=>[-3.92,.86+2.6*(t-l-.25)])
      }else{
        // The modern access comes from the north. Only the smaller
        // stair at the end of this court follows the ancient tomb axis.
        points.push({key,at:local(.25,2.68,9.82),focus:local(-.5,-1.48,10.65),view:local(0,1.69,-4.6)})
        flight(w,0,3.26,0,1.84,11,[-2.88,2.88])
        wallRun(1,half,0,l+.47,-2.38,.73)
        wallRun(-1,half,0,9.82,-2.38,.73)
        wallRun(-1,half,11.48,l+.47,-2.38,.73)
        box(0,-.81,l+.235,w,3.12,.47,plaster,true)
        box(0,.746,l+.235,w,.095,.51,coping)
        // Leave an actual opening in the paving for the perpendicular cut.
        for(const [x1,x2,z1,z2] of [[-half,half,3.26,9.82],[.64,half,9.82,11.48],[-half,half,11.48,l]])
          box((x1+x2)/2,-2.07,(z1+z2)/2,x2-x1,.46,z2-z1,paving)
        visitor=true
        for(const s of [-1,1]){
          box(s*(half-.36),-1.40,6.51,.54,.14,2.88,coping,true)
          for(const t of [5.29,7.73])box(s*(half-.36),-1.66,t,.45,.38,.17,stone)
        }
        visitor=false
        const [gx,gy,gz]=local(1.45,-1.84,10.65)
        frame(gx,gz,-b,a)
        Y=gy
        flight(1.66,.81,5.61,0,3.805,16,[-.73,.73])
        for(const side of [-1,1]){
          box(side*1.012,-1.89,3.35,.364,4.38,5.08,plaster,true)
          box(side*1.012,.326,2.61,.392,.078,3.60,coping)
        }
        // The final section runs beneath the surviving rock.
        box(0,0,5.205,1.668,2.54,1.37,plaster,false,0,t=>[-.35-.65*(t-4.52),2.56])
        box(0,2.568,4.795,1.67,.095,.59,coping)
        box(0,1.2,6.005,2.46,3.34,.32,rubble)
        closedGate(5.61,-3.805,1.57,2.18,1.66)
        points.at(-1).lamp=[local(0,-1.35,4.9),[b,-a]]
        box(0,-1.24,5.75,1.66,.68,.28,plaster)
        // Four timber columns carry the shelter on either side of the cut.
        visitor=true
        for(const side of [-1,1]){
          for(const t of [.95,2.97]){
            box(side*1.28,1.88,t,.165,3.78,.165,wood,true)
            box(side*1.28,.13,t,.224,.26,.224,stone)
          }
          box(side*1.28,3.70,1.74,.20,.23,6.56,wood)
        }
        for(let j=0;j<7;j++)box(0,3.87,-1.42+1.052*j,3.96,.126,.14,wood)
        for(let j=0;j<29;j++)box(-1.96+j*.14,3.98,1.74,.126,.11,6.81,C(.74,.62,.46))
        visitor=false
      }
      continue
    }
    if(key==='kv9'){
      // Entryway A, TMP KV09 sheet 1. The terrain sampler sees the cut,
      // so use the same undisturbed lip datum as tools/terrain.py.
      Y=.82*(.033*(z-65)-.017*(x+60))
      const depth=2.22,half=w/2, brow=l-2.85, doorW=2.76,doorH=3.60
      const top=t=>1.58+4.96*Math.min(1,t/brow)
      const run=Math.hypot(l,depth),incline=Math.atan(depth/l)
      points.push({key,lamp:[local(0,-depth+2.1,l+.55),[-a,-b]],at:local(0,2.38,l*.64),focus:local(0,-.55,l*.77),view:local(0,1.69,night?-7.5:-1.18)})
      box(0,-depth/2-.082,l/2,w+.14,.21,run+.22,paving,false,incline)
      for(const side of [-1,1]){
        scene.add(new T.Mesh(cheek(side,half,brow,local,top,relief),props))
        box(side*(half+.42),0,brow*.5,.69,8,brow+.008,plaster,true,0,t=>[-2.6,top(t)])
        box(side*(half+.375),0,(brow+l+.23)*.5,.75,8,l+.25-brow,plaster,true,0,t=>[-2.6,top(t)])
        // The backing and individual bedding heights continue under a
        // weathered mortar cap. Preserve the deterministic site sequence.
        const beds=[]
        for(let a=0;a<brow;){
          let end=Math.min(brow,a+.65+.56*detail())
          if(brow-end<.31)end=brow
          beds.push({end,wear:detail(),scale:detail(),raise:.009*(detail()-.5),tint:detail()})
          a=end
        }
        scene.add(new T.Mesh(cap(side,half,brow,local,top,beds),props))
        const width=(w-doorW)/2
        box(side*(doorW+width)*.5,.35,l+.116,width+.035,5.71,.34,plaster,true)
        // Working opening between two folded grille leaves. Keep daylight
        // and the view down B continuous through the portal in both eras.
        const offset=(doorW*.5-.057)*side
        for(let i=0;i<10;i++)box(offset,1.83-depth,l-.13-i*.148,.024,3.5,.025,iron)
        for(const y of [.11,1.26,2.16,3.55])box(offset,y-depth,l-.795,.043,.043,1.39,iron)
        box(offset,1.83-depth,l-.107,.069,3.6,.085,iron)
        box(offset,1.83-depth,l-1.475,.055,3.54,.052,iron,true)
      }
      box(0,4.82,l-1.29,w+1.42,3.44,3.12,plaster)
      // The rubble wall sits on the plastered face and stands a little proud
      // of it. In one plane with it, the two flickered where they overlapped.
      box(0,6.90,l-2.35,w+6.78,.81,1.08,rubble)
      // The lintel runs in behind the jambs instead of sharing their face.
      box(0,2.26,l+.131,doorW+.14,1.76,.34,plaster)
      gate={origin:local(0,-depth+doorH/2+.04,l-.06),width:doorW,height:doorH,yaw:Math.atan2(-a,-b),length:l,drop:depth}
      visitor=true
      box(half-.094,-depth/2+.07,l/2,.17,.12,run,stone,false,incline)
      sign(k,w+.58)
      visitor=false
      continue
    }
    const covered=k===62
    if(key) points.push({key,at:local(0,covered?3.3:1.9,l*.66),focus:local(0,-.68,l*.71),view:local(0,1.69,-6.2)})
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
    const doorW=w*.61
    const doorH=2.72
    for(const side of [-1,1]){
      box(side*(w+doorW)*.25,doorH/2,l,(w-doorW)*.5+.15,doorH+1.93,.88,cream,true)
      const n=close?7:1,unit=(doorH+.38)/n
      for(let j=0;j<n;j++)box(side*(doorW/2+.08),-.19+unit*(j+.5),l-.5,.24,unit-.002,.21,coping)
    }
    box(0,doorH+.36,l,w+.3,.78,1.11,coping)
    box(0,1.2,l+.15,doorW+.25,3.24,.16,shadow,true)
    for(let i=0;i<6;i++)box(0,.17+i*.463,l-.04,doorW,.047,.04,iron)
    for(let i=0;i<=13;i++)box(doorW*(i/13-.5),1.27,l-.09,.034,2.81,.046,iron)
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
    if(Math.abs(side)<1.825&&depth>-.44&&depth<gate.length+.08){
      const floor=gate.origin[1]-gate.height/2+Math.max(0,depth)*gate.drop/gate.length
      return [x,floor+1.66,z]
    }
    // Use the continuous tread profile instead of the buried DEM surface.
    const sat=v=>Math.max(0,Math.min(1,v))
    for(const court of courts){
      const u=(x-court.x)*court.b-(z-court.z)*court.a
      const t=(x-court.x)*court.a+(z-court.z)*court.b
      if(t>=-.35&&t<0&&Math.abs(u)<court.half)return [x,court.y+1.66,z]
      if(t<0||t>court.l)continue
      if(court.key==='kv17'&&Math.abs(u)<court.half)
        return [x,court.y+1.66-1.305*sat(t/2.12)-6.498*sat((t-6.05)/8.40),z]
      if(court.key==='kv62'){
        if(Math.abs(t-10.65)<.83&&u<.64&&u>-4.16)
          return [x,court.y+1.66-1.84-3.805*sat((.64-u)/4.8),z]
        if(Math.abs(u)<court.half)return [x,court.y+1.66-1.84*sat(t/3.26),z]
      }
    }
    return [x,ground(x,z)+1.66,z]
  }
  return {points,move,gate,era}
}

// Fractured outcrops, loose scree and individual path-edge chips.
function scatter(scene,mat,ground,path,rnd){
  const obj=new T.Object3D()
  const [,,ex,ez,a,b]=entries.find(([key])=>key==='kv9')
  // Rasterize the footprints of both batches, including the modern walls
  // and roofs that can be hidden on a later visit to the ancient valley.
  // Half-metre cells share the terrain sampler's origin at (−188, −63).
  const occupied=new Uint8Array(512*512)
  for(const mesh of scene.children){
    const attrs=mesh.geometry?.attributes
    if(!attrs?.surfaceType)continue
    const p=attrs.position
    for(let i=0;i<p.count;i+=3){
      const x=p.getX(i),u=p.getX(i+1),v=p.getX(i+2)
      const z=p.getZ(i),s=p.getZ(i+1),t=p.getZ(i+2)
      const left=Math.floor(376+2*Math.min(x,u,v)),right=Math.floor(376+2*Math.max(x,u,v))
      const front=Math.floor(126+2*Math.min(z,s,t)),back=Math.floor(126+2*Math.max(z,s,t))
      for(let j=front;j<=back;j++)occupied.fill(1,j*512+left,j*512+right+1)
    }
  }
  function obstructed(x,z,r){
    const left=Math.floor(376+2*(x-r)),right=Math.floor(376+2*(x+r))
    const front=Math.floor(126+2*(z-r)),back=Math.floor(126+2*(z+r))
    for(let j=front;j<=back;j++)for(let i=left;i<=right;i++)if(occupied[j*512+i])return true
    return false
  }

  // Bedding is almost horizontal. Steep joint planes split it into
  // irregular prisms. A softer layer undercuts part of each rock face.
  function fragment(tier){
    const n=[5,7,11][tier],verts=[],indices=[]
    const eroded=rnd(),split=Math.floor(rnd()*n)
    const seam=rnd()*.68-.43,lean=(rnd()-.5)*.32,tilt=(rnd()-.5)*.32
    const rows=tier===0?[[-.92,.86],[.68,.69]]:
      tier===1?[[-1,.75],[-.29,1],[.58,.89],[.82,.59]]:
      [[-1,.95],[-.62,1],[seam-.08,.97],[seam-.024,.88],[seam+.04,.99],
        [seam+.18,1],[.65,.93],[.83,.88],[.93,.71]]
    for(let j=0;j<n;j++){
      const angle=(j+.33+(rnd()-.5)*.57)*2*Math.PI/n
      const c=Math.cos(angle),s=Math.sin(angle),scale=(.83+.23*rnd())/Math.pow(c**6+s**6,1/6)
      const x=c*scale,z=s*scale
      const fracture=.09*(rnd()-.5)+.047*x
      const cap=(rnd()-.5)*(tier===2?.15:.35)+tilt*x+lean*z
      const notch=.01+rnd()*.12
      for(const [k,[h,r]] of rows.entries()){
        let extent=r+(rnd()-.5)*.13
        if(tier===2){
          if(k===3)extent+=.11-eroded*(.10+notch)
          if(j===split||j===(split+3)%n)extent-=.23+.09*rnd()
        }
        const y=tier!==2?h+cap:k===0?-1:k<6?h+fracture:h+Math.max(-.12,cap)
        verts.push(x*extent+lean*h,y,z*extent+.08*x)
      }
    }
    const m=rows.length
    // The notches in a large face make its rim concave. Fan its end
    // triangles out from the centre to keep them within the outline.
    if(tier===2)verts.push(0,-1,0,0,.96,0)
    for(let j=0;j<n;j++){
      const p=m*j,q=m*((j+1)%n)
      for(let k=0;k<m-1;k++)indices.push(p+k,p+k+1,q+k, q+k,p+k+1,q+k+1)
      if(tier===2)indices.push(m*n,p,q, m*n+1,q+m-1,p+m-1)
      else if(j>0&&j<n-1)indices.push(0,p,q, m-1,q+m-1,p+m-1)
    }
    // Keep the broad fractured planes crisp, blending only a little
    // across the chipped edges. Each variant shares one instance batch.
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    g.setIndex(indices)
    g.computeVertexNormals()
    const geo=g.toNonIndexed(),averaged=geo.attributes.normal.clone()
    geo.computeVertexNormals()
    const normals=geo.attributes.normal,face=new T.Vector3(),smoothed=new T.Vector3()
    for(let i=0;i<normals.count;i++){
      face.fromBufferAttribute(normals,i)
      smoothed.fromBufferAttribute(averaged,i)
      face.lerp(smoothed,face.dot(smoothed)>.62?.48:.10).normalize()
      normals.setXYZ(i,face.x,face.y,face.z)
    }
    return geo
  }
  for(let tier=0;tier<3;tier++){
    // Changing the phone chip budget must leave the ridgeline intact.
    if(tier===1)rnd=randomSequence()
    const count=[innerWidth<700?6000:21000,4200,1250][tier]
    const shapes=[1,3,6][tier],batch=Array.from({length:shapes},()=>{
      const mesh=new T.InstancedMesh(fragment(tier),mat,Math.ceil(count/shapes))
      mesh.count=0
      scene.add(mesh)
      return mesh
    })
    let used=0
    function place(x,y,z,w,h,d,yaw,tilt,shade){
      if(used===count||h<=0||obstructed(x,z,Math.hypot(w,d)*1.23+tilt*h))return
      const mesh=batch[used++%shapes]
      obj.position.set(x,y,z)
      obj.rotation.set((rnd()-.5)*tilt,yaw,(rnd()-.5)*tilt,'YXZ')
      obj.scale.set(w,h,d)
      obj.updateMatrix()
      mesh.setMatrixAt(mesh.count,obj.matrix)
      const value=shade*(.94+.1*rnd())
      mesh.setColorAt(mesh.count++,C(value,value*.984,value*.948))
    }
    if(tier===2){
      // The skyline on the two sides of KV9, estimated from the approach
      // photograph. Keep the loose shoulder above the retaining walls clear.
      for(const [along,across,top,width,depth] of [
        [27.1,6.8,12.6,1.74,1.45],[28.2,9.7,13.25,1.91,1.68],[27.2,12.5,12.65,1.37,1.32],
        [29.3,14.6,12.34,2.07,1.89],[29.4,17.45,12.25,1.57,1.72],[30.8,20.2,12.5,2.06,1.77],
        [31.6,23.4,11.88,2.05,1.72],[33.4,26.5,10.44,2.42,2.2],
        [27.1,-8.1,11.6,2.1,1.8],[25.9,-11.2,11.3,1.63,1.54],[27.6,-14.22,12.2,2.77,2.18],
        [25.5,-16.35,12.6,1.51,1.89],[26.1,-18.45,12.86,1.73,1.72],[28.7,-21.76,13.04,2.77,2.1],
        [30.9,-24.63,11.7,2.35,1.91],[31.7,-28.1,9.17,2.03,2.14]
      ]){
        const x=ex+along*a+across*b,z=ez+along*b-across*a
        const h=(top-ground(x,z)+1.42)*.68
        const yaw=Math.atan2(-a,-b)
        // A recessed backing behind the continuous relief in banks().
        place(x,top-h-2.45,z,width,h,depth,yaw+(rnd()-.5)*1.31,.24,.96)
        // Interlock the shoulders of the outcrop with the sloping bank.
        for(const side of [-1,1]){
          const offset=(1.06+.66*rnd())*side
          const u=x+a*offset*depth+b*width*.47,v=z+b*offset*depth-a*width*.47
          const base=ground(u,v),rise=1.34+.45*(top-base)
          place(u,base-.20*rise,v,width*1.15,rise*.83,depth*.95,yaw+rnd(),.28,.89)
        }
      }
    }
    for(let i=0;i<count*6&&used<count;i++){
      const x=rnd()*220-170,z=rnd()*191-30,y=ground(x,z)
      if(path(x,z)>.22&&(tier||rnd()<.968))continue
      const dx=ground(x+.6,z)-ground(x-.6,z),dz=ground(x,z+.6)-ground(x,z-.6)
      const slope=Math.hypot(dx,dz)
      if(y<-.5&&slope>.2)continue
      if(tier===2){
        if(slope<.82||y<4)continue
        const along=(x-ex)*a+(z-ez)*b,across=(x-ex)*b-(z-ez)*a
        if(along>0&&along<26&&Math.abs(across)<18)continue
        // Expose related pieces along a contour. Let individual blocks
        // step back, with their joint faces slightly out of alignment.
        const yaw=Math.atan2(-dx,-dz),bend=(rnd()-.5)*.6
        const n=2+Math.floor(3*rnd()),size=.85+1.18*rnd()**2
        const value=.75+.20*rnd()
        let offset=-n*size*.65
        for(let k=0;k<n;k++){
          const w=size*(.51+.82*rnd()),h=size*(.68+.74*rnd()),d=size*(.51+.39*rnd())
          const inset=(rnd()-.5)*size*.84,side=offset+w
          const u=x+side*Math.cos(yaw)+inset*Math.sin(yaw)
          const v=z-side*Math.sin(yaw)+inset*Math.cos(yaw)
          offset+=1.76*w
          const bed=ground(u,v)
          if(bed<2.3||path(u,v)>.06)continue
          place(u,Math.min(y,bed+.36)-h*.31,v,w,h,d,yaw+bend+(rnd()-.5)*.52,.19,value)
        }
      }else{
        if(tier===1&&slope<.14&&rnd()<.97)continue
        if(!tier&&slope<.11&&rnd()<.54)continue
        const size=(tier?.11+rnd()**3*.55:.025+rnd()**3*.155)*(slope<.11?.36:1)
        place(x,y-size*.11,z,size*(.76+.85*rnd()),size*(.34+.55*rnd()),size*(.58+.41*rnd()),rnd()*Math.PI,.94,.83+rnd()*.31)
      }
    }
  }
}
