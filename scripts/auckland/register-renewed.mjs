// Pair contemporary mapped geometry with checked historical AKV2 ranges.
// See renewed-sites.md and street-replacements.md. Write only to --work. Never edit a shipped survey.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {canopyCRC as positionCRC} from '../../src/auckland/canopy-changes.js'
import {passageStamp} from '../../src/auckland/architecture-passage-stamp.js'
import {inventory,originalStamp} from '../../src/auckland/architecture-renewed.js'

const args=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')))
const baseline=resolve(args.baseline),work=resolve(args.work)
const source=file=>import(pathToFileURL(join(baseline,'src',file+'.js')).href)
const read=name=>JSON.parse(readFileSync(name,'utf8'))
const {unpackSheet}=await source('auckland/archive')
const passages=args.passages==='1'
const {hasEntry}=await source('auckland/architecture-entrances')
const {recoverRoof}=passages&&await source('auckland/architecture-recovery')
const {serviceRole}=passages&&await source('auckland/architecture-service-plan')
const {surveyFacets}=passages&&await source('auckland/architecture-roof-survey-data')
const {default:driveways}=passages&&await source('auckland/architecture-driveway-data')
const {default:garages}=passages&&await source('auckland/architecture-garage-data')
const {solarPage}=await source('auckland/architecture-solar')
const {surveyedEaves}=await source('auckland/architecture-eaves')
const {infillPage,alignmentPage,readRegistration}=await source('auckland/architecture-infill')
const {appearanceFor}=await source('auckland/architecture-appearance')
const {retiredPlans}=await source('auckland/architecture-overlap-data')
const {registeredPages}=await source('auckland/architecture-registration-data')
const {surveyTone}=await source('auckland/architecture-colour')
const {tierRows}=await source('auckland/architecture-tier-plan')
const {registeredBuildings}=await source('auckland/architecture-registration')
const {pathBounds,hash}=await source('auckland/world')
const {housePeriod,dwelling}=await source('auckland/architecture-front')
const {finishes}=await source('auckland/architecture-residence')
const {roofColour}=await source('auckland/homes')
const {withSeed}=await source('mesh')

const load=(dir,key)=>{
  const f=join(baseline,'Auckland-data',dir,key+'.js')
  if(existsSync(f))return gunzipSync(Buffer.from(readFileSync(f,'utf8').split('"')[3],'base64'))
}
const oldID=q=>q.old.map(r=>r[0])
const evidence=q=>[q.key,oldID(q),q.new.map(r=>r[0]),q.delta.map(v=>Math.max(0,v)),q.scores,q.edge,q.heights,q.probes]
const proposals=read(join(work,'proposals.json'))
if(!passages&&args.replacements!=='1')proposals.push(...read(join(work,'open-proposals.json')))
const sample=passages||args.discover==='1'?null:read(args.selection||'scripts/auckland/renewed-references.json')
const reviewed=passages?read('scripts/auckland/street-replacements.json'):null
const accepted=sample&&new Set(sample.map(q=>q[2][0]))
const skipped={},ranges=join(work,'pack'),use={},valid=[]
mkdirSync(ranges,{recursive:true})
let sheet
for(const q of proposals){
  if(accepted&&!accepted.has(q.new[0][0]))continue
  const key=q.key
  const [i,j]=key.split('_').map(Number)
  if(!sheet||sheet.i!==i||sheet.j!==j)sheet=unpackSheet(load('sheets',key),false,load('roofs',key))
  const s=sheet,protect=[]
  if(passages){
    const stamp=passageStamp(s,q.old,q.rows,q.guard)
    assert.equal(typeof stamp,'number','Missing reviewed route '+key)
    const proof=createHash('sha256').update(JSON.stringify([key,q.old,q.rows,q.delta,q.guard,stamp])).digest('hex')
    assert.equal(proof,reviewed[valid.length]?.[13],'Changed site or context '+key)
    q.guard.push(stamp)
  }
  for(const o of q.old){
    const id=o[0]
    const r=s.b.find(r=>r[0]===id)
    if(!r||JSON.stringify(r)!==JSON.stringify(o.slice(0,9)))protect.push('stale')
    else if(passages&&(recoverRoof(r)!==r||serviceRole(id)||surveyFacets[id]||
        driveways.has(id)||garages.has(id)))protect.push('survey')
    else if(hasEntry({id,r,s}))protect.push('entry')
    else if(solarPage(s.x,s.z)?.has(id))protect.push('solar')
    else if(surveyedEaves(s,r)!==r)protect.push('eaves')
    else if(infillPage(i,j)?.byId.has(id)||alignmentPage(i,j)?.byId.has(id))protect.push('infill')
    else if(tierRows(i,j)?.has(id))protect.push('tier')
    else if(retiredPlans[key]?.some(q=>q[0]===id||q[3]===id))protect.push('retired')
    else if(readRegistration(registeredPages[key])?.slice(2).some(q=>q[3]?.[0]===id))protect.push('registered')
    else if(appearanceFor(id))protect.push('appearance')
    else if(surveyTone(r,s)!=null)protect.push('colour')
  }
  for(const r of q.rows)if(s.b.some(p=>p[0]===r[0]))protect.push('duplicate')
  if(protect.length){
    for(const f of protect)skipped[f]=(skipped[f]||0)+1
    continue
  }
  valid.push(q)
  if(q.old.length)(use[key]??=[]).push(...oldID(q))
}
if(passages)assert.equal(valid.length,reviewed.length,'A surveyed passage changed')
if(sample)assert.deepEqual(valid.map(evidence),sample,'Reviewed survey or registration changed')
const previous=Object.values(use).flat(),incoming=valid.flatMap(q=>q.rows.map(r=>r[0]))
assert.equal(new Set([...previous,...incoming]).size,previous.length+incoming.length)
console.log({proposals:proposals.length,valid:valid.length,skipped,keys:new Set(valid.map(q=>q.key)).size,
  old:previous.length,homes:incoming.length})
