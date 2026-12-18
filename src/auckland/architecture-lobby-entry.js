// Worker-safe doorway query. The city mesh and the path planner must use
// the same edge, setback, street address and crossfall at the threshold.
import {edges,corners} from './roofs.js'
import {retailWalk} from './architecture-walk.js'
import {profile} from './architecture-elevation.js'
import {apartmentProfile} from './architecture-apartment-plan.js'
import {arcades} from './architecture-arcades.js'
import {hallEntrances} from './architecture-hall-plan.js'
import {hallSites} from './architecture-hall-data.js'
import {completedCampbell} from './architecture-campbell-mass.js'
import {campbellDoors} from './architecture-campbell-doors.js'

function lobbySite(world,m){
  const k=m.r[6]
  if(k!==3&&k!==4&&k!==5)return
  const p=apartmentProfile(m,profile(m))
  if(!p.suite)return
  const walk=retailWalk(m,world)
  if(walk.cover)return
  const lines=walk.lines||edges(corners(m.r[1],m.s))
  const b={region:world,level:1,ground(x,z){
    const h=world.terrain(x,z)
    return world.motorways?.cut(x,z,h)??h
  }}
  const fronts=arcades(b,m,lines,p)
  return {fronts,p}
}

export function retailEntrances(world,m){
  if(completedCampbell(m.r))return campbellDoors(world)
  if(m.r[6]===3&&hallSites[m.id])return hallEntrances(world,m)
  if(!m.r[10]?.length)return []
  const site=lobbySite(world,m)
  const entries=[]
  for(const {a} of site?.p.suite.tenants||[]){
    for(const unit of a.units)if(unit.door)entries.push(unit.door)
  }
  return entries
}

export function lobbyEntries(world,m){
  const site=lobbySite(world,m)
  if(!site)return []
  const {fronts,p}=site
  if(p.suite.upper)return [p.suite.upper.a.lobby.door]
  for(const a of fronts.values())if(a.lobby?.door)return [a.lobby.door]
  return []
}
