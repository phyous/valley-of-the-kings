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
    // On the banks of J, down on the floor of its court, and beside the lid in K.
    for(const [x,y,z,power] of [[-2.9,-5.74,-37.35,3.9],[3.05,-5.74,-37.35,3.9],[-4.9,-5.76,-41.5,4.6],
      [3.25,-5.76,-42.45,4.6],[-.95,-6.92,-42.75,4.2],[1.35,-6.92,-42.95,4.2],[.92,-5.95,-45.3,3.6]])bowl(x,y,z,power)
  }else if(id==='kv17'){
    for(const [x,z] of [[-3.12,1.16],[-1.2,2.37],[1.5,3.16],[3.28,1.03],
      [-.04,-.49],[2.15,-.42],[-.86,-2.85],[2.72,-3.32]])bowl(x,0,z,3.74)
    bowl(1.3,-.985,-6.18,3.74)
    bowl(-3.41,-3.10*8/18,-2.30,2.37)
  }else{
    for(const [x,z] of [[-2.83,-1.28],[.23,-1.91],[2.82,-.98],[-2.84,1.27],[2.82,1.48]])bowl(x,0,z,4.3)
    bowl(5.51,-.163,.5,3.1)
    bowl(1.17,.939,3.97)
    bowl(-2.63,-.13,9.6)
    bowl(.73,.939,8.65)
    bowl(3.56,1.34,6.79)
  }
  return out
}
