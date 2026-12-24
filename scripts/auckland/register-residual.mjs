// Append missing houses corroborated by the regional grids and aerial tiles.
// Replay and data provenance are in residual-homes.md and mapped-breaks.md.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {canopyCRC as positionCRC} from '../../src/auckland/canopy-changes.js'
import {inventory} from '../../src/auckland/architecture-renewed.js'

const args=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')))
const baseline=resolve(args.baseline),work=resolve(args.work)
const source=file=>import(pathToFileURL(join(baseline,'src',file+'.js')).href)
const read=name=>JSON.parse(readFileSync(name,'utf8'))
const {unpackSheet}=await source('auckland/archive')
const {pathBounds,hash,within,nearSegment}=await source('auckland/world')
const {housePeriod,dwelling}=await source('auckland/architecture-front')
const {finishes}=await source('auckland/architecture-residence')
const {roofColour}=await source('auckland/homes')
const {forest}=await source('auckland/outlook-build')
const {amendedCanopy}=await source('auckland/canopy-changes')
const {treePage,loadChanges}=await import(pathToFileURL(join(baseline,'scripts/auckland/canopy-tables.mjs')).href)
const {withSeed}=await source('mesh')
const changes=loadChanges()

function load(dir,key){
  const file=join(baseline,'Auckland-data',dir,key+'.js')
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}

// A group of three additions on a formerly open area supports a
// contemporary style. Keep local estimates for isolated missing roofs.
function growth(s,sites){
  const prior=s.b.filter(r=>r[0]>0).map(r=>pathBounds(r[1],.1,0,0))
  const additions=sites.map(q=>pathBounds(q.row[1],.1,0,0))
  return additions.map(({x,z})=>+(
    Math.min(x,z,1200-x,1200-z)>65&&
    additions.filter(other=>Math.hypot(other.x-x,other.z-z)<=73).length>=3&&
    !prior.some(r=>Math.hypot(Math.max(0,r.a-x,x-r.c),Math.max(0,r.b-z,z-r.d))<=60)
  ))
}

function appearance(s,r,recent){
  const id=r[0],m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
  assert(dwelling(r))
  const paint=[]
  withSeed(hash(m.x,m.z,id),()=>{
    paint.push(roofColour(r[5]))
    const period=recent?(r[6]===2?'terrace':'modern'):housePeriod(null,m)
    const p=finishes(m,period,paint[0],true)
    paint.push(p.body,p.salt,p.period==='villa'?11:p.brick?15:p.bungalow?13:12)
  })
  return [...r,paint]
}

function evidence(q){
  if(mapped)return [q.key,q.row[0],q.address,q.new[0][2],q.edges,q.heights[0],q.probes[0]]
  const probes=[]
  const n=Math.min(q.probes.length,5)
  for(let k=0;k<n;k++)probes.push(q.probes[Math.round(k*(q.probes.length-1)/(n-1))])
  const milli=v=>Math.round(v*1000)
  return [q.key,q.row[0],q.address,q.source,q.units,milli(q.cost),q.support.map(milli),q.fit.map(milli),
    q.probes.length,probes]
}

const mapped=args.mapped==='1',layer=mapped?'neighbours':'residual'
const prior=mapped&&(await import(pathToFileURL(join(baseline,'test/district.mjs')).href)).district()
const {District}=mapped?await source('auckland/batch'):{}
const {accessPaths}=mapped?await source('auckland/streetscape-access'):{}

// Mapped roads are checked against both surveys in Python. Also
// protect inferred driveways and pedestrian approaches which would
// otherwise disappear when a house is inserted on a neighbour's path.
function crossesApproach(s,ring){
  const {x,z,a,b,c,d}=pathBounds(ring,.1,s.x,s.z)
  prior.area(x,z,250)
  const r=Math.max(c-a,d-b)*.5+2
  const district=new District(prior.world,x-r,z-r,2*r,0,1)
  for(const {ax,az,bx,bz,half} of accessPaths(district)){
    // Sample every 20 cm with a 10 cm allowance at each end.
    const steps=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)*5))
    for(let k=0;k<=steps;k++){
      const u=ax+(bx-ax)*k/steps-s.x,v=az+(bz-az)*k/steps-s.z
      if(within(ring,u,v,.1))return true
      for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
        if(nearSegment(u,v,ring[j]*.1,ring[j+1]*.1,ring[i]*.1,ring[i+1]*.1)<(half+.1)**2)return true
      }
    }
  }
  return false
}
const proposed=read(join(work,layer+'-proposals.json'))
const review=args.discover==='1'?null:read(args.selection||'scripts/auckland/'+layer+'-references.json')
const accepted=review&&new Set(review.map(r=>r[1]))
const sites=proposed.filter(q=>!accepted||accepted.has(q.row[0]))
const output=[],references=[],skipped=[]
for(const key of [...new Set(sites.map(q=>q.key))].sort()){
  const s=unpackSheet(load('sheets',key),false,load('roofs',key))
  const view=amendedCanopy(treePage(key),changes)
  const trees=forest(s.i,s.j,view.getUint32(8,true),view)?.stem
  const kept=[]
  next:for(const q of sites.filter(q=>q.key===key).sort((a,b)=>a.row[0]-b.row[0])){
    const [id,ring]=q.row
    assert(!s.b.some(r=>r[0]===id))
    if(mapped&&crossesApproach(s,ring)){
      skipped.push(id)
      continue
    }
    for(let k=0;k<trees?.length;k+=4){
      if(within(ring,trees[k]-s.x,trees[k+2]-s.z,.1)){
        skipped.push(id)
        continue next
      }
    }
    kept.push(q)
  }
  if(!kept.length)continue
  const recent=growth(s,kept)
  const rows=kept.map((q,k)=>{
    references.push([...evidence(q),recent[k]])
    return appearance(s,q.row,recent[k])
  })
  const archive=load('outlook',key)
  assert.equal(archive.readUInt32BE(0),0x414b5632)
  const off=16+14*archive.readUInt32LE(8)
  const n=archive.readUInt32LE(off),size=archive.readUInt32LE(off+4)
  const crc=positionCRC(archive.subarray(off+8,off+8+6*n))
  const json=JSON.stringify([n,size,[[],rows,recent.some(Boolean)?recent:0,inventory(s.b),crc]])
  const compressed=JSON.stringify(gzipSync(json,{level:9}).toString('base64'))
  output.push('  '+JSON.stringify(key)+':'+(compressed.length+8<json.length?compressed:json))
}
if(review)assert.deepEqual(references,review,'Changed survey, selection or canopy')
assert.equal(new Set(references.map(r=>r[1])).size,references.length)
writeFileSync(join(work,'architecture-'+layer+'-data.js'),
  '// Generated by scripts/auckland/register-residual.mjs from aerial and elevation surveys.\n'+
  (mapped?'// Contains © OpenStreetMap contributors, ODbL 1.0.\n':'')+
  'export const '+layer+'Pages={\n'+output.join(',\n')+'\n}\n')
writeFileSync(join(work,layer+'-references.json'),'[\n'+references.map(q=>'  '+JSON.stringify(q)).join(',\n')+'\n]\n')
console.log({sheets:output.length,homes:references.length,skipped})
