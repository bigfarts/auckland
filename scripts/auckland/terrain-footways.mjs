// Regenerate with node scripts/auckland/terrain-footways.mjs. All inputs
// are the original Auckland survey files, in the same metric frame and
// signs used by the worker. No downloads or native libraries are needed.
// For a partial rebuild use --keys=i_j,k_l. This regenerates only those
// sheet records and preserves their neighbours in each 4 × 4 envelope.
// --out=DIR writes the resulting file tree separately, for comparison.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import groups from '../../src/auckland/terrain-footway-index.js'
import {footwayPacket} from '../../src/auckland/terrain-footways.js'
import {readFileSync,mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {unpackSheet} from '../../src/auckland/archive.js'
import {fitSide} from './terrain-crossfall.mjs'
import {fitObservedLanes} from './walk-observations.mjs'
import {laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {footwayOffset} from '../../src/auckland/streetscape-verge.js'
import {datum,edge} from '../../src/auckland/contours.js'

// Six measured grid posts at the Selwyn Road return. The path moved
// towards its kerb. Keep the road grade and both packet edges intact.
// Source and blended target in 1/64 m NZVD2016. See display-court.md.
function kerbReturn(s,changes){
  if(s.i!==14||s.j!==3)return
  const r=s.r.find(q=>q[0]===28462419)
  if(!r||laneStamp(r)!==1674093210||footwayOffset(r,-1)!==1.02)return
  const updates=[]
  for(const [x,z,source,target] of [
    [16908,4420,924,925],[16909,4419,932,926],[16910,4418,935,929],
    [16910,4419,923,915],[16911,4418,919,913],[16911,4419,913,907]
  ]){
    const k=x-s.x+(z-s.z)*edge
    if(s.mesh[k]+datum*64!==source||changes.some(([i])=>i===k))return
    updates.push([k,target-source])
  }
  changes.push(...updates)
}

const option=flag=>process.argv.find(a=>a.startsWith(flag+'='))?.slice(flag.length+1)
const out=option('--out'),selection=option('--keys')
const root=out?pathToFileURL(resolve(out)+'/'):new URL('../../',import.meta.url)
const data=new URL('../../Auckland-data/',import.meta.url)
const output=new URL('Auckland-data/',root)
const read=name=>gunzipSync(Buffer.from(readFileSync(new URL(name+'.js',data),'utf8').split('"')[3],'base64'))
const pages=new Map(),totals={stations:0,pages:0,points:0,bytes:0}
function record(i,j,bytes){
  const key=(i>>2)+'_'+(j>>2)
  if(!pages.has(key))pages.set(key,Array(16).fill(null))
  pages.get(key)[(j&3)*4+(i&3)]=Buffer.from(bytes)
}

const {world,keys}=district()
const targets=selection==null?keys:[...new Set(selection.split(','))]
const previous=new Map()
if(selection!=null)for(const target of targets){
  assert(keys.includes(target),'Unknown survey key '+target)
  const [i,j]=target.split('_').map(Number)
  const key=(i>>2)+'_'+(j>>2)
  if(!pages.has(key)){
    const slots=Array(16).fill(null)
    if(groups[key]){
      const path='footways/'+key
      const bytes=read(path)
      assert(footwayPacket(path,bytes),'Invalid existing group '+key)
      previous.set(key,bytes)
      for(let k=0;k<16;k++){
        const start=bytes.readUInt32LE(8+4*k),end=bytes.readUInt32LE(12+4*k)
        if(start!==end)slots[k]=bytes.subarray(start,end)
      }
    }
    pages.set(key,slots)
  }
  pages.get(key)[(j&3)*4+(i&3)]=null
}
for(const key of targets.sort()){
  const raw=read('sheets/'+key)
  const roads=JSON.parse(raw.subarray(raw.length-raw.readUInt32LE(16)).toString()).r
  if(!roads.some(a=>a[1]>=3&&a[1]<=8&&!(a[4]&6))||
    !roads.some(a=>a[1]===12&&a[4]&32||a[1]>=3&&a[1]<=8&&a[4]&768))continue
  if(!existsSync(new URL('earth/'+key+'.js',data)))continue
  const s=unpackSheet(raw,false,null,read('earth/'+key))
  world.tiles.clear()
  world.tiles.set(key,s)
  const count={}
  const changes=fitSide(world,s,count)
  kerbReturn(s,changes)
  fitObservedLanes(world,s,changes)
  totals.stations+=count.tested
  if(!changes.length)continue
  const packed=[]
  let last=0
  for(const [i,w] of changes.sort((a,b)=>a[0]-b[0])){
    assert(i>last&&Math.abs(w)<128&&w)
    let d=i-last
    while(d>=128){packed.push((d&127)|128);d>>=7}
    packed.push(d,w&255)
    last=i
  }
  record(s.i,s.j,packed)
}

mkdirSync(new URL('footways/',output),{recursive:true})
const flags=selection==null?{}:{...groups}
for(const key of [...pages.keys()].sort()){
  const slots=pages.get(key),[i,j]=key.split('_').map(Number)
  const header=Buffer.alloc(76)
  header.write('AKF1')
  header.writeInt16LE(i,4);header.writeInt16LE(j,6)
  let pos=76,bits=0
  for(let k=0;k<16;k++){
    header.writeUInt32LE(pos,8+k*4)
    if(slots[k]){
      pos+=slots[k].length
      bits|=1<<k
      totals.pages++
      for(let n=0;n<slots[k].length;n++){
        while(slots[k][n++]&128){}
        totals.points++
      }
    }
  }
  header.writeUInt32LE(pos,72)
  if(!bits){
    delete flags[key]
    continue
  }
  flags[key]=bits
  const raw=Buffer.concat([header,...slots.filter(Boolean)])
  if(previous.get(key)?.equals(raw))continue
  const packed=gzipSync(raw,{level:9})
  const payload='globalThis.loadAuckland("'+key+'","'+packed.toString('base64')+'");\n'
  totals.bytes+=payload.length
  writeFileSync(new URL('footways/'+key+'.js',output),payload)
}
const ordered=Object.fromEntries(Object.keys(flags).sort().map(key=>[key,flags[key]]))
if(selection==null||JSON.stringify(groups)!==JSON.stringify(ordered)){
  mkdirSync(new URL('src/auckland/',root),{recursive:true})
  writeFileSync(new URL('src/auckland/terrain-footway-index.js',root),
    '// Generated by scripts/auckland/terrain-footways.mjs. One bit per survey page.\nexport default '+JSON.stringify(ordered,null,2)+'\n')
}
console.log('Footway relief',{groups:pages.size,...totals})
