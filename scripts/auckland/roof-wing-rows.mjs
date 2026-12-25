// Projecting wings on unchanged dwelling or outbuilding footprints.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet,bridgeClearances} from '../../src/auckland/archive.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {corners,edges,eaveDrop,housePeak,houseWall,ridge} from '../../src/auckland/roofs.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {outlinePages} from '../../src/auckland/architecture-reconcile-data.js'
import {pitchStamp,hipEnds} from '../../src/auckland/architecture-hips.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {flatSheds,surveyedEaves} from '../../src/auckland/architecture-eaves.js'
import {roofHistory} from '../../src/auckland/architecture-history.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {crownProfiles} from '../../src/auckland/architecture-roof-crowns.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {surveyTone} from '../../src/auckland/architecture-colour.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import approaches from '../../src/auckland/architecture-entry-bays.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {garageRow} from '../../src/auckland/architecture-garage-rows.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import {stationRoof} from '../../src/auckland/station-plans.js'
import {ridgeProfiles} from '../../src/auckland/architecture-fold-plan.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {pathBounds} from '../../src/auckland/world.js'
import {wingPages} from '../../src/auckland/architecture-wing-data.js'
import {primaryRoofs,monoRoofs} from '../../src/auckland/architecture-primary.js'
import {attachedCandidate} from '../../src/auckland/architecture-attached.js'

import {dripMask} from '../../src/auckland/architecture-dripline.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {compoundPages} from '../../src/auckland/architecture-compound-data.js'

import {dualSteps} from '../../src/auckland/architecture-dual-steps.js'
import {gradedPages} from '../../src/auckland/architecture-graded-data.js'
import {asymmetricPages} from '../../src/auckland/architecture-asymmetric-data.js'
import {offsetPage} from '../../src/auckland/architecture-infill.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import driveways from '../../src/auckland/architecture-driveway-data.js'
import widths from '../../src/auckland/architecture-width-data.js'
import gardens from '../../src/auckland/architecture-garden-data.js'
import omitted from '../../src/auckland/architecture-unserved-data.js'
import garages from '../../src/auckland/architecture-garage-data.js'

import projected from '../../src/auckland/architecture-projected-data.js'
import {cellPages} from '../../src/auckland/architecture-cell-data.js'
import {opposedPages} from '../../src/auckland/architecture-opposed-data.js'
import {connectedPages} from '../../src/auckland/architecture-connected-data.js'
import {dormerPages} from '../../src/auckland/architecture-dormer-data.js'
import {stackRecords} from '../../src/auckland/architecture-stack-survey.js'
import {crossPitches} from '../../src/auckland/architecture-terrace-pitches.js'
import {measuredRow} from '../../src/auckland/architecture-row-pitch.js'
import {facetPages} from '../../src/auckland/architecture-facet-data.js'
import {extraFaces,extendedFaces} from '../../src/auckland/architecture-extra-facets.js'
import {cellFaces} from '../../src/auckland/architecture-cell-facets-data.js'
import {pairedFaces} from '../../src/auckland/architecture-paired-data.js'
const extended=process.argv.includes('--extended')
const changes=extended||process.argv.includes('--changes')
const paired=changes||process.argv.includes('--paired')
for(const key of Object.keys(extendedFaces))delete extendedFaces[key]
if(!extended)for(const key of Object.keys(dualSteps))delete dualSteps[key]
if(!changes)for(const key of Object.keys(pairedFaces))delete pairedFaces[key]
if(!paired){
  for(const key of Object.keys(extraFaces))delete extraFaces[key]
  for(const key of Object.keys(cellFaces))delete cellFaces[key]
}
const facets=process.argv.includes('--facets')
if(facets)for(const key of Object.keys(facetPages))delete facetPages[key]
const opposed=facets||process.argv.includes('--opposed')
const maxima=process.argv.includes('--maxima')
const connected=paired||opposed||maxima||process.argv.includes('--connected')
const stepped=connected||process.argv.includes('--steps')
const remaining=connected||stepped&&process.argv.includes('--remaining')
const graded=connected||remaining&&process.argv.includes('--graded')
const stacked=paired||stepped&&process.argv.includes('--stacks')
const compounds=process.argv.includes('--compound')
// A single measured colour can follow the same complete wall. Keep
// records with openings, flues on unusual plans and split surfaces out.
function reservedFace(m){
  const rows=measuredSides(m)
  return rows&&(!stacked||rows.some(q=>q.windows||q.inset||q.gable||q.ground||q.entry||q.visible||
    q.bands.length!==1||q.bands[0].upper))
}
const houses=stepped||compounds
if(!paired){
  for(const key of Object.keys(opposedPages))delete opposedPages[key]
  if(!opposed)for(const key of Object.keys(cellPages))delete cellPages[key]
  if(!maxima&&!opposed)for(const key of Object.keys(connectedPages))delete connectedPages[key]
}
if(remaining&&!connected)for(const k of Object.keys(gradedPages))delete gradedPages[k]
if(remaining&&!graded)for(const k of Object.keys(asymmetricPages))delete asymmetricPages[k]
if(!stepped)for(const k of Object.keys(compoundPages))delete compoundPages[k]
if(!houses)for(const k of Object.keys(wingPages))delete wingPages[k]
// Exclude pages with low laser support, and mapped services, historical
// corrections and independently registered plans or measured finishes.
const reserved=new Set()
for(const name of ['empty','bad']){
  const rows=JSON.parse(readFileSync(process.argv[2]+'/'+name+'.json','utf8'))
  for(const [,[id]] of rows)reserved.add(id)
}
if(graded)for(const id of widths.keys())reserved.add(id)
if(connected){
  for(const page of Object.values(dormerPages))for(const [id] of page)reserved.add(id)
  for(const id of projected.keys())reserved.add(id)
}
if(remaining)for(const table of [driveways,gardens,omitted,garages])
  for(const id of table.keys())reserved.add(id)
