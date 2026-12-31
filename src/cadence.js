// Display timing, kept apart from the renderer so it can be tested alone.

// The real interval between callbacks. Only a gap that follows an idle
// callback counts, because our own work can stretch the others. One shorter
// than the current estimate always counts: nothing can speed a display up.
export function display(){
  const gaps=[],quick=[]
  let last=0,interval=1000/60,mixed=false,before=0
  return {
    get interval(){return interval},
    sample(now,idle){
      const gap=now-last,sum=gap+before
      last=now
      before=gap
      if(gap<3||gap>120||!idle&&gap>interval*.75)return
      gaps.push(gap)
      if(gaps.length>60)gaps.shift()
      if(gaps.length>=20){
        interval=[...gaps].sort((a,b)=>a-b)[gaps.length>>1]
      }
      // A phone can switch between 120 and 60 Hz as it goes. A short gap that
      // only catches up after a late frame is no sign of that: together the
      // two make whole frames of 60 Hz. Skipping then would lose a good frame.
      const whole=Math.abs(sum/(1000/60)-Math.round(sum/(1000/60)))<.13
      quick.push(gap<10&&!(sum-gap>gap+3&&whole))
      if(quick.length>60)quick.shift()
      mixed=quick.length>=20&&quick.filter(Boolean).length>quick.length*.2
    },
    // A phone at 120 Hz would hold some frames for 8 ms and others for 17,
    // which looks like stutter. Draw every second callback instead.
    skip(now,drawn){return (interval<10||mixed)&&now-drawn<12.5}
  }
}

// The last resort for a phone that cannot keep up at full resolution, for
// instance after many minutes in the sun. It acts only on proof: a quarter
// of frames late in two successive windows of movement, none of them excused
// by an upload, a resize or a new shader. Steps are small, they apply at rest
// as well so that stopping never changes the sharpness. A step is taken back
// after half a minute of flawless walking. Each time that proves wrong, the
// next attempt waits ten times longer, so it cannot swing back and forth.
export const steps=[1,.93,.87,.81,.75]
export function governor(){
  let level=0,seen=0,late=0,strikes=0,calm=0,changed=-Infinity
  const patience=steps.map(()=>20)
  return {
    get level(){return level},
    get scale(){return steps[level]},
    // Returns 'down' or 'up' when the scale has changed.
    frame(now,gap,interval){
      // 60 Hz is the target. A browser held at 30 is not our fault.
      const target=Math.max(1000/60,interval)
      if(gap>250)return
      seen++
      if(gap>target*1.5)late++
      if(seen<90)return
      const share=late/seen
      seen=late=0
      strikes=share>.25?strikes+1:0
      calm=share<.02?calm+1:0
      if(now-changed<1500)return
      if(strikes>=2&&level<steps.length-1){
        level++;strikes=calm=0;changed=now
        return 'down'
      }
      if(level>0&&calm>=patience[level]){
        patience[level]*=10
        level--;strikes=calm=0;changed=now
        return 'up'
      }
    }
  }
}
