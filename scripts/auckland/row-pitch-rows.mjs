// Stream ordinary single-rise buildings with their actual, unmodified
// ridge planes. Use a matching outline-rows.mjs export and reserve
// reviewed geometry and attributes before inspecting any new sections.
import {createInterface} from 'node:readline'
import {rowSections} from '../../src/auckland/architecture-row-pitch-data.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {attachedCandidate} from '../../src/auckland/architecture-attached.js'
import {commercialUse} from '../../src/auckland/architecture-retail-use.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import {profile} from '../../src/auckland/architecture-elevation.js'
import {roofPages} from '../../src/auckland/roof-levels.js'
import {readFileSync,existsSync,createReadStream} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet,bridgeClearances} from '../../src/auckland/archive.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {corners,edges,housePeak,houseWall,ridge} from '../../src/auckland/roofs.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {outlinePages} from '../../src/auckland/architecture-reconcile-data.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {surveyedEaves} from '../../src/auckland/architecture-eaves.js'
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

const root=process.argv[2]
if(!root)throw Error("Supply the outline-report.py output directory")
const data=new URL('../../Auckland-data/',import.meta.url)
const raw=(part,key)=>{
  const path=new URL(part+'/'+key+'.js',data)
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const reserved=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]] of JSON.parse(readFileSync(root+'/'+name+'.json')))reserved.add(id)
}
const count={},skip=k=>{count[k]=(count[k]||0)+1}
for await(const line of createInterface({input:createReadStream(root+'/pages.jsonl')})){
  const [key,page]=JSON.parse(line)
  if(key==='-7_-7'||!page.length)continue
  const s=unpackSheet(raw('sheets',key),false,raw('roofs',key))
  const solid=new Map(s.b.map(r=>[r[0],r]))
  const solar=solarPage(s.x,s.z)
  const changed=new Set(outlinePages[key]?.map(r=>r[0]))
  for(const q of roofPages[key]?.slice(2)||[])changed.add(q[0])
  const rows=[]
  for(const [id,stamp,kind,base,wall,peak,shape,named,ring,holes] of page){
    // The active atlas marks installed folds as surveyed. Their source
    // rows remain unchanged and must still be eligible for a replay.
    const candidate=shape===1&&rowSections[key]?.some(row=>row[0]===id)
    if(id<=0||shape&&!candidate||named||holes?.length||![1,2,4,6].includes(kind)||wall<20||wall>220||
      peak-wall<0||peak-wall>65||ring.length<8||ring.length>36)continue
    const r=solid.get(id)
    if(!r||structureStamp(r)!==stamp||r[6]!==kind||r[2]!==base||r[3]!==wall||r[4]!==peak){
      skip('updated')
      continue
    }
    if(![0,1,2,4].includes(r[8])||(r[8]&&peak-wall<4)||r[7]<1||r[7]>6||r[9]||reserved.has(id)||changed.has(id)||
       r[10]?.length||r[11]?.length||r[12]?.length||r[13]?.length||r[14]?.length)continue
    if(nativeRoofs[id]||bridgeClearances.has(id)||approaches.has(id)||stationRoof(id)||serviceRole(id)||attachedCandidate(r)||
       commercialUse(r)||publicShell(r)||surveyFacets[id]||ridgeProfiles.has(id)||garageRow(r)||recoverRoof(r)!==r)continue
    const m={s,r,id,...pathBounds(r[1],.1,s.x,s.z)}
    if(Math.max(m.c-m.a,m.d-m.b)<9.35||Math.min(m.c-m.a,m.d-m.b)<6.3)continue
    const p=corners(r[1],s),lines=edges(p)
    if(p.length*2!==ring.length||lines.length!==p.length||
       p.some(([x,z],i)=>Math.round(10*(x-s.x))!==ring[2*i]||Math.round(10*(z-s.z))!==ring[2*i+1]))continue
    if(terrace(m)||landmark(m.x,m.z,id)||tierRecord(m,p)||setbackRecord(m,p)||
       surveyedEaves(s,r)!==r||solar?.has(id)||crownProfiles(r)||measuredSides(m)||appearanceFor(id))continue
    if(kind<3){
      if(!dwelling(r)||Math.abs(houseWall(r,p,lines)-wall*.1)>.001||Math.abs(housePeak(r,p,lines)-peak*.1)>.001)continue
    }else{
      const a=profile(m)
      if(a.special||a.hall||a.use)continue
    }
    if(roofHistory(m)||surveyTone(r,s)!=null)continue
    const local=p.map(([x,z])=>[x-s.x,z-s.z])
    const {planes}=ridge(local,lines,r[8])
    const zone=s.zone[Math.floor((m.x-s.x)*.25)+300*Math.floor((m.z-s.z)*.25)]
    // The archive supplies heights and the ring in decimetres. Keep
    // the full centre in twentieths of a metre, including odd widths.
    rows.push([id,ring,base,wall,peak,kind,r[7],r[8],pitchStamp(r),stamp,
       Math.round(20*(m.x-s.x)),Math.round(20*(m.z-s.z)),planes,zone])
    skip('kind'+kind)
  }
  if(rows.length)process.stdout.write(JSON.stringify([key,rows])+'\n')
}
console.error(count)
