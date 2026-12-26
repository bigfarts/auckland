// Compare complete rendered roofs. Suppress only the selected bay page to
// expose the original street and panorama, then confirm that the replacement
// has retired the right span, retained access, and kept the same perimeter.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {district} from './district.mjs'
import {footprint} from '../src/survey/geometry.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {shapeHash} from '../src/auckland/architecture-clearance.js'
import {measuredRow} from '../src/auckland/architecture-row-pitch.js'
import {rooftop} from '../src/auckland/architecture-rooftop.js'
import {profile as elevation} from '../src/auckland/architecture-elevation.js'
import {drawFold} from '../src/auckland/architecture-folds.js'
import {refitRanges} from '../src/auckland/architecture-refit-data.js'
import {fallRanges} from '../src/auckland/architecture-fall-data.js'
import {bayRanges as hallRanges} from '../src/auckland/architecture-bay-data.js'
import {baySurvey} from '../src/auckland/architecture-bay-roof.js'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {observations} from '../scripts/auckland/roof-compound-surface.mjs'
import {archived,owner,street,distant,packed,indices,fittings} from '../scripts/auckland/roof-halls-mesh.mjs'

const shallow=process.argv.includes('--falls')
const refit=process.argv.includes('--refit')
const bayRanges=refit?refitRanges:shallow?fallRanges:hallRanges
const [held,out,laser]=process.argv.slice(2).filter(q=>q!=='--falls'&&q!=='--refit')
const grid=held&&observations(held)
const cloud=laser&&observations(laser)
const {get,area,world}=district()
const all=new Set(),results=[]
const stats={profiles:0,joints:0,fittings:0,levels:0,portals:0,ground:0,old:0,next:0,oldFar:0,nextFar:0}

// Exact projected roof area before quantisation, excluding vertical
// risers. Check each triangle against its own side of each joint.
function strips(m,h,plan){
  const ring=corners(m.r[1],m.s),lines=edges(ring)
  let sum=0,risers=0
  const b={level:3,mode:19,face(material,colour,a,b,c,d){
    if(material==='far'){risers++;return}
    assert.equal(material,'archIron')
    const pts=d?[a,b,c,d]:[a,b,c]
    // A quantised long edge cannot meet a separately rounded plan corner
    // in mid-air. It has to stop at that vertex, for both adjoining strips.
    for(let j=0;j<pts.length;j++){
      const [x,,z]=pts[j],[u,,v]=pts[(j+1)%pts.length]
      const h0=h.v(x,z),h1=h.v(u,v)
      if(Math.abs(h0-h1)>.000001)continue
      const p=h.u(x,z),q=h.u(u,v)
      for(const [a,b] of ring){
        if(Math.abs(h.v(a,b)-h0)>.0000001)continue
        const t=h.u(a,b)
        assert(t<Math.min(p,q)+.00002||t>Math.max(p,q)-.00002,'split edge '+m.id)
      }
    }
    const mid=pts.reduce((s,[x,y,z])=>s+h.v(x,z),0)/pts.length
    for(const [x,y,z] of pts)assert(Math.abs(y-h.top(h.v(x,z),mid))<1e-6)
    const det=(l,u,v)=>(u[0]-l[0])*(v[2]-l[2])-(v[0]-l[0])*(u[2]-l[2])
    sum+=Math.abs(det(a,b,c))*.5
    if(d)sum+=Math.abs(det(c,d,a))*.5
  }}
  drawFold(b,m,ring,lines,h,m.r[5])
  assert(Math.abs(sum-plan.area)<.01)
  assert(risers>=(h.returns?.length??0))
  for(const e of lines){
    const parts=h.bends(e)
    for(let k=1;k<parts.length;k++){
      const t=(parts[k]+parts[k-1])*.5,f=h.sideAt?.(e,t)??h
      for(const a of [parts[k-1],t,parts[k]]){
        const x=e.x+(e.u-e.x)*a,z=e.z+(e.v-e.z)*a
        assert(f(x,z)+.001>=(h.wallAt?.(e)??h.wall))
      }
    }
  }
}

