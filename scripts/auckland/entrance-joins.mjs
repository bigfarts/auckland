// Candidate gaps between already observed strips. Reuse the live margin
// geometry, including all exclusions for trees, junctions and slopes.
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontagePlan,accessPaths} from '../../src/auckland/streetscape-access.js'
import {marginQuads} from '../../src/auckland/access-surface.js'
import {boundaryRuns,frontageFixtures} from '../../src/auckland/streetscape-fronts.js'
import {nearSegment,within} from '../../src/auckland/world-math.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {gateJoin} from '../../src/auckland/streetscape-entrance-walks.js'
import walks from '../../src/auckland/streetscape-entrance-data.js'
import {approachRecords} from '../../src/auckland/streetscape-observations.js'

const {get,area,world}=district(),accepted=[]
function observe(key,id,stamp,code){
  const s=get(key),row=s.b.find(r=>r[0]===id)
  const x=s.x+.1*row[1][0],z=s.z+.1*row[1][1]
  area(x,z,125)
  const m=[...world.houses(x,z,47)].find(m=>m.id===id)
  const site=new District(world,x-20,z-20,40,0,1)
  const q=frontagePlan(site,m),panel=q.paths.find(p=>p.slab)
  if(!panel||q.foot?.entranceWalk!==code)return
  const points=gateJoin(q,panel)
  if(!points)return
  const [a,b,c,d]=points,quads=[]
  const width=([x,z],[u,v])=>Math.hypot(x-u,z-v)
  if(Math.min(width(a,b),width(c,d))<.60||Math.max(width(a,b),width(c,d))>2.34)return
  const local=new District(world,a[0]-9,a[1]-9,18,0,1)
  marginQuads(local,2,(...p)=>quads.push(p))
  if(!quads.length)return
  const lines=boundaryRuns(local,2),fixtures=frontageFixtures(local,2)
  const others=accessPaths(local,2).filter(p=>!q.paths.includes(p))
  const mix=(a,b,t)=>a.map((u,i)=>u+(b[i]-u)*t)
  for(let n=0;n<=12;n++){
    const l=mix(a,b,n/12),r=mix(d,c,n/12)
    if(!quads.some(p=>within(p,...l))||quads.some(p=>within(p,...r)))return
    if(trunkInPath(...l,...r,.19,world))return
    for(let j=0;j<=5;j++){
      const [u,v]=mix(l,r,j/5)
      if(world.blocked(u,v,.13))return
      if(lines.some(p=>nearSegment(u,v,p.ax,p.az,p.bx,p.bz)<.23**2))return
      if(fixtures.some(p=>Math.hypot(u-p.x,v-p.z)<p.r+.125))return
      if(others.some(p=>nearSegment(u,v,p.ax,p.az,p.bx,p.bz)<(p.half+.075)**2))return
    }
  }
  accepted.push({key,id,stamp,points})
}
for(const [key,payload] of Object.entries(walks)){
  for(const {id,stamp,code} of approachRecords(payload)){
    if((code&3)===2)observe(key,id,stamp,code)
  }
}
console.log(JSON.stringify(accepted))
