// Corridor B, right wall. Both photographs include the last walker, the arm,
// and three baskets. Register the wide view to the left edge of the close
// view at each grid row. UVs here run left to right, top to bottom, before
// Three's vertical flip. See notes/kv9-audit.md for the source registration.
export function entranceUV(name, u, v) {
  const left = .003
  const y = .002 + .972 * v
  if (name === 'upper-guide') return [left + .994 * u, y]

  // Homography from upper-guide to upper-b-sun in normalized plate space.
  // The bottom of the seam falls a little left of the top. A rectangular
  // crop would make the last pair of feet split apart from their legs.
  const w = .03708569 * left - .05254078 * y + 1
  const seamX = (.49131899 * left - .08140414 * y + .85882998) / w
  const seamY = (-.02657355 * left + .76565533 * y + .19877174) / w
  return [.002 + (seamX - .002) * u, seamY]
}
