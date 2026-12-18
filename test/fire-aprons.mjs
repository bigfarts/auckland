// Verify apparatus bays are clear of parked cars and that the cast
// ramp descends across the full entrance, including skewed kerb rings.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {fireStationDrives} from '../src/auckland/architecture-public-drives.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {roadLayers} from '../src/auckland/paving.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {streetParking} from '../src/auckland/parking.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {nearSegment} from '../src/auckland/world.js'

const {world,area}=district()
let stations=0,probes=0,nearest=Infinity,high=0
function lip(b,x,z){
  const {p,i}=b.batches.get('kerb')
  let y=-Infinity
  for(let j=0;j<i.length;j+=3){
    const a=i[j]*3,l=i[j+1]*3,r=i[j+2]*3
    const ax=p[a],az=p[a+2]
    const u=x-b.ox-ax,v=z-b.oz-az
    if(Math.abs(u)>3||Math.abs(v)>3)continue
    const lx=p[l]-ax,lz=p[l+2]-az,rx=p[r]-ax,rz=p[r+2]-az
    const det=lx*rz-rx*lz
    if(Math.abs(det)<1e-10)continue
    const g=(u*rz-v*rx)/det,h=(lx*v-lz*u)/det
    if(Math.min(g,h,1-g-h)<-.000006)continue
    y=Math.max(y,g*p[l+1]+h*p[r+1]+(1-g-h)*p[a+1])
  }
  return y-groundAt(b,x,z)
}

for(const d of fireStationDrives({cx:0,cz:0,size:120000})){
  const {ax,az,bx,bz,half}=d
  area(bx,bz,263)
  const b=new District(world,Math.round(bx/2)*2-30,Math.round(bz/2)*2-30,60,0,1)
  const {items,kerbs}=roadLayers(b)
  const paths=accessPaths(b,4)
  assert(paths.includes(d))
  streetParking(b)
  for(const [,,x,,z] of b.cars){
    const gap=Math.sqrt(nearSegment(x,z,ax,az,bx,bz))-half
    nearest=Math.min(nearest,gap)
    assert(gap>2.65,'parked car in the appliance apron')
  }
  createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,paths,[],(x,z)=>groundAt(b,x,z))
  const len=Math.hypot(ax-bx,az-bz),tx=(bx-ax)/len,tz=(bz-az)/len
  for(let i=0;i<=64;i++){
    const s=(i/32-1)*(half-.047)
    const x=bx+tz*s,z=bz-tx*s
    assert(sealDistance(world,x,z)<-.475)
    let l=0,r=2.48
    for(let j=0;j<16;j++){
      const v=(l+r)*.5
      if(sealDistance(world,x-tx*v,z-tz*v)>0)r=v
      else l=v
    }
    const h=lip(b,x-tx*l,z-tz*l)
    if(!(h>.008&&h<.041))console.log('grade',ax,az,s,h)
    assert(h>.008&&h<.041)
    high=Math.max(high,h)
    probes++
  }
  stations++
}
assert(stations>=13)
console.log({stations,probes,nearest,high})
