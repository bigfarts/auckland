// Export the same active footprints and road geometry as the walking worker.
// No viewer data is changed. Invoke from root with --baseline=... --work=...
import {readFileSync,writeFileSync,existsSync,mkdirSync,readdirSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'

const args=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')))
const root=resolve(args.baseline),work=resolve(args.work)
const load=async file=>import(pathToFileURL(join(root,'src/auckland/',file+'.js')).href)
const {unpackSheet}=await load('archive')
const {structureStamp}=await load('architecture-plan-stamp')
const {hasEntry}=await load('architecture-entrances')
const {recoverRoof}=await load('architecture-recovery')
const {serviceRole}=await load('architecture-service-plan')
const {surveyFacets}=await load('architecture-roof-survey-data')
const {default:driveways}=await load('architecture-driveway-data')
const {default:garages}=await load('architecture-garage-data')
const raw=(dir,key)=>{
  const p=join(root,'Auckland-data',dir,key+'.js')
  if(existsSync(p))return gunzipSync(Buffer.from(readFileSync(p,'utf8').split('"')[3],'base64'))
}
const tiles=join(work,'sources')
mkdirSync(tiles,{recursive:true})
const files=readdirSync(join(root,'Auckland-data/sheets')).filter(f=>f.endsWith('.js')).sort()
let total=0,hits=0
for(const file of files){
  const key=file.slice(0,-3)
  const target=join(tiles,key+'.json.gz')
  if(existsSync(target))continue
  const packet=raw('sheets',key)
  const source=JSON.parse(packet.subarray(-packet.readUInt32LE(16)))
  if(!source.b?.length)continue
  const s=unpackSheet(packet,false,raw('roofs',key))
  const archived=new Map(source.b.map(r=>[r[0],r]))
  const buildings=s.b.map(r=>{
    const id=r[0]
    const candidate=r.length===9&&[1,2,3,9].includes(r[6])&&r[7]<=3&&r[3]<=112&&
      JSON.stringify(archived.get(id))===JSON.stringify(r)&&recoverRoof(r)===r&&
      !surveyFacets[id]&&!hasEntry({id,r,s})&&!serviceRole(id)&&!driveways.has(id)&&!garages.has(id)
    if(candidate)hits++
    total++
    return candidate?[...r,structureStamp(r)]:[id,r[1]]
  })
  const roads=s.r.filter(r=>(r[1]<=17||r[1]===21)&&!(r[4]&6)).map(r=>[r[1],r[2],r[4],r[7]])
  writeFileSync(target,gzipSync(JSON.stringify({buildings,roads,addresses:s.d?.map(q=>q.slice(0,2))||[]}),{level:2}))
}
console.log({sheets:files.length,total,hits})
