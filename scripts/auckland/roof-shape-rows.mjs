// Export only the original plain residential envelopes for the pitch fit.
// Exclude the previous run's output in this standalone generator process.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet,bridgeClearances} from '../../src/auckland/archive.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {corners,edges,eaveDrop,houseWall} from '../../src/auckland/roofs.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {outlinePages} from '../../src/auckland/architecture-reconcile-data.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {ends} from '../../src/auckland/architecture-hip-data.js'
const data=new URL('../../Auckland-data/',import.meta.url)
const raw=(part,key)=>{
  const path=new URL(part+'/'+key+'.js',data)
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const excluded=new Set(process.argv.slice(2).flatMap(file=>JSON.parse(readFileSync(file))))
const keys=readdirSync(new URL('sheets/',data)).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3))
const group=k=>{
  const [i,j]=k.split('_').map(Number)
  return Math.floor(i/4)*1000+Math.floor((j+22)/6)
}
keys.sort((a,b)=>group(a)-group(b)||a.localeCompare(b,'en'))
const stats={pages:0,measured:0}
for(const key of keys){
  delete ends[key]
  const s=unpackSheet(raw('sheets',key),false,raw('roofs',key))
  const page=[]
  const corrected=new Set(outlinePages[key]?.map(r=>r[0]))
  for(const r of s.b){
    const [id,path,base,wall,peak,,kind,levels,form]=r
    if(kind!==1&&kind!==2||levels<1||levels>3||wall<24||peak>156||peak-wall<7||
       form!==1&&form!==2||id<0||excluded.has(id)||path.length>72||
       !r[12]?.length||r[10]?.length||r[11]?.length||r[14]?.length||corrected.has(id))continue
    if(surveyFacets[id]||bridgeClearances.has(id)||!dwelling(r)||terrace({id})||recoverRoof(r)!==r)continue
    const p=corners(path,s)
    if(p.length<4||tierRecord({s,r},p))continue
    const lines=edges(p)
    if(lines.length!==p.length||Math.abs(houseWall(r,p,lines)-wall*.1)>.001)continue
    const ring=p.flatMap(q=>[Math.round((q[0]-s.x)*10),Math.round((q[1]-s.z)*10)])
    const tolerance=Math.round(eaveDrop(r)*1e4)
    page.push([id,ring,base,wall,peak,kind,levels,form,r[12],tolerance,structureStamp(r),r[13]||null])
    stats.measured++
  }
  if(page.length){stats.pages++;process.stdout.write(JSON.stringify([key,page])+'\n')}
}
console.error(JSON.stringify(stats))
