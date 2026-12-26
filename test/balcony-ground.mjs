// Run with --all to check every surveyed span against all three levels.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {Capture,sill} from './balcony-capture.mjs'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {clearances} from '../src/auckland/architecture-balcony-sites.js'
import {stripClearances} from '../src/auckland/architecture-balcony-strips.js'
import {measuredSides} from '../src/auckland/architecture-street-cladding.js'
import {hasEntry} from '../src/auckland/architecture-entrances.js'
import laneEntries from '../src/auckland/architecture-lane-entry-data.js'
import {bandSurvey} from '../src/auckland/architecture-band-plan.js'
import {clearSpans} from '../src/auckland/architecture-balcony-survey.js'

const {world,area,get}=district()
const all=process.argv.includes('--all')
const stats={steps:0,buildings:0,spans:0,retained:0,sliders:0,sill:Infinity,trianglesSaved:[0,0,0]}

function draw(m,level,before){
  const b=new Capture(world,m.x-.004,m.z-.004,.008,level,1)
  homes(b)
  const frame=before?.frame??b.frame
  const panes=new Map()
  for(const [h,coords] of frame)panes.set(h,sill(b,coords))
  const {solids,labels,parts}=b.finish()
  let faces=0
  for(const q of parts){
    assert(q.p.every(Number.isFinite))
    faces+=q.i.length/3
  }
  assert(faces>0)
  return {decks:b.decks,solids,labels,faces,frame,panes}
}

for(const id of stripClearances.keys())assert(!clearances.has(id))
for(const id of laneEntries.keys())assert(!clearances.has(id)&&!stripClearances.has(id),'signed lane entry '+id)
const entries=[...clearances,...stripClearances].sort(([,a],[,b])=>a[0]-b[0]||a[1]-b[1])
let previous
for(const [index,[id,row]] of entries.entries()){
  if(!all&&index%17&&row.length===4)continue
  const [i,j,,...spans]=row,s=get(i+'_'+j)
  if(previous!==s){
    area(s.x+600,s.z+600,799)
    previous=s
  }
  const r=s.b.find(q=>q[0]===id)
  const m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)}
  const table=clearances.has(id)?clearances:stripClearances
  const group=bandSurvey(r)
  if(table===stripClearances||group)assert(!hasEntry(m)&&!measuredSides(m))
  if(group){
    assert(group.stepped&&!group.sections.elevation)
    assert(!clearSpans({...m,r:r.slice()}),'lost step registration')
    const {base,roofs,joints}=group.sections
    const perturb=(field,k)=>{
      const prior=field[k]
      try{
        field[k]+=.01
        assert(!clearSpans(m),'stale stepped roof '+id)
      }finally{field[k]=prior}
    }
    perturb(base,0)
    for(const [outline,planes] of roofs){
      if(outline)perturb(outline,0)
      for(const plane of planes)perturb(plane,0)
    }
    for(const joint of joints)perturb(joint,2)
    stats.steps++
  }
  assert.equal(clearSpans(m),row)
  assert(!clearSpans({...m,s:{i:i+1,j}}))
  for(const k of [2,3,4,6,7]){
    const alt=r.slice()
    alt[k]++
    assert(!clearSpans({...m,r:alt}))
  }
  const path=r[1].slice()
  path[0]++
  assert(!clearSpans({...m,r:[id,path,...r.slice(2)]}))
  for(let level=0;level<3;level++){
    table.delete(id)
    const before=draw(m,level)
    table.set(id,row)
    const after=draw(m,level,before)
    if(level===2){
      assert.deepEqual(before,after)
      continue
    }
    for(const h of spans)assert(before.decks.includes(h),'missing reference span '+id+' level '+level)
    for(const h of spans){
      const from=before.panes.get(h),to=after.panes.get(h)
      assert(to>.42&&to<1.35,'Upper sill '+[id,level,h,from,to])
      stats.sill=Math.min(stats.sill,to)
      if(!level&&from<.15)stats.sliders++
    }
    const kept=before.decks.filter(k=>!spans.includes(k))
    assert.deepEqual(after.decks,kept,'unrelated span or missing correction '+id+' level '+level)
    assert.deepEqual(before.solids,after.solids,'walking clearance '+id)
    assert.deepEqual(before.labels,after.labels)
    if(!level)stats.retained+=kept.length
    stats.trianglesSaved[level]+=before.faces-after.faces
  }
  stats.buildings++
  stats.spans+=spans.length
}
assert(stats.spans>0)
if(all)assert(stats.steps>0)
assert(stats.trianglesSaved[0]>0)
console.log(stats)
