// Optional tank-fits.json supplies unrounded DSM observations for common-ray checks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {footprint} from '../src/survey/geometry.js'
import {hockeyTanks,originalTank} from '../src/auckland/architecture-hockey-tanks.js'
import {tankPages} from '../src/auckland/architecture-tank-data.js'
import {tankSurvey,tankRanges,applyTanks} from '../src/auckland/architecture-tank-plan.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {archived,indices,owner,distant,packed} from '../scripts/auckland/roof-halls-mesh.mjs'
import {outlookLayer} from '../scripts/auckland/outlook-layer.mjs'

const training=process.argv.includes('--training')
const controls=process.argv[2]&&new Map(JSON.parse(readFileSync(process.argv[2])).map(row=>[row.id,row]))
const reference=JSON.parse(readFileSync('scripts/auckland/tank-references.json'))
const old=district(),now=district()
const totals={},byID={}
const edges=[0,0,0,0,0]
const summary={tanks:0,packed:0,small:0,shifts:0,road:0}
const rejected=new Set()
function check(id,flag,label){
  if(flag)return
  if(!training)throw Error(label+' '+id)
  if(!rejected.has(id))console.log('review',id,label)
  rejected.add(id)
}
function stats(label,before,after,id){
  const q=totals[label]??={points:0,old:0,next:0}
  assert.equal(before.length,after.length)
  assert(after.every(Number.isFinite),'Missing revised surface '+label+' '+id)
  let n=0,prior=0,proposed=0
  for(let k=0;k<before.length;k++){
    if(!Number.isFinite(before[k]))continue
    n++
    prior+=before[k]
    proposed+=after[k]
  }
  q.points+=n
  q.old+=prior
  q.next+=proposed
  const data=byID[id]??={}
  data[label]=[n,prior/n,proposed/n]
  if(training){
    check(id,n>.96*after.length&&proposed/n<.28&&proposed<prior+n*.071,label+' '+[n,prior/n,proposed/n])
  }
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
  return found
}

function walk(world,s,row,points,level){
  const {x,z}=owner(s,row)
  const b=new District(world,x-.01,z-.01,.02,level,1)
  homes(b)
  const {parts}=b.finish(),ray=rays(points,true)
  assert(parts.length>0)
  for(const q of parts){
    assert(q.p.every(Number.isFinite)&&q.n.every(Number.isFinite)&&q.u.every(Number.isFinite))
    ray.mesh(q.p,q.i,b.ox,b.oz)
  }
  return ray.error()
}

function checkNeighbours(fit,id){
  const {x,z,r}=fit
  const world=now.world,prior=old.world
  assert(world.blocked(x,z,.22,m=>!insideArcade(m,x,z,.22,world)))
  for(let k=0;k<96;k++){
    const a=Math.PI*k/48,u=x+r*Math.cos(a),v=z+r*Math.sin(a)
    check(id,!world.blocked(u,v,.046,m=>m.id!==id),'neighbour')
    assert(world.terrain(u,v)>fit.base-Math.max(.94,r*.21)+.10,'floating wall '+id)
  }
  for(const road of world.segments(x,z,r+6)){
    if(road.flags&4)continue
    for(let l=0;l<road.len;l+=.34){
      const u=road.ax+l*road.tx,v=road.az+l*road.tz
      if(Math.hypot(u-x,v-z)>r+road.half+2)continue
      for(const d of [0,road.half-.4,.4-road.half]){
        const a=u-d*road.tz,b=v+d*road.tx
        if(prior.blocked(a,b,.22))continue
        check(id,!world.blocked(a,b,.22),'crossing')
        summary.road++
      }
    }
  }
}

