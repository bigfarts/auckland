// Check the old and proposed routes against the main front solver,
// the generated boundary runs and registered neighbouring plans.
import {readFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {frontagePlan,accessPaths} from '../../src/auckland/streetscape-access.js'
import {boundaryRuns} from '../../src/auckland/streetscape-fronts.js'
import {lotLines} from '../../src/auckland/streetscape-lot-lines.js'
import candidates from '../../src/auckland/architecture-lane-entry-data.js'
import {entryPositions} from '../../src/auckland/architecture-threshold.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {corners,edges} from '../../src/auckland/roofs.js'
import {nearSegment} from '../../src/auckland/world.js'
import {approachReader} from '../../src/auckland/streetscape-observations.js'
import walks from '../../src/auckland/streetscape-entrance-data.js'
import lawns from '../../src/auckland/streetscape-entrance-lawns.js'
import drives from '../../src/auckland/streetscape-vehicle-data.js'

candidates.clear()
const readWalk=approachReader(walks,lawns),readDrive=approachReader(drives)
const {world,area}=district(),rows=readFileSync(process.argv[2],'utf8').trim().split('\n').map(s=>JSON.parse(s))
const stats={}
const count=k=>{stats[k]=(stats[k]||0)+1}
// Reject colour-only cues. Elevated returns plus a contradiction
// to paving must accompany a presumed fence or blocked shutter.
function preferred(q){
  const t=q.test,[h,c]=t.prior,g=t.garage,p=t.foot,wall=q.blocker[0]<=4
  if(t.face===q.old){
    return !q.g&&!t.height[1]&&!p[1]&&p[2]>=.86*p[0]&&p[3]>=98&&
      !t.heldh[1]&&!t.heldp[1]
  }
  const strong=h[2]>=3&&h[2]>.4*h[0]&&(wall||c[2]<.54*c[0]||c[1]>=.25*c[0])||
    c[1]>.38*c[0]&&c[2]<.32*c[0]&&h[1]>=2
  return Math.min(...q.blocker)<4.5&&strong&&!t.height[1]&&!p[1]&&p[2]>=.86*p[0]&&p[3]>=98&&
    (!g||Math.min(...q.garage)<4.5&&g[0][2]>=3&&g[1][2]<.60*g[1][0])
}
// The centre and both sides of the previous portal must be
// intercepted by another building or a high rendered barrier.
function oldRay(d,spans,shift,m){
  const {x,z,nx,nz}=d
  for(let k=.48;k<=4.56;k+=.08){
    const u=x+nx*k+nz*shift,v=z+nz*k-nx*shift
    if(world.blocked(u,v,.08,p=>p.id!==m.id))return ['house',+k.toFixed(2)]
    if(spans.some(q=>q.height>.64&&nearSegment(u,v,q.ax,q.az,q.bx,q.bz)<.12**2))return ['fence',+k.toFixed(2)]
  }
}
function candidate(q){
  if(!preferred(q))return
  count('qualified')
  const {id,test:t}=q,{x,z}=q.a
  area(x,z,155)
  const m=[...world.houses(x,z,1,true)].find(h=>h.id===id)
  if(!m||readWalk(m)||readDrive(m))return count('measured')
  const b=new District(world,x-18,z-18,36,0,1),lines=edges(corners(m.r[1],m.s)),f=frontage(b,m,lines)
  if(!f?.door||f.door.observed||f.front!==lines[q.old]||!!f.garage!==!!q.g||
    f.garage&&!f.garage.inferred||frontagePlan(b,m)?.paths?.length)return count('stale')
  const e=lines[t.face],{nx,nz}=e
  const same=t.face===q.old
  if(same){
    if(q.seen.length!==1||!q.seen[0].aligned||f.garage||t.t||
      Math.hypot(q.d[0]-f.door.x,q.d[1]-f.door.z)>.003)return count('stale')
    // The alignment test started at the exact door. Return to wall
    // coordinates for the subsequent shoulder and grade measurements.
    t.t=f.door.t
    q.seen[0].point=[e.cx,e.cz,nx,nz,e.w]
  }
  const ax=e.cx+nz*t.t,az=e.cz-nx*t.t
  const lane=world.roadAt(ax,az,8,r=>r.k===21&&r.id===t.way,true)
  if(!lane)return count('lane')
  const {road:r}=lane
  const cross=nx*r.tz-nz*r.tx
  const length=(lane.d-r.half)/Math.abs(cross)
  if(length<1.21||length>5.9||Math.abs(cross)<.96||Math.min(lane.t,r.len-lane.t)<.58)return count('reach')
  const diff=Math.hypot(lane.x-ax-length*nx,lane.z-az-length*nz)
  if(diff>2.1)return count('skew')
  const hint={x:ax,z:az,nx,nz,w:f.door.w,t:t.t,inferred:true}
  const alt=same?f:entryPositions(world,m,lines,e,hint,null,f.period,f.neighbours)
  if(alt.front!==e||!alt.door||Math.abs(alt.door.t-t.t)>.004||alt.garage||
    alt.door.head-alt.door.y<2.21)return count('refit')
  const spans=boundaryRuns(b,8)
  const rays=(d,k)=>[-k,0,k].map(s=>oldRay(d,spans,s,m))
  const old=rays(f.door,.36)
  if(!same&&old.some(a=>!a))return count('prior')
  if(f.garage&&rays(f.garage,.78).some(a=>!a))return count('bay')
  count('physical')
  for(const k of [0,1,2])for(const p of lotLines(world,ax,az,37,k)){
    if(!k&&!p.profile&&!p.trace&&!p.sideBands&&!p.apron)continue
    for(let i=.16;i<length+.16;i+=.16)
      if(nearSegment(ax+nx*i,az+nz*i,p.ax,p.az,p.bx,p.bz)<.72**2)return count('parcel')
  }
  if(trunkInPath(ax+nx*.16,az+nz*.16,ax+nx*length,az+nz*length,.89,world))return count('stem')
  for(let i=.15;i<length+.17;i+=.15){
    const X=ax+nx*i,Z=az+nz*i
    if(world.blocked(X,Z,.69,p=>p.id!==id)||i>.25&&world.blocked(X,Z,.14))return count('solid')
    if(spans.some(q=>nearSegment(X,Z,q.ax,q.az,q.bx,q.bz)<.67**2))return count('other')
  }
  // Follow each segment from the public street to the landing.
  // The live walk in register-lane-entries.mjs adds trees, furniture,
  // stairs, parked cars and the pedestrian collision radius.
  const line=r.r[7],path=[]
  for(let i=0;i<line.length;i+=2)path.push([line[i]*.05+m.s.x,line[i+1]*.05+m.s.z])
  const entrance=q.seen.find(a=>a.id===t.way)
  if(!entrance.prior[1])path.reverse()
  let far=0,hit=false,last
  for(const [u,v] of path){
    if(!last){last=[u,v];continue}
    const [a,bz]=last
    const end=nearSegment(lane.x,lane.z,a,bz,u,v)<.015**2
    const X=end?lane.x:u,Z=end?lane.z:v
    const d=Math.hypot(X-a,Z-bz)
    for(let i=0;i<d;i+=.34){
      const U=a+(X-a)*i/d,V=bz+(Z-bz)*i/d
      if(world.blocked(U,V,.54))return count('drive')
    }
    far+=d
    if(end){hit=true;break}
    last=[u,v]
  }
  if(!hit||far<9.5||far>106)return count('driveLength')
  // The visible paving can be wider than the pedestrian strip. Trace
  // clear shoulders independently under the same wall and driveway.
  const pads=accessPaths(b,19),guides=spans.slice()
  for(const k of [0,1,2])for(const p of lotLines(world,ax,az,37,k)){
    if(k||p.profile||p.trace||p.sideBands||p.apron)guides.push(p)
  }
  const tilt=(nx*r.tx+nz*r.tz)/cross
  const width=sign=>{
    let last=.548
    for(let k=1;k<=20;k++){
      const span=.548+.18*k,u=sign*span
      const reach=length-u*tilt
      if(reach<1.03||reach>5.95||Math.abs(u+t.t)>e.w*.5-.22)break
      const X=ax+nz*u,Z=az-nx*u
      const U=X+nx*(reach+.18),V=Z+nz*(reach+.18)
      const station=(U-r.ax)*r.tx+(V-r.az)*r.tz
      if(station<.17||station>r.len-.17||trunkInPath(X,Z,U,V,.25,world))break
      for(let i=.12;i<reach+.12;i+=.18){
        const x=X+nx*i,z=Z+nz*i
        const close=(p,h)=>nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<h*h
        if(world.blocked(x,z,.21,a=>a.id!==id)||i>.27&&world.blocked(x,z,.13)||
          guides.some(p=>close(p,.21))||pads.some(p=>close(p,p.half+.14)))return last
      }
      last=span
    }
    return last
  }
  q.tilt=tilt
  q.limits=[width(-1),width(1)]
  count('accepted')
  if(q.g)count('garage')
  q.oldRays=old
  q.depth=length
  q.driveLength=far
  console.log(JSON.stringify(q))
}
for(const q of rows)candidate(q)
console.error(stats)
