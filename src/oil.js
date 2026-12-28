// Suggested positions, in metres. The exporter and the visible bowls share
// the same coordinates. Powers include dark adaptation, not photometry.
export function lamps(room,id){
  const out=[]
  const bowl=(x,y,z,power=3.8)=>out.push([x,y+.114,z,power])
  if(id==='kv9'){
    const side=(x,z,power)=>bowl(x,room.move(0,z)[1]-1.70,z,power)
    let s=1
    for(const z of [43.4,40.2,37.4,34.8,31.75,28.6,25.1,21.8,18.6,15.2,12,8.9,5.1,2.4]){
      side(s*1.03,z,z>42?2.3:4.35)
      s=-s
    }
    for(const [x,z] of [[-1.76,-1.24],[2.37,-1.32],[3.26,-3.9],[-3.45,-3.52],
      [-1.89,-4.05],[1.66,-5.92],[-2.72,-6.54]]){
      bowl(x,0,z,4.2)
    }
    for(const z of [-2.75,-5.43,-8.4,-11.4,-14.45,-17.65,-20.75,-23.9,-27.15,-30.34,-32.65]){
      side(s*(z>-7?.88:1.02),z,3.45)
      s=-s
    }
  }else if(id==='kv17'){
    for(const [x,z] of [[-3.12,1.16],[-1.2,2.37],[1.5,3.16],[3.28,1.03],
      [-.04,-.49],[2.15,-.42],[-.86,-2.85],[2.72,-3.32],[1.3,-5.18]])bowl(x,0,z,3.74)
    bowl(-3.41,-1.4,-2.30,2.37)
  }else{
    for(const [x,z] of [[-2.53,-1.28],[.23,-1.46],[2.48,-.98],[-2.34,1.27],[2.47,1.48]])bowl(x,0,z,4.3)
    bowl(5.51,0,.81,3.1)
    bowl(1.17,.9,3.97)
    bowl(-2.63,.9,9.6)
    bowl(.73,.9,8.65)
    bowl(3.56,.9,6.79)
  }
  return out
}