// Inspect the inside of the existing parapet separately. The new edge
// must follow the plane at intermediate stations as well as both ends.
function liner(m,h,plate){
  const ring=corners(m.r[1],m.s),lines=edges(ring)
  let walls=0
  const b={level:3,face(material,tint,a,b,c,d){
    if(a[0]!==b[0]||a[2]!==b[2])return
    walls++
    assert(b[1]>plate&&c[1]>plate&&b[1]>a[1]&&c[1]>d[1])
    for(const t of [0,.25,.5,.75,1]){
      const x=a[0]+(d[0]-a[0])*t,z=a[2]+(d[2]-a[2])*t
      assert(Math.abs(h(x,z)-a[1]-(d[1]-a[1])*t)<.0003)
    }
  }}
  rooftop(b,m,lines,ring,[],h,[],m.r[2]*.1,elevation(m))
  assert(walls>=lines.length)
}

function linked(city,start,position){
  const p=city.position
  let found
  search:for(let i=start*3;i<=p.length-position.length;i+=3){
    for(let k=0;k<position.length;k++)if(p[i+k]!==position[k])continue search
    assert.equal(found,undefined)
    found=i/3
  }
  assert.notEqual(found,undefined)
  return packed(city,found,found+position.length/3)
}

function compare(xyz,pairs){
  assert(xyz.every(([x,z])=>(Math.floor(x)+3*Math.floor(z))%5===4))
  const arrays=pairs.flat().map(f=>f(xyz))
  const total=arrays.map(()=>0)
  const gaps=[]
  for(let k=0;k<xyz.length;k++){
    if(!arrays.every(q=>Number.isFinite(q[k]))){
      // A rounded skyline vertex can move by 1.6 cm. Never hide a hole
      // in the street mesh. Confirm the missing skyline point is local.
      assert(arrays.slice(0,6).every(q=>Number.isFinite(q[k])))
      const [x,z,y]=xyz[k]
      const near=[[x+.023,z,y],[x-.023,z,y],[x,z+.023,y],[x,z-.023,y]]
      assert(pairs.at(-1).every(f=>f(near).some(Number.isFinite)))
      gaps.push([x,z,+!Number.isFinite(arrays[6][k]),+!Number.isFinite(arrays[7][k])])
      continue
    }
    for(let i=0;i<total.length;i++)total[i]+=arrays[i][k]
  }
  return {n:xyz.length-gaps.length,total,gaps}
}

