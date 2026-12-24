// Register whole-plane corrections against the street and historic meshes.
// Run from the repository root. Page selection never depends on a name.
import {workshopPages} from '../../src/auckland/architecture-workshop-data.js'
import {packRoofs} from './packed-roofs.mjs'
import {profile} from '../../src/auckland/architecture-elevation.js'
import {floorCount} from '../../src/auckland/architecture-mall.js'
import {retailWalk} from '../../src/auckland/architecture-walk.js'
import {cuttingRoof} from '../../src/auckland/architecture-rail-walls.js'
import {arcades} from '../../src/auckland/architecture-arcades.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import {monoPages} from '../../src/auckland/architecture-mono-data.js'
import {previous} from './roof-spans.mjs'
import {pack} from './packed-pitches.mjs'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {isDeepStrictEqual} from 'node:util'
import {district} from '../../test/district.mjs'
import {oldEnvelopes} from '../../src/auckland/architecture-recovery-far.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {flatSheds,surveyedEaves} from '../../src/auckland/architecture-eaves.js'
import {nativeRoofs} from '../../src/auckland/architecture-native-data.js'
import {crownProfiles} from '../../src/auckland/architecture-roof-crowns.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {pitchStamp,decodePitches} from '../../src/auckland/architecture-hips.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {pathBounds} from '../../src/auckland/world.js'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'

const workshops=process.argv.includes('--workshops')
const target=workshops?workshopPages:monoPages
const {world,area,get}=district()
const stats={proposed:0,occupied:0,unmatched:0,overlap:0,entrances:0,span:0,shared:0,pages:0,registered:0}
const data=['// Generated from the Auckland 2024 1 m DSM. See roof-mono.md.',
  workshops?'export const workshopPages={':'export const monoPages={']
const diagnostics=[]
const observed=new Set()
const pages=readFileSync(process.argv[2],'utf8').trim().split('\n').filter(Boolean).map(q=>JSON.parse(q))
for(const key of Object.keys(target))delete target[key]
const numeric=([a],[b])=>{
  const [x,z]=a.split('_').map(Number),[u,v]=b.split('_').map(Number)
  return x-u||z-v
}

// A garage can touch a taller dwelling. Keep shared plates and
// boundaries out of the independent single-slope pass.
function separate(s,r){
  const m={...pathBounds(r[1],.1,s.x,s.z),id:r[0],s,r}
  if(schoolBuilding(m,world))return false
  const points=corners(r[1],s)
  for(const e of edges(points)){
    const steps=Math.ceil(e.w/.25)
    for(let i=0;i<=steps;i++){
      const x=e.x+(e.u-e.x)*i/steps,z=e.z+(e.v-e.z)*i/steps
      if(world.blocked(x,z,.46,q=>q.id!==m.id))return false
    }
  }
  return true
}

function commercial(m){
  const {r,s}=m,wall=r[3]*.1,p=profile(m),walk=retailWalk(m,world)
  if(wall<(r[6]===6?2.9:3.1)||p.hall||p.special||p.use||p.characterRow||
     cuttingRoof(m)||walk.cover||walk.lines||walk.fronts)return
  const b={region:world,level:0,ground:(x,z)=>world.terrain(x,z)}
  const lines=edges(corners(r[1],s))
  if(arcades(b,m,lines,p).size)return
  for(const e of lines)for(let k=0;k<=Math.ceil(e.w);k++){
    const a=k/Math.ceil(e.w)
    if(wall+r[2]*.1-b.ground(e.x+(e.u-e.x)*a,e.z+(e.v-e.z)*a)<2.63)return
  }
  return [p.form,p.podium,floorCount(p,wall,r[7])]
}

// Require the whole old stream, including any service roof surfaces,
// to match the range being retired. No floating old vents can remain.
function sameSpan(s,r,facade,p,n,first,end){
  const old=r.slice()
  old[9]=facade
  const block=packRoofs(s.i,s.j,[old]),count=block.readUInt32LE(0)
  if(count!==end-first)return false
  for(let k=0;k<6;k++)if(!block.subarray(8+count*k,8+count*(k+1))
      .equals(p.subarray(k*n+first,k*n+end)))return false
  return true
}

