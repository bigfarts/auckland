// Register new profiles in both the live survey and historical AKV2.
// Run from the repository root. Page selection never depends on a name.
import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {isDeepStrictEqual} from 'node:util'
import {district} from '../../test/district.mjs'
import {oldEnvelopes} from '../../src/auckland/architecture-recovery-far.js'
import {registeredBuildings} from '../../src/auckland/architecture-registration.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {surveyedEaves} from '../../src/auckland/architecture-eaves.js'
import {nativeRoofs} from '../../src/auckland/architecture-native-data.js'
import {crownProfiles} from '../../src/auckland/architecture-roof-crowns.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {primaryPages} from '../../src/auckland/architecture-primary-data.js'
import {primaryRoofs} from '../../src/auckland/architecture-primary.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {pathBounds} from '../../src/auckland/world.js'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'

const {world,area,get}=district()
const stats={proposed:0,occupied:0,unmatched:0,overlap:0,entrances:0,pages:0,registered:0,implicit:0,cloud:0}
const data=['// Generated from the LINZ 2024 DSM and single-return building points. See roof-primary.md.','export const primaryPages={']
const points=[0,0,0,0],diagnostics=[]
const observed=new Set()
const pages=readFileSync(process.argv[2],'utf8').trim().split('\n').filter(Boolean).map(q=>JSON.parse(q))
for(const key of Object.keys(primaryPages))delete primaryPages[key]
const numeric=([a],[b])=>{
  const [x,z]=a.split('_').map(Number),[u,v]=b.split('_').map(Number)
  return x-u||z-v
}

function access(s,r,verify=false){
  const m={...pathBounds(r[1],.1,s.x,s.z),id:r[0],s,r}
  const f=frontage({region:world},m)
  if(!f||f.units||f.court)return null
  const e=f.front
  const opening=q=>q&&[q.x,q.y,q.z,q.nx,q.nz,q.w]
  const door=f.door,bay=f.garage||f.wing?.garage
  const step=stepPlan(world,m,f)
  if(door&&door.head-door.y<1.95||step&&step.room<1.95)return null
  if(verify){
    // A wide garage or return can straddle a valley. Check the corners
    // as well as the centre, independently of the door's own lintel.
    const level=openingHeight(m,edges(corners(r[1],s)))
    for(const q of [door,bay])if(q){
      for(const t of [-.5,0,.5]){
        const top=level(q.x+q.w*t*q.nz,q.z-q.w*t*q.nx)
        if(!(top-q.y>=1.93))return null
      }
    }
  }
  return [e.x,e.z,e.nx,e.nz,opening(door),opening(bay),
          step&&[step.y,step.depth,step.width,step.l,step.r,step.run,step.rise,step.turn,step.count]]
}
for(const [key,rows] of pages.sort(numeric)){
  const [i,j]=key.split('_').map(Number)
  const file='Auckland-data/outlook/'+key+'.js'
  stats.proposed+=rows.length
  if(!existsSync(file)){stats.unmatched+=rows.length;continue}
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  assert.equal(raw.readUInt32BE(0),0x414b5632)
  const offset=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(offset),size=raw.readUInt32LE(offset+4)
  const p=raw.subarray(offset+8)
  const s=get(key)
  const existing=new Map(s.b.map(r=>[r[0],r]))
  const selected=new Map()
  const solar=solarPage(s.x,s.z)
  for(const [id,stamp,base,priorWall,priorPeak,kind,levels,shape,old,ring,profile,metrics,cloud] of rows){
    const r=existing.get(id)
    assert(r&&pitchStamp(r)===stamp)
    assert.deepEqual([r[2],r[3],r[4],r[6],r[7],r[8],r[12]??null],[base,priorWall,priorPeak,kind,levels,shape,old])
    if(nativeRoofs[id]||solar?.has(id)||crownProfiles(r)||surveyedEaves(s,r)!==r){
      stats.occupied++
      continue
    }
    const [wall,peak,...pitch]=profile
    const anchor=ring[0]*32768+ring[1]
    selected.set(id,{id,stamp,key:anchor,ring,base,wall,peak,kind,n:levels,shape,pitch,implicit:old?0:1,metrics,cloud})
  }
  if(!selected.size)continue
  const prior=registeredBuildings(i,j,p,n,size,oldEnvelopes(i,j,p,n))??[]
  const proposed=oldEnvelopes(i,j,p,n,undefined,selected)??[]
  const accepted=[]
  for(const {first,end,r} of proposed){
    const q=selected.get(r?.[0])
    if(!q||r[12]!==q.pitch)continue
    selected.delete(q.id)
    if(prior.some(row=>row.first<end&&row.end>first)){stats.overlap++;continue}
    const original=existing.get(q.id)
    const current=original.slice()
    current[3]=q.wall;current[4]=q.peak;current[12]=q.pitch
    const {x,z}=pathBounds(current[1],.1,s.x,s.z)
    area(x,z,135)
    const before=access(s,original),after=access(s,current,true)
    if(!before||!isDeepStrictEqual(before,after)){stats.entrances++;continue}
    const packed=shapeHash(p,n,first,end-first)
    accepted.push([q.id,q.stamp,packed,q.ring[0],q.ring[1],q.base,q.wall,q.peak,q.kind,q.n,q.shape,q.implicit,q.pitch])
    assert(!observed.has(q.id))
    observed.add(q.id)
    stats.registered++
    stats.implicit+=q.implicit
    stats.cloud+=q.cloud
    for(let k=0;k<4;k++)points[k]+=q.metrics[12+k]
    diagnostics.push({id:q.id,key,x,z,old:[original[3],original[4],original[12]],wall:q.wall,peak:q.peak,pitch:q.pitch,cloud:q.cloud,check:q.metrics.slice(12,16),access:after})
  }
  stats.unmatched+=selected.size
  if(!accepted.length)continue
  const verified=oldEnvelopes(i,j,p,n,undefined,primaryRoofs(i,j,accepted))??[]
  for(const row of accepted)assert(verified.some(({r})=>r?.[0]===row[0]&&r[12]===row[12]))
  stats.pages++
  data.push('  '+JSON.stringify(key)+':'+JSON.stringify(accepted.sort((a,b)=>a[0]-b[0]))+',')
}
const code=data.join('\n')+'\n}\n'
assert(stats.registered>0)
console.log({...stats,bytes:code.length,gzip:gzipSync(code).length,points})
writeFileSync(process.argv[3],code)
if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(diagnostics))