const pages=Object.entries(tankPages)
for(const [key,page] of pages){
  const [i,j]=key.split('_').map(Number)
  const [n,size,rows]=page
  const active=rows.some(row=>row[12]!=null)
  const {p,raw}=archived(key)
  delete tankPages[key]
  const prior=old.get(key)
  const before=active&&outlook(raw,false).city
  tankPages[key]=page
  const s=now.get(key)
  const far=unpackSheet(gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/'+key+'.js','utf8').split('"')[3],'base64')))
  const city=active&&outlook(raw,false).city
  const spans=previous(i,j,p,n,size)
  // The laser pass can add only the two independently surveyed
  // rear tanks. Require the previous plan for every changed neighbour.
  const added=key==='-4_-11'?hockeyTanks.filter(r=>!r[1]).map(r=>r[0]):[]
  assert.equal(prior.b.length+added.length,s.b.length)
  assert.deepEqual(s.b.slice(prior.b.length).map(r=>r[0]),added)
  const ids=new Set(rows.map(row=>row[0]))
  for(let k=0;k<prior.b.length;k++)if(!ids.has(prior.b[k][0]))
    assert.deepEqual(prior.b[k],originalTank(s.b[k])??s.b[k])
  for(const row of rows){
    const id=row[0],r=s.b.find(q=>q[0]===id),q=prior.b.find(t=>t[0]===id)
    const fit=tankSurvey(r)
    assert(fit&&q&&!tankSurvey(q),'missing registration '+id)
    assert(!['0_-1','0_-2','12_11','1_-2'].includes(key)&&id!==3972880)
    assert.equal(r[6],6)
    assert.equal(r[2],q[2])
    assert.equal(r[9],q[9]||undefined)
    assert.deepEqual(far.b.find(t=>t[0]===id),r)
    const plan=footprint(r,s)
    assert(Math.abs(plan.base+plan.height-fit.peak)<.051)
    if(plan.stamp!==footprint(q,prior).stamp)summary.shifts++
    assert.equal(reference.find(t=>t[1]===id)[0],key)
    for(const change of [t=>t[1][0]++,t=>t[3]++,t=>t[5]++,t=>t[6]=13,t=>t[9]='changed',t=>t[12]=[1,2]]){
      const stale=structuredClone(q)
      change(stale)
      const rows=[structuredClone(stale)]
      applyTanks(i,j,rows)
      assert.deepEqual(rows[0],stale)
    }
    const self=structuredClone(r)
    self[1][0]++
    assert.equal(tankSurvey(self),undefined)
    for(const [name] of pages)delete tankPages[name]
    old.area(fit.x,fit.z,fit.r+10)
    for(const [name,value] of pages)tankPages[name]=value
    now.area(fit.x,fit.z,fit.r+10)
    checkNeighbours(fit,id)
    if(controls&&!training){
      controls.get(id).audit.forEach((n,k)=>edges[k]+=n)
    }
    const points=controls?controls.get(id)[training?'training':'withheld']:
      [[fit.x-s.x,fit.z-s.z,fit.peak],[fit.x-s.x+fit.r*.65,fit.z-s.z,
        fit.peak-(fit.peak-fit.lip)*(.65**fit.power)]]
    assert(points.length>0)
    const absolute=points.map(([x,z,y])=>[x+s.x,z+s.z,y])
    for(let level=0;level<3;level++){
      const next=walk(now.world,s,r,absolute,level)
      if(controls)stats('walk'+level,walk(old.world,prior,q,absolute,level),next,id)
      else assert(next.every(v=>v<.105),'unmatched surface '+id+' '+next)
    }
    summary.tanks++
    const first=row[12]
    if(first==null){
      assert.equal(outlookLayer(owner(s,q)),'small')
      assert.equal(outlookLayer(owner(s,r)),'small')
      summary.small++
      continue
    }
    summary.packed++
    const end=first+row[13]
    const installed=spans.filter(q=>q.first<end&&q.end>first)
    assert.equal(installed.length,1)
    assert.equal(installed[0].r[0],id)
    const clash=[{first,end}]
    assert(!tankRanges(i,j,p,n,size,clash).some(q=>q.r?.[0]===id))
    const stale=Buffer.from(p)
    stale[first]^=1
    assert(!tankRanges(i,j,stale,n,size,[])?.some(q=>q.r?.[0]===id))
    assert.equal(tankRanges(i,j,p,n,size+1,null),null)
    assert.equal(indices(city,first,end).length,0)
    const {position,count}=distant(s,r)
    const start=linked(city,n,position)
    const next=packed(city,start,start+count)(points)
    if(controls)stats('skyline',packed(before,first,end)(points),next,id)
    else assert(next.every(v=>v<.155),'unmatched skyline '+id)
  }
}
assert.equal(summary.tanks,reference.length)
assert.equal(summary.packed+summary.small,summary.tanks)
console.log(summary)
for(const [label,q] of Object.entries(totals)){
  console.log(label,q.points,(q.old/q.points).toFixed(4),(q.next/q.points).toFixed(4))
  if(!training)assert(q.old>q.next)
}
if(controls&&!training){
  console.log('Boundary cells, disagreement at radius, disagreement with 0.5 m allowance',edges)
  assert(edges[0]&&edges[1]>edges[2]&&edges[3]>edges[4])
}
if(controls&&process.argv.includes('--details'))console.log(JSON.stringify(byID))
