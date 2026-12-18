import {druryGreat,druryPark,gatePosition} from './station-drury-plan.js'
import {paerataMain} from './station-paerata-plan.js'
import {groundPoint} from './station-index.js'

// One-sided LCDs suspended at the fare lines. Coordinates below are
// on the enclosure axes, as seen by a passenger entering the station.
// Use the same mount for the static shell and the live departure face.
const mounts=new Map([
  [paerataMain,[3.158,2.467,.843]],
  [druryGreat,[-.978,2.519,.811]],
  [druryPark,[3.25,2.398,1.017]]
])
const w=.994,h=.562,steel=0x272f3a

export function entryMonitor(b,row){
  const [x,y,z]=mounts.get(row)
  b.box(x,y,z,1.102,.635,.128,steel,'metal')
  b.box(x,y,z+.073,w+.01,h+.01,.02,0x111b25)
  const bottom=y+.315
  b.box(x,(bottom+3.387)*.5,z,.069,3.387-bottom,.097,steel,'metal')
}

export function entranceScreens(s){
  const entries=[]
  for(const row of s.name==='Drury'?[druryGreat,druryPark]:[paerataMain]){
    const [a,Y,t]=mounts.get(row)
    const [u,v]=gatePosition(row,a,t+.087),[x,z]=groundPoint(s,u,v)
    entries.push({platform:null,x,z,u,v,w,h,y:row[2]+Y,
      c:row[3]*Math.cos(row[4]),r:row[3]*Math.sin(row[4])})
  }
  return entries
}
