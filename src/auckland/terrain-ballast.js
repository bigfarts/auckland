// Mt Albert station. The bare-earth grid has a long asphalt ramp from
// the Ballast Lane car park down to the access lane beside the tracks.
// LINZ BA31_1000_4144 (2024) instead has two distinct populations of
// laser returns, with up to 5 m of relief in less than a metre.
// Station u,v, top and toe (NZVD), taper at the two adjoining buildings.
import {stations,groundPoint,localPoint} from './station-index.js'
import {headwall,ease} from './terrain-headwall.js'
import {sealedAsphalt} from './quay-profile.js'
import {deck} from './airport-finish.js'

const profile=[
  [-103.41,-16.02,49.94,47.672,0],
  [-101.52,-15.781,49.96,47.545],
  [-99.72,-14.965,49.975,47.419],
  [-96,-14.823,49.966,47.149],
  [-92,-14.72,49.96,46.932],
  [-88,-14.57,49.962,46.666],
  [-84,-14.454,49.971,46.341],
  [-80,-14.309,49.997,46.021],
  [-76,-14.171,50.019,45.606],
  [-73,-14.111,50.066,45.342],
  [-70,-14.221,50.024,45.144],
  [-67,-14.286,49.98,45.056],
  [-65.327,-14.4,49.983,45.032],
  [-63.149,-14.517,49.951,45.03],
  [-61.311,-14.873,49.951,45.03],
  [-59.13,-15.631,49.66,45.033,0]
]
export function ballastBank(put){
  const frame=stations.get('Mt Albert')[0]
  // Both pavements use the raised skin. The unnamed OSM service way
  // below is outside the cut-out public street mask.
  const rows=profile.map(([u,v,hi,lo,w])=>
    [...groundPoint(frame,u,v),hi-.132,lo-.132,w])
  // Descending u places the upper shelf on the car park side.
  rows.reverse()
  headwall(put,rows.slice(0,3),false)
  headwall(put,rows.slice(2,-2))
  headwall(put,rows.slice(-3),false)
}

export function ballastGrade(x,z,h){
  if(x< -3200||x> -3159||z<2986||z>3036)return h
  const [u,v]=localPoint(stations.get('Mt Albert')[0],x,z)
  if(v< -30||v> -8||u<profile[0][0]||u>profile.at(-1)[0])return h
  for(let i=1;i<profile.length;i++){
    const a=profile[i-1],b=profile[i]
    if(u>b[0])continue
    const t=(u-a[0])/(b[0]-a[0])
    const at=k=>a[k]+t*(b[k]-a[k])
    const d=v-at(1),upper=d<0
    // Join intact asphalt before reaching the station stair or ballast.
    // At the southern end the upper slab continues beneath the
    // overhanging roof. The ground model ramps across the whole bay.
    const reach=5.27+9*ease((u+69.2)/2.93)
    const w=upper?ease((reach+d)/(.368*reach)):ease((5.537-d)/1.55)
    const strength=(a[4]??1)*(1-t)+(b[4]??1)*t
    return h+w*strength*(at(upper?2:3)-.132-h)
  }
  return h
}

// The 75 mm air photo shows sealed pavement on both sides, nine
// dividers plus an end stripe, and the path to the footbridge entrance.
// Leave the planted railway verge and the stair flanking strip intact.
export function ballastPaint(g,b){
  const pad=b.size*.5+48
  if(Math.abs(b.cx+3181)>pad||Math.abs(b.cz-3009)>pad)return
  const {x,z,tx,tz}=stations.get('Mt Albert')[0]
  g.save()
  g.transform(tx,tz,-tz,tx,x,z)
  g.beginPath()
  for(const [u,v] of [[-104.48,-15.817],[-101.7,-16.15],[-101.7,-25.22],[-99.99,-27.34],
    [-66.31,-27.322],[-62.892,-25.3],[-62.659,-14.356],[-49.011,-14.69],[-48.227,-10.417],
    [-69.275,-9.088],[-85.631,-9.515],[-101.788,-10.374],[-104.48,-10.785]])g.lineTo(u,v)
  g.closePath()
  g.fillStyle=sealedAsphalt
  g.fill()
  g.beginPath()
  g.lineCap='butt'
  g.lineWidth=.089
  g.setLineDash([])
  for(const u of [-95.493,-93.013,-90.514,-88.123,-85.66,-83.208,-80.785,-78.361,-75.897,-73.511]){
    const v=-15.998+.036*(u+95.493)
    g.moveTo(u-.067,v)
    g.lineTo(u+.031,v-3.501)
  }
  g.strokeStyle=deck.roadWhite
  g.stroke()
  g.beginPath()
  g.moveTo(-73.482,-19.083)
  g.lineTo(-73.328,-24.539)
  g.lineTo(-69.674,-26.822)
  g.moveTo(-69.611,-19.812)
  g.lineTo(-69.533,-22.473)
  g.lineTo(-68.376,-23.294)
  g.strokeStyle=deck.roadAmber
  g.lineWidth=.102
  g.stroke()
  g.restore()
}
