// Exercise the display estimate and the resolution governor with synthetic
// frames: no browser, no clock.
import assert from 'node:assert/strict'
import {display,governor,steps} from '../src/cadence.js'
let seed=7
const noise=n=>((seed=seed*16807%2147483647)/2147483647-.5)*n

// Safari rounds callback times to 1 ms.
function run(screen,hz,frames,cost=0){
  let now=1000,drawn=0,idle=true
  const shown=[]
  const beat=1000/hz
  for(let i=0;i<frames;i++){
    now+=Math.max(1,Math.ceil((idle?0:cost)/beat))*beat
    const t=Math.round(now)
    screen.sample(t,idle)
    if(screen.skip(t,drawn)){idle=true;continue}
    if(drawn)shown.push(t-drawn)
    drawn=t;idle=false
  }
  return shown
}
let screen=display()
for(let i=0,t=0;i<80;i++)screen.sample(Math.round(t+=1000/120),true)
let shown=run(screen,120,1200,5).slice(5)
assert(shown.every(ms=>ms>=16&&ms<=17),'120 Hz must settle on an even 60')
shown=run(screen,60,600,5).slice(2)
assert(shown.every(ms=>ms>=16&&ms<=17),'60 Hz must not be halved')
screen=display()
for(let i=0,t=0;i<80;i++)screen.sample(Math.round(t+=1000/60),true)
assert(Math.abs(screen.interval-16.7)<.5&&!screen.skip(1000,992))
run(screen,120,600,5)
assert(screen.interval<10,'Notice 120 Hz even while every callback draws')
// One phone went back and forth between 120 and 60 Hz: 8, 17, 8, 17 ms.
screen=display()
{
  let t=1000,drawn=0
  const kept=[]
  for(let i=0;i<400;i++){
    t+=i%3?8.3:16.7
    screen.sample(t,true)
    if(screen.skip(t,drawn))continue
    if(i>60)kept.push(t-drawn)
    drawn=t
  }
  assert(kept.every(ms=>ms>=12.5&&ms<=25.1),'A mixed display must not show frames 8 ms apart')
}
// A 60 Hz phone with a late frame now and then: 33 ms, or 25 and then 8 to
// catch up. Every callback is still wanted.
for(const [late,catchUp] of [[25,8.3],[26,7.3],[33.3,16.7],[24,9.3]]){
  screen=display()
  let t=1000,drawn=1000,skipped=0
  for(let i=0;i<600;i++){
    t+=i%4===1?late:i%4===2?catchUp:16.7
    screen.sample(Math.round(t),true)
    if(screen.skip(Math.round(t),drawn))skipped++
    else drawn=Math.round(t)
  }
  assert.equal(skipped,0,'A good frame was dropped after a late one of '+late+' ms')
}
// A steady 90 Hz display keeps every frame.
screen=display()
for(let i=0,t=0;i<80;i++)screen.sample(t+=1000/90,true)
assert(!screen.skip(1000,989))
screen=display()
for(let i=0,t=0;i<80;i++)screen.sample(t+=1000/30,true)
assert(screen.interval>30&&!screen.skip(5000,4967))
// Heavy frames alone must not look like a slow display.
screen=display()
for(let i=0,t=0;i<200;i++)screen.sample(t+=33,false)
assert(screen.interval<17)

function walk(g,seconds,cost,interval=1000/60,start=0){
  const events=[]
  let now=start
  while(now<start+seconds*1000){
    const gap=Math.max(1,Math.ceil((cost(g.scale)+noise(2))/interval))*interval
    now+=gap
    const change=g.frame(now,gap,interval)
    if(change)events.push([change,g.level,Math.round((now-start)/1000)])
  }
  return events
}
// Comfortable, with the odd hitch: never touched.
assert.deepEqual(walk(governor(),600,()=>9+(noise(1)>.47?14:0)),[])
// Slightly too slow at full size: settles, with ever rarer retries.
let g=governor(),events=walk(g,1800,s=>2+17*s*s)
assert(g.level>=1&&g.level<=3,JSON.stringify(events))
assert(events.filter(e=>e[2]>60).length<=4,'Swings: '+JSON.stringify(events))
// Hopeless: walks down to the floor in small steps and stays.
g=governor();events=walk(g,300,()=>30)
assert.equal(g.level,steps.length-1)
assert(events.every(([way],i)=>way==='down')&&events.length===4)
// Hot for a while, then cool: recovers without oscillating.
g=governor();walk(g,60,s=>2+17*s*s);const hot=g.level
events=walk(g,900,s=>8*s*s,1000/60,61000)
assert(hot>=1&&g.level===0&&events.every(([way])=>way==='up'))
// Low Power Mode shows every frame for 33 ms. That is not a miss.
assert.deepEqual(walk(governor(),300,()=>12,1000/30),[])
console.log('Cadence: 120 Hz paced to 60, 60 and 30 Hz untouched. Governor settles within',steps.length-1,'steps of at most',Math.round(100*(1-Math.min(...steps.slice(1).map((s,i)=>s/steps[i])))),'%.')
