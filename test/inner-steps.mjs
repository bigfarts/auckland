// Exercise the registered walkable surfaces and their negative controls.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {resetStreets} from '../src/auckland/intersection.js'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {within,nearSegment} from '../src/auckland/world-math.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {frontagePlan,accessPaths,vehicleAccess} from '../src/auckland/streetscape-access.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {houseCourts,innerCourts,stepLinks,courtMargins} from '../src/auckland/streetscape-house-courts.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'
import interior from '../src/auckland/streetscape-inner-court-data.js'
import joins from '../src/auckland/streetscape-step-link-data.js'

const follow=process.argv.includes('--links')
const pages=follow?joins:interior,records=follow?stepLinks:innerCourts

const {world,get,area}=district(),walk=walking(world)
const examples=follow?[3684329,3778640,3876363,4169357,3858997,1017660]:
  [4126306,3743008,4151937,3808511,4008715,4057100,4062291,3776443,3705666,4103322,3782107]
const ids=new Set()
let drives=0,paths=0,chip=0,probes=0,worst=0
for(const [key,text] of Object.entries(pages)){
  const s=get(key),list=records(s)
  assert.equal(list,records(s))
  assert.equal(list.length*28,atob(text).length,key)
  const url=new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url)
  const far=unpackSheet(gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64')))
  assert.deepEqual(records(far),list,key)
  assert.deepEqual(records({...s,b:s.b.slice().reverse(),r:s.r.slice().reverse()}),list,key)
  for(const {id,p,way,chip:aggregate} of list){
    assert(!ids.has(id)&&!houseCourts(s).some(q=>q.id===id),id)
    assert(id>0&&p.length===8&&p.every(x=>x>3&&x<1197),id)
    if(follow)assert(way&&!innerCourts(s).some(q=>q.id===id),id)
    ids.add(id)
    if(aggregate)chip++
    const x=s.x+(p[0]+p[2]+p[4]+p[6])*.25,z=s.z+(p[1]+p[3]+p[5]+p[7])*.25
    const trace=follow||examples.includes(id)||process.argv.includes('--walk')
    if(trace)area(x,z,130)
    else{
      world.tiles.clear()
      resetStreets(world)
      world.tiles.set(key,s)
    }
    const b=new District(world,x-17,z-17,34,0,1)
    const m=[...world.houses(x,z,42)].find(t=>t.id===id)
    const f=frontage(b,m),q=frontagePlan(b,m),st=stepPlan(world,m,f)
    assert(f?.door&&st&&!st.turn&&!q?.paths.length&&!q?.yard&&!q?.observed,id)
    const poly=p.map((v,i)=>v+(i%2?s.z:s.x))
    const {e}=st,toe=st.depth+st.run*st.count
    const point=(u,v)=>[e.cx+e.nz*(st.x+u)+e.nx*v,e.cz-e.nx*(st.x+u)+e.nz*v]
    const u=i=>(poly[i]-e.cx)*e.nz-(poly[i+1]-e.cz)*e.nx-st.x
    const d=i=>(poly[i]-e.cx)*e.nx+(poly[i+1]-e.cz)*e.nz
    const end=follow?(d(4)+d(6))*.5:(d(6)*u(4)-d(4)*u(6))/(u(4)-u(6))
    const course=follow?(t,v)=>point(t+(u(4)+u(6))*.5*Math.max(0,v-toe)/(end-toe),v):point
    if(follow)for(const t of [-.44,.44])assert(within(poly,...point(t,toe)),id)
    assert(end>toe+.86&&within(poly,...point(0,toe)),id)
    const other=trace?accessPaths(b,3):[]
    const walls=trace?boundaryRuns(b,3):[]
    for(let i=0;i<=25;i++){
      const at=course(0,toe+(end-toe)*i/25)
      if(i<25)assert(within(poly,...at),id)
      assert(!world.blocked(...at,.33),id)
      for(const w of walls)assert(nearSegment(...at,w.ax,w.az,w.bx,w.bz)>.27**2,id)
      for(const a of other)assert(nearSegment(...at,a.ax,a.az,a.bx,a.bz)>(a.half+.23)**2,id)
      if(way){
        const hit=world.roadAt(poly[6]+(poly[4]-poly[6])*i/25,poly[7]+(poly[5]-poly[7])*i/25,
          .01,a=>a.id===way&&(a.k===12||vehicleAccess(a)))
        assert(hit&&hit.d<hit.road.half-.05,id)
        if(!i){
          if(hit.road.k===12)paths++
          else drives++
        }
      }
    }
    assert(courtMargins(b,2).some(q=>within(q,x,z)),id)
    if(!trace)continue
    for(const tree of correctedTrees(b))assert(!within(poly,tree.x,tree.z),id)
    const result=walk(course,end-(way ? .03 : .22))
    assert(!result.blocked&&result.worst<=.204,id)
    probes+=result.probes
    worst=Math.max(worst,result.worst)
  }
}
for(const id of examples)assert(ids.has(id),id)
for(const id of [3930109,3737106,4071568,3782103,3815459,4194492])assert(!ids.has(id),id)
if(follow)for(const id of [4220590,4060692,3887435,3809446])assert(!ids.has(id),id)
assert(!pages['-2_0']&&!pages['-2_1'])
// A changed anchor must invalidate the fit even if array order was preserved.
const anchors=follow?[['-10_-3',3684329],['-5_-26',3778640]]:[['12_2',4126306],['13_9',4057100]]
for(const [key,id] of anchors){
  const s=get(key),read=s=>records(s).find(p=>p.id===id)
  const {way}=read(s)
  for(const [field,anchor,edits] of [['b',id,[1,2,6]],['r',way,[1,2,4,7]]]){
    if(!anchor)continue
    const rest=s[field].filter(r=>r[0]!==anchor)
    const keep=(...rows)=>read({...s,[field]:[...rest,...rows]})
    const row=s[field].find(r=>r[0]===anchor&&keep(r))
    assert(row&&!keep()&&!keep(row,row))
    for(const i of edits){
      const altered=structuredClone(row)
      if(Array.isArray(altered[i]))altered[i][0]++
      else altered[i]++
      assert(!keep(altered))
    }
  }
}
assert.deepEqual([ids.size,drives,paths,chip],follow?[107,107,0,73]:[803,64,2,451])
console.log({homes:ids.size,drives,paths,chip,sheets:Object.keys(pages).length,probes,worst})