const data=new URL('../../Auckland-data/',import.meta.url)
const raw=(part,key)=>{
  const path=new URL(part+'/'+key+'.js',data)
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}

const keys=readdirSync(new URL('sheets/',data)).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3))
const group=k=>{
  const [i,j]=k.split('_').map(Number)
  return Math.floor(i/4)*1000+Math.floor((j+22)/6)
}
keys.sort((a,b)=>group(a)-group(b)||a.localeCompare(b,'en'))
const stats={pages:0,eligible:0}
for(const key of keys){
  if(key==='-7_-7')continue
  const s=unpackSheet(raw('sheets',key),false,raw('roofs',key))
  if(remaining)for(const id of offsetPage(s.i,s.j)?.byId.keys()??[])reserved.add(id)
  const page=[],solar=solarPage(s.x,s.z)
  const flat=flatSheds(s.i,s.j)
  const corrected=new Set(outlinePages[key]?.map(r=>r[0]))
  const hips=hipEnds(s.i,s.j),primary=primaryRoofs(s.i,s.j),mono=monoRoofs(s.i,s.j)
  for(const r of s.b){
    const [id,path,base,wall,peak,,kind,levels,form]=r
    // Legacy ridge solvers accept quarter-degree bearings only.
    if(r[12]?.[0]===-32768||remaining&&bandSurvey(r))continue
    // The step survey can follow a more complex wall. A straight gable
    // fit still requires a clear rectangle with no existing pitch.
    if(extended&&(r[12]?.length||levels>2||peak>112||wall>86||path.length>48))continue
    if(changes&&!extended&&(levels>2||peak<40||peak>109||wall>85||path.length>48))continue
    if(!changes&&paired&&(path.length!==8||r[12]?.length||r[13]?.length))continue
    const row=!paired&&connected&&attachedCandidate(r)
    if(connected&&(!paired&&(wall<23*levels||peak-wall<6)||crossPitches[id]||stackRecords(s)?.has(id)))continue
    if(stepped&&!connected&&(peak<48||wall<21||path.length>40))continue
    if(compounds&&(wall<24*levels||peak-wall<7||path.length>48))continue
    if(houses&&(kind!==1&&kind!==2&&!row||nativeRoofs[id]||
       hasEntry({id})||dripMask({s,r,id})))continue
    if(id<=0||kind===9&&r[12]?.length||kind!==9&&!row&&!dwelling(r)||r[9]||!r[5]||
       levels<1||levels>(connected?3:2)||wall<20||wall>(connected?110:69)||peak<(paired?23:32)||peak>(connected?141:107)||
       form!==1&&form!==2&&(!stepped||connected&&!paired||form!==0)||path.length<(houses?8:12)||path.length>58||
       r[10]?.length||r[11]?.length||r[14]?.length)continue
    if(remaining?r[13]?.length&&r[13].length!==6:stacked?r[13]?.length!==6:!!r[13]?.length)continue
    if(surveyFacets[id]||bridgeClearances.has(id)||terrace({id})||recoverRoof(r)!==r||
       flat?.has(id)||reserved.has(id)||corrected.has(id)||hips?.has(id)||mono?.has(id)||primary?.has(id)||
       approaches.has(id)||serviceRole(id)||publicShell(r)||garageRow(r)||ridgeProfiles.has(id)||
       stationRoof(id)||(!connected||paired)&&attachedCandidate(r))continue
    const p=corners(path,s),m={s,r,id}
    if(connected&&measuredRow(m)||p.length<(houses?4:6)||tierRecord(m,p)||setbackRecord(m,p)||surveyedEaves(s,r)!==r||
       solar?.has(id)||crownProfiles(r)||reservedFace(m)||surveyTone(r,s)!=null||roofHistory(m)||
       appearanceFor(id))continue
    const lines=edges(p)
    if(lines.length!==p.length)continue
    const {x,z}=pathBounds(path,.1,s.x,s.z)
    if(landmark(x,z,id)||Math.abs(housePeak(r,p,lines)-peak*.1)>.001)continue
    const ring=p.flatMap(q=>[Math.round((q[0]-s.x)*10),Math.round((q[1]-s.z)*10)])
    const wallAt=houseWall(r,p,lines)
    const local=p.map(([x,z])=>[x-s.x,z-s.z])
    const planes=r[12]?.length?null:ridge(local,lines,peak*.1<=wallAt+.18?0:form).planes
    page.push([id,ring,base,wall,peak,kind,levels,form,r[12],Math.round(eaveDrop(r)*1e4),pitchStamp(r),planes,wallAt])
    stats.eligible++
  }
  if(page.length){stats.pages++;process.stdout.write(JSON.stringify([key,page])+'\n')}
}
console.error(JSON.stringify(stats))
