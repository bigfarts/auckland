// Exterior pavements only. Areas follow the Auckland 2024–25 orthophoto,
// BA32_1000_3604/3704 ground returns and surveyed pedestrian alignments.
// The central walk volumes, door treads and bridge openings are handled by
// the building and university-levels modules. Coordinates in metres.
import {clockFrame,princesBeds} from './streetscape-princes.js'
import {nearSegment,within} from './world.js'
export const library=[1714.9,-574,.6934193]
export const eastWing=[1770.8,-651.6,.762]
const science=[1659.2,-313.7,.6999]
const alfred=[1669.6,-563.15,.37728]
export const quad=[1707.9,-507.85,.6977826]
export const quadPots=[
  [-30.42,11.134],[-26.836,24.941],[-17.564,24.899],[-8.989,24.953],
  [-2.04,24.88],[-1.64,22.94],[-1.69,18.236],[-1.634,11.94],
  [1.091,6.16],[10.73,4.17]
].map(([u,v])=>[u,v,46.31,.475])

// This one court has paired, facing seats and an integrated planter.
// OSM records each seat and bin separately across its hedge line.
export function inLibraryCourt(x,z){
  if(x<1756||x>1811||z< -569||z> -509)return false
  const [ox,oz,a]=library,c=Math.cos(a),s=Math.sin(a)
  const u=(x-ox)*c+(z-oz)*s,v=(z-oz)*c-(x-ox)*s
  return u>69&&u<88&&v> -21.2&&v< -8.3
}
const tar=0,light=1,basalt=2,clay=3,granite=4,syntheticTurf=5
const plots=[],cells=new Map(),stride=8192,cell=24
const code=(type,angle)=>'rgb(21,'+(angle?243:227)+','+(74+28*type)+')'
const registered=(line,type,angle)=>{
  const p=line.flat(),ink=type<0?'#002000':code(type,angle)
  let l=Infinity,r=-Infinity,t=Infinity,d=-Infinity
  for(const [x,z] of line){
    l=Math.min(l,x);t=Math.min(t,z);r=Math.max(r,x);d=Math.max(d,z)
  }
  const row={p,l,r,t,d,type,ink}
  plots.push(row)
  for(let i=Math.floor((l-3)/cell);i<=Math.floor((r+3)/cell);i++)
    for(let j=Math.floor((t-3)/cell);j<=Math.floor((d+3)/cell);j++){
      const key=i*stride+j
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push(row)
    }
}
function frame([x,z,a]){
  const c=Math.cos(a),s=Math.sin(a)
  const poly=(type,...points)=>registered(points.map(([u,v])=>[x+c*u-s*v,z+s*u+c*v]),type,a>.56)
  const slab=(type,l,r,t,d)=>poly(type,[l,t],[r,t],[r,d],[l,d])
  return {poly,slab}
}
{
  const {poly,slab}=frame(clockFrame)
  // Continuous front footpath, connected to Princes Street at the
  // stone stair and separate accessible entrance, behind the zebra.
  poly(tar,[-11.16,-112],[-7.58,-112],[-7.69,-51],[-7.34,-13],[-6.24,-3],
    [-6.23,3],[-7.82,11],[-8.13,62],[-8.04,112],[-6.68,138.5],
    [-12.16,138.5],[-11.91,117],[-11.72,55],[-11.39,10],[-11.36,-4])
  poly(tar,[-14.51,-.36],[-11.35,-4.48],[-1.14,-4.18],[-1.14,4.71],
    [-11.76,5.24],[-14.54,4.249])
  slab(tar,-19.63,-9.2,9.39,14.61)
  slab(tar,-39.94,-29.19,9.35,14.56)
  poly(clay,[-41.45,-95],[-39.18,-95],[-38.01,6],[-37.91,35.64],[-38.6,137],[-41.66,137])
  poly(tar,[-43.44,21.37],[-40.52,21.46],[-34.78,19.26],[-34.69,28.75],
    [-42.77,30.86],[-49.06,33.5],[-49.13,26.1])
  slab(tar,-34.95,-29.4,14.18,18.12)
  slab(tar,-19.1,-12.27,14.01,17.43)
  // Narrow links around the rear and downhill side.
  slab(tar,-10.6,19.62,47.05,49.7)
  poly(tar,[18.6,49.88],[16.65,47.35],[19.81,38.56],[21.45,15.5],[23.77,16.04],[22.07,39.5])
  for(const p of princesBeds)registered(p,-1,false)
}
{
  const {poly,slab}=frame(eastWing)
  // The remade ClockTower East entrance has a continuous asphalt apron
  // between the paired towers and south edge of the Barracks Lawn.
  poly(tar,[-7.12,-4.97],[-6.69,-7.75],[21.12,-9.13],[23.3,-10.29],
    [36.92,-10.44],[46.57,-9.42],[46.57,-6.18],[35,-5.51],[9.82,-4.12])
  slab(tar,17.47,28.61,-8.38,.316)
  slab(tar,-7.32,-3.19,-6.4,.216)
  slab(tar,13.628,32.97,-6.95,-3.491)
}
{
  // Alfred Street arcade. The dense canopy hides continuous dark
  // pavement between kerb and university buildings on the north side.
  const {poly,slab}=frame(alfred)
  poly(tar,[4.6,-11.8],[29,-11.6],[37,-17.77],[103,-12.72],[103,-8.21],
    [136,-13],[167.98,-9.5],[167.36,-.74],[4.09,-.873])
  poly(tar,[4.23,.66],[173,.72],[165.13,12.94],[145.66,13.65],[137.41,10.98],
    [92.51,11.15],[79.98,14.18],[58.43,14.52],[25.83,9.64],[5.12,10.88])
  // Loading aisle to the west of the commons.
  poly(tar,[3.44,9.61],[59.45,10.49],[53.8,40.36],[15.51,33.39],[4.53,29.66])
  slab(light,75.72,88.06,6.77,17.71)
}
{
  const {poly,slab}=frame(library)
  // Library entry and atrium-front paving, including the short covered
  // stretch facing the wayfinding board and the court beyond the columns.
  poly(basalt,[58.7,-35.61],[67.55,-31.55],[82.06,-24.87],[88.92,-10.77],
    [86.31,-4.01],[60.58,3.03],[58.7,3.21])
  slab(tar,22.77,60.4,-.1,10.05)
  slab(tar,-17.16,24.37,11.98,14.64)
  poly(basalt,[68.43,-32],[78.73,-27.83],[92.38,-13.66],[88.92,-7.5],
    [81.57,-2.25],[71.82,-2.61],[67.77,-14.2])
  slab(basalt,-14.85,6.53,-23.06,1.24)
  // Both sides of the surviving Barracks Wall. The west terrace has
  // a bend around the flanking angle. Leave grass in front of the
  // external face north of it, and seal the strip with the park seats.
  poly(tar,[17.12,-61.79],[21.79,-63.61],[51.75,-45.36],[50.01,-40.37],
    [48.65,-39.92],[45.04,-44.51],[20.83,-59.24],[17.19,-60.67])
  poly(tar,[45.82,-40.68],[49.79,-41.51],[54.16,-38.62],[59.22,-35.02],
    [64.86,-34.27],[63.63,-29.87],[59.39,-30.78],[55.75,-32.17],
    [49.42,-36.98],[48.44,-37.15])
  poly(tar,[50.07,-40.48],[51.72,-45.12],[72.45,-35.14],[71.94,-30.27])
  poly(tar,[71.46,-30.48],[79.26,-29.58],[88.94,-25.18],[88.72,-22.04])
}
{
  const {slab,poly}=frame(quad)
  // Former Maidment site to the west of the Student Union. The lawn
  // appears in Clough & Associates Sept 2026 assessment, figures 37–38.
  poly(clay,[-36.76,7.88],[-.99,7.88],[-.99,29.54],[-25.13,29.54],[-32.48,26.12])
  slab(syntheticTurf,-31.66,-2.18,11.47,24.143)
  slab(tar,-37.83,-.86,-13.23,7.84)
  slab(granite,-1.12,19.28,-.39,26.61)
  slab(clay,-.22,26.68,-29.28,-21.66)
  slab(clay,28.84,44.21,-37.62,-30.31)
  poly(basalt,[58.06,-39.87],[87.97,-53.14],[88.19,-28.27],[56.63,-28.27])
  poly(basalt,[67.33,-44.36],[76.74,-50.33],[78.87,-46.79],[69.26,-40.84])
  slab(basalt,53.72,78.26,-34.72,33.23)
  slab(tar,32.145,55.1,-22.233,39.447)
  slab(tar,81.94,89.07,-39.21,18.37)
  slab(light,88.62,94.21,-40.18,30.73)
}
{
  const {poly,slab}=frame(science)
  // Engineering and Science follow Symonds Street. The acute curtain
  // at 302 follows the Wellesley ramp instead of the campus grid.
  slab(light,-1.75,6.85,-149,18.21)
  slab(light,-5.11,2,-146.21,-70.31)
  slab(granite,-110,-38,-127.97,-93.18)
  slab(granite,-124.07,-116.5,-79.17,-68.126)
  slab(granite,-124.046,-107.894,-98.309,-93.011)
  slab(granite,-55.645,-46.78,-97.459,-61.946)
  slab(granite,-52.701,.183,-69.761,-58.985)
  poly(syntheticTurf,[-58.124,-99.636],[-91.604,-99.359],[-91.419,-108.681],
    [-85.576,-116.549],[-67.044,-116.619],[-57.184,-109.745])
  poly(tar,[-123.403,-93.121],[-116.48,-93.044],[-116.51,-79.141],[-123.521,-79.174])
  poly(tar,[-123.478,-68.12],[-116.491,-68.124],[-116.502,-18.182],[-122.615,-22.114])
  poly(light,[-47,-1.506],[6.5,14.437],[6.5,21.537],[-47,5.594])
  slab(light,26,36,-195,-47)
  slab(basalt,64,77,-181,-171)
}

export function pavedCampus(x,z,r=.2){
  if(x<1485||x>2184||z< -845||z> -202)return false
  const group=cells.get(Math.floor(x/cell)*stride+Math.floor(z/cell))
  if(!group)return false
  for(let k=group.length-1;k>=0;k--){
    const q=group[k],d=q.type<0?0:Math.min(r,3)
    if(x<q.l-d||x>q.r+d||z<q.t-d||z>q.d+d)continue
    const p=q.p
    if(within(p,x,z))return q.type>=0
    if(d>0)for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
      if(nearSegment(x,z,p[i],p[i+1],p[j],p[j+1])<d*d)return true
  }
  return false
}

export function campusPaving(g,b,pad){
  const r=b.size*.5+pad,x=b.cx,z=b.cz
  if(x+r<1485||x-r>2184||z+r< -845||z-r> -202)return
  g.save()
  for(const {p,l,t,r:right,d,ink} of plots){
    if(l>x+r||right<x-r||t>z+r||d<z-r)continue
    g.fillStyle=ink
    g.beginPath()
    g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.closePath()
    g.fill()
  }
  g.restore()
}
