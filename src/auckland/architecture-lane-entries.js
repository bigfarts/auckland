// A shared driveway can run beside a house whose entrance guess faces a
// partition or a neighbouring building. The pavement is observable from
// above. Its exact doorway and steps are still inferred.
import entries from './architecture-lane-entry-data.js'
import {entryPositions} from './architecture-threshold.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {hasEntry} from './architecture-entrances.js'
import {measuredSides,sampledTones} from './architecture-street-cladding.js'
import {clearSpans} from './architecture-balcony-survey.js'
import {dripRecord} from './architecture-dripline.js'
import {approachReader} from './streetscape-observations.js'
import {rebuiltCourtStamp} from './streetscape-rebuilt-courts.js'
import {laneParcels} from './streetscape-back-lanes.js'
import walks from './streetscape-entrance-data.js'
import lawns from './streetscape-entrance-lawns.js'
import drives from './streetscape-vehicle-data.js'
import {trunkInPath} from './vegetation-measured.js'
import {within} from './world-math.js'

const pedestrian=approachReader(walks,lawns),vehicle=approachReader(drives)

// Reuse the yard inventory guard for the plans, civic points, barriers
// and road segments near both openings. Also bind the original choice,
// the whole driveway and the named street at its public end.
export function laneEntryStamp(m,f,way,street){
  const {s,r,id}=m,{door:d,garage:g,front:e}=f
  if(!d||!way||!street)return
  const box=[m.a-s.x-6,m.b-s.z-6,m.c-s.x+6,m.d-s.z+6].map(x=>Math.round(10*x))
  let h=rebuiltCourtStamp(s,[id],[box])
  if(h==null)return
  const road=f.near?.road
  const fields=[laneParcels(s,box),r[3],r[4],r[6],r[7],r[8],road?.id,road&&laneStamp(road.r),
    e.cx*100,e.cz*100,d.t*1000,d.w*1000,d.y*100,g?.t*1000,g?.w*1000,
    way[0],laneStamp(way),street[0],laneStamp(street)]
  for(const n of fields)h=Math.imul(h^Math.round(n||0),16777619)
  return h>>>0
}

// Keep the actual doorway fixed. Only the centre of the private
// paving moves. Each shoulder ends on the same oblique lane edge.
function shoulders(world,f,row,depth){
  const {laneWalk:p,door:d,near:{road:r}}=f
  const {x,z,nx,nz}=d
  const left=row[6]*.01||p.half,right=row[7]*.01||p.half
  if(d.t-left<.22-f.front.w*.5||d.t+right>f.front.w*.5-.22)return
  const tilt=(nx*r.tx+nz*r.tz)/(nx*r.tz-nz*r.tx)
  const point=(u,v=depth+.18-u*tilt)=>[x+u*nz+v*nx,z-u*nx+v*nz]
  const slab=[point(-left),point(right),point(right,-.14),point(-left,-.14)]
  for(const [ax,az] of slab.slice(0,2)){
    const t=(ax-r.ax)*r.tx+(az-r.az)*r.tz
    if(t<.16||t>r.len-.16)return
  }
  const offset=(right-left)*.5,half=(right+left)*.5
  const [ax,az]=point(offset,0),[bx,bz]=point(offset)
  if(trunkInPath(ax,az,bx,bz,half+.03,world))return
  Object.assign(p,{ax,az,bx,bz,half,slab})
}

export function laneEntry(world,m,f,lines,a){
  const row=entries.get(m.id)
  if(!row||!a?.street||!a.number||!within(m.r[1],a.x-m.s.x,a.z-m.s.z,.1))return
  const [stamp,way,street,old,face,station]=row
  if(!f.door||f.door.observed||f.garage&&!f.garage.inferred||f.front!==lines[old]||
     f.slab||f.court||f.units||f.wing||f.shutters||f.service||f.courtLanding||
     f.approach||f.gardenFront||f.pavilion||f.cottage||hasEntry(m)||measuredSides(m)||
     sampledTones(m)||pedestrian(m)||vehicle(m)||clearSpans(m)||dripRecord(m))return
  const same=face===old
  if(same&&(f.garage||Math.round(f.door.t*100)!==station))return
  const e=lines[face],t=same?f.door.t:station*.01
  if(!e||Math.abs(t)+1>e.w*.5)return
  const {nx,nz}=e,x=e.cx+nz*t,z=e.cz-nx*t
  const near=world.roadAt(x,z,8,r=>r.id===way&&r.k===21&&!(r.flags&6),true)
  if(!near)return
  const r=near.road,alignment=((near.x-x)*nx+(near.z-z)*nz)/near.d
  if(alignment<.96||near.t<.58||near.t>r.len-.58)return
  const line=r.r[7]
  const linked=k=>world.roadAt(m.s.x+line[k]*.05,m.s.z+line[k+1]*.05,.275,
    q=>q.id===street&&q.name===a.street&&q.k>=3&&q.k<=9&&!(q.flags&6),true)
  const road=linked(0)||linked(line.length-2)
  if(stamp!==laneEntryStamp(m,f,r.r,road?.road.r))return

  const depth=(near.d-r.half)/alignment
  if(!(depth>1.2&&depth<5.91))return
  const bx=x+nx*(depth+.18),bz=z+nz*(depth+.18)
  if(trunkInPath(x+nx*.16,z+nz*.16,bx,bz,.79,world))return
  for(let u=.32;u<depth+.21;u+=.33){
    if(world.blocked(x+u*nx,z+u*nz,.61,h=>h.id!==m.id))return
  }
  const hint={x,z,nx,nz,t,w:f.door.w,inferred:true}
  // A previously aligned doorway only gains paving. Keep its exact
  // opening width, unrounded position and threshold.
  const fit=same?{front:e,door:f.door,garage:null}:entryPositions(world,m,lines,e,hint,null,f.period,f.neighbours)
  if(fit.front!==e||!fit.door||Math.abs(fit.door.t-t)>.004||fit.door.head-fit.door.y<2.21)return
  Object.assign(f,fit,{near,kerb:{x:x+nx*depth,z:z+nz*depth},number:a.number,street:a.street,
    laneWalk:{ax:x,az:z,bx,bz,half:.548,t:0,drive:false,joined:true,observed:true,
      driveTone:1,fullPaving:true,courtHouse:m.id}})
  if(row.length===8)shoulders(world,f,row,depth)
}
