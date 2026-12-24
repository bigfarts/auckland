// node scripts/auckland/register-open-paving.mjs BASELINE WORK [--ground | --estate]
// BASELINE is the checkout immediately before the reviewed omissions.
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
import paving from './open-paving.json' with {type:'json'}
import ground from './open-ground.json' with {type:'json'}
import estate from './estate-grounds.json' with {type:'json'}

const estates=process.argv[4]==='--estate'
const extended=process.argv[4]==='--ground'||estates
assert(!process.argv[4]||extended,'Unknown review')
const records=estates?estate:extended?ground:paving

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
const pages={},changes={},seen=new Set()
let last,s,originals
for(const [key,id,stamp,kind,way,digest,modified,error,,,inside,fit,test,halo,maximum,,area=7,edge,low,roof,building,clear,paths] of records){
  if(key!==last){
    const raw=read(key,'sheets')
    if(estates)originals=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
    s=unpackSheet(raw,false,read(key,'roofs'))
    last=key
  }
  const r=s.b.find(q=>q[0]===id)
  assert(id>0&&!seen.has(id)&&r&&laneFallback(r,kind)&&structureStamp(r)===stamp,'Changed building '+id)
  assert(!s.d?.some(([x,z])=>within(r[1],x,z,.1)))
  assert(modified>='2017-05-06'&&modified<'2025'&&error<=75)
  assert(fit>=5&&test>=2&&fit+test<=inside&&halo>=14)
  if(estates){
    // For an estate the context fields identify a retained dwelling.
    const owner=s.b.find(q=>q[0]===way)
    assert.deepEqual(r,originals.find(q=>q[0]===id),'Earlier revision '+id)
    assert(way!==id&&owner&&owner[6]===area&&structureStamp(owner)===digest,'Changed dwelling '+id)
    assert(building>0&&(way>0||way===-building)&&[1,2,3].includes(area))
    assert(inside>=15&&clear>=inside*.8&&low>=clear*.78&&halo>=roof*.89)
    assert(maximum<=2150&&(edge<=2150||edge<=4000&&paths.length))
    for(const [link,signature] of paths)
      assert(s.r.some(q=>q[0]===link&&laneStamp(q)===signature),'Changed estate crossing '+id)
  }else{
    assert(way?s.r.some(q=>q[0]===way&&!(q[4]&14)&&laneStamp(q)===digest):s.a.some(q=>surfaceStamp(q,area)===digest),'Changed path '+key+' '+id)
    assert(maximum<=350)
    if(extended){
      assert(way?area===0:[3,4,7].includes(area))
      assert(inside>=15&&edge>=0&&edge<=710)
    }
  }
  const entry=[id,stamp,kind,way,digest]
  if(extended){
    assert(!surveyFacets[id]&&recoverRoof(r)===r&&surveyedEaves(s,r)===r,'Surveyed roof '+id)
    assert(!serviceRole(id)&&!hasEntry({id,s,r})&&!garages.has(id)&&!driveways.has(id),'Surveyed use '+id)
    entry.push(area)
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
assert.equal(report.registered,records.length)
assert.equal(report.adjusted,records.length)
for(const k of ['towers','overrides','reserved','walkOnly','skipped'])assert.equal(report[k].length,0)
const {registeredPages}=await source(join(work,'architecture-registration-data.js'))
const ranges={}
for(const [key,page] of Object.entries(registeredPages)){
  const spans=readRegistration(page)
  assert.equal(spans.length,pages[key].length+2)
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
const stem=estates?'estate':extended?'ground':'paving'
const text='// Generated by scripts/auckland/register-open-paving.mjs.\n'+
  (extended?'// © OpenStreetMap contributors, LINZ and Auckland Council. See public/credits.txt.\n':'')+
  table(stem+'Plans',pages)+table(stem+'Ranges',ranges)
writeFileSync('src/auckland/architecture-'+stem+'-data.js',text)
console.log({plans:seen.size,registered:report.registered,pages:report.pages})
