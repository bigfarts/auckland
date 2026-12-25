import {nearCut} from './streetscape-retaining.js'
import {groundAt} from './streetscape-height.js'

// A motorway may sit in a cutting several metres below the survey.
// Only the worker's terrain mesh is cut. Keep the unmodified survey
// for deciding which road or bridge level to use, then walk the actual
// triangulated surface where a verge is exposed beside the roadway.
const probes=new WeakMap()
export function vergeFloor(world,x,z,raw){
  const list=world.motorways?.near(x,z)
  // Narrow private driveways can also have a vertical edge. Include
  // the whole 1.14 m shelf plus a 1 m mesh cell diagonal on either side.
  let near=world.at?.(x,z)?.retaining?.apronWalk&&nearCut(world,x,z,2.61)?.e.apron
  if(!near&&!list?.length)return raw
  for(const {a,b,d,tx,tz,street} of list||[]){
    if(street)continue
    const u=x-a.x,v=z-a.z,along=u*tx+v*tz
    if(along< -8||along>d+8)continue
    const w=u*tz-v*tx
    if(w< -Math.max(a.right,b.right)-8||w>Math.max(a.left,b.left)+8)continue
    near=true
    break
  }
  if(!near)return raw
  const cx=Math.floor(x/120)*120+60,cz=Math.floor(z/120)*120+60
  const sheet=world.at(cx,cz)
  if(!sheet)return raw
  let probe=probes.get(world)
  // Retain only the current block. Crossing a tile boundary or reloading
  // a survey sheet discards its cached retaining-wall triangles.
  if(probe?.cx!==cx||probe.cz!==cz||probe.sheet!==sheet){
    probe={region:world,cx,cz,sheet,level:0,
      ground(x,z){
        const base=world.terrain(x,z)
        return world.motorways?.cut(x,z,base)??base
      }}
    probes.set(world,probe)
  }
  return groundAt(probe,x,z)
}
