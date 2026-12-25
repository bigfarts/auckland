import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {raw} from './terrace-rays.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {fitMeasuredPaths} from '../src/auckland/streetscape-measured-paths.js'
import {walkSection,strokeWalk} from '../src/auckland/streetscape-sections.js'
import {footwayOffset,vergeLanes} from '../src/auckland/streetscape-verge.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'

const {world,area,get}=district()
area(15304,13616,247)
const key='12_11',page=get(key),source=raw('sheets',key)
const {r}=JSON.parse(source.subarray(-source.readUInt32LE(16)))
const golden=1395882275,ako=1363518355,kura=1395882274
const widths=[[golden,178],[ako,176],[kura,165]]
const gaps=[[541165353,-1,4],[541165354,1,6],[541165356,-1,1,2,3,4,5,6]]
const row=(rows,id)=>rows.find(r=>r[0]===id)
const active=structuredClone(r)
assert(fitMeasuredPaths(active,12,11))
assert(!fitMeasuredPaths(active,12,11))
const ids=[...widths,...gaps].map(a=>a[0])
for(const id of [...ids,1018655027,1363518354,1395882276,1455982018,1455982023,1455982227]){
  const copy=structuredClone(r)
  row(copy,id)[7][0]++
  const expected=structuredClone(copy)
  assert(!fitMeasuredPaths(copy,12,11))
  assert.deepEqual(copy,expected)
}
const other=structuredClone(r)
other.push(structuredClone(row(r,kura)))
assert(!fitMeasuredPaths(other,12,11))
assert(!fitMeasuredPaths(r,11,11))
const worker=unpackSheet(raw('sheets',key),true,null,page.mesh)
for(const id of ids){
  assert.deepEqual(row(active,id),row(page.r,id))
  assert.deepEqual(row(worker.r,id),row(page.r,id))
}
function points(id,rows=page.r){
  const p=row(rows,id)[7]
  return Array.from({length:p.length/2},(_,i)=>[page.x+p[2*i]*.05,page.z+p[2*i+1]*.05])
}
for(const [id,width] of widths){
  assert.equal(row(page.r,id)[2],width)
  const path=points(id)
  let prior=-1
  for(const [a,b] of points(id,r)){
    const index=path.findIndex(([x,z])=>x===a&&z===b)
    assert(index>prior)
    prior=index
  }
}
// Centre checks from the 75 mm image at street, mid-block and corner stations.
const controls=[
  [golden,[[15295.9,13500.49],[15288.42,13531.34],[15277.67,13575.30],[15258.95,13652.56],[15255.57,13666.66]]],
  [ako,[[15354.97,13530.27],[15351.12,13545.54],[15347.16,13561.30],[15341.34,13584.84],
    [15337.55,13600.90],[15328.95,13638.18],[15321.71,13668.32],[15316.56,13688.94]]],
  [kura,[[15258.11,13688.49],[15260.30,13689.03],[15262.49,13689.55],[15276.79,13693.18],
    [15287.75,13695.69],[15302.84,13699.23],[15307.22,13700.25]]]
]
let centre=0,removed=0
for(const [id,list] of controls)for(const [x,z] of list){
  const hit=world.roadAt(x,z,.25,p=>p.id===id,true)
  assert(hit?.d<.137,[id,x,z,hit?.d])
  centre=Math.max(centre,hit.d)
}
for(const [id,sign,...ends] of gaps){
  const segs=[...world.segments(15304,13616,221)].filter(r=>r.id===id)
  const first=segs[0],offset=footwayOffset(first,sign)
  let n=0
  for(const s of segs)if(ends.includes(s.vertex/2)){
    const section=walkSection(s,sign,offset)
    assert(!section.lines.length&&!vergeLanes(s).length)
    assert.equal(section.cuts.length,1)
    assert(Math.abs(section.cuts[0].hi-s.len)<.001)
    removed+=s.len
    n++
  }
  assert.equal(n,ends.length)
  // Distant paths agree with walking paths. Original road vertices
  // do not acquire the new omissions on an unregistered clip.
  const strokes=[]
  const g={moveTo(){},lineTo(x,z){strokes.push([x,z])}}
  assert(strokeWalk(g,id,first.r[7],page.x,page.z,sign*(first.half+offset)))
  assert.equal(strokes.length,segs.reduce((n,r)=>n+vergeLanes(r).length,0))
  let old=0
  for(const s of segs)if(ends.includes(s.vertex/2)){
    const section=walkSection({...s,r:row(r,id)},sign,offset)
    if(!section||section.lines.length)old++
  }
  assert.equal(old,n)
}
const walk=walking(world)
let distance=0,probes=0,rise=0
function route(name,...sections){
  const segments=[]
  let start=0,previous
  for(const run of sections){
    if(previous)assert.deepEqual(previous,run[0])
    previous=run.at(-1)
    for(let i=1;i<run.length;i++){
      const [x,z]=run[i-1],[u,v]=run[i]
      const len=Math.hypot(u-x,v-z)
      segments.push({x,z,tx:(u-x)/len,tz:(v-z)/len,start,end:start+len})
      start+=len
    }
  }
  const out=walk((_,d)=>{
    const p=segments.find(r=>r.end>=d-.39)??segments.at(-1)
    return [p.x+p.tx*(d-.39-p.start),p.z+p.tz*(d-.39-p.start)]
  },start+.39)
  assert(!out.blocked&&out.worst<.208,name+JSON.stringify(out))
  distance+=start
  probes+=out.probes
  rise=Math.max(rise,out.worst)
}
route('Residential loop',points(golden).reverse(),points(1455982018),points(kura),points(ako).slice(1),
  points(1395882276).slice(0,2))
route('Park walk',points(1363518354),points(1018655027).slice(0,3).reverse())
console.log({centre,removed,distance,probes,rise})
