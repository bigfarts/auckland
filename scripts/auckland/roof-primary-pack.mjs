// Register new profiles in both the live survey and historical AKV2.
// Run from the repository root. Page selection never depends on a name.
import {pack} from './packed-pitches.mjs'
import {profilePages} from '../../src/auckland/architecture-profile-data.js'
import {oldTerraces} from '../../src/auckland/architecture-attached-far.js'
import {oldRoofLevels} from '../../src/auckland/roof-levels.js'
import {oldHalls} from '../../src/auckland/architecture-hall-far.js'
import {oldOutbuilding} from '../../src/auckland/architecture-shed-far.js'
import {serviceOutlook} from '../../src/auckland/architecture-service-far.js'
import {oldFickling} from '../../src/auckland/architecture-link-fickling.js'
import {oldFolds} from '../../src/auckland/architecture-fold-plan.js'
import {pakurangaRanges} from '../../src/auckland/terrain-pakuranga-survey.js'
import {stationRanges} from '../../src/auckland/outlook-station-ranges.js'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {isDeepStrictEqual} from 'node:util'
import {district} from '../../test/district.mjs'
import {oldEnvelopes} from '../../src/auckland/architecture-recovery-far.js'
import {registeredBuildings} from '../../src/auckland/architecture-registration.js'
import {shapeHash,obsoleteShapes} from '../../src/auckland/architecture-clearance.js'
import {surveyedEaves} from '../../src/auckland/architecture-eaves.js'
import {nativeRoofs} from '../../src/auckland/architecture-native-data.js'
import {crownProfiles} from '../../src/auckland/architecture-roof-crowns.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {primaryPages} from '../../src/auckland/architecture-primary-data.js'
import {primaryRoofs} from '../../src/auckland/architecture-primary.js'
import {pitchStamp,decodePitches} from '../../src/auckland/architecture-hips.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {pathBounds} from '../../src/auckland/world.js'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'

const refine=process.argv.includes('--refine')
const {world,area,get}=district()
const stats={proposed:0,occupied:0,unmatched:0,overlap:0,entrances:0,pages:0,registered:0,implicit:0,cloud:0}
const data=refine?['// Registered 2024 LINZ roof planes. See roof-primary.md.','export const profilePages={']:
  ['// Generated from the LINZ 2024 DSM and single-return building points. See roof-primary.md.','export const primaryPages={']
const points=[0,0,0,0],diagnostics=[]
const observed=new Set()
const pages=readFileSync(process.argv[2],'utf8').trim().split('\n').filter(Boolean).map(q=>JSON.parse(q))
for(const key of Object.keys(profilePages))delete profilePages[key]
if(!refine)for(const key of Object.keys(primaryPages))delete primaryPages[key]
const numeric=([a],[b])=>{
  const [x,z]=a.split('_').map(Number),[u,v]=b.split('_').map(Number)
  return x-u||z-v
}

function previous(i,j,p,n,size){
  const first=oldTerraces(i,j,p,n,size,oldEnvelopes(i,j,p,n))
  const halls=oldHalls(i,j,p,n,size,oldRoofLevels(i,j,p,n,size,first))
  const sheds=serviceOutlook(i,j,p,n,size,oldOutbuilding(i,j,p,n,size,halls))
  const folded=oldFolds(i,j,p,n,size,oldFickling(i,j,p,n,size,sheds))
  const roofs=registeredBuildings(i,j,p,n,size,folded)
  const cleared=pakurangaRanges(i,j,p,n,size,obsoleteShapes(i,j,p,n,size,roofs),shapeHash)
  return stationRanges(i,j,p,n,size,cleared)||[]
}

function access(s,r,previous=null){
  const m={...pathBounds(r[1],.1,s.x,s.z),id:r[0],s,r}
  const f=frontage({region:world},m)
  if(!f||f.units||f.court)return null
  const e=f.front
  const opening=q=>q&&[q.x,q.y,q.z,q.nx,q.nz,q.w]
  const door=f.door,bay=f.garage||f.wing?.garage
  const step=stepPlan(world,m,f)
  if(door&&door.head-door.y<1.95||step&&step.room<1.95)return null
  if(previous){
    // A wide garage or return can straddle a valley. Check the corners
    // as well as the centre, independently of the door's own lintel.
    const walls=edges(corners(r[1],s)),level=openingHeight(m,walls)
    const old=refine&&openingHeight({...m,r:previous},walls)
    if(refine){
      // Test the proposed eave against actual street grade. Do not lower
      // a short wall further on the uphill side of a sloping property.
      for(const edge of walls){
        for(const t of [0,.5,...level.bends(edge)]){
          const x=edge.x+(edge.u-edge.x)*t,z=edge.z+(edge.v-edge.z)*t
          const y=level(x,z)
          if(y<old(x,z)-.045&&r[2]*.1+y-world.terrain(x,z)<2.24)return null
        }
      }
    }
    for(const q of [door,bay])if(q){
      for(const t of [-.5,0,.5]){
        const x=q.x+q.w*t*q.nz,z=q.z-q.w*t*q.nx,top=level(x,z)
        if(refine&&top<old(x,z)-.015){
          const sill=q===door?Math.max(step?.y??q.y,q.y):q.y
          if(!(top-sill>=(q===door?2.28:2.12)))return null
        }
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
  const prior=refine?previous(i,j,p,n,size):registeredBuildings(i,j,p,n,size,oldEnvelopes(i,j,p,n))??[]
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
    const before=access(s,original),after=access(s,current,original)
    if(!before||!isDeepStrictEqual(before,after)){stats.entrances++;continue}
    const packed=shapeHash(p,n,first,end-first)
    accepted.push({...q,packed})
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
  accepted.sort((a,b)=>a.id-b.id)
  const code=refine?pack(accepted):accepted.map(q=>[
    q.id,q.stamp,q.packed,q.ring[0],q.ring[1],q.base,q.wall,q.peak,q.kind,q.n,q.shape,q.implicit,q.pitch
  ])
  const records=refine?decodePitches(code,true):primaryRoofs(i,j,code)
  const verified=oldEnvelopes(i,j,p,n,undefined,records)??[]
  for(const {metrics,cloud,ring,...q} of accepted){
    assert.deepEqual(records.get(q.id),q)
    assert(verified.some(({r})=>r?.[0]===q.id&&isDeepStrictEqual(r[12],q.pitch)))
  }
  stats.pages++
  data.push('  '+JSON.stringify(key)+':'+JSON.stringify(code)+',')
}
const code=data.join('\n')+'\n}\n'
assert(stats.registered>0)
console.log({...stats,bytes:code.length,gzip:gzipSync(code).length,points})
writeFileSync(process.argv[3],code)
if(process.argv[4]&&!process.argv[4].startsWith('--'))writeFileSync(process.argv[4],JSON.stringify(diagnostics))
