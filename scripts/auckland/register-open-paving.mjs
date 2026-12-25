// node scripts/auckland/register-open-paving.mjs BASELINE WORK [--ground | --estate | --streets | --fields | --infields | --commons | --venues | --routes]
// BASELINE is the checkout immediately before the reviewed omissions.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {laneFallback,laneStamp,structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {within} from '../../src/auckland/world-math.js'
import {vicinityStamp} from '../../src/auckland/architecture-passage-stamp.js'
import {surfaceStamp} from '../../src/auckland/architecture-paving.js'
import {readRegistration} from '../../src/auckland/architecture-infill.js'
import paving from './open-paving.json' with {type:'json'}
import ground from './open-ground.json' with {type:'json'}
import estate from './estate-grounds.json' with {type:'json'}
import openings from './street-openings.json' with {type:'json'}
import fields from './open-fields.json' with {type:'json'}
import grass from './open-infields.json' with {type:'json'}
import places from './open-venues.json' with {type:'json'}
import openSpaces from './open-commons.json' with {type:'json'}
import pathsReview from './open-paths.json' with {type:'json'}

const routes=process.argv[4]==='--routes'
const venues=process.argv[4]==='--venues'
const commons=process.argv[4]==='--commons'
const infields=process.argv[4]==='--infields'
const parks=venues||commons||infields||process.argv[4]==='--fields'
const streets=process.argv[4]==='--streets'
const estates=process.argv[4]==='--estate'
const extended=process.argv[4]==='--ground'||estates||streets||parks||routes
assert(!process.argv[4]||extended,'Unknown review')
const records=routes?pathsReview:venues?places:commons?openSpaces:infields?grass:parks?fields:streets?openings:estates?estate:extended?ground:paving

