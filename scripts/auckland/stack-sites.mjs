// Review the centres of masonry stacks that the walking renderer
// would otherwise place on ordinary houses without fixture records.
import {readFileSync,existsSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {corners,edges,openingHeight,ridge} from '../../src/auckland/roofs.js'
import {dwelling,housePeriod} from '../../src/auckland/architecture-front.js'
import {nearSegment,noise,pathBounds,within} from '../../src/auckland/world.js'
import {stackStamp} from '../../src/auckland/architecture-stack-survey.js'
import {solarPage,roofArrays} from '../../src/auckland/architecture-solar.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import {bridgeClearances} from '../../src/auckland/archive.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {surveyedEaves} from '../../src/auckland/architecture-eaves.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {outlinePages} from '../../src/auckland/architecture-reconcile-data.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {ridgeProfiles} from '../../src/auckland/architecture-fold-plan.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {attachedCandidate} from '../../src/auckland/architecture-attached.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {mappedWall} from '../../src/auckland/architecture-house-wall.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {registeredFront} from '../../src/auckland/architecture-survey-plan.js'
import approaches from '../../src/auckland/architecture-entry-bays.js'
import {primaryRoofs,monoRoofs,facadeModel} from '../../src/auckland/architecture-primary.js'
import {previousCentre} from '../../src/auckland/architecture-placement.js'

const {get,keys,world}=district()
const mapped=process.argv.includes('--mapped')
const summits=process.argv.includes('--summits')
const {flightSlope}=summits?await import('../../src/auckland/flight-slope.js'):{}
const {stackSites}=summits?await import('../../src/auckland/architecture-stack-covers.js'):{}
const seen=new Set(stackSites?.map(row=>row[0]))
const omit=new Set()
if(!process.argv[2])throw Error('Pass the outline audit directory containing bad.json and empty.json')
for(const name of ['bad','empty']){
  for(const [,[id]]of JSON.parse(readFileSync(process.argv[2]+'/'+name+'.json')))omit.add(id)
}
const stats={},count=k=>stats[k]=(stats[k]||0)+1
// Keep local metres and the vertical datum separate. Only the active
// rendered positions are rounded, after hashing the exact model position.
function location(s,r,reserved){
  if(!dwelling(r))return
  count('housing')
  const [id,path,base,wall,peak,,kind,n,style]=r
  const plant=r[13]
  if(plant?.length)count('plant')
  if(r[14]?.length)count('recovery')
  if(summits&&(plant?.length!==6||plant[3]!==9||plant[4]!==7))return
  if(!id||id<0&&!mapped||kind!==1||n<1||n>2||wall<23||wall>79||peak>110||peak-wall<4||
     ![1,2].includes(style)||r[10]?.length||r[11]?.length||r[14]?.length||r[9]||
     path.length<8||path.length>58||omit.has(id))return
  const m={s,r,id,...pathBounds(path,.1,s.x,s.z)}
  if(Math.min(m.a-s.x,m.b-s.z,s.x+1200-m.c,s.z+1200-m.d)<14)return
  // Campus blocks can be typed as homes but bypass the house façade
  // and chimney builder when nearby classrooms are loaded.
  if(world.zone(m.x,m.z)===10)return
  if(reserved.has(id)||measuredSides(m)||nativeRoofs[id]||ridgeProfiles.has(id)||approaches.has(id)||
     bridgeClearances.has(id)||recoverRoof(r)!==r||surveyedEaves(s,r)!==r||surveyFacets[id]||bandSurvey(r)||
     terrace(m)||attachedCandidate(r)||hasEntry(m)||mappedWall(m)||landmark(m.x,m.z,id)||appearanceFor(id)||
     registeredFront(r))return
  const outline=corners(path,s)
  if(tierRecord(m,outline)||setbackRecord(m,outline))return
  count('ordinary')
  const measured=plant?.length===6
  const centre=previousCentre(m)
  const seed=noise(centre.x,centre.z,id+82),period=housePeriod(null,m)
  const old=period==='villa'||period==='bungalow'
  // The walking renderer never invents a stack on a formerly flat
  // shell, even when a later fit recovers a pitched roof above it.
  if(!measured&&(!facadeModel(m).r[8]||plant||period==='modern'||period==='terrace'||period==='shed'||
     seed>(old?.486:period==='brick'?.286:.221)))return
  const lines=edges(outline)
  if(lines.length!==outline.length)return
  const {c,s:v,xmin,xmax,zmin,zmax}=ridge(outline,lines,style)
  const u=xmin+(xmax-xmin)*(seed<.348?.334:.683)
  const w=zmin+(zmax-zmin)*((id&2)?.362:.63)
  const x=measured?s.x+plant[1]*.1:u*c-w*v
  const z=measured?s.z+plant[2]*.1:u*v+w*c
  const edge=Math.sqrt(Math.min(...lines.map(e=>nearSegment(x,z,e.x,e.z,e.u,e.v))))
  if(!within(path,x-s.x,z-s.z,.1)||edge*edge<.94)return
  count(measured?'control':'inferred')
  if(!measured&&seed<.17)count('aerial')
  const y=base*.1+openingHeight(m,lines)(x,z)
  const row=[id,measured?plant[5]:0,x-s.x,z-s.z,c,v,y,edge,stackStamp(m,x,z),seed<.17?1:0]
  if(summits){
    if(seen.has(id))return
    const [dx,dz,confidence]=flightSlope(m.x,m.z)??[0,0,0]
    row.push(base*.1,dx,dz,confidence)
  }
  return row
}

for(const key of keys.sort()){
  if(key==='-7_-7'||!existsSync('Auckland-data/detail/'+key+'.js'))continue
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const solar=solarPage(s.x,s.z)
  const reserved=new Set(outlinePages[key]?.map(r=>r[0]))
  for(const db of [solar,primaryRoofs(s.i,s.j),monoRoofs(s.i,s.j)])if(db)for(const id of db.keys())reserved.add(id)
  const rows=[]
  for(const r of s.b){
    const array=roofArrays(solar,r)
    if(array){count('solar');if(dwelling(r))count('domesticPV')}
    const q=location(s,r,reserved)
    if(q)rows.push(q)
  }
  if(rows.length)console.log(JSON.stringify([key,rows],(k,v)=>typeof v==='number'?Math.round(v*10000)/10000:v))
  count('pages')
  if(stats.pages%240===0)console.error(stats)
}
console.error(stats)
