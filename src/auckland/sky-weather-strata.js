// Inverse response of the rendered columns, measured by
// scripts/survey/sky-weather-cover.mjs. A modelled areal fraction is
// different from the threshold that shapes the liquid water content.
// The daytime boundary layer supports taller cumulus, so its response
// changes with solar elevation. The two upper profiles are independent.
export const areaKnots=[0,.01,.04,.1,.2,.3,.45,.6,.75,.9,.97,1]
export const solarKnots=[1,9,16,26,68]
const levels=solarKnots.map(a=>Math.sin(a*Math.PI/180))
const boundary=[
  [0,.269,.378,.474,.537,.573,.617,.657,.7,.773,.842,1],
  [0,.205,.302,.397,.487,.538,.593,.645,.699,.773,.842,1],
  [0,.175,.242,.322,.423,.5,.578,.641,.698,.773,.842,1],
  [0,.165,.212,.272,.364,.457,.563,.639,.699,.774,.842,1],
  [0,.16,.198,.231,.284,.361,.528,.63,.7,.774,.842,1]
]
const middle=[0,.019,.083,.198,.306,.384,.484,.583,.694,.844,.962,1]
const ice=[0,.056,.084,.153,.233,.295,.376,.456,.55,.686,.817,1]

function setting(curve,coverage){
  let hi=1
  while(hi<areaKnots.length-1&&areaKnots[hi]<coverage)hi++
  const lo=hi-1
  const t=(coverage-areaKnots[lo])/(areaKnots[hi]-areaKnots[lo])
  return curve[lo]+(curve[hi]-curve[lo])*t
}
export function projectLayers(layers,sunHeight,out){
  if(layers.w<=0)return out.set(0,0,0,0)
  let hi=1
  while(hi<levels.length-1&&levels[hi]<sunHeight)hi++
  const lo=hi-1
  const t=Math.max(0,Math.min(1,(sunHeight-levels[lo])/(levels[hi]-levels[lo])))
  const a=setting(boundary[lo],layers.x),b=setting(boundary[hi],layers.x)
  return out.set(a+(b-a)*t,setting(middle,layers.y),setting(ice,layers.z),layers.w)
}

// Slow variation between weather systems in addition to the short-term
// advection by wind. Use continuous UTC days so consecutive frames stay
// continuous through midnight, DST and New Year, and a shared date opens
// on the same field. XY are a displacement in km. Z shapes the amount
// of high filaments when the weather has no separate upper-air report.
export function cloudField(epoch,out){
  const d=epoch/86400000
  return out.set(
    12.14*Math.sin(.4283*d)+5.39*Math.sin(1.2579*d),
    10.72*Math.cos(.5173*d)+4.11*Math.sin(1.0827*d),
    .52+.286*Math.cos(1.1791*d)+.194*Math.sin(2.2764*d))
}

// Independent slow changes in upper winds turn the high cloud streaks.
// This is a continuous, deterministic field, not a seasonal colour or
// cloud multiplier. Store the rotation minus identity so a zero uniform
// in the offline coverage survey preserves the calibration orientation.
export function iceTurn(epoch,out){
  const d=epoch/86400000
  const a=Math.sin(.97*d)+.58*Math.sin(.23*d)+.22*Math.cos(.373*d)
  return out.set(Math.cos(a)-1,Math.sin(a))
}
