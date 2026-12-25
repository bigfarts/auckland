import corridors from './streetscape-shared-kerbs.js'
import survey from './streetscape-road-fit-data.js'
import bars from './streetscape-corner-bars.js'
import corners from './streetscape-corner-data.js'
import {registerCornerWalks} from './streetscape-sections.js'
import {bermProfiles} from './streetscape-berm-survey.js'
import {laneProfiles} from './streetscape-lane-survey.js'
import turns from './streetscape-turn-data.js'
import {shoulders,shoulderWalks} from './streetscape-shoulder-sections.js'
import {laneStamp} from './architecture-plan-stamp.js'

// A measured lane and its two kerbs are one edit. Several lanes can
// share a ring. Verify every source first, then splice from high index
// to low. The packed sheet and all other surveys retain their identities.
export function fitLocalRoads(objects,i,j,plan=survey[i+'_'+j]){
  if(!plan)return false
  const [roads,rings]=plan
  const rows=[]
  for(const [id,expected] of roads){
    const matches=objects.r.filter(r=>r[0]===id)
    if(matches.length!==1)return false
    const r=matches[0]
    if((r[1]!==6&&r[1]!==7)||r[3]!==2||r[5]>60||laneStamp(r)!==expected)return false
    rows.push(r)
  }
  if(!applyKerbs(objects,rings))return false
  for(let i=0;i<rows.length;i++){
    const [,,width,path]=roads[i]
    rows[i][2]=width
    if(path)rows[i][7]=path.slice()
  }
  return true
}

// Clipped arterial corridors can share a ring with earlier surveys.
// Validate the post-fit ring and tagged sidewalk before replaying. Each
// page keeps its 8 m collar, and traffic uses the original road nodes.
export function fitShoulderSections(objects,i,j,plan=shoulders[i+'_'+j]){
  if(!plan)return false
  const [id,stamp,width,rings,splits=[]]=plan
  const rows=objects.r.filter(r=>r[0]===id)
  if(rows.length!==1)return false
  const r=rows[0]
  if(r[1]!==4||r[3]!==2||r[5]>60||laneStamp(r)!==stamp)return false
  const arms=[]
  for(const [way,expected] of splits){
    const hits=objects.r.filter(r=>r[0]===way)
    if(hits.length!==1||laneStamp(hits[0])!==expected)return false
    arms.push(hits[0])
  }
  if(!applyKerbs(objects,rings))return false
  // The surveyed return follows the outside of the splitter. Do not
  // add two more sidewalks across each of its narrow one-way arms.
  for(const arm of arms)arm[4]=(arm[4]&~768)|(shoulderWalks[arm[0]]?256:0)
  r[2]=width
  return true
}

// The wider nominal road beyond a junction can win the nearest-edge
// query even after the frontage has passed the end of that road.
// Retry only on the same, verified street and with an interior projection.
const continuations=new WeakMap()
export function kerbContinuation(world,road,front){
  const target=continuations.get(road.r)
  if(!target)return
  const near=world.roadAt(front.cx,front.cz,35,q=>q.r===target,true)
  if(near&&near.t>0&&near.t<near.road.len&&
    Math.abs(near.road.tx*road.tx+near.road.tz*road.tz)>.98)return near
}

// Measured arterial between separately mapped walks. Retain the graph
// junctions and curb returns. Validate both paths and every joining arm
// before moving the inner chords or changing the nominal lane spacing.
export function fitSharedKerbs(objects,i,j,plan=corridors[i+'_'+j]){
  if(!plan)return false
  const [way,key,width,path,others,rings]=plan
  const road=objects.r.filter(r=>r[0]===way)
  if(road.length!==1)return false
  const r=road[0]
  if(laneStamp(r)!==key||r[1]!==4||r[3]!==4||r[5]!==50)return false
  const joins=[]
  for(const [id,stamp] of others){
    const rows=objects.r.filter(q=>q[0]===id)
    if(rows.length!==1||laneStamp(rows[0])!==stamp)return false
    if(r[6]&&rows[0][1]===4&&rows[0][6]===r[6])joins.push(rows[0])
  }
  if(!applyKerbs(objects,rings))return false
  for(const row of joins)continuations.set(row,r)
  r[2]=width
  r[7]=path.slice()
  return true
}