function access(s,r,previous=null){
  const m={...pathBounds(r[1],.1,s.x,s.z),id:r[0],s,r}
  if(r[6]===4||r[6]===6)return commercial(m)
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
    const old=openingHeight({...m,r:previous},walls)
    // Test the proposed eave against actual street grade. Do not lower
    // a short wall further on the uphill side of a sloping property.
    for(const edge of walls){
      for(const t of [0,.5,...level.bends(edge)]){
        const x=edge.x+(edge.u-edge.x)*t,z=edge.z+(edge.v-edge.z)*t
        const y=level(x,z)
        if(y<old(x,z)-.045&&r[2]*.1+y-world.terrain(x,z)<2.24)return null
      }
    }
    for(const q of [door,bay])if(q){
      for(const t of [-.5,0,.5]){
        const x=q.x+q.w*t*q.nz,z=q.z-q.w*t*q.nx,top=level(x,z)
        if(top<old(x,z)-.015){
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
  for(const [id,stamp,base,priorWall,priorPeak,kind,levels,shape,,ring,profile,metrics] of rows){
    assert.equal(workshops,kind>2)
    const r=existing.get(id)
    assert(r&&pitchStamp(r)===stamp)
    assert.deepEqual([r[2],r[3],r[4],r[6],r[7],r[8],r[12]?.length??0],[base,priorWall,priorPeak,kind,levels,shape,0])
    if(nativeRoofs[id]||flatSheds(i,j)?.has(id)||solar?.has(id)||crownProfiles(r)||surveyedEaves(s,r)!==r){
      stats.occupied++
      continue
    }
    const [wall,peak,...pitch]=profile
    const anchor=ring[0]*32768+ring[1]
    selected.set(id,{id,stamp,key:anchor,ring,base,wall,peak,kind,n:levels,shape:3,pitch,implicit:1,metrics})
  }
  if(!selected.size)continue
  const prior=previous(i,j,p,n,size)
  const withMono=records=>oldEnvelopes(i,j,p,n,undefined,undefined,undefined,undefined,records)??[]
  const proposed=withMono(selected)
  const accepted=[]
  for(const {first,end,r} of proposed){
    const q=selected.get(r?.[0])
    if(!q||r[12]!==q.pitch)continue
    selected.delete(q.id)
    if(prior.some(row=>row.first<end&&row.end>first)){stats.overlap++;continue}
    const original=existing.get(q.id)
    const current=original.slice()
    current[3]=q.wall;current[4]=q.peak;current[8]=q.shape;current[12]=q.pitch
    const {x,z}=pathBounds(current[1],.1,s.x,s.z)
    area(x,z,135)
    if(workshops){
      if(!sameSpan(s,original,r[9],p,n,first,end)){stats.span++;continue}
      if(!separate(s,original)){stats.shared++;continue}
    }
    const before=access(s,original),after=access(s,current,original)
    if(!before||!isDeepStrictEqual(before,after)){stats.entrances++;continue}
    const packed=shapeHash(p,n,first,end-first)
    accepted.push({...q,packed})
    assert(!observed.has(q.id))
    observed.add(q.id)
    stats.registered++
    diagnostics.push({id:q.id,kind:q.kind,key,x,z,old:[original[3],original[4],original[8]],wall:q.wall,peak:q.peak,pitch:q.pitch,metrics:q.metrics,access:after})
  }
  stats.unmatched+=selected.size
  if(!accepted.length)continue
  accepted.sort((a,b)=>a.id-b.id)
  const code=pack(accepted)
  const records=decodePitches(code,true)
  const verified=withMono(records)
  for(const {metrics,ring,...q} of accepted){
    assert.deepEqual(records.get(q.id),q)
    assert(verified.some(({r})=>r?.[0]===q.id&&isDeepStrictEqual(r[12],q.pitch)))
  }
  stats.pages++
  data.push('  '+JSON.stringify(key)+':'+JSON.stringify(code)+',')
}
const code=data.join('\n')+'\n}\n'
assert(stats.registered>0)
const points=Array(3).fill(0),forms={}
let regressions=0
for(const {old,metrics} of diagnostics){
  forms[old[2]]=(forms[old[2]]||0)+1
  if(metrics[7]<metrics[8])regressions++
  for(let k=0;k<3;k++)points[k]+=metrics[6+k]
}
console.log({...stats,forms,bytes:code.length,gzip:gzipSync(code).length,points,regressions})
writeFileSync(process.argv[3],code)
if(process.argv[4]&&!process.argv[4].startsWith('--'))writeFileSync(process.argv[4],JSON.stringify(diagnostics))
