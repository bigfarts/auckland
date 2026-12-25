// Run with node scripts/auckland/survey-photos.mjs [--check].
// Identify source photographs without shipping the images or requesting
// anything from the provider when the user opens a survey page.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../../src/auckland/archive.js'
import {domusPoint,domusPlan,domusStreet,domusPost,domusLouvre} from '../../src/auckland/architecture-domus-plan.js'
import {ridgeOpenings,ridgePoint,ridgeSite} from '../../src/auckland/architecture-ridge-plan.js'
import {cornerRows} from '../../src/auckland/architecture-corner-rows.js'
import {shopElevation} from '../../src/auckland/architecture-shop-colours.js'
import {shopSection,shopSpans} from '../../src/auckland/architecture-shop-sections.js'
import {bayRanges} from '../../src/auckland/architecture-bay-data.js'
import {glazedWalk} from '../../src/auckland/architecture-glazed-plan.js'
import {retailWalk} from '../../src/auckland/architecture-walk.js'
import {gardenShelters} from '../../src/auckland/architecture-park-shelter-plan.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {sectionData} from '../../src/auckland/architecture-section-data.js'
import {corners} from '../../src/auckland/architecture-rings.js'
import {identityPages} from '../../src/auckland/architecture-identity-data.js'
import {shopWalls} from '../../src/auckland/architecture-retail-dimensions.js'
import {observedFaces,fittedTints,fittedPanels} from '../../src/auckland/architecture-band-plan.js'
import {panelTints} from '../../src/auckland/architecture-panel-tints-data.js'
import {wallRepeat} from '../../src/auckland/architecture-street-cladding.js'
import {fittedPages} from '../../src/auckland/architecture-tint-volumes-data.js'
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
const keepPairs=new Set()
for(const {sequence,date,walls,entries=[],windowReturns=[],displays=[],setbackWindows=[],windows=[],groundWindows=[],windowIntervals=[]} of Object.values(sequences)){
  // A shared middle frame ties two independent measurements. Preserve
  // all their references instead of just the ends of the camera pass.
  for(const [id,,,record] of windowReturns)if(record.below||record.picture)keepPairs.add(id)
  for(const [id,,,record] of windows)if(record.runs)keepPairs.add(id)
  for(const w of walls)include(w[0],sequence,date,w[12])
  for(const [id,,frames,entry] of [...entries,...windowReturns,...displays]){
    include(id,sequence,date,frames)
    if(entry.reveal)include(id,sequence,date,entry.reveal[5])
  }
  for(const [id,,frames] of [...windows,...groundWindows])include(id,sequence,date,frames)
  for(const [id,,,,fittings] of windowIntervals)if(fittings?.stair)include(id,sequence,date,fittings.stair.frames)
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
const detachedHouses=new Map([...read('house-frontages'),...read('veranda-surveys'),...read('covered-rows')].map(o=>[o.id,o]))
for(const {id,frames,reverseFrames,sequence} of detachedHouses.values()){
  const {date}=sequences[sequence]
  include(id,sequence,date,frames)
  if(reverseFrames)include(id,sequence,date,reverseFrames)
}
const rows=observedFaces.map(([id,stamp])=>{
  const p=photos.get(id)
  assert(p&&p.frames.size,'Missing street reference '+id)
  const frames=[...p.frames].sort((a,b)=>a-b)
  // Record the frame numbers at both ends of the pass, including a
  // reverse view when it resolves an obscured elevation.
  if(keepPairs.has(id))return [id,stamp,p.sequence,p.date,...frames]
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
// A confirmed finish establishes the direction of one observed wall.
// Only explicit openings from the graduated wall enter the photo count.
const fitted=new Map(Object.values(fittedPages).flatMap(page=>page.plans.map(q=>[q.id,q])))
for(const [key,site] of Object.entries(read('wall-tints').sequences)){
  const {sequence,date}=sequences[key]
  for(const panel of site.walls){
    const [id,stamp,,,,,,x,z,u,v]=fittedTints.find(q=>q[0]===panel[0]),[a,b]=panel[12]
    const plan=fitted.get(id)
    const face=plan?.stamp===stamp?plan.sections.capture:null
    const slots=lights=>lights.map(([l,r])=>[Math.round(l*100),Math.round(r*100)])
    const segments=[[x/10,z/10,u/10,v/10,slots(face?.lights??[])]]
    for(const {ends,lights} of Object.values(face?.returns??{})){
      if(lights.length)segments.push([...ends.map(v=>v/10),slots(lights)])
    }
    extras.push({id,stamp,segments})
    rows.push([id,stamp,sequence,date,a,face?.endFrame??b])
  }
}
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
// Mark only the glazed parts visible in the pharmacy and clinic views.
// The second clipped corner and most of the west return are out of view.
{
  const id=3957460
  const r=bayRanges['2_6'].slice(2).find(q=>q[3][0]===id)[3]
  const court=glazedWalk({id,r,s:{x:2400,z:7200}})
  const segments=[]
  for(const [i,first,end] of [[2,1,4],[3,0,1],[4,0,1],[5,1,2],[6,0,4]]){
    const e=court.lines[i],openings=court.gallery.faces[i].lights.slice(first,end)
    const a=openings[0][0],b=openings.at(-1)[1]
    const at=t=>[mm(e.x+t*e.nz),mm(e.z-t*e.nx)]
    const slots=openings.map(([l,r])=>[Math.round(100*(l-a)),Math.round(100*(r-a))])
    segments.push([...at(a),...at(b),slots])
  }
  extras.push({id,stamp:structureStamp(r),segments,pages:[
    ['Healthpoint','https://www.healthpoint.co.nz/pharmacy/pharmacy/unichem-onehunga-centre-pharmacy/'],
    ['BusinessMe','https://businessme.co.nz/places/the-doctors-onehunga-2/']
  ]})
}

function jointSpan(sections,index,lights){
  const [x,z,c,s]=sections.base
  const [,,a,b,u,v]=sections.joints[index]
  return [x+a*c+b*s,z+a*s-b*c,x+u*c+v*s,z+u*s-v*c].map(mm)
    .concat([lights.map(([l,r])=>[Math.round(l*100),Math.round(r*100)])])
}

for(const {plans} of Object.values(verandas))for(const {id,stamp,sections} of plans){
  // Include the boarding measured above a lower roof, even if a post
  // hid a jamb and the opening itself had to be completed by symmetry.
  const spans=new Map()
  for(const [index,l,r,,,,,board,partial] of sections.dormers??[]){
    // A partly screened light can reuse a neighbouring board colour.
    // It establishes neither a measured window nor an extra wall.
    if(partial&&!board)continue
    if(!spans.has(index))spans.set(index,[])
    if(!partial)spans.get(index).push([l,r])
  }
  const segments=Array.from(spans,([index,lights])=>jointSpan(sections,index,lights))
  if(segments.length){
    extras.push({id,stamp,segments})
    // An upper return may be the only observed elevation, entirely
    // behind a lower roof. Keep the link on that wall alone.
    if(!rows.some(q=>q[0]===id)){
      const {sequence,returnChecks}=detachedHouses.get(id)
      const frames=[...new Set(returnChecks.flatMap(q=>q.frames))].sort((a,b)=>a-b)
      assert(frames.length>=2)
      rows.push([id,stamp,sequence,sequences[sequence].date,frames[0],frames.at(-1)])
    }
  }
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
// Paired views of the registered retail site. Count only the two upper
// storeys facing the cameras. Street doors and the rear are partly inferred.
const shopSources=new Map([
  [-944458570,[
    ['Realestate.co.nz','https://www.realestate.co.nz/42189985/commercial/lease/c1-83-te-oneroa-way-long-bay'],
    ['OneRoof','https://www.oneroof.co.nz/property/auckland/long-bay/4-83-te-oneroa-way/HtOJQ']
  ]]
])
for(const [key,{sites}] of Object.entries(identityPages))for(const {addition:r} of sites){
  const id=r?.[0],site=shopWalls[id]
  if(!site)continue
  const [i,j]=key.split('_').map(Number)
  const ring=corners(r[1],{x:i*1200,z:j*1200})
  assert.equal(site.stamp,structureStamp(r))
  const segments=[]
  for(const [k,face] of site.edges.entries()){
    if(face.estimate)continue
    const [x,z]=ring[k],[u,v]=ring[(k+1)%ring.length]
    const lights=site.rows.flatMap(()=>face.upper).map(([l,r])=>[Math.round(l*100),Math.round(r*100)])
    segments.push([x,z,u,v].map(mm).concat([lights]))
  }
  assert(shopSources.has(id))
  extras.push({id,stamp:site.stamp,segments,pages:shopSources.get(id),opposite:true})
}
// A calibrated panel tint identifies one visible elevation. Preserve
// previous frame links, including frames supporting an adjacent return.
// A colour observation alone never adds windows or a doorway.
const panels=read('panel-tints')
for(const [raw,id,,stamp,a,b,held] of panels.reviewed){
  const sequence=Number(raw)
  const signed=panelTints.find(t=>t[0]===id&&t[1]===stamp)
  const q=fittedPanels.find(t=>t[0]===id)
  const capture=Object.values(sequences).find(s=>s.sequence===sequence)
  assert(signed&&q&&capture&&[a,b,held].every(Number.isInteger))
  const [x,z,u,v]=q.slice(7,11)
  extras.push({id,stamp:q[1],segments:[[x/10,z/10,u/10,v/10,[]]]})
  let row=rows.find(t=>t[0]===id)
  if(!row){
    row=[id,q[1],sequence,capture.date]
    rows.push(row)
  }
  assert.deepEqual(row.slice(1,4),[q[1],sequence,capture.date])
  for(const frame of [a,b,held])if(!row.slice(4).includes(frame))row.push(frame)
}
// Supplement an existing tint plane only when the independent survey
// confirms its directed endpoints and the original footprint.
for(const item of read('wall-repeats').observations){
  const {id,stamp,sequence,levels}=item
  const raw=[...fittedTints,...fittedPanels].find(t=>t[0]===id)
  const signed=raw&&wallRepeat(raw)
  assert(signed&&signed[1]===stamp)
  if(!levels)continue
  const entry=extras.find(q=>q.id===id)
  const row=rows.find(q=>q[0]===id)
  assert(entry?.stamp===stamp&&row?.[1]===stamp&&row[2]===sequence)
  assert.deepEqual(entry.segments,[[...signed[2].slice(0,4).map(v=>v/10),[]]])
  entry.segments[0][4]=signed[6].levels.flat().map(slot=>slot.slice(0,2))
  for(const [frames] of levels.flat())for(const frame of frames)
    if(!row.slice(4).includes(frame))row.push(frame)
}
// Only the horizontal spans with two visible jambs belong on the map.
// The ordinal on each directed edge indexes upper then ground lights.
// The Onekiritea fence hides the sill but leaves both jambs visible.
// Exclude the oblique narrow light and the screened rear opening at
// Wallace Road. See corner-lights.md for views and registration.
for(const [id,key,frames,faces] of [
  [3746487,'-7_-7',[34,35,36,37],[[7,0,1,2],[0,0,1,2],[2]]],
  [3746508,'-7_-6',[37,38,39,51,52],[[9,0],[8,1],[0],[1,0],[3,0]]]
]){
  const raw=layer=>{
    const path=new URL('../../Auckland-data/'+layer+'/'+key+'.js',import.meta.url)
    return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
  }
  const s=unpackSheet(raw('sheets'),false,raw('roofs'))
  const r=s.b.find(row=>row[0]===id),plan=cornerRows({id,r,s})
  const record=extras.find(q=>q.id===id),row=rows.find(q=>q[0]===id)
  assert(plan&&record.stamp===plan.stamp&&row[1]===plan.stamp&&row[2]===3595337)
  const ring=corners(r[1],s)
  const segments=faces.map(([index,...slots])=>{
    const line=[...ring[index],...ring[(index+1)%ring.length]].map(x=>Math.round(x*10))
    const face=plan.faces.find(q=>q.line.every((x,i)=>line[i]===x))
    assert(face)
    const lights=[...face.windows??[],...face.ground??[]]
    return [...line.map(x=>x/10),slots.map(i=>lights[i].slice(0,2))]
  })
  // Replace the single tint-only segment, retaining its original wall.
  assert.deepEqual(record.segments,[[...segments[0].slice(0,4),[]]])
  record.segments=segments
  const sequence=row[2],views=[...new Set([...row.slice(4),...frames])].sort((a,b)=>a-b)
  for(const k of views)assert(sequences[sequence].frames[k]||panels.cameras[sequence].extra[k])
  row.splice(4,row.length-4,...views)
}
// Record only the eight Rose Road bays that can be checked in the
// architect’s front photograph. Several floors occupy the same line.
{
  const raw=layer=>{
    const path=new URL('../../Auckland-data/'+layer+'/-1_0.js',import.meta.url)
    return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
  }
  const r=unpackSheet(raw('sheets'),false,raw('roofs')).b.find(domusPlan)
  assert(r)
  const slots=[]
  for(let k=0;k<domusStreet.length-1;k++){
    if(k===domusLouvre)continue
    const l=domusStreet[k]+domusPost,h=domusStreet[k+1]-domusPost
    slots.push([Math.round(l*100),Math.round(h*100)])
  }
  assert.equal(slots.length,8)
  const line=[...domusPoint(domusStreet.at(-1),0),...domusPoint(0,0)].map(mm)
  extras.push({id:r[0],stamp:structureStamp(r),segments:[[...line,slots]],
    credit:'Rose Road Apartments · HMOA · David Straight',
    note:'Eight groups of windows face Rose Road. Four floors overlap in plan. The stair screen between them is excluded. The rear windows are estimates.'})
}
// The museum cottages share opening positions with the walk. Do not count
// doors, the hidden rear extension or the oblique west-facing estimates.
{
  const raw=layer=>{
    const path=new URL('../../Auckland-data/'+layer+'/-2_0.js',import.meta.url)
    return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
  }
  const sheet=unpackSheet(raw('sheets'),false,raw('roofs'))
  const photos=[
      "https://commons.wikimedia.org/wiki/File:Front,_Engineer%27s_Cottage,_MOTAT.jpg",
      "https://commons.wikimedia.org/wiki/File:Side_view,_Engineer%27s_Cottage,_MOTAT.jpg",
      "https://commons.wikimedia.org/wiki/File:Willow_Cottage,_MOTAT,_frontal.jpg",
      "https://commons.wikimedia.org/wiki/File:Willow_Cottage,_MOTAT,_from_right.jpg"
  ]
  for(const id of [3965685,3965681]){
    const row=sheet.b.find(r=>r[0]===id)
    const s=ridgeSite(row)
    assert(s,'Changed cottage plan '+id)
    const {front,east,back}=ridgeOpenings(s)
    const {left:l,right:r,front:a,back:c}=s
    const segments=[]
    function span(x,z,u,v,windows){
      const length=Math.hypot(x-u,z-v)
      const slots=windows.filter(q=>!q[6]).map(([x,w])=>{
        assert(x-w*.5>0&&x+w*.5<length)
        return [(x-w*.5)*100,(x+w*.5)*100].map(q=>Math.round(q*10)/10)
      })
      if(slots.length)segments.push([...ridgePoint(s,x,z),...ridgePoint(s,u,v),slots])
    }
    span(l,a,r,a,front)
    span(r,a,r,c,east)
    if(s.rear)span(r,c,s.rear[1],c,back)
    const k=s.timber?2:0
    const pages=[['Front',photos[k]],['Side',photos[k+1]]]
    const note=s.timber?'The two front windows are visible behind the veranda. The other walls are partly hidden.':
      'The photos locate windows on the front, side and part of the rear wall. Two windows seen at a steep angle are omitted from this count.'
    extras.push({id,stamp:structureStamp(row),segments,pages,note})
  }
}
// Only two sides of the open pavilion can be resolved from the road.
// Keep the projected post lines separate from walls and glazing. A reader
// without this optional field will see an empty set of wall observations.
for(const [id,sequence,date,frames] of [[3744717,3590517,'2020-08-22',[118,119,120]]]){
  const {axis:[x,z,a],post:p,stamp}=gardenShelters.find(s=>s.id===id)
  const c=Math.cos(a),d=Math.sin(a),pt=(u,v)=>[mm(x+c*u-d*v),mm(z+d*u+c*v)]
  const spans=[[...pt(-p,p),...pt(-p,-p)],[...pt(-p,-p),...pt(p,-p)]]
  const note='The photos show two open sides with a lattice arch above each. The laser survey locates the roof and the slatted pergola. Roof height excludes the finial. The rear trim is estimated.'
  extras.push({id,stamp,segments:[],canopy:{spans,sequence,date,frames,note}})
}
// Neighbouring tint and wall surveys can add earlier frames later.
for(const row of rows)if(keepPairs.has(row[0])){
  const frames=row.splice(4)
  row.push(...frames.sort((a,b)=>a-b))
}
rows.sort((a,b)=>a[0]-b[0])
assert.equal(rows.length,new Set(rows.map(q=>q[0])).size)
const file=new URL('../../src/survey/photos.js',import.meta.url)
const source='// Generated by scripts/auckland/survey-photos.mjs. See public/credits.txt.\n'+
  'export const photographs=[\n'+rows.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]\n'+
  'export const additionalWalls=[\n'+extras.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]\n'
if(process.argv.includes('--check'))assert.equal(source,readFileSync(file,'utf8'))
else writeFileSync(file,source)
console.log(rows.length+extras.filter(r=>r.canopy).length,'KartaView source records')