export function applyKerbs(objects,rings){
  for(const [a,b,n,expected] of rings){
    const p=objects.c[a]?.[b]
    if(p?.length!==n)return false
    let code=0
    for(const v of p)code=Math.imul(code^v,16777619)
    if((code>>>0)!==expected)return false
  }
  for(const [a,b,,,changes] of rings){
    const p=objects.c[a][b]
    for(const [start,count,vertices] of changes)p.splice(2*start,2*count,...vertices)
  }
  return true
}

// Turning circles and nearby mapped walks are fitted together. Keep
// vehicle routes and shared nodes unchanged. A paired berm survey can
// additionally register the lane width and its restored street trees.
export function fitTurnKerbs(objects,i,j,plan=turns[i+'_'+j]??bermProfiles[i+'_'+j]){
  if(!plan)return false
  const [roads,rings,markers,centres,berm]=plan
  const lane=berm&&objects.r.find(r=>r[0]===roads[0][0])
  if(berm&&(!lane||lane[1]!==7||lane[3]!==2||lane[5]>60))return false
  for(const [x,z] of markers){
    if(!objects.p?.some(p=>p[0]===8&&p[1]===x&&p[2]===z))return false
  }
  const walks=[]
  for(const [id,expected,changes] of roads){
    const matches=objects.r.filter(r=>r[0]===id)
    if(matches.length!==1||laneStamp(matches[0])!==expected)return false
    if(changes){
      if(matches[0][1]!==12)return false
      walks.push([matches[0][7],changes])
    }
  }
  if(!applyKerbs(objects,rings))return false
  for(const [path,edits] of walks){
    for(const [start,count,points] of edits)path.splice(2*start,2*count,...points)
  }
  if(centres.length)objects.pavedCentres=centres
  if(berm){
    lane[2]=berm.width
    for(const [start,count,points] of berm.inserts)lane[7].splice(2*start,2*count,...points)
    if(objects.bermWay==null)objects.bermWay=lane[0]
    else (objects.bermWays??=[]).push(lane[0])
    // New survey points always take precedence over a fitted post.
    if(berm.lamps&&objects.p)for(const lamp of berm.lamps){
      const [,x,z]=lamp
      if(!objects.p.some(([k,u,v])=>(k===4||k===15||k===16)&&Math.hypot(u-x,v-z)<32))
        objects.p.push(lamp.slice())
    }
    if(berm.bars)objects.cornerBars=(objects.cornerBars??[]).concat(berm.bars)
  }
  return true
}

// A clipped lane may share the page with a separate measured turning
// area or an earlier berm profile. Validate only its own way and seal.
// Its caller keeps existing registrations even on a stale clip.
export function fitLaneKerbs(objects,i,j,plan=laneProfiles[i+'_'+j]){
  return !!plan&&fitTurnKerbs(objects,i,j,plan)
}

// A corner involves two roads and a shared seal ring. Commit the
// footway bends only if both arms and all tangent points still match.
export function fitCornerKerbs(objects,i,j,plan=corners[i+'_'+j]){
  if(!plan)return false
  const [roads,rings,blades=[]]=plan
  const rows=[]
  for(const [id,expected] of roads){
    const matches=objects.r.filter(r=>r[0]===id)
    if(matches.length!==1||laneStamp(matches[0])!==expected)return false
    rows.push(matches[0])
  }
  if(!applyKerbs(objects,rings))return false
  const paint=bars[i+'_'+j]
  if(paint)objects.cornerBars=objects.cornerBars?objects.cornerBars.concat(paint):paint
  // An independent mapped footway can supply the bend itself. Verify
  // its geometry alongside the roads without adding a second arc.
  for(const [k,[id,,walks]] of roads.entries())if(walks)registerCornerWalks(id,rows[k][7],walks)
  // Some name boards have the junction node as their inventory site.
  // Move a complete matching pair to its observed support on the berm.
  for(const [x,z,u,v,names] of blades){
    const pair=objects.s.filter(r=>r[0]===x&&r[1]===z)
    if(pair.length!==names.length||!names.every(name=>pair.some(r=>r[2]==='G-SNB'&&r[3]===name)))continue
    for(const r of pair){r[0]=u;r[1]=v}
  }
  return true
}
