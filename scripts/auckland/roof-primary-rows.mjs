// Emit eligible detached dwelling outlines from the original near scene.
// A sheet is 1200 x 1200 metres, aligned with the LINZ 1 m DSM tiles.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet,bridgeClearances} from '../../src/auckland/archive.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {corners,edges,eaveDrop,houseWall,ridge} from '../../src/auckland/roofs.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {outlinePages} from '../../src/auckland/architecture-reconcile-data.js'
import {hipEnds,pitchStamp} from '../../src/auckland/architecture-hips.js'
import {primaryPages} from '../../src/auckland/architecture-primary-data.js'
import {splitPages} from '../../src/auckland/architecture-split-data.js'
import {compoundPages} from '../../src/auckland/architecture-compound-data.js'
import {flarePages} from '../../src/auckland/architecture-flare-data.js'
import {profilePages} from '../../src/auckland/architecture-profile-data.js'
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
const supplemental=process.argv.includes('--refine')
const stats={pages:0,eligible:0}
for(const key of Object.keys(splitPages))delete splitPages[key]
for(const key of keys){
  delete compoundPages[key]
  delete flarePages[key]
  delete profilePages[key]
  const preserve=new Set(supplemental?primaryPages[key]?.map(row=>row[0]):[])
  delete primaryPages[key]
  const correctedHips=hipEnds(...key.split('_').map(Number))
  const s=unpackSheet(raw('sheets',key),false,raw('roofs',key))
  const page=[]
  const corrected=new Set(outlinePages[key]?.map(r=>r[0]))
  for(const r of s.b){
    const [id,path,base,wall,peak,,kind,levels,form]=r
    if(preserve.has(id))continue
    if(kind!==1&&kind!==2||levels<1||levels>3||wall<(supplemental?17:24)||peak>156||peak-wall<7||
       form!==1&&form!==2||id<=0||correctedHips?.has(id)||path.length>72||
       r[13]?.length||r[10]?.length||r[11]?.length||r[14]?.length||corrected.has(id))continue
    if(surveyFacets[id]||bridgeClearances.has(id)||!dwelling(r)||terrace({id})||recoverRoof(r)!==r)continue
    const p=corners(path,s)
    if(p.length<4||tierRecord({s,r},p))continue
    const lines=edges(p)
    if(lines.length!==p.length)continue
    const ring=p.flatMap(q=>[Math.round((q[0]-s.x)*10),Math.round((q[1]-s.z)*10)])
    const tolerance=Math.round(eaveDrop(r)*1e4)
    const wallAt=houseWall(r,p,lines)
    const local=p.map(([x,z])=>[x-s.x,z-s.z])
    const planes=r[12]?.length?null:ridge(local,lines,form).planes
    page.push([id,ring,base,wall,peak,kind,levels,form,r[12],tolerance,pitchStamp(r),planes,wallAt])
    stats.eligible++
  }
  if(page.length){stats.pages++;process.stdout.write(JSON.stringify([key,page])+'\n')}
}
console.error(JSON.stringify(stats))
