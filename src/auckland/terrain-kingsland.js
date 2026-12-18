// Kingsland, southern side of New North Road. The bare-earth grid
// interpolates across the car park, two roofs and the western stair.
// LINZ BA31_1000_4049 (2024, 75 mm) shows one continuous retaining
// edge. Its crest drops from 53.3 to 48.1 m (NZVD) along the station.
// u, v in the platform frame, paved crest, fade at the two ends.
import {groundPoint,localPoint,section,stations} from './station-index.js'
import {headwall,ease} from './terrain-headwall.js'
import {sealedAsphalt} from './quay-profile.js'
import {deck} from './airport-finish.js'

const profile=[
  [-121.098,-.11,53.32],[-117.42,-.52,53.32],[-110.27,-1.447,53.32],
  [-104.58,-2.209,53.32],[-99.4,-2.853,53.32],[-94,-3.56,53.32],
  [-89,-4.052,53.31],[-84,-4.071,53.3],[-79,-4.038,53.29],
  [-74.59,-4.069,53.3],[-72.317,-4.016,53.3],[-59.154,-3.217,53.3],
  [-58.316,-3.206,53.24],[-56.341,-3.272,50.73],[-53.36,-3.317,49.14],
  [-48.77,-3.33,49.18],[-45.74,-3.369,50.695],[-42,-3.485,50.76],
  [-37,-3.525,50.839],[-32.16,-3.56,50.978],[-29.364,-4.317,51.1],
  [-8.439,-3.504,51.1],[-5.059,-3.327,51.048],[.07,-3.311,50.898],
  [4.21,-3.324,50.616],[9.04,-3.348,50.107],[13.09,-3.447,49.527],
  [16.718,-3.419,48.947],[17.542,-3.427,48.849],[18.167,-3.439,48.792,0]
]

export function kingslandBank(put){
  const frame=stations.get('Kingsland')[0]
  const rows=profile.map(([u,v,hi,w])=>{
    // The stair descends under the tracks just below the west end.
    // Stop the wall foot short of the opening, retain the native
    // ramp and let the independently modelled stair cut the passage.
    const lo=u< -99?46.579-.748*ease((-99-u)/17):
      u< -80?45.42+1.159*ease((-80-u)/19):section(frame,u).ay-.349
    return [...groundPoint(frame,u,v),hi-.132,lo,w]
  })
  // The two upper storeys sit directly on the retaining wall.
  // End each exposed guard before it penetrates the abutting house.
  for(const [a,b,guard] of [[0,10,true],[10,11,false],[11,20,true],[20,21,false],[21,29,true]]){
    headwall(put,rows.slice(a,b+1).reverse(),guard)
  }
  // West return at the large tree, past the dark service lane.
  headwall(put,[rows[0],
    [...groundPoint(frame,-120.942,-3.95),53.188,48.197],
    [...groundPoint(frame,-121.183,-7.455),53.188,51.193],
    [...groundPoint(frame,-121.259,-9.663),53.188,52.706,0]])
}

export function kingslandGrade(x,z,h){
  if(x< -646||x> -498||z<1716||z>1798)return h
  const [u,v]=localPoint(stations.get('Kingsland')[0],x,z)
  if(u<profile[0][0]||u>profile.at(-1)[0]||v< -21||v>1.29)return h
  for(let i=1;i<profile.length;i++){
    const a=profile[i-1],b=profile[i]
    if(u>b[0])continue
    const t=(u-a[0])/(b[0]-a[0])
    const d=a[1]+(b[1]-a[1])*t-v
    if(d<0){
      // The original slope is particularly broad above the subway.
      // Remove its remaining ridge without raising the stair opening.
      const w=ease((u+98)/6)*ease((-77-u)/3.1)*ease((1.29-v)/1.84)
      return h-w*Math.max(0,h-(45.42+1.159*ease((-80-u)/19)))
    }
    const interior=ease((u+73)/1.48)*ease((-57.35-u)/1.804)+
      ease((u+30.671)/1.619)*ease((-6.978-u)/1.743)
    const reach=4.517+11.431*interior+7.53*ease((-98-u)/13.46)
    const weight=ease((reach-d)/(.419*reach))*((1-t)*(a[3]??1)+t*(b[3]??1))
    return h+weight*(a[2]+(b[2]-a[2])*t-.132-h)
  }
  return h
}

export function kingslandPaint(g,b){
  if(Math.abs(b.cx+570)>b.size*.5+78||Math.abs(b.cz-1760)>b.size*.5+42)return
  const {x,z,tx,tz}=stations.get('Kingsland')[0]
  g.save()
  g.transform(tx,tz,-tz,tx,x,z)
  g.fillStyle=sealedAsphalt
  g.beginPath()
  for(const [u,v] of [profile[0],[-121.354,-14.198],[-85.577,-12.531],
    [-85.09,-25.648],[-78.121,-25.329],[-78.061,-16.328],[-71.405,-15.941],
    ...profile.slice(1,11).reverse()])g.lineTo(u,v)
  g.closePath()
  g.fill()
  g.beginPath()
  for(const [u,v] of [[-58.7,-6.6],[-58.18,-10.964],[-52.201,-13.12],
    [-30.3,-12.62],[-31.39,-3.79],[-45.659,-3.955],[-46.122,-6.443]])g.lineTo(u,v)
  g.closePath()
  g.fill()
  g.fillRect(-7.983,-7.883,24.34,4.41)
  g.beginPath()
  // Two pairs of adjacent stripe markings are visible in the photo.
  g.moveTo(-90.929,-4.31)
  g.lineTo(-90.461,-6.884)
  g.lineTo(-80.534,-6.974)
  g.lineTo(-81.231,-4.28)
  g.moveTo(-85.393,-6.921)
  g.lineTo(-85.925,-4.251)
  g.moveTo(-42.485,-7.404)
  g.lineTo(-33.469,-7.392)
  g.moveTo(-37.81,-4.271)
  g.lineTo(-37.324,-10.317)
  g.setLineDash([])
  g.lineWidth=.081
  g.strokeStyle=deck.roadWhite
  g.stroke()
  g.restore()
}
