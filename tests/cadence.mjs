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
