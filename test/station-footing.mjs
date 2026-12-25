// node test/station-footing.mjs
// Exercise an actual walk between the platform, overbridge and public
// approach. Use the controller's axis order, 65 mm maximum increment,
// standing eye position and last actual floor on every elevation query.

import assert from 'node:assert/strict'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {connections} from '../src/auckland/station-routes.js'
import {fareUnits,paerataMain} from '../src/auckland/station-paerata-plan.js'
import {druryGreat,druryPark,southReaders,parkReaders,gatePosition} from '../src/auckland/station-drury-plan.js'
import {warningPads} from '../src/auckland/station-warning.js'
import {stations,groundPoint} from '../src/auckland/station-index.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {platformDeck} from '../src/auckland/station-deck.js'
import {stationPassages} from '../src/auckland/station-passages.js'
import {nearbyPlatforms} from '../src/auckland/station-index.js'

const {world,area}=district()
const scene=Object.assign(Object.create(Stream.prototype),{
  world,traffic:{used:false},trains:{},marina:{},gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
const eye=1.67
let steps=0,runs=0,maxRise=0
function check(name,points,h0,h1){
  const s=stations.get(name)[0]
  area(s.x,s.z,278)
  const poses=points.map(([u,v])=>toVilla(...groundPoint(s,u,v)).slice(0,2))
  const place=(i,t)=>points[i-1].map((l,j)=>Number((l+(points[i][j]-l)*t).toFixed(3)))
  for(const reverse of [false,true]){
    const ps=reverse?[...poses].reverse():poses
    const start=reverse?h1:h0,finish=reverse?h0:h1
    let [x,z]=ps[0],height=start-home.alt+eye
    for(let i=1;i<ps.length;i++){
      const dx=ps[i][0]-x,dz=ps[i][1]-z
      const n=Math.ceil(Math.hypot(dx,dz)/.065)
      for(let j=1;j<=n;j++){
        const u=x+dx/n,v=z+dz/n,prior=height-eye
        const onPlane=scene.floor(u,v,prior)
        const d=Math.max(0,Math.abs(onPlane-prior))
        const note=name+' '+(reverse?'in ':'out ')+place(reverse?ps.length-i:i,reverse?1-j/n:j/n)+' at '+(prior+home.alt).toFixed(3)
        assert(!scene.blocked(u,z,prior)&&!scene.blocked(u,v,prior),note+' blocked')
        assert(d<.24,note+' height change '+d)
        x=u;z=v;height=onPlane+eye
        steps++
        maxRise=Math.max(maxRise,d)
      }
    }
    assert(Math.abs(height+home.alt-eye-finish)<.25,name+' wrong arrival '+(height+home.alt-eye))
    runs++
  }
}
for(const side of [-.625,.625]){
  check('Mt Albert',[[-46,.83],[-50,.65+side],[-52.317,.491+side],[-65.82,.146+side],
    [-66.41,.146+side],[-66.81,.35],[-67.51,-.972],[-68.261,-3.32],[-69.72,-16.62],[-70.731,-20.878],[-71.162,-22.467]],46.6128,50.36)
  check('Mt Albert',[[-52,.491+side],[-65.82,.146+side],[-66.341,.146+side],[-66.95,-.49],
    [-70,-.434],[-71.383,-.073],[-74.674,1.19],[-125,3.57]],46.6128,51.046)
}
// Leave the northern balcony below the plaza and continue beyond both
// retaining returns. Reverse walks must not be captured by the street.
// Keep the mapped bollard at the end of the ramp between the walks.
for(const d of [-1.53,-.74,.74,1.53]){
  check('Te Waihorotiu',[[-106.248+d,-.42],[-106.248+d,-19.19],
    [-106.397+d,-47.216],[-106.397+d,-51.356]],16.087,18.61)
}
check('Homai',[[42,-.49],[49.503,-.497],[112.214,-2.872],[131.315,-3.343]],31.08,36.282)
// Confirm the walk controller sees the recovered walking grade in
// both directions. These approaches lost stairs or turf-covered
// portions of slab to the older terrain and bridge seat surfaces.
check('Greenlane',[[-71.985,.237],[-75.49,.272],[-117.26,.15]],57.974,63.09)
check('Manurewa',[[-37.635,-2.259],[-37.617,-5.32],[-38.012,-18.367]],29.198,32.158)
check('Manurewa',[[-33.94,-2.201],[-34.825,-6.913],[-34.903,-14.1],[-35.191,-18.152]],29.163,32.154)
check('Parnell',[[-96.291,-4.643],[-85.968,-5.352],[-35.146,-5.597]],14.681,19.189)
check('Parnell',[[-45.869,15.449],[-24.513,15.844],[-.663,16.284]],17.391,19.689)
check('Morningside',[[-75.218,-9.403],[-85.648,-14.611]],32.717,34.22)
check('Kingsland',[[-74.961,12.473],[-81.944,14.053]],45.602,42.436)
// On Paerātā platform 1 the west gate is shut. The directional line
// leads back to the bridge, across the tracks to the working exit.
const gatePoint=(x,z)=>{
  const [u,v]=paerataMain
  const a=paerataMain[4]+Math.PI
  return [u+Math.cos(a)*x+Math.sin(a)*z,v-Math.sin(a)*x+Math.cos(a)*z]
}
check('Paerata',[[-24.143,-10.802],[-24.143,3.313],[-32.701,3.313],[-32.701,-7.117],
  [-35.224,-7.134],[-57.956,-6.828],[-59.705,-6.828],[-59.705,-59.128],
  [-59.677,-64.151],[-59.614,-66.739]],44.6178,50.583)
for(let i=1;i<fareUnits.length;i++){
  const x=(fareUnits[i-1]+fareUnits[i])*.5
  check('Paerata',[[-59.614,-66.739],gatePoint(0,-3.241),gatePoint(x,-2.254),
    gatePoint(x,2.135),gatePoint(0,3.633),[-58.507,-76.021],[-57.481,-83.618]],50.583,49.917)
}
// Both approaches in Drury are open. Follow every fare lane through
// the actual bollard gaps in both directions using the same controls.
for(const [row,lanes,exits] of [
  [druryGreat,southReaders,[1.04,2.576,2.751]],
  [druryPark,parkReaders,[-1.57,0,1.775,1.775]]
]){
  const west=row===druryGreat
  for(let i=1;i<lanes.length;i++){
    const x=(lanes[i]+lanes[i-1])*.5,gap=exits[i-1]
    const walk=[west?[1.079,-7.2]:[-1.02,-13.26],[1,-4.841],
      [x,-2.789],[x,2.578],[gap,4.22],[gap,5.47],west?[-1,13.8]:[.8,12.32]]
    check('Drury',walk.map(([u,v])=>gatePosition(row,u,v)),west?9.106:11.119,west?8.617:10.65)
  }
}
assert(maxRise<.19)
console.log(runs,'walks,',steps,'controller increments at',eye+' m, largest step',maxRise.toFixed(3),'m')

const flights=connections.filter(q=>q.centreRail)
assert.equal(flights.filter(q=>q.count).length,3)
for(const q of flights){
  const d=q.span*.5
  const [x,z]=toVilla(q.x+q.tx*d,q.z+q.tz*d)
  assert(scene.blocked(x,z,q.y+q.rise*.5-home.alt),'missing centre rail')
}

// Compare walking levels to the actual mesh packet. In particular,
// a valid elevation over a subway mouth can be missing its support.

const pads=connections.flatMap(q=>warningPads(q)||[])
const places=new Set(),cells=new Map(),tests=[]
const key=(x,z)=>x*65536+z
for(const m of pads){
  for(const row of m.grid)for(const p of row){
    const test={m,x:p.x,z:p.z,y:p.y,support:Infinity,touch:Infinity}
    tests.push(test)
    const k=key(Math.floor(test.x),Math.floor(test.z))
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(test)
    for(const dx of [-7,7])for(const dz of [-7,7]){
      places.add([Math.floor((p.x+dx)/60),Math.floor((p.z+dz)/60)].join(','))
    }
  }
}
const allowed=new Set(['tactile','stationCast','stationDeck','stationPavers','stationBrick','stationBasalt','pierFace'])
for(const place of places){
  const [l,c]=place.split(',').map(Number)
  const b=new District({terrain:()=>0},l*60,c*60,60,0,1)
  stationPassages(b)
  for(const s of nearbyPlatforms(b.cx,b.cz)){
    if(!s.enclosed)b.at(s.x,0,s.z,s.yaw,()=>platformDeck(b,s))
  }
  for(const {id,p,i} of b.finish().parts){
    if(!allowed.has(id))continue
    const touch=id==='tactile'
    for(let j=0;j<i.length;j+=3){
      const a=i[j]*3,m=i[j+1]*3,t=i[j+2]*3
      const x=b.ox+p[a],z=b.oz+p[a+2]
      const u=p[m]-p[a],v=p[m+2]-p[a+2],s=p[t]-p[a],h=p[t+2]-p[a+2]
      const det=u*h-s*v
      if(det> -1.e-6)continue
      const ax=Math.floor(x+Math.min(0,u,s)-.0001),az=Math.floor(z+Math.min(0,v,h)-.0001)
      const ex=Math.floor(x+Math.max(0,u,s)+.0001),ez=Math.floor(z+Math.max(0,v,h)+.0001)
      for(let a0=ax;a0<=ex;a0++)for(let c0=az;c0<=ez;c0++){
        const list=cells.get(key(a0,c0))
        if(!list)continue
        for(const point of list){
          const dx=point.x-x,dz=point.z-z
          const f=(dx*h-dz*s)/det,g=(dz*u-dx*v)/det
          if(Math.min(f,g,1-f-g)<-.0001)continue
          const y=p[a+1]+(p[m+1]-p[a+1])*f+(p[t+1]-p[a+1])*g
          if(touch)point.touch=Math.min(point.touch,Math.abs(y-point.y-.0054))
          else point.support=Math.min(point.support,Math.abs(y-point.y))
        }
      }
    }
  }
}

assert(pads.length>=280)
assert(new Set(pads.map(m=>m.q.s.name)).size>=30)
let worst=0
for(const p of tests){
  const where=p.m.q.s.name+' '+p.x.toFixed(2)+' '+p.z.toFixed(2)
  assert(p.touch<.0034,where+' warning surface mismatch '+p.touch)
  assert(p.support<.0046,where+' unsupported warning slab '+p.support)
  worst=Math.max(worst,p.touch+p.support)
}
console.log(pads.length,'warning pads,',tests.length,'triangle contacts, greatest residual',(1000*worst).toFixed(2),'mm')
