// NIWA, The Climate and Weather of Auckland, p. 29
// https://webstatic.niwa.co.nz/static/Auckland%20ClimateWEB.pdf#page=29
// Estimate the vertical shape of an *existing* fog bank. Visibility at
// sea level remains the specified or reported value. In calm winter
// dawns radiative cooling traps fog in a shallow layer. Warm NE flow can
// instead fill a much deeper column, especially in late summer/autumn.
// Depths in metres are illustrative. No fog is inferred from the date.
const rad=Math.PI/180
const fade=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
export function fogDepth(sun,weather){
  const cool=fade(.5+.5*Math.cos((sun.longitude-109)*rad))
  const autumn=fade(.5+.5*Math.cos((sun.longitude-6)*rad))
  const ne=fade((Math.cos((weather.direction-45)*rad)-.19)/.81)
  const moving=fade((weather.wind-1.4)/4.6)
  const early=fade((Math.sin(sun.azimuth*rad)+.127)/.84)*fade((15-sun.apparent)/16)
  const calm=1-fade((weather.wind-1)/3.31)
  const bank=early*cool*calm*(1-.63*fade((weather.cloud-.36)/.64))
  const advected=moving*ne*(.22+.78*autumn)
  return 27.7-11.4*bank+95*advected
}
