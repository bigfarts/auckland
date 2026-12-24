// Export single-step commercial plans in sheet decimetres. Include
// separately registered warehouses absent from the earlier outline run.
import {readFileSync,createReadStream,existsSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {gunzipSync} from 'node:zlib'
import {warehouseRanges} from '../../src/auckland/architecture-warehouse-data.js'
import {roofPages} from '../../src/auckland/roof-levels.js'
import {unpackSheet,bridgeClearances} from '../../src/auckland/archive.js'
import {pathBounds,hash} from '../../src/auckland/world.js'
import {profile} from '../../src/auckland/architecture-elevation.js'
import {roofColour} from '../../src/auckland/homes.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {surveyTone} from '../../src/auckland/architecture-colour.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {withSeed} from '../../src/mesh.js'
import {outlookLayer} from './outlook-layer.mjs'

const root=process.argv[2]
const omit=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]] of JSON.parse(readFileSync(root+'/'+name+'.json')))omit.add(id)
}
const read=(part,key)=>{
  const file=new URL('../../Auckland-data/'+part+'/'+key+'.js',import.meta.url)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
let n=0
for await(const line of createInterface({input:createReadStream(root+'/pages.jsonl')})){
  const [key,plans]=JSON.parse(line)
  if(key==='-7_-7')continue
  const ids=new Map(plans.filter(([id,s,k,b,w,h,t,n])=>id>0&&(k===4||k===6)&&!n&&t===2&&w<=180).map(q=>[q[0],q[1]]))
  for(const q of warehouseRanges[key]?.slice(2)||[])ids.set(q[3][0],structureStamp(q[3]))
  for(const q of roofPages[key]?.slice(2)||[])if(q[6]&&q[4])ids.set(q[0],structureStamp(q[6]))
  if(!ids.size)continue
  const s=unpackSheet(read('sheets',key),false,read('roofs',key))
  const solar=solarPage(s.x,s.z),rows=[]
  for(const r of s.b){
    const id=r[0]
    if(id<=0||!ids.has(id)||omit.has(id)||ids.get(id)!==structureStamp(r)||r[9]||
      ![4,6].includes(r[6])||r[8]||r[11]?.length||r[12]?.length||r[14]?.length||
      r[10]?.length!==1||r[10][0][0]>180||r[10][0][0]-r[3]<16||r[3]<26||r[4]!==r[3])continue
    const m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)},p=profile(m)
    if(p.special||p.hall||p.residential||p.use||p.form===9||bridgeClearances.has(id)||terrace(m)||
       solar?.has(id)||appearanceFor(id)||surveyTone(r,s)!=null||outlookLayer(m)!=='town')continue
    const row=r.slice(0,12)
    row[5]=withSeed(hash(m.x,m.z,id),()=>roofColour(r[5]))
    rows.push(row)
  }
  if(rows.length)process.stdout.write(JSON.stringify([key,rows])+'\n')
  n+=rows.length
}
console.error(n,'eligible plans')
