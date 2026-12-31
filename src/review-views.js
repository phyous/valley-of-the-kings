const left=Math.PI/2,right=-left
// Query the walk for eye height on the original model. The candidate reuses
// that exact position, including Y, even when the floor has been adjusted.
// [name, z, yaw, pitch, magnification, x]
export const views=[
  ['b-border',40.38,right,.756,1.42,.04],
  ['b-caverns',37.56,right,.672,1.28,.06],
  ['b-ceiling',41.04,.03,1.30,1.00,.03],
  ['b-hand',41.00,-2.24,.31,1.12,-.18],
  ['b-hand-close',40.54,right,.355,1.63,.1],
  ['b-entry-right',43.36,right,.355,1.63,.1],
  ['b-king',44.00,left,.53,1.18,-.04],
  ['b-overview',45.47,0,.055,1.05,0],
  ['c-gate',34,0,-.032,1,0],
  // Left reveal, aimed at (-1.405, 2.5, 30.36) from the boardwalk.
  ['c-reveal',30.92,1.102,.119,1.2,-.3],
  ['f-descent',-3.92,.02,-.252,1.10,.02],
  ['f-join',-6.84,right,.19,1.08,.03],
  ['f-passage',-7.78,-1.38,.50,1.12,.1],
  ['f-baboons',-7.85,left,.78,1.38,.13],
  ['d-review',13.3,1.22,.235,1,.04],
  ['e-review',4.41,-1.23,.04,1,.01],
  ['g-review',-13.2,1.45,.08,1.1,.05],
  ['i-review',-29.27,-1.3,.21,1.13,.04],
  ['j-review',-35.5,0,-.08,1,.03],
  ['h-step',-24.99,-.84,1.005,1.35,-.06],
  ['h-trim',-26.47,right,.97,1.49,-.04]
]

// Matched stations for the second review. Keep the first camera links valid.
export const coverageViews=[
  ['f-opening',2.58,.32,.14,1,-.23],
  ['f-left',1.09,1.12,.19,1.02,-.15],
  ['f-right',1.09,-1.12,.19,1.02,.15],
  ['f-wing',.96,0,1.26,1.05,.02],
  ['f-meretseger',-4.03,.96,.44,1.05,-.16],
  ['f-rear',-7.18,-2.42,.71,1.45,.54],
  ['f-reverse',-6.53,2.96,.38,1,-.05],
  ['b-daylight',41.51,-2.17,.37,1.05,-.31],
  ['b-figure',43.36,right,.355,1.63,.1],
  ['b-height',43.29,-.6,1.28,1.03,.01],
  ['b-near',45.21,-2.29,.27,1,-.18],
  ['c-control',30.86,1.037,.18,1,-.23],
  ['d-duplicate',8.24,1.38,.16,1.05,.02],
  ['d-in',18.48,.21,.15,1,-.13],
  ['d-out',17.55,-1.21,.2,1,.02],
  ['e-in',7.51,.12,.15,1,-.1],
  ['e-out',6.4,1.15,.2,1,.08],
  ['g-south',-12.23,1.47,.02,1,.29],
  ['g-north',-13.45,-1.37,.04,1,-.38],
  ['g-ink',-15.96,1.54,-.01,1.05,.28],
  ['g-ceiling',-12.98,0,1.41,1,.05],
  ['i-ceiling',-31.25,3.14,1.44,1,.03],
  ['i-back',-30.06,2.92,.08,1,.04],
  ['g-in',-8.81,.3,.18,1,.13],
  ['g-out',-9.78,-1.11,.31,1,-.01],
  ['h-in',-16.51,.27,.19,1,-.05],
  ['h-out',-17.65,-1.19,.16,1,.01],
  ['i-in',-27.07,.16,.13,1,.02],
  ['i-out',-28.01,1.13,.21,1,.02],
  ['j-in',-32.42,.16,.07,1,.02],
  ['j-out',-33.39,-1.28,.23,1,.02],
  ['j-coffin',-37.59,.02,-.24,1.15,.56]
]
views.push(...coverageViews)

// Entrance texture review. The first sightline matches the reported view.
export const reliefViews=[
  ['relief',44.643,1.2933,.253,1,.1353],
  ['relief-oblique',44,Math.PI/2,.53,1.18,-.04],
  ['relief-king',44.72,1.47,.305,1.92,.02],
  ['relief-sun',43.31,Math.PI/2,.49,2.5,.1],
  ['relief-edge',43.9,1.46,.35,4,.1],
  ['relief-border',41.60,1.37,.38,1.25,.34],
  ['relief-north',41.51,-2.17,.37,1.05,-.31],
  ['relief-disk',41.31,-1.56,.21,1.52,-.17],
  ['relief-figure',43.36,right,.355,1.63,.1],
  ['relief-gate',45.17,.155,.067,1,.04]
]
views.push(...reliefViews)