for(const [key,page] of Object.entries(bayRanges)){
  const {n,size,p,raw}=archived(key)
  const s=get(key)
  assert.equal(n,page[0])
  assert.equal(size,page[1])
  delete bayRanges[key]
  const old=outlook(raw,false).city
  const reserved=previous(s.i,s.j,p,n,size)
  bayRanges[key]=page
  const current=outlook(raw,false).city
  for(const [first,count,digest,far,stamp,profile] of page.slice(2)){
    const id=far[0],r=s.b.find(row=>row[0]===id)
    assert(r&&!all.has(id))
    all.add(id)
    const m=owner(s,r)
    area(m.x,m.z,Math.max(168,(m.c-m.a+m.d-m.b)*.5+134))
    const plan=footprint(r,s),h=measuredRow(m),d=measuredRow({...m,r:far},true)
    assert(h&&d&&plan.stamp===footprint(far,s).stamp)
    assert(Math.abs(plan.base+plan.height-h.peak)<1e-7)
    assert.equal(h.peak,d.peak)
    assert.equal(h.wall,d.wall)
    strips(m,h,plan)
    if(refit){
      assert(r[12]?.length>=6&&r[12].length%5===1&&r[8]>0)
      assert.deepEqual(r[12],far[12])
      assert.equal(baySurvey(s,r).step,!!h.returns)
      // A revised source ridge still has the original ID, levels,
      // footprint and fixtures. It must invalidate this replacement.
      for(const pitch of [[],r[12].slice()]){
        if(pitch.length)pitch[pitch.length-1]++
        const revised=r.slice()
        revised[12]=pitch
        assert.equal(baySurvey(s,revised),undefined)
      }
      assert.equal(baySurvey({x:s.x+1200,z:s.z},r),undefined)
    }
    if(shallow){
      assert(r[6]>=4&&r[6]<=8&&r[8]<=2&&r[4]-r[3]<=19&&!r[13]?.length)
      assert(h.inset===(!r[8]&&(r[6]===4||r[6]===5)))
      assert(profile.length===5||profile.length===8)
      const levels=[]
      for(let i=2;i<profile.length;i+=3){
        const run=profile[i+2]-profile[i-1]
        assert(Math.abs(profile[i+1]-profile[i])<=run*.14)
        levels.push(profile[i],profile[i+1])
      }
      assert(Math.max(...levels)-Math.min(...levels)>=28)
      assert.equal(h.returns,undefined)
      if(h.inset){
        const plate=(r[2]+r[3])*.1
        assert(h.wall>=plate-.471&&h.peak<=plate+.211)
        liner(m,h,plate)
      }
    }
    for(const [index,value] of [[0,id+1],[1,r[1].map((v,i)=>v+Number(i===0))],
      [2,r[2]+1],[3,r[3]+1],[4,r[4]+1],[6,1],[7,r[7]+1],[8,r[8]+1],[9,'updated'],
      [10,[[1]]],[11,[[1]]],[12,[1]],[13,[1,2,3]],[14,[1]]]){
      const revised=r.slice()
      revised[index]=value
      assert.equal(baySurvey(s,revised),undefined)
    }
    const end=first+count
    assert.equal(shapeHash(p,n,first,count),digest)
    assert(!reserved.some(q=>q.first<end&&q.end>first))
    assert.equal(indices(current,first,end).length,0)
    const priorFar=packed(old,first,end)
    const block=distant(s,far),activeFar=linked(current,n,block.position)
    stats.oldFar+=count
    stats.nextFar+=block.count
    stats.profiles+=(profile.length-2)/3
    stats.joints+=h.returns?.length??0
    const checks=[]
    delete bayRanges[key]
    assert.equal(measuredRow(m),undefined)
    const fixtures=fittings(world,m)
    const existing=[0,1,2].map(level=>street(world,m,level))
    bayRanges[key]=page
    const observed=fittings(world,m)
    assert(!fixtures.some((v,i)=>v&&!observed[i]))
    stats.fittings+=fixtures.filter(Boolean).length
    for(const [level,before] of existing.entries()){
      const after=street(world,m,level)
      assert.deepEqual(after.access,before.access)
      stats.levels++
      if(!level){
        stats.portals+=after.access.portals.length
        stats.ground+=after.access.solids.length
        stats.old+=before.count
        stats.next+=after.count
      }
      checks.push([before.error,after.error])
    }
    checks.push([priorFar,activeFar])
    if(grid){
      assert(grid.has(id))
      const score=compare(grid.get(id),checks)
      const points=cloud?.has(id)?compare(cloud.get(id),checks):undefined
      results.push({id,key,score,points})
    }
  }
}
console.log('Measured roof sections',all.size,'on',Object.keys(bayRanges).length,'sheets',stats)
if(refit)assert(all.size>0&&stats.joints>0&&stats.levels===all.size*3)
else if(shallow)assert(all.size>0&&stats.profiles>=all.size&&!stats.joints&&!stats.fittings)
else assert(all.size>0&&stats.joints>0&&stats.fittings>0)
if(grid){
  assert.equal(results.length,grid.size)
  if(cloud)assert.equal(results.filter(q=>q.points).length,cloud.size)
  writeFileSync(out,JSON.stringify(results))
  for(const key of ['score','points']){
    const rows=results.map(q=>q[key]).filter(Boolean)
    if(!rows.length)continue
    const n=rows.reduce((s,r)=>s+r.n,0)
    const means=rows[0].total.map((_,k)=>rows.reduce((s,r)=>s+r.total[k],0)/n)
    const worse=rows.filter(q=>q.total.some((e,i)=>i%2&&e>q.total[i-1]))
    console.log(key,{plans:rows.length,n,centimetres:means.map(v=>+(v*100).toFixed(2)),
      gaps:rows.reduce((s,r)=>s+r.gaps.length,0),worse:worse.length})
  }
}
