// Worker-safe doorway query. The city mesh and the path planner must use
// the same edge, setback, street address and crossfall at the threshold.
import {edges,corners} from './roofs.js'
import {retailWalk} from './architecture-walk.js'
import {profile} from './architecture-elevation.js'
import {apartmentProfile} from './architecture-apartment-plan.js'
import {arcades} from './architecture-arcades.js'

export function lobbyEntries(world,m){
  const k=m.r[6]
  if(k!==3&&k!==4&&k!==5)return []
  const p=apartmentProfile(m,profile(m))
  if(!p.suite)return []
  const walk=retailWalk(m,world)
  if(walk.cover)return []
  const lines=walk.lines||edges(corners(m.r[1],m.s))
  const b={region:world,level:1,ground(x,z){
    const h=world.terrain(x,z)
    return world.motorways?.cut(x,z,h)??h
  }}
  const fronts=arcades(b,m,lines,p)
  if(p.suite.upper)return [p.suite.upper.a.lobby.door]
  for(const a of fronts.values())if(a.lobby?.door)return [a.lobby.door]
  return []
}
