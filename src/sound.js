// Wind, footsteps and a single continuous score share the visitor's mute switch.
export function soundscape(){
  let ctx, master, wind, filter, buffer, outside=false, enabled=false, stride=0
  let music,loading,reading=false,sleep,asked=0
  function mix(){
    if(music)music.gain.setTargetAtTime(reading?.36:outside?.46:.68,ctx.currentTime,.82)
  }
  async function playScore(){
    const response=await fetch(import.meta.env.BASE_URL+'music/light-in-the-valley.mp3')
    if(!response.ok)throw Error(response.status)
    const track=await ctx.decodeAudioData(await response.arrayBuffer())
    const source=ctx.createBufferSource()
    source.buffer=track
    source.loop=true
    music=ctx.createGain()
    music.gain.value=0
    source.connect(music).connect(master)
    source.start()
    mix()
  }
  function start(){
    // Mix with whatever the visitor already listens to, and stay silent when
    // the phone is switched to silent.
    if(navigator.audioSession)navigator.audioSession.type='ambient'
    ctx=new AudioContext()
    ctx.onstatechange=()=>api.changed?.()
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
    mix()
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
  const api={change,foot,changed:null,
  // Heard, or asked for and refused by the browser.
  get live(){return enabled&&ctx.state==='running'},
  get blocked(){return enabled&&ctx.state!=='running'&&performance.now()-asked>400},reading(on){
    reading=on
    mix()
  },resume(){
    if(!enabled)return
    asked=performance.now()
    ctx.resume()
  },toggle(slowly=false){
    if(!ctx)start()
    clearTimeout(sleep)
    enabled=!enabled
    if(enabled){
      asked=performance.now()
      ctx.resume()
      // Keep the wind and steps available on a slow or failed download.
      loading??=playScore().catch(()=>{loading=null})
    }else sleep=setTimeout(()=>ctx.suspend(),560)
    master.gain.setTargetAtTime(enabled?.58:0,ctx.currentTime,slowly?1.3:.085)
    return enabled
  },pause(paused){
    if(!ctx)return
    if(paused)ctx.suspend()
    else if(enabled)ctx.resume()
  }}
  return api
}
