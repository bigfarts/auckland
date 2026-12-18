// Resolve public walk-up points without constructing roof or facade
// geometry. This worker path shares tenant fitting and glazing layout
// with the actual storefront, including any inset inside the drip line.
import {hash} from './world.js'
import {corners,edges,houseWall,openingHeight} from './roofs.js'
import {measuredHeight} from './architecture-ridges.js'
import {recoverRoof} from './architecture-recovery.js'
import {commercialUse} from './architecture-retail-use.js'
import {retailWalk} from './architecture-walk.js'
import {shopPlan,totaraEntrance,parkEntrance} from './architecture-shop-plan.js'

export function shopEntries(world,m){
  const data=commercialUse(m.r)
  // The Container Cafe has a full-width lower terrace. A connection
  // from the parking aisle above would cross a five metre retaining wall.
  if(!data||m.id===-1091483656)return []
  const walk=retailWalk(m,world)
  if(walk.cover)return []
  const r=recoverRoof(m.r)
  const low=r[2]*.1,outline=corners(r[1],m.s),lines=edges(outline)
  const wall=low+houseWall(r,outline,lines)
  const style=low+r[4]*.1>wall+.18?r[8]:0
  // Shops retain the nominal survey eave. Detached homes can extend a
  // hip below that level, which would move a doorway at a cross gable.
  const height=style&&r[12]?.length>=6&&!r[11]?.length?
    measuredHeight(r[12],outline,wall):null
  const next=height?null:openingHeight(m,lines)
  const skin=Object.assign(height||((x,z)=>low+next(x,z)),{wall,style})
  const b={region:world,ground(x,z){
    const h=world.terrain(x,z)
    return world.motorways?.cut(x,z,h)??h
  }}
  const p={seed:hash(m.x,m.z,m.id),role:data[0]}
  if(m.id===3686992)return [totaraEntrance(b,m,lines,low,data)]
  if(m.id===3985002)return [parkEntrance(b,m,lines,low,data)]
  return shopPlan(b,m,p,lines,walk.lines||lines,low,skin,data).filter(f=>f.units?.length)
}
