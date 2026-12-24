// node scripts/auckland/register-plazas.mjs BASELINE WORK
// Rebuild after visually reviewing the survey, see plaza-review.md.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {laneFallback,laneStamp,structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {within} from '../../src/auckland/world-math.js'
import {surfaceStamp} from '../../src/auckland/architecture-paving.js'
import {readRegistration} from '../../src/auckland/architecture-infill.js'
import review from './plaza-review.json' with {type:'json'}

const base=resolve(process.argv[2]),work=resolve(process.argv[3])
const source=p=>import(pathToFileURL(p).href)
const moduleOf=key=>source(join(base,'src/auckland/architecture-'+key+'.js'))
const {unpackSheet}=await source(join(base,'src/auckland/archive.js'))
const {hasEntry}=await moduleOf('entrances')
const {serviceRole}=await moduleOf('service-plan')
const {commercialUse}=await moduleOf('retail-use')
const {recoverRoof}=await moduleOf('recovery')
const {surveyFacets}=await moduleOf('roof-survey-data')
const {surveyedEaves}=await moduleOf('eaves')
const {registeredBuildings}=await moduleOf('registration')
const {appearanceFor}=await moduleOf('appearance')
const {default:driveways}=await moduleOf('driveway-data')
const {default:garages}=await moduleOf('garage-data')
function read(key,folder){
  const path=join(base,'Auckland-data',folder,key+'.js')
  try{return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))}
  catch(e){if(e.code!=='ENOENT')throw e}
}

const plans={},uses={},changes={},retail={},sites=new Map()
let last,s
for(const [key,id,stamp,sig,way,digest,area,modified,error,,,inside,low,high,roof,halo,mode,label,osm] of review){
  if(key!==last){
    s=unpackSheet(read(key,'sheets'),false,read(key,'roofs'))
    last=key
  }
  const r=s.b.find(q=>q[0]===id)
  assert(id>0&&!sites.has(id)&&r&&structureStamp(r)===stamp,'Changed building '+id)
  assert.deepEqual(r.slice(3,9),sig)
  assert(!s.d?.some(([x,z])=>within(r[1],x,z,.1)))
  assert(way?area===0&&s.r.some(q=>q[0]===way&&q[1]===11&&!(q[4]&14)&&laneStamp(q)===digest):
    [3,7].includes(area)&&s.a.some(q=>surfaceStamp(q,area)===digest),'Changed public space '+id)
  assert(modified>='2017-05-06'&&modified<'2024'&&error<=160)
  assert(inside>=9&&halo>=6&&roof<=high&&low+high<=inside)
  assert(!surveyFacets[id]&&recoverRoof(r)===r&&surveyedEaves(s,r)===r,'Surveyed roof '+id)
  assert(!serviceRole(id)&&!hasEntry({id,s,r})&&!garages.has(id)&&!driveways.has(id),'Surveyed access '+id)
  assert(!appearanceFor(id)&&!commercialUse(r),'Surveyed use '+id)
  sites.set(id,r)
  if(mode==='cafe'){
    assert(osm&&area===7&&r[6]===1&&!r[9]&&r[12]?.length&&r.length===13&&roof>=.85*inside)
    ;(uses[key]??=[]).push([id,stamp,sig,area,digest,label])
    ;(retail[key]??=[]).push(id)
    continue
  }
  assert(!osm&&r.length===9&&r[7]===1)
  if(mode==='open')assert(laneFallback(r,r[6])&&low>=.6*inside&&high<=.12*inside&&roof<=.1*inside)
  else{
    // Dated views across the Civic Car Park podium show open paving,
    // event plant, umbrellas and trees. No general foliage-height veto.
    assert(s.a.some(q=>q[1]==='Civic Car Park'&&surfaceStamp(q,7)===digest))
    if(mode==='event')assert(laneFallback(r,r[6])&&roof<=1)
    else assert(mode==='tree'&&r[8]===2&&roof<.7*inside&&low>=.25*inside)
  }
  const row=[id,stamp,r[6],way,digest,area]
  if(!laneFallback(r,r[6]))row.push(sig)
  ;(plans[key]??=[]).push(row)
  ;(changes[key]??=[]).push([id,r[1],null])
}

mkdirSync(work,{recursive:true})
writeFileSync(join(work,'package.json'),'{"type":"module"}')
writeFileSync(join(work,'edits.json'),JSON.stringify(changes))
writeFileSync(join(work,'uses.json'),JSON.stringify(retail))
execFileSync(process.execPath,['scripts/auckland/architecture-registration.mjs','--baseline='+base,'--output='+work,
  '--changes='+join(work,'edits.json'),'--use='+join(work,'uses.json'),'--report='+join(work,'summary.json')])
const report=JSON.parse(readFileSync(join(work,'summary.json')))
assert.deepEqual(report.walkOnly,[['1_-1',3972576]])
assert.equal(report.adjusted,Object.values(plans).flat().length)
assert.equal(report.registered,review.length-report.walkOnly.length)
for(const field of ['towers','overrides','reserved','skipped'])assert(!report[field].length)
const {registeredPages}=await source(join(work,'architecture-registration-data.js'))
const ranges={}
for(const [key,page] of Object.entries(registeredPages)){
  const [i,j]=key.split('_').map(Number),raw=read(key,'outlook')
  const start=16+14*raw.readUInt32LE(8),n=raw.readUInt32LE(start),size=raw.readUInt32LE(start+4)
  const prior=registeredBuildings(i,j,raw.subarray(start+8),n,size)
  const spans=readRegistration(page)
  assert.equal(spans.length,2+plans[key].length+(uses[key]?.length||0)-report.walkOnly.filter(q=>q[0]===key).length)
  for(const [first,count,,r] of spans.slice(2)){
    assert(!prior?.some(q=>q.first<first+count&&q.end>first),'Prior registration '+key)
    if(!r)continue
    const site=sites.get(r[0]),use=uses[key].find(q=>q[0]===r[0])
    assert(use&&structureStamp(r)===use[1])
    // The historical packed residence used a different swatch and
    // palette slot. Rebuild this one roof from the retained survey.
    r[5]=site[5]
    r[6]=4
    r[9]=use[5]
    assert.deepEqual(r.slice(10),site.slice(10))
  }
  ranges[key]=spans
}
const table=(name,rows)=>'export const '+name+'={\n'+Object.entries(rows).map(([k,v])=>'  '+JSON.stringify(k)+':'+JSON.stringify(v)+',\n').join('')+'}\n'
const text='// Generated by scripts/auckland/register-plazas.mjs.\n'+
  '// © OpenStreetMap contributors, LINZ and Auckland Council. See public/credits.txt.\n'+
  table('plazaPlans',plans)+table('plazaUses',uses)+table('plazaRanges',ranges)
writeFileSync('src/auckland/architecture-plaza-data.js',text)
console.log({reviewed:sites.size,retired:report.adjusted,registered:report.registered,pages:report.pages})
