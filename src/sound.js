// Synthesised wind and footfalls only. Audio begins on an explicit gesture.
export function soundscape(){
  let ctx, master, wind, filter, buffer, outside=false, enabled=false, stride=0
  function start(){
    ctx=new AudioContext()
    master=ctx.createGain()
    master.gain.value=0
    master.connect(ctx.destination)
    buffer=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
    const a=buffer.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
    const source=ctx.createBufferSource()
    source.buffer=buffer;source.loop=true
    filter=ctx.createBiquadFilter()
    filter.type='lowpass';filter.Q.value=.6
    wind=ctx.createGain()
    const mod=ctx.createOscillator(),depth=ctx.createGain()
    mod.frequency.value=.095;depth.gain.value=.04
    mod.connect(depth).connect(wind.gain)
    source.connect(filter).connect(wind).connect(master)
    mod.start();source.start()
    change(outside)
  }
  function change(value){
    outside=value
    if(!ctx)return
    wind.gain.setTargetAtTime(outside?.24:.082,ctx.currentTime,.5)
    filter.frequency.setTargetAtTime(outside?580:205,ctx.currentTime,.5)
  }
  function foot(distance){
    if(!enabled)return
    stride+=distance
    if(stride<.79)return
    stride%=.79
    const s=ctx.createBufferSource(),low=ctx.createBiquadFilter(),g=ctx.createGain()
    s.buffer=buffer
    low.type='lowpass';low.frequency.value=(outside?720:310)+Math.random()*90
    const t=ctx.currentTime
    g.gain.value=0;g.gain.linearRampToValueAtTime(.29,t+.012)
    g.gain.exponentialRampToValueAtTime(.0001,t+.29)
    s.connect(low).connect(g).connect(master)
    s.start(t,Math.random()*4,.31)
  }
  return {change,foot,toggle(){
    if(!ctx)start()
    ctx.resume()
    enabled=!enabled
    master.gain.setTargetAtTime(enabled?.58:0,ctx.currentTime,.085)
    return enabled
  },pause(paused){
    if(ctx&&enabled){if(paused)ctx.suspend();else ctx.resume()}
  }}
}
