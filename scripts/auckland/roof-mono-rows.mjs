// Buildings without a prior measured roof, plan or surface.
// A sheet is 1200 x 1200 metres, aligned with the LINZ 1 m DSM tiles.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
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
import {workshopPages} from '../../src/auckland/architecture-workshop-data.js'
import {monoPages} from '../../src/auckland/architecture-mono-data.js'

const workshops=process.argv.includes('--workshops')
const reserved=new Set()
if(workshops){
  const directory=process.argv[process.argv.indexOf('--workshops')+1]
  if(!directory)throw Error('Supply the outline-report.py output directory after --workshops')
  for(const name of ['empty','bad']){
    const rows=JSON.parse(readFileSync(directory+'/'+name+'.json','utf8'))
    for(const [,[id]] of rows)reserved.add(id)
  }
}
const previous=workshops?workshopPages:monoPages
for(const k of Object.keys(previous))delete previous[k]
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
  // Do not displace recent material or roof plan corrections.
  const s=unpackSheet(raw('sheets',key),false,raw('roofs',key))
  const page=[],solar=solarPage(s.x,s.z)
  const flat=workshops&&flatSheds(s.i,s.j)
  const corrected=new Set(outlinePages[key]?.map(r=>r[0]))
  for(const r of s.b){
    const [id,path,base,wall,peak,,kind,levels,form]=r
    if(workshops){
      if(flat?.has(id)||![4,6,9].includes(kind)||!r[5]||r[9]||reserved.has(id)||approaches.has(id)||
         serviceRole(id)||publicShell(r)||garageRow(r)||ridgeProfiles.has(id)||stationRoof(id))continue
    }else if(kind!==1&&kind!==2||!dwelling(r))continue
    if(levels<1||levels>3||wall<20||wall>115||peak>156||
       form<0||form>4||id<=0||path.length>72||corrected.has(id))continue
    if(r[10]?.length||r[11]?.length||r[12]?.length||r[13]?.length||r[14]?.length)continue
    if(surveyFacets[id]||bridgeClearances.has(id)||terrace({id})||recoverRoof(r)!==r)continue
    const p=corners(path,s),m={s,r,id}
    if(p.length<4||tierRecord(m,p)||setbackRecord(m,p)||surveyedEaves(s,r)!==r||
       solar?.has(id)||crownProfiles(r)||measuredSides(m)||surveyTone(r,s)!=null||roofHistory(m)||
       appearanceFor(id))continue
    const lines=edges(p)
    if(lines.length!==p.length)continue
    if(workshops){
      const {x,z}=pathBounds(path,.1,s.x,s.z)
      if(landmark(x,z,id)||Math.abs(housePeak(r,p,lines)-peak*.1)>.001)continue
    }
    const ring=p.flatMap(q=>[Math.round((q[0]-s.x)*10),Math.round((q[1]-s.z)*10)])
    const wallAt=workshops?wall*.1:houseWall(r,p,lines)
    const local=p.map(([x,z])=>[x-s.x,z-s.z])
    const planes=ridge(local,lines,peak*.1<=wallAt+.18?0:form).planes
    // Reserve the prior pitch and eave drop fields for roof-primary-control.py.
    page.push([id,ring,base,wall,peak,kind,levels,form,null,0,pitchStamp(r),planes,wallAt])
    stats.eligible++
  }
  if(page.length){stats.pages++;process.stdout.write(JSON.stringify([key,page])+'\n')}
}
console.error(JSON.stringify(stats))
