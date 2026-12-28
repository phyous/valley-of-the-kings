const shapes={
  translate:'<path d="M2 5h12M8 2v3m4 0c-1 6-5 10-10 12M5 9c1.3 2.7 3.3 4.7 6 6m1 6 4.8-12 5 12m-8.1-4h6"/>',
  scan:'<path d="M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M2 12h20M8 8h8M8 16h8"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2M3 2v5h5"/>',
  horizon:'<path d="M2 16h20M5 19h14M9 22h6M6 16a6 6 0 1 1 12 0M12 2v4M3 7l3 3M21 7l-3 3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  torch:'<path d="M6 3h12v4l-3 5v9H9v-9L6 7zM6 7h12m-9 5h6m-3 3v1"/>',
  book:'<path d="M12 6C8 3 5 3 2 4v14c3-1 6-1 10 2 4-3 7-3 10-2V4c-3-1-6-1-10 2v14" />',
  plus:'<path d="M5 12h14M12 5v14"/>',
  minus:'<path d="M5 12h14"/>',
  check:'<path d="M4 13l5 5L20 6"/>',
  map:'<path d="m3 5 6-2.5 6 2.5 6-2.5v16L15 21l-6-2.5L3 21zM9 3v15M15 5v15.5"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a5.5 5.5 0 0 1 0 8m3-11a9 9 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  info:'<circle cx="12" cy="12" r="9.25"/><path d="M12 11v5m-.1-8.3h.2" stroke-width="2"/>',
  full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  shrink:'<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  left:'<path d="m14.5 6-6 6 6 6"/>',right:'<path d="m9.5 6 6 6-6 6"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  up:'<path d="M5 19 18.5 5.5M6 5.5h12.5V18"/>',
  close:'<path d="m5.5 5.5 13 13m0-13-13 13"/>',
  mouse:'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 6v4"/>',
  pin:'<path d="M12 22S4.6 14.1 4.6 9a7.4 7.4 0 1 1 14.8 0c0 5.1-7.4 13-7.4 13Z"/><circle cx="12" cy="9" r="2.6"/>',
  walk:'<circle cx="14.8" cy="3.5" r="1.7"/><path d="m6 13 1-4 5.1-2.3 3 1.5 1.3 3.3 3.4 1.7M12 7l-1.5 7 4.3 2.2.5 5.5M10.5 14l-2 4-4 3"/>',
  eye:'<path d="M1.3 10.5c3.9-1 5.5-4.1 10.5-3.4 4.6.7 6.3 4.9 10.9 5.2-6.1.7-11.4 2.4-16 .1L3 10m-.1-3.3c3.2-.6 5.3-3.7 10.2-2.6 3.3.7 5.1 3.5 8.9 4.3M11 13.7l-.4 6.6m6.6-7c-2 1.3-2.7 3.8-1.2 5.1 1.5 1.4 4-.1 2.8-1.8"/><circle cx="10.9" cy="10.2" r="2.55" fill="currentColor" stroke="none"/>',
  reset:'<path d="M4 10a8 8 0 1 1 1.4 7M4 4v6h6"/>',
}
export const icon=(name)=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`
export function icons(root=document) {
  for(const el of root.querySelectorAll('[data-icon]')) el.innerHTML=icon(el.dataset.icon)
}
