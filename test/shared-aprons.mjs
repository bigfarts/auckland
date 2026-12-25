// A measured strip fills the gap between two existing approaches.
// It cannot add a driveway, change where a door opens or erase a fence.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {within,nearSegment} from '../src/auckland/world-math.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {houseCourts,innerCourts,stepLinks,sharedAprons,courtMargins} from '../src/auckland/streetscape-house-courts.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'
import data from '../src/auckland/streetscape-shared-apron-data.js'

const {get,world,area}=district(),walk=walking(world)
const ids=new Set()
const inspect=new Set([3802166,4053445,4053450,3746138,3746139,3855588,4149366])
let drives=0,pairs=0,chip=0,probes=0,worst=0
for(const [key,text] of Object.entries(data)){
  const s=get(key),list=sharedAprons(s)
  assert.equal(sharedAprons(s),list)
  assert.equal(atob(text).length,list.length*32,key)
  const url=new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url)
  const far=unpackSheet(gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64')))
  assert.deepEqual(sharedAprons(far),list,key)
  assert.deepEqual(sharedAprons({...s,b:s.b.slice().reverse(),r:s.r.slice().reverse()}),list,key)
  const reserved=[...houseCourts(s),...innerCourts(s),...stepLinks(s)]
  for(const {id,peer,way,p,chip:aggregate} of list){
    for(const owner of new Set([id,peer])){
      assert(owner>0&&!ids.has(owner)&&!reserved.some(t=>t.id===owner),owner)
      ids.add(owner)
    }
    if(peer===id)drives++
    else pairs++
    if(aggregate)chip++
    assert(way&&p.length===8&&p.every(n=>n>6&&n<1194),id)
    const poly=p.map((n,i)=>n+(i%2?s.z:s.x))
    const [A,B,C,D,E,F,G,H]=poly
    const x=(A+C+E+G)*.25,z=(B+D+F+H)*.25
    area(x,z,134)
    const b=new District(world,x-18,z-18,36,0,1)
    const houses=[...world.houses(x,z,60)]
    const plan=k=>frontagePlan(b,houses.find(m=>m.id===k))
    const q=plan(id),other=id===peer?q:plan(peer)
    const routes=[q.foot,q===other?q.drive:other.foot]
    const paths=accessPaths(b,3)
    for(const a of routes)assert(paths.includes(a)&&!a.observed&&!a.joined,id)
    assert.equal(!!routes[1].drive,id===peer,id)
    assert(courtMargins(b,2).some(ring=>within(ring,x,z)),id)
    const contact=[false,false]
    for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){
      const u=i/12,v=j/12
      const side=k=>(1-v)*((1-u)*poly[k]+u*poly[k+2])+v*((1-u)*poly[k+6]+u*poly[k+4])
      const a=side(0),c=side(1)
      assert(!world.blocked(a,c,.11),id)
      assert(sealDistance(world,a,c,.8)>.018,id)
      for(let n=0;n<routes.length;n++){
        const r=routes[n]
        if(nearSegment(a,c,r.ax,r.az,r.bx,r.bz)<r.half**2)contact[n]=true
      }
    }
    assert(contact.every(Boolean),id)
    const trace=inspect.has(id)||process.argv.includes('--walk')
    if(!trace)continue
    for(const t of correctedTrees(b))assert(!within(poly,t.x,t.z),id)
    for(const wall of boundaryRuns(b,3)){
      for(const t of [0,.25,.5,.75,1]){
        const a=wall.ax*(1-t)+wall.bx*t,c=wall.az*(1-t)+wall.bz*t
        assert(!within(poly,a,c),id)
      }
    }
    for(const f of new Set([q,other])){
      assert(f.f.door&&!f.yard&&!f.observed&&f.road.id===way,id)
      const st=stepPlan(world,f.m,f.f),{e}=st,toe=st.depth+st.run*st.count
      const route=f.foot,len=Math.hypot(route.bx-f.entry.x,route.bz-f.entry.z)
      const point=(u,v)=>{
        if(v<toe)return [e.cx+e.nz*st.x+e.nx*v,e.cz-e.nx*st.x+e.nz*v]
        const t=(v-toe)/len
        return [f.entry.x*(1-t)+route.bx*t,f.entry.z*(1-t)+route.bz*t]
      }
      const result=walk(point,toe+len+(route.walkEnd??.16))
      assert(!result.blocked&&result.worst<=.204,f.m.id)
      probes+=result.probes
      worst=Math.max(worst,result.worst)
    }
  }
}
for(const id of inspect)assert(ids.has(id),id)
// Grass and narrow roadside strips, an obsolete plan and street-coloured turns.
for(const id of [3710634,3853959,3670977,4048585,3711412,4064690,4080171,4077788,5198828])assert(!ids.has(id),id)
assert(!data['-2_0']&&!data['-2_1'])

// Disturb each owner, including only the adjoining entrance. Keep the
// original sheet order independent of all three registration checks.
for(const [key,id] of [['-3_-12',3802166],['11_8',4053445]]){
  const s=get(key),read=s=>sharedAprons(s).find(p=>p.id===id)
  const {way,peer}=read(s)
  const anchors=[['b',id,[1,2,6]],['r',way,[1,2,4,7]]]
  if(peer!==id)anchors.push(['b',peer,[1,2,6]])
  for(const [field,anchor,edits] of anchors){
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
assert.deepEqual([ids.size,drives,pairs,chip,Object.keys(data).length],[58,54,2,18,41])
console.log({homes:ids.size,drives,pairs,chip,sheets:Object.keys(data).length,probes,worst})