writeFileSync(join(work,'valid.json'),JSON.stringify(valid))
writeFileSync(join(ranges,'use.json'),JSON.stringify(use))
writeFileSync(join(ranges,'edits.json'),'{}')
writeFileSync(join(ranges,'package.json'),'{"type":"module"}')
const result=spawnSync(process.execPath,['scripts/auckland/architecture-registration.mjs',
  '--baseline='+baseline,'--changes='+join(ranges,'edits.json'),'--use='+join(ranges,'use.json'),
  '--output='+ranges,'--report='+join(ranges,'report.json')],{stdio:'inherit'})
if(result.status!==0)throw Error('AKV2 registration failed')
const report=read(join(ranges,'report.json'))
for(const k of ['towers','overrides','reserved','walkOnly','skipped'])assert.deepEqual(report[k],[])
assert.equal(report.registered,previous.length)
const {registeredPages:spans}=await import(pathToFileURL(join(ranges,'architecture-registration-data.js')).href)

function appearance(s,r,recent){
  const id=r[0],m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
  const paint=[]
  withSeed(hash(m.x,m.z,id),()=>{
    paint.push(roofColour(r[5]))
    if(!dwelling(r))return
    const period=recent?(r[6]===2?'terrace':'modern'):housePeriod(null,m)
    const p=finishes(m,period,paint[0],true)
    paint.push(p.body,p.salt,p.period==='villa'?11:p.brick?15:p.bungalow?13:12)
  })
  // Keep palette position 9 for existing proposals. A measured street
  // roof, where supplied, travels in the next field.
  if(passages&&r[9])return [...r.slice(0,9),paint,r[9]]
  return [...r,paint]
}

const pages=[]
for(const key of [...new Set(valid.map(q=>q.key))].sort()){
  const [i,j]=key.split('_').map(Number)
  const s=unpackSheet(load('sheets',key),false,load('roofs',key))
  const archive=load('outlook',key)
  assert.equal(archive.readUInt32BE(0),0x414b5632)
  const off=16+14*archive.readUInt32LE(8)
  const packed=readRegistration(spans[key])||[archive.readUInt32LE(off),archive.readUInt32LE(off+4)]
  const positions=new Map(packed.slice(2).map(q=>[q[3][0],q.slice(0,3)]))
  const page=packed.slice(0,2),[n,size]=page
  const p=archive.subarray(off+8)
  const active=registeredBuildings(i,j,p,n,size,null)||[]
  const extra=[]
  for(const q of valid.filter(q=>q.key===key)){
    if(!q.old.length){
      assert.equal(q.rows.length,1)
      extra.push(appearance(s,q.rows[0],false))
      continue
    }
    const previous=q.old.map(r=>{
      const [first,count,digest]=positions.get(r[0])
      assert(!active.some(a=>a.first<first+count&&a.end>first),'Existing correction at '+r[0])
      return [r[0],r[9],first,count,digest,originalStamp(r.slice(0,9))]
    })
    // Large plan displacement versus a mapped building from the earlier
    // LINZ release. A re-trace or a modest extension alone cannot date it.
    const [common,gain,loss]=q.delta
    const recent=gain>common*.5&&loss>common*.33&&q.old.some(r=>r[0]>0)&&
      (q.rows.length>1||q.rows.every(r=>r[7]>1))
    const group=[previous,q.rows.map(r=>appearance(s,r,recent))]
    if(passages)group.push(+recent,q.guard)
    else if(recent)group.push(1)
    page.push(group)
  }
  if(extra.length)page.push([[],extra,0,inventory(s.b),positionCRC(p.subarray(0,6*n))])
  const json=JSON.stringify(page)
  const compressed=JSON.stringify(gzipSync(json,{level:9}).toString('base64'))
  pages.push('  '+JSON.stringify(key)+':'+(compressed.length+8<json.length?compressed:json))
}
const name=passages?'passage':'renewed'
writeFileSync(join(work,'architecture-'+name+'-data.js'),
  '// Generated by scripts/auckland/register-renewed.mjs. Contains © OpenStreetMap contributors, ODbL 1.0.\n'+
  'export const '+name+'Pages={\n'+pages.join(',\n')+'\n}\n')
if(!passages)writeFileSync(join(work,'renewed-references.json'),'[\n'+valid.map(q=>'  '+JSON.stringify(evidence(q))).join(',\n')+'\n]\n')
