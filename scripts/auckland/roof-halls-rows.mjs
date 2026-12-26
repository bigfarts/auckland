// Larger ordinary buildings without prior overrides or frontage registrations.
import {attachedCandidate} from '../../src/auckland/architecture-attached.js'
import {commercialUse} from '../../src/auckland/architecture-retail-use.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import {profile} from '../../src/auckland/architecture-elevation.js'
import {roofPages} from '../../src/auckland/roof-levels.js'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet,bridgeClearances} from '../../src/auckland/archive.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {identitySite} from '../../src/auckland/architecture-identity.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {corners,edges,ridge} from '../../src/auckland/roofs.js'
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
import {refitRanges} from '../../src/auckland/architecture-refit-data.js'
import {fallRanges} from '../../src/auckland/architecture-fall-data.js'
import {bayRanges as hallRanges} from '../../src/auckland/architecture-bay-data.js'
import {ridgeProfiles} from '../../src/auckland/architecture-fold-plan.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {pathBounds} from '../../src/auckland/world.js'
import {surveyedAwnings} from '../../src/auckland/architecture-awning-data.js'
import {registeredFront} from '../../src/auckland/architecture-survey-plan.js'
import {officePlate} from '../../src/auckland/architecture-link-office-plan.js'
import {measuredRow} from '../../src/auckland/architecture-row-pitch.js'
import {cuttingRoof} from '../../src/auckland/architecture-rail-walls.js'
import {decodeEvidence} from '../../src/survey/evidence.js'
import {footprint} from '../../src/survey/geometry.js'
const data=new URL('../../Auckland-data/',import.meta.url)
const atlas=new URL('../../survey-data/',import.meta.url)
const raw=(part,key)=>{
  const path=new URL(part+'/'+key+'.js',data)
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
// Replaying the pass after publishing the atlas must recognise just
// these originally eligible records. Keep all other surveys active.
const shallow=process.argv.includes('--falls')
const refit=process.argv.includes('--refit')
const bayRanges=refit?refitRanges:shallow?fallRanges:hallRanges
const installed=new Set()
for(const [key,page] of Object.entries(bayRanges)){
  for(const [,,,r] of page.slice(2))installed.add(r[0])
  delete bayRanges[key]
}
const reserve=new Set([3965462,3965464,3805138,3805150,4239815,3972652,4014979,4014975])
const count={},skip=k=>{count[k]=(count[k]||0)+1}
const pages=[]
for(const packet of readdirSync(atlas).filter(name=>name.endsWith('.bin')).sort()){
  const evidence=decodeEvidence(readFileSync(new URL(packet,atlas)))
  for(const [key,get] of evidence){
    const s=unpackSheet(raw('sheets',key),false,raw('roofs',key))
    const page=[],solar=solarPage(s.x,s.z)
    const claimed=new Set(outlinePages[key]?.map(q=>q[0]))
    for(const q of roofPages[key]?.slice(2)||[])claimed.add(q[0])
    for(const r of s.b){
      const [id,path,base,wall,peak,,kind,n,form]=r
      if(![3,4,5,6,7,8].includes(kind)||id<=0||!r[5]||wall<27||wall>220||peak<wall||
         n<1||n>7||path.length>80||!([0,1,2].includes(form))||
         r[10]?.length||r[11]?.length||!!r[12]?.length!==refit||r[14]?.length)continue
      // Refits assess only the original quarter-degree symmetric slopes.
      // The survey script measures the current roof, not a generic gable.
      if(refit&&(!form||r[12].length%5!==1||r[12][0]===-32768))continue
      if(shallow&&(kind<4||peak-wall>19||r[13]?.length||!form&&peak!==wall))continue
      const q=get(r)
      if(!q||q.roof!==(refit?'fitted':'modelled')&&!installed.has(id)||q.walls||q.landmark||q.agreement!=='close'||
         q.state!=='volume'&&q.state!=='edges')continue
      const f=footprint(r,s)
      if(shallow?f.area<86||f.area>3500:f.area<115||f.area>45000)continue
      if(reserve.has(id)||identitySite(r)||claimed.has(id)||bridgeClearances.has(id)||surveyFacets[id]||
         nativeRoofs[id]||stationRoof(id)||serviceRole(id)||commercialUse(r)||solar?.has(id)||
         publicShell(r)||garageRow(r)||attachedCandidate(r)||dwelling(r)||ridgeProfiles.has(id)||
         approaches.has(id)||surveyedAwnings[id]||registeredFront(r)||officePlate(id)||recoverRoof(r)!==r||
         surveyedEaves(s,r)!==r||crownProfiles(r)){skip('claimed');continue}
      const m={s,r,id,...pathBounds(path,.1,s.x,s.z)}
      const p=corners(path,s),lines=edges(p)
      if(p.length<4||p.length!==lines.length||terrace(m)||cuttingRoof(m)||tierRecord(m,p)||
         setbackRecord(m,p)||measuredRow(m)||landmark(m.x,m.z,id)||
         measuredSides(m)||roofHistory(m)||appearanceFor(id)){skip('marked');continue}
      const a=profile(m)
      if(a.special||a.hall||a.characterRow){skip('custom');continue}
      const local=p.map(([x,z])=>[x-s.x,z-s.z])
      const ring=local.flatMap(pt=>pt.map(x=>Math.round(10*x)))
      const {planes,c,s:v}=ridge(local,lines,form)
      if(surveyTone(r,s)!=null)skip('tone')
      page.push([id,ring,base,wall,peak,kind,n,form,pitchStamp(r),r[13]||[],+!!r[9],planes,c,v,
        Math.round((m.x-s.x)*20),Math.round((m.z-s.z)*20),...(refit?[r[12]]:[])])
      skip(kind)
    }
    if(page.length)pages.push([key,page])
  }
}
// Keep neighbouring sheets together to minimise survey IO.
const group=key=>{
  const [i,j]=key.split('_').map(Number)
  return Math.floor(i/4)*1000+Math.floor((j+22)/6)
}
for(const row of pages.sort(([a],[b])=>group(a)-group(b)||a.localeCompare(b,'en')))
  process.stdout.write(JSON.stringify(row)+'\n')
console.error(count)
