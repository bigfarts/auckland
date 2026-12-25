// Inventory the applicable street rows before a new interior colour measurement.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {unpackSheet,bridgeClearances} from '../../src/auckland/archive.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {openingHeight,corners,edges} from '../../src/auckland/roofs.js'
import {commercialUse} from '../../src/auckland/architecture-retail-use.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import {regionalPages} from '../../src/auckland/architecture-regional-colour-data.js'
import {shedPages} from '../../src/auckland/architecture-shed-colour-data.js'
import {shedPlan,surveyTone} from '../../src/auckland/architecture-colour.js'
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
const regional=process.argv.includes('--regional')
const sheds=regional||process.argv.includes('--sheds')
const review=regional&&!process.argv.includes('--scan')&&
  JSON.parse(readFileSync(new URL('./roof-regional-plans.json',import.meta.url)))
const controls=new Map()
if(sheds)for(const [file,scale] of [['roof-shed-plans',1],['roof-overview-plans',2]]){
  const data=JSON.parse(readFileSync(new URL('./'+file+'.json',import.meta.url)))
  for(const [key,ids] of Object.entries(data)){
    const sheet=controls.get(key)||new Map()
    for(const id of ids){
      if(sheet.has(id))throw Error('Duplicate strip control '+id)
      sheet.set(id,scale)
    }
    controls.set(key,sheet)
  }
}
for(const k of Object.keys(regionalPages))delete regionalPages[k]
if(!regional)for(const k of Object.keys(shedPages))delete shedPages[k]
if(!sheds)for(const k of Object.keys(interiorPages))delete interiorPages[k]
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
  const sampled=controls.get(key)
  if((sheds&&!regional&&!sampled)||(review&&!review[key]))continue
  if(regional&&!existsSync(new URL('detail/'+key+'.js',data)))continue
  const s=unpackSheet(raw('sheets',key),false,raw('roofs',key)),rows=[]
  const ortho=existsSync(new URL('detail/'+key+'.js',data))?1:existsSync(new URL('ortho/'+key+'.js',data))?2:0
  const solar=solarPage(s.x,s.z)
  for(const r of s.b){
    const [id,path,,wall,peak,col,kind]=r
    if(sheds&&(kind!==9||(regional?sampled?.has(id):!sampled.has(id))||r[7]!==1||path.length!==8||
       ortho!==1||wall>43||peak>52||commercialUse(r)||nativeRoofs[id]))continue
    if(review&&!review[key].includes(id))continue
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
    if(regional&&fallback)continue
    const row=[...r.slice(0,9),fallback,colour]
    if(!sheds){rows.push(row);continue}
    // Keep the exact current roof elevation at co-registered 1 m
    // surface-model pixel centres. Empty and boundary plans stay out.
    const m={...pathBounds(path,.1,s.x,s.z),id,s,r}
    if(m.a<s.x+3||m.b<s.z+3||m.c>s.x+1197||m.d>s.z+1197)continue
    if(regional&&(m.c-m.a>29||m.d-m.b>29))continue
    const height=openingHeight(m,edges(corners(path,s)))
    if(!height)continue
    const cells=[],left=Math.ceil(m.a-.5),top=Math.ceil(m.b-.5)
    for(let j=top;j<m.d;j++)for(let i=left;i<m.c;i++){
      const h=height(i+.5,j+.5)
      cells.push(regional?Math.round(h*100):[i-s.x,j-s.z,Math.round((r[2]*.1+h)*100)])
    }
    row.push(shedPlan(r))
    if(regional)rows.push([row,left-s.x,top-s.z,Math.ceil(m.c)-left,cells])
    else rows.push([row,cells,sampled.get(id)])
  }
  if(!rows.length)continue
  if(regional)process.stdout.write(gzipSync(JSON.stringify([key,rows])+'\n'))
  else process.stdout.write(JSON.stringify([key,rows,ortho])+'\n')
}
console.error(JSON.stringify(counts))
