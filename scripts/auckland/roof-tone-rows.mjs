// Inventory the applicable street rows before a new interior colour measurement.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet,bridgeClearances} from '../../src/auckland/archive.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {surveyTone} from '../../src/auckland/architecture-colour.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {garageRow} from '../../src/auckland/architecture-garage-rows.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import {stationRoof} from '../../src/auckland/station-plans.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {interiorPages} from '../../src/auckland/architecture-interior-data.js'
import {pathBounds,hash} from '../../src/auckland/world.js'
import {roofColour} from '../../src/auckland/homes.js'
import {withSeed} from '../../src/mesh.js'
import {attachedCandidate} from '../../src/auckland/architecture-attached.js'
import {hallSites} from '../../src/auckland/architecture-hall-data.js'

const [directory]=process.argv.slice(2)
if(!directory)throw Error('Supply the output directory from outline-report.py')
for(const k of Object.keys(interiorPages))delete interiorPages[k]
const data=new URL('../../Auckland-data/',import.meta.url)
const raw=(part,key)=>{
  const path=new URL(part+'/'+key+'.js',data)
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const keys=readdirSync(new URL('sheets/',data)).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3))
const exclusions=new Set()
for(const file of ['bad','empty']){
  const rows=JSON.parse(readFileSync(directory+'/'+file+'.json'))
  for(const [,[id]] of rows)exclusions.add(id)
}

const counts={},add=k=>{counts[k]=(counts[k]??0)+1}
for(const key of keys.sort()){
  const s=unpackSheet(raw('sheets',key),false,raw('roofs',key)),rows=[]
  const ortho=existsSync(new URL('detail/'+key+'.js',data))?1:existsSync(new URL('ortho/'+key+'.js',data))?2:0
  const solar=solarPage(s.x,s.z)
  for(const r of s.b){
    const [id,path,,wall,peak,col,kind]=r
    const red=col>>16,green=col>>8&255,blue=col&255
    const fallback=!col?1:green>1.122*red&&green>1.224*blue?2:0
    add('all')
    add('all'+kind)
    if(fallback)add('fallback'+fallback)
    if(appearanceFor(id)){add('appearance');continue}
    if(surveyTone(r,s)!=null){add('tone');continue}
    if(id<=0||!ortho||exclusions.has(id)||bridgeClearances.has(id)||r[9]||publicShell(r)||hallSites[id]||stationRoof(id)||
       garageRow(r)||serviceRole(id)||surveyFacets[id]||terrace({id})||solar?.has(id)||attachedCandidate(r))continue
    if(![4,6,9].includes(kind)&&!dwelling(r))continue
    if(path.length<6||path.length>160||wall<16||wall>170||peak>190||r[10]?.length||r[11]?.length||r[13]?.length||r[14]?.length)continue
    const {x,z}=pathBounds(path,.1,s.x,s.z)
    if(landmark(x,z,id))continue
    const colour=withSeed(hash(x,z,id),()=>roofColour(col))
    add('ok'+kind)
    add('sample'+ortho)
    if(fallback)add('raw'+fallback)
    rows.push([...r.slice(0,9),fallback,colour])
  }
  if(rows.length)process.stdout.write(JSON.stringify([key,rows,ortho])+'\n')
}
console.error(JSON.stringify(counts))
