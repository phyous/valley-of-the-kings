import * as T from 'three'

// Model the irregular face of the retaining wall separately from its
// structural core. The two height strips come from different sides of
// the ramp. No painted surfaces or inscriptions use this displacement.
export function cheek(side,half,brow,local,top,field){
  const [cols,rows]=new Uint16Array(field,0,2)
  const heights=new Int8Array(field,4)
  const count=(cols+1)*(rows+1)
  const offset=side>0?0:count
  const pos=[],index=[],colors=[],uv=[]
  const triangle=(a,b,c)=>index.push(a,side<0?b:c,side<0?c:b)
  const edge=z=>.008*Math.cos(4.2*z+side)+.0027*Math.sin(32*z+2*side)
  const total=rows+32
  for(let j=0;j<=total;j++){
    for(let i=0;i<=cols;i++){
      const z=brow*i/cols
      const crown=top(z)+edge(z)
      const transition=rows*.026
      const drop=j<=rows?j*.026:transition+(crown+.14*z+.072-transition)*(j-rows)/(total-rows)
      const rise=j<=rows?heights[offset+j*(cols+1)+i]*.001:0
      const wear=.0065*Math.sin(5*z+drop*2)+.004*Math.cos(8*drop-3*z+side)
      const inner=half-wear-rise
      // Returns run back into the wall core. Hide the transition below
      // the last paving slab and inside the blade of the overhang.
      const x=i===0||i===cols?half+.105:inner
      pos.push(...local(side*x,crown-drop,z))
      const cavity=1+Math.min(0,rise)*4
      colors.push(1.035*cavity,1.018*cavity,.99*cavity)
      uv.push(z,drop)
      if(i&&j){
        const d=j*(cols+1)+i,c=d-1,b=d-cols-1,a=b-1
        triangle(a,b,c)
        triangle(c,b,d)
      }
    }
  }
  const g=new T.BufferGeometry()
  for(const [name,array,n] of [['position',pos,3],['uv',uv,2],['color',colors,3],
    ['surfaceType',new Float32Array(pos.length/3).fill(6),1]]){
    g.setAttribute(name,new T.Float32BufferAttribute(array,n))
  }
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