const base=resolve(process.argv[2]),work=resolve(process.argv[3])
const source=async p=>import(pathToFileURL(p).href)
const {unpackSheet}=await source(join(base,'src/auckland/archive.js'))
// The original paving baseline predates some of these additional surveys.
const moduleOf=key=>extended?source(join(base,'src/auckland/architecture-'+key+'.js')):{}
const {hasEntry}=await moduleOf('entrances')
const {serviceRole}=await moduleOf('service-plan')
const {recoverRoof}=await moduleOf('recovery')
const {surveyFacets}=await moduleOf('roof-survey-data')
const {surveyedEaves}=await moduleOf('eaves')
const {registeredBuildings}=await moduleOf('registration')
const {default:driveways}=await moduleOf('driveway-data')
const {default:garages}=await moduleOf('garage-data')
const read=(key,folder)=>{
  const f=join(base,'Auckland-data',folder,key+'.js')
  try{return gunzipSync(Buffer.from(readFileSync(f,'utf8').split('"')[3],'base64'))}
  catch(e){if(e.code!=='ENOENT')throw e}
}
const pages={},changes={},groups={},seen=new Set()
let last,s,originals
for(const row of records){
  const [key,id,stamp,kind,way,digest,modified,error,,,inside,fit,test,halo,maximum,,area=7,edge,low,roof,building,clear,paths]=row
  if(key!==last){
    const raw=read(key,'sheets')
    if(estates||streets||parks||routes)originals=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
    s=unpackSheet(raw,false,read(key,'roofs'))
    if(infields){
      const rows=records.filter(q=>q[0]===key)
      assert(rows.length>=2&&rows.every(q=>q[5]===digest))
      groups[key]=vicinityStamp(s,rows.map(q=>s.b.find(r=>r[0]===q[1])),1.25)
    }
    last=key
  }
  const r=s.b.find(q=>q[0]===id)
  const kerb=commons&&way&&row[26]==='tertiary'
  const limit=venues?5000:kerb?1800:0
  const nonDomestic=venues&&kind===3
  const hip=streets&&row[16]===2
  assert(id>0&&!seen.has(id)&&r&&structureStamp(r)===stamp,'Changed building '+id)
  if(nonDomestic)assert.deepEqual(r.slice(3),[32,50,0,3,1,1])
  else if(hip)assert.deepEqual(r.slice(3),[32,50,0,1,1,2])
  else assert(laneFallback(r,kind),'Changed survey '+id)
  if(!infields&&!commons)assert(!s.d?.some(([x,z])=>within(r[1],x,z,.1)))
  assert(modified>='2017-05-06'&&modified<'2025'&&error<=75)
  if(!streets)assert(fit>=5&&test>=2&&fit+test<=inside&&halo>=14)
  if(streets||estates||parks||routes)assert.deepEqual(r,originals.find(q=>q[0]===id),'Earlier revision '+id)
  if(routes){
    const [code,version,date,use,depth,low,hold,across,peak]=row.slice(18)
    assert(kind===9&&area===0&&way>0&&version>0&&date>='2018'&&row[15])
    assert(code===21?['parking_aisle','driveway'].includes(use):
      code===9&&use==='service'||code===12&&use==='footway')
    assert(inside>=15&&maximum<=2230&&low>=inside-1&&low<=inside)
    assert(hold<=edge&&edge<=175&&depth>=1800&&across>=9&&peak<=100)
    assert(s.r.some(q=>q[0]===way&&q[1]===code&&!(q[4]&14)&&laneStamp(q)===digest),'Changed crossing '+id)
  }else if(streets){
    const [ground,tall,count,flat,,form,peak,other,road,depth,coverage]=row.slice(11)
    assert(inside>=10&&ground>=inside*.5&&tall<=inside*.21&&other<=Math.max(1,inside*.05))
    assert(ground>=inside*.68||road===21&&count>=8&&peak<=100&&!other)
    assert(count>=2&&flat>=count*.8&&peak<=2150&&r[8]===form)
    assert(depth>=1750||kind===9&&(coverage>=750||depth>=1400&&ground===inside))
    assert(s.r.some(q=>q[0]===way&&q[1]===road&&!(q[4]&14)&&laneStamp(q)===digest),'Changed street '+id)
  }else if(estates){
    // For an estate the context fields identify a retained dwelling.
    const owner=s.b.find(q=>q[0]===way)
    assert(way!==id&&owner&&owner[6]===area&&structureStamp(owner)===digest,'Changed dwelling '+id)
    assert(building>0&&(way>0||way===-building)&&[1,2,3].includes(area))
    assert(inside>=15&&clear>=inside*.8&&low>=clear*.78&&halo>=roof*.89)
    assert(maximum<=2150&&(edge<=2150||edge<=4000&&paths.length))
    for(const [link,signature] of paths)
      assert(s.r.some(q=>q[0]===link&&laneStamp(q)===signature),'Changed estate crossing '+id)
  }else{
    assert(way?s.r.some(q=>q[0]===way&&!(q[4]&14)&&laneStamp(q)===digest):s.a.some(q=>surfaceStamp(q,area)===digest),'Changed path '+key+' '+id)
    assert(maximum<=(limit||350))
    if(extended){
      assert(way?area===0:[3,4,7].includes(area))
      assert(inside>=15&&edge>=0&&edge<=(limit||710))
    }
  }
  if(parks){
    const [witness,stamp,samples,distance,hold]=row.slice(18)
    assert(witness!==id&&s.b.some(q=>q[0]===witness&&structureStamp(q)===stamp),'Changed witness '+id)
    assert(samples>=17&&halo>=samples*.9&&edge<=(limit||490)&&hold<=maximum)
    assert(distance<=(venues?75000:commons?13000:infields?12000:6000))
    if(venues){
      const [mapId,version,date,use,measure,low,core,check,high]=row.slice(23)
      const parked=use==='parking'
      assert(mapId>0&&version>0&&date&&row[15]&&maximum<=4500&&maximum<=edge)
      assert(mapId===way?use==='footway'&&measure>200:
        ['park','pitch','parking'].includes(use)&&measure>=7500&&measure<=10000)
      assert(low>=(parked?.65:.88)*inside&&core>=(parked?.63:.88)*(fit+test))
      assert(check>=(parked?.58:.80)*test&&high<=Math.min(2,Math.ceil(inside/250)))
    }
    if(commons){
      const [wayId,version,date,use,measure]=row.slice(23)
      assert((kerb?hold<=100&&measure>=400:edge<=100)&&wayId>0&&version>0&&date&&row[15])
      assert(way?wayId===way&&['service','cycleway','tertiary'].includes(use)&&measure>200:measure>=9600&&measure<=10000)
    }
    if(infields){
      const [green,all,spread,variation]=row.slice(23)
      assert(!way&&[3,4].includes(area)&&edge<=75&&all>=18&&green>=all*.9&&spread<=75&&variation<=14)
    }
  }
  const entry=[id,stamp,kind,way,digest]
  if(extended){
    assert(!surveyFacets[id]&&recoverRoof(r)===r&&surveyedEaves(s,r)===r,'Surveyed roof '+id)
    assert(!serviceRole(id)&&!hasEntry({id,s,r})&&!garages.has(id)&&!driveways.has(id),'Surveyed use '+id)
    if(hip)entry.push(0,r.slice(3))
    if(!streets)entry.push(area)
    if(infields)entry.push(row[18],row[19])
    else if(parks)entry.push(nonDomestic?r.slice(3):null,row[18],row[19])
    if(routes)entry.push(null,null,null)
    if(commons||venues||routes)entry.push(vicinityStamp(s,[r],3))
    if(estates&&paths.length)entry.push(paths)
  }
  seen.add(id)
  ;(pages[key]??=[]).push(entry)
  ;(changes[key]??=[]).push([id,r[1],null])
}

