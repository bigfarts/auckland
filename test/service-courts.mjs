// Probe actual worker allocations and canvas coordinates. Existing mapped
// entrances, door axes, lanes and public kerb cuts retain their ownership.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan,accessPaths,vehicleAccess} from '../src/auckland/streetscape-access.js'
import {accessFinish} from '../src/auckland/access-surface.js'
import {pathBounds} from '../src/auckland/world.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {laneLinks} from '../src/auckland/architecture-lane-aprons.js'
import records from '../scripts/auckland/lane-apron-references.json' with {type:'json'}
import links from '../src/auckland/architecture-lane-apron-data.js'

const {world,area,get}=district()
const totals={houses:links.size,links:0,bays:0,walks:0,combined:0,privateDrives:0,wide:0,steps:0,probes:0}
const ids=new Set()
class Mask{
  save(){}
  restore(){}
  beginPath(){}
  stroke(){}
  setLineDash(){}
  moveTo(){}
  lineTo(){}
  transform(...matrix){this.matrix=matrix}
  fillRect(...rectangle){this.rectangle=rectangle}
  bezierCurveTo(x0,y0,x1,y1,x2){(this.tracks??=[]).push(x2)}
  covers(x,z){
    const [a,b,c,d,u,v]=this.matrix
    const [left,top,w,h]=this.rectangle
    const t=a*(x-u)+b*(z-v),y=c*(x-u)+d*(z-v)
    return t>=left&&t<=left+w&&y>=top&&y<=top+h
  }
}

for(const [key,id,kind,way,[low,hard,green,light]] of records){
  const s=get(key)
  const r=s.b.find(r=>r[0]===id)
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  area(x,z,86)
  const m=[...world.houses(x,z,.01)].find(q=>q.id===id)
  const rec=links.get(id)
  assert(m&&rec&&low>=890&&hard>=810&&green<=51&&light>=120)
  ids.add(id)
  for(const level of [0,1]){
    const b=new District(world,x-18,z-18,36,level,1)
    const f=frontage(b,m)
    const lot=frontagePlan(b,m)
    const before=[f.door,f.garage]
    assert(!lot?.drive&&!lot?.observed&&!lot?.shared&&!lot?.unit&&!lot?.terraces)
    const paths=accessPaths(b,6)
    if(lot?.foot)assert(paths.includes(lot.foot))
    assert.deepEqual([f.door,f.garage],before)
    const found=paths.filter(p=>p.courtHouse===id&&p.drive===!!(kind&1))
    assert.equal(found.length,1,'Missing or repeated private approach '+id)
    const p=found[0]
    assert(p.joined&&p.slot&&p.fullPaving)
    const {ax,az,bx,bz,half}=p
    const length=Math.hypot(bx-ax,bz-az)
    const nx=(bx-ax)/length,nz=(bz-az)/length
    const mask=new Mask()
    accessFinish(mask,p,!level)
    const point=(t,d)=>[ax+nz*t+nx*d,az-nx*t+nz*d]
    for(const sign of [-1,0,1]){
      const t=sign*(half-.04)
      const [u,v]=point(t,length)
      assert(world.roadAt(u,v,.01,r=>r.id===way&&vehicleAccess(r)),'Missing private lane '+id)
      for(let i=1;i<=12;i++){
        const [X,Z]=point(t,length*i/12)
        assert(mask.covers(X,Z),'Discontinuous paving at '+id)
        assert(!world.blocked(X,Z,.075),'Blocked apron at '+id)
        totals.probes++
      }
    }
    if(level)continue
    totals.links++
    totals.privateDrives+=+(f.near.road.k<9)
    totals.combined+=+(kind===3)
    totals.wide+=+(half>3)
    if(kind&1){
      totals.bays++
      const g=f.garage
      assert(g&&mask.covers(g.x,g.z))
      assert.equal(mask.tracks.length,2)
      const offset=(g.x-ax)*nz-(g.z-az)*nx
      assert(Math.abs(offset-(mask.tracks[0]+mask.tracks[1])*.5)<.001)
      for(const sign of [-1,1]){
        const t=offset+sign*g.w*.49
        for(const d of [.14,.6,1.09])assert(mask.covers(...point(t,d)))
      }
    }
    if(kind&2){
      totals.walks++
      assert(f.door&&mask.covers(f.door.x,f.door.z))
      const step=stepPlan(world,m,f)
      if(step){
        const {e,turn,count,run}=step
        const t=turn?step.originX+turn*count*run:step.x
        const d=turn?step.originZ:step.depth+count*run
        assert(mask.covers(e.cx+e.nz*t+e.nx*d,e.cz-e.nx*t+e.nz*d),'Disconnected porch '+id)
        totals.steps++
      }
    }
    // Reject changed walls and source or destination lanes independently.
    for(const field of [0,1,2,3]){
      const copy=structuredClone(rec)
      copy[field]++
      assert(!laneLinks(b,m,copy))
    }
    for(const field of [1,2]){
      const copy=structuredClone(rec)
      for(const run of copy.slice(4))run[field]++
      assert(!laneLinks(b,m,copy))
    }
    for(const t of correctedTrees(b))assert(!mask.covers(t.x,t.z),'Blocked by tree '+id)
    for(const w of boundaryRuns(b,6)){
      const n=Math.ceil(Math.hypot(w.bx-w.ax,w.bz-w.az)/.24)
      for(let j=0;j<=n;j++){
        const u=w.ax+(w.bx-w.ax)*j/n,v=w.az+(w.bz-w.az)*j/n
        assert(!mask.covers(u,v),'Fence in path at '+id)
      }
    }
  }
}
assert.equal(ids.size,links.size)
assert.equal(totals.links,records.length)
assert(totals.combined>0&&totals.bays>0&&totals.walks>0&&totals.wide>0)
console.log(totals)
