const veil=document.querySelector('#load')
const progress=veil.querySelector('.progress')
const label=veil.querySelector('#loadPercent')
let value=0

export function setProgress(percent){
  const next=Math.min(100,Math.floor(percent))
  if(!(next>value))return
  value=next
  progress.setAttribute('aria-valuenow',next)
  progress.style.setProperty('--fraction',next/100)
  label.textContent=next+'%'
}

export async function finishLoading(){
  setProgress(100)
  // Paint completion even when reduced motion disables the exit fade.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
}

export function resetLoading(){
  // Later map jumps use the original indeterminate indicator. Ignore any
  // delayed callbacks from the opening scene after leaving it.
  value=100
  progress.removeAttribute('aria-valuenow')
}

export function failLoading(webgl=false){
  veil.setAttribute('role','alert')
  veil.classList.remove('off')
  if(webgl){
    veil.innerHTML='<h2>WebGL 2 is unavailable</h2><p>Enable graphics acceleration and reopen the tour.</p>'
    return
  }
  veil.innerHTML='<h2>Unable to load the tour</h2><button class="gold pill">Try again</button>'
  veil.querySelector('button').onclick=()=>location.reload()
}
