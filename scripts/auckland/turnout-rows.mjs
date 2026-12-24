// Export the complete set of reoriented garage aprons in the frame of
// the opening. The street side and new paving are separate observations.
import {readFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {laneLinks} from '../../src/auckland/architecture-lane-aprons.js'
import {nearSegment} from '../../src/auckland/world.js'
import {vehicleAccess,usableRoad} from '../../src/auckland/streetscape-verge.js'
import doors from '../../src/auckland/architecture-yard-doors.js'

const {world,get}=district()
const index=JSON.parse(readFileSync(new URL('../../test/yard-pages.json',import.meta.url),'utf8'))
for(const [key,ids] of Object.entries(index)){
  const selected=new Set(ids.filter(id=>doors.get(id)?.[1]>=0))
  if(!selected.size)continue
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  for(const m of world.houses(s.x+600,s.z+600,600)){
    if(!selected.has(m.id))continue
    const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
    const {garage:g,approach}=frontage(b,m)
    const {x,z,nx,nz}=g
    const local=(X,Z)=>[(X-x)*nz-(Z-z)*nx,(X-x)*nx+(Z-z)*nz]
    const line=({ax,az,bx,bz,half})=>[...local(ax,az),...local(bx,bz),half]
    const roads=[]
    for(const r of world.segments(x,z,40)){
      if(nearSegment(x,z,r.ax,r.az,r.bx,r.bz)>40**2||r.flags&86||r.speed>70)continue
      if(!usableRoad(r)&&!vehicleAccess(r)||world.motorways?.ids.has(r.id))continue
      roads.push([...line(r),r.id,vehicleAccess(r)?2:1])
    }
    const paths=laneLinks(b,m).map(line)
    const row={key,id:m.id,x,z,nx,nz,pad:line(approach),paths,roads}
    console.log(JSON.stringify(row,(k,v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v))
  }
}