mkdirSync(work,{recursive:true})
writeFileSync(join(work,'package.json'),'{"type":"module"}')
writeFileSync(join(work,'edits.json'),JSON.stringify(changes))
execFileSync(process.execPath,['scripts/auckland/architecture-registration.mjs','--baseline='+base,'--output='+work,
  '--changes='+join(work,'edits.json'),'--report='+join(work,'summary.json')])
const report=JSON.parse(readFileSync(join(work,'summary.json')))
// Some small outbuildings have no historical mesh. Only the archive
// matcher can identify these after testing every historical roof variant.
const local=new Map()
for(const [key,id] of report.walkOnly){
  assert(streets&&pages[key]?.some(q=>q[0]===id&&q[2]===9))
  local.set(key,(local.get(key)||0)+1)
}
assert.equal(report.registered+report.walkOnly.length,records.length)
assert.equal(report.adjusted,records.length)
for(const k of ['towers','overrides','reserved','skipped'])assert.equal(report[k].length,0)
const {registeredPages}=await source(join(work,'architecture-registration-data.js'))
const ranges={}
for(const [key,page] of Object.entries(registeredPages)){
  const spans=readRegistration(page)
  assert.equal(spans.length,pages[key].length+2-(local.get(key)||0))
  assert(spans.slice(2).every(q=>q[3]===null))
  if(extended){
    const [i,j]=key.split('_').map(Number),raw=read(key,'outlook')
    const start=16+14*raw.readUInt32LE(8)
    const n=raw.readUInt32LE(start),size=raw.readUInt32LE(start+4)
    const prior=registeredBuildings(i,j,raw.subarray(start+8),n,size)
    for(const [first,count] of spans.slice(2))
      assert(!prior?.some(q=>q.first<first+count&&q.end>first),'Prior registration '+key)
  }
  ranges[key]=spans
}
const table=(name,rows)=>'export const '+name+'={\n'+Object.entries(rows).map(([k,v])=>'  '+JSON.stringify(k)+':'+JSON.stringify(v)+',\n').join('')+'}\n'
const stem=routes?'route':venues?'venue':commons?'commons':infields?'infield':parks?'field':streets?'street':estates?'estate':extended?'ground':'paving'
const text='// Generated by scripts/auckland/register-open-paving.mjs.\n'+
  (extended?'// © OpenStreetMap contributors, LINZ and Auckland Council. See public/credits.txt.\n':'')+
  table(stem+'Plans',pages)+table(stem+'Ranges',ranges)+(infields?table(stem+'Context',groups):'')
const basename=streets?'street-openings':stem+'-data'
writeFileSync('src/auckland/architecture-'+basename+'.js',text)
console.log({plans:seen.size,registered:report.registered,pages:report.pages})
