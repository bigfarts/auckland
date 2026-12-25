// Shared outer roof, separate units, entrances and public path joins.
// Probe actual walking meshes and packed AKV2 coordinates at each tier.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {raw} from './terrace-rays.mjs'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {storeySurvey} from '../src/auckland/architecture-stepped-plan.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {installAdditions,newDevelopment} from '../src/auckland/architecture-renewed.js'
import {slopePages} from '../src/auckland/architecture-shared-slope.js'
import controls from '../scripts/auckland/shared-slope.json' with {type:'json'}

const {get,area,world}=district(),walk=walking(world)
const stats={units:0,tiers:0,rays:0,probes:0,worst:0,difference:0,area:0}
function passage(point,end,label){
  const run=walk(point,end)
  assert(!run.blocked,'Blocked '+label)
  assert(run.worst<.208,'Step '+[label,run.worst])
  stats.probes+=run.probes
  stats.worst=Math.max(stats.worst,run.worst)
}

for(const q of controls){
  const key=q.sheet,[i,j]=key.split('_').map(Number)
  const data=raw('sheets',key),roof=raw('roofs',key),page=slopePages[key]
  const plans=page.slice(2).find(([,rows])=>rows.some(r=>r[0]===q.through[0][0]))[1]
  const owns=row=>plans.some(r=>row[0]===r[0])
  delete slopePages[key]
  const old=unpackSheet(data,false,roof)
  slopePages[key]=page
  const s=get(key),bare=unpackSheet(data,false)
  assert.deepEqual(s.b.filter(q=>!owns(q)).map(r=>r[0]),old.b.map(r=>r[0]))
  assert.equal(s.b.length,old.b.length+plans.length)
  const source=raw('outlook',key),at=16+14*source.readUInt32LE(8)
  const n=source.readUInt32LE(at),size=source.readUInt32LE(at+4),p=source.subarray(at+8)
  const groups=(k=size)=>registeredBuildings(i,j,p,n,k,null)?.filter(g=>g.r&&owns(g.r))||[]
  const spans=groups()
  assert.equal(spans.length,1)
  assert.equal(spans[0].first,n)
  assert.equal(spans[0].end,n)
  assert.deepEqual([spans[0].r,...spans[0].parts].map(r=>r[0]),plans.map(r=>r[0]))
  assert.equal(groups(size+1).length,0)
  p[n]^=1
  assert.equal(groups().length,0)
  p[n]^=1
  const {city}=outlook(source)
  const indices=[]
  for(const k of city.index)if(k>=n)indices.push(k-n)
  const xyz=Array.from(city.position.subarray(3*n),v=>v/32)
  const far=districtHeights([{ox:s.x+600,oz:s.z+600,batches:[['packed',{p:xyz,i:indices,n:[],u:[]}]]}])
  const [x,z,angle]=q.frame,c=Math.cos(angle*Math.PI/180),d=Math.sin(angle*Math.PI/180)
  const xy=(u,v)=>[s.x+x+c*u-d*v,s.z+z+d*u+c*v]
  area(...xy(0,0),180)
  const claims=new Set()
  for(const [id,ring] of plans){
    const r=s.b.find(q=>q[0]===id)
    assert(r&&newDevelopment(r))
    assert.deepEqual(bare.b.find(q=>q[0]===id),r)
    assert.deepEqual(storeySurvey(bare.b.find(q=>q[0]===id)).sections,storeySurvey(r).sections)
    const {x,z}=pathBounds(ring,.1,s.x,s.z)
    const m=[...world.houses(x,z,.1)].find(q=>q.id===id)
    assert(m&&m.r===r)
    const enclosed=s.d.filter(([u,v])=>within(ring,u,v,.1))
    assert.equal(enclosed.length,1)
    const [a]=enclosed
    assert(!claims.has(a))
    claims.add(a)
    assert(world.blocked(s.x+a[0],s.z+a[1],.09,q=>q.id===id))
    for(const stale of [{d:old.d.filter(row=>row[0]!==a[0]||row[1]!==a[1])},{b:[...old.b,r]},
      {b:[...old.b,[123,ring,r[2]]]}]){
      const objects={...old,b:old.b.slice(),...stale}
      const count=objects.b.length
      installAdditions(i,j,objects)
      assert.equal(objects.b.length,count,'Partial building '+id)
    }
    const {sections}=storeySurvey(r)
    const probes=[]
    for(const [[l,h,a,b],[[y,,fall]]] of sections.roofs){
      const f=fall<0?q.high:q.low
      assert(Math.abs(y+r[2]*.1-f[0])<.001&&fall===-f[1])
      stats.area+=(h-l)*(b-a)
      for(const j of [.06,.27,.5,.83,.94])for(const k of [.08,.32,.59,.92]){
        const u=l+(h-l)*j,v=-a-(b-a)*k
        if(f===q.low&&v<q.high[2]+.09)continue
        probes.push([...xy(u,v),f[0]+f[1]*v])
      }
    }
    const compare=ray=>{
      for(const [u,v,y] of probes){
        let h=-Infinity
        ray(u,v,(_,t)=>h=Math.max(h,t))
        assert(Math.abs(y-h)<.037,'Roof '+[id,u,v,y,h])
        stats.difference=Math.max(stats.difference,Math.abs(y-h))
        stats.rays++
      }
      stats.tiers++
    }
    compare(far)
    for(const level of [0,1,2]){
      const b=new District(world,x-.01,z-.01,.02,level,1)
      homes(b)
      compare(districtHeights([b]))
      if(level)continue
      const f=frontage(b,m)
      assert(f?.door&&!f.garage&&!f.units)
      assert.deepEqual([f.number,f.street,f.period],[a[2],a[3],'terrace'])
      assert(Math.abs(f.door.t-sections.sharedWalk[1]*.01)<.002)
      const yard=frontagePlan(b,m)
      assert(yard?.yard&&!yard.drive)
      const links=yard.paths.filter(p=>!p.maskOnly&&!p.enclosed)
      assert.equal(links.length,2)
      const [path,last]=links
      assert(path.observed&&last.observed)
      assert(Math.hypot(path.ax-f.door.x,path.az-f.door.z)<.01)
      assert(Math.hypot(path.bx-last.ax,path.bz-last.az)<.01)
      assert(world.roadAt(last.bx,last.bz,.21,r=>r.k===11||r.k===12,true))
      const len=p=>Math.hypot(p.bx-p.ax,p.bz-p.az)
      for(const shift of [-.16,0,.16]){
        passage((_,at)=>{
          const p=at<len(path)?path:last,t=(at-(p===path?0:len(path)))/len(p)
          return [p.ax+(p.bx-p.ax)*t+f.door.nz*shift,p.az+(p.bz-p.az)*t-f.door.nx*shift]
        },len(path)+len(last),id)
      }
    }
    stats.units++
  }
  for(const [u,v,a,b] of [[-26.1,12,-26.36,-15.9],[22.25,-15.45,29,11.15],[-16,-13.54,12,-14.2]]){
    const length=Math.hypot(a-u,b-v)
    passage((_,s)=>xy(u+(a-u)*s/length,v+(b-v)*s/length),length,[u,v])
  }
}
console.log(stats)
