// Run with node scripts/auckland/survey-photos.mjs [--check].
// Link to the source photographs without shipping the images or requesting
// anything from the provider when the user opens a survey page.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {shopElevation} from '../../src/auckland/architecture-shop-colours.js'
import {shopSection,shopSpans} from '../../src/auckland/architecture-shop-sections.js'
import {retailWalk} from '../../src/auckland/architecture-walk.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {sectionData} from '../../src/auckland/architecture-section-data.js'
import {corners} from '../../src/auckland/architecture-rings.js'
import {observedFaces} from '../../src/auckland/architecture-band-plan.js'
import {bandPages as verandas} from '../../src/auckland/architecture-veranda-data.js'

const read=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const photos=new Map()
function include(id,sequence,date,list){
  const row=photos.get(id)??{sequence,date,frames:new Set()}
  assert.equal(row.sequence,sequence)
  for(const k of list)if(Number.isInteger(k)&&k>0)row.frames.add(k)
  photos.set(id,row)
}
const sequences=read('street-cladding').sequences
for(const {sequence,date,walls,entries=[],windowReturns=[],displays=[],setbackWindows=[]} of Object.values(sequences)){
  for(const w of walls)include(w[0],sequence,date,w[12])
  for(const [id,,frames,entry] of [...entries,...windowReturns,...displays]){
    include(id,sequence,date,frames)
    if(entry.reveal)include(id,sequence,date,entry.reveal[5])
  }
  for(const [id,,,units] of setbackWindows)include(id,sequence,date,units.flatMap(([frames])=>frames))
}
for(const name of ['terrace-bays','terrace-openings']){
  const {id,sequence,date,panels}=read(name)
  include(id,sequence,date,panels.flatMap(p=>p.frames.flat()))
}
const row=read('terrace-frontages')
for(const [i,id] of row.ids.entries()){
  const frames=i===0?row.left.frames:i===row.ids.length-1?[...row.link.frames,...row.end.frames]:
    [11,12]
  include(id,row.sequence,row.date,frames)
}
const detachedHouses=new Map([...read('house-frontages'),...read('veranda-surveys')].map(o=>[o.id,o]))
for(const {id,frames,reverseFrames,sequence} of detachedHouses.values()){
  const {date}=sequences[sequence]
  include(id,sequence,date,frames)
  if(reverseFrames)include(id,sequence,date,reverseFrames)
}
const rows=observedFaces.map(([id,stamp])=>{
  const p=photos.get(id)
  assert(p&&p.frames.size,'Missing street reference '+id)
  const frames=[...p.frames].sort((a,b)=>a-b)
  // Show opposite ends of the observed pass. Give the reverse view
  // its own link when it resolves an obscured elevation.
  let start=frames[0],end=frames.at(-1)
  if(end-start===1)end=start
  const detached=detachedHouses.get(id)
  if(detached){
    start=detached.frames.at(-1)
    end=detached.reverseFrames?.at(-1)??detached.frames[0]
  }
  return [id,stamp,p.sequence,p.date,...new Set([start,end])]
})
// Supplement the painted house elevations with the calibrated front and
// side of a shop. Use the walking inset and measured wing depth so an
// awning never acquires the windows behind it.
const extras=[]
const datedShops=new Map([
  [3977988,[3673537,'2017-11-09',29,30]],
  [3967222,[3315569,'2020-12-04',51,63]],
  [4032728,[3315569,'2020-12-04',98,99]]
])
const mm=n=>Math.round(n*1000)/1000
for(const [key,[,,[,,,r]]] of Object.entries(shopSpans)){
  const id=r[0],section=shopSection(r),observation=shopElevation(id)
  const [i,j]=key.split('_').map(Number)
  const lines=retailWalk({id,r,s:{x:i*1200,z:j*1200}}).lines
  const f=lines[section.edge],rear=lines[(section.edge+2)%4]
  const {x,z,u,v}=f
  const slots=groups=>groups.map(([x,w])=>[Math.round((x-w*.5)*100),Math.round((x+w*.5)*100)])
  const segments=[[x,z,u,v].map(mm).concat([slots(observation.front)])]
  if(observation.side){
    const dx=rear.u-x,dz=rear.v-z
    const t=section.wing?section.depth/(-dx*f.nx-dz*f.nz):1
    segments.push([x,z,x+t*dx,z+t*dz].map(mm).concat([slots(observation.side)]))
  }
  const stamp=structureStamp(r)
  extras.push({id,stamp,segments})
  rows.push([id,stamp,...datedShops.get(id)])
}
function jointSpan(sections,index,lights){
  const [x,z,c,s]=sections.base
  const [,,a,b,u,v]=sections.joints[index]
  return [x+a*c+b*s,z+a*s-b*c,x+u*c+v*s,z+u*s-v*c].map(mm)
    .concat([lights.map(([l,r])=>[Math.round(l*100),Math.round(r*100)])])
}

for(const {plans} of Object.values(verandas))for(const {id,stamp,sections} of plans){
  const segments=sections.dormers?.map(([index,l,r])=>jointSpan(sections,index,[[l,r]]))
  if(segments?.length)extras.push({id,stamp,segments})
}

// Restrict marks on the survey map to faces seen in the paired photos.
// Uncertain garden views and extrapolated openings are excluded.
const paired=new Map([
  [-886342452,{sides:[0,2,4],opposite:true}],
  [-886342453,{sides:[0,1,2,3,4]}],
  [-1106772409,{sides:[4,5,6],joints:[0]}],
  [-886342454,{sides:[2],joints:[1],opposite:true}],
  [-1106772411,{sides:[4,6],joints:[0]}]
])
for(const item of read('oblique-fronts')){
  const {id,sources}=item
  const {sections,stamp,contour}=sectionData.find(q=>q.id===id)
  assert.equal(item.stamp,contour.prior)
  const [x,z]=sections.base
  const points=corners(contour.path,{x:Math.floor(x/1200)*1200,z:Math.floor(z/1200)*1200})
  const segments=[]
  const {sides,joints=[],opposite}=paired.get(id)
  for(const side of sides){
    const {lights}=sections.elevation.faces[side]
    const [a,b]=points[+side],[c,d]=points[(+side+1)%points.length]
    segments.push([a,b,c,d].map(mm).concat([lights.map(([l,r])=>[Math.round(l*100),Math.round(r*100)])]))
  }
  for(const index of joints)segments.push(jointSpan(sections,index,sections.elevation.returns[index].lights))
  const pages=[...new Set(sources.map(q=>q.page))].map(page=>{
    const link=new URL(page)
    const name={'rwcarpenterrealty.co.nz':'Ray White','www.oneroof.co.nz':'OneRoof'}[link.hostname]
    assert(link.protocol==='https:'&&name&&!/["'<>]/.test(page))
    return [name,link.href]
  })
  extras.push({id,stamp,segments,pages,opposite,single:sources.length===1||undefined})
}
rows.sort((a,b)=>a[0]-b[0])
assert.equal(rows.length,new Set(rows.map(q=>q[0])).size)
const file=new URL('../../src/survey/photos.js',import.meta.url)
const source='// Generated by scripts/auckland/survey-photos.mjs. See public/credits.txt.\n'+
  'export const photographs=[\n'+rows.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]\n'+
  'export const additionalWalls=[\n'+extras.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]\n'
if(process.argv.includes('--check'))assert.equal(source,readFileSync(file,'utf8'))
else writeFileSync(file,source)
console.log(rows.length,'KartaView source records')
