// Verify the actual old and proposed meshes, guard entrances, then bind
// the measured roof to the same plan and old skyline as its predecessors.
import assert from 'node:assert/strict'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {isDeepStrictEqual as same} from 'node:util'
import {gunzipSync,gzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {cellComparison} from './roof-cell-probes.mjs'
import {cellPages} from '../../src/auckland/architecture-cell-data.js'
import {opposedPages} from '../../src/auckland/architecture-opposed-data.js'
import {connectedPages} from '../../src/auckland/architecture-connected-data.js'
import {oldEnvelopes} from '../../src/auckland/architecture-recovery-far.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {attachedPlan} from '../../src/auckland/architecture-attached.js'
import {primaryRoofs,applyPitch} from '../../src/auckland/architecture-primary.js'
import {pitchStamp,decodePitches} from '../../src/auckland/architecture-hips.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {offsetPage} from '../../src/auckland/architecture-infill.js'
import {dripMask} from '../../src/auckland/architecture-dripline.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {shelter} from '../../src/auckland/architecture-overhang.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {pathBounds,nearSegment,within} from '../../src/auckland/world.js'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'
import {roofComparison,observations} from './roof-compound-surface.mjs'
import {previous} from './roof-spans.mjs'
import {pack} from './packed-pitches.mjs'

const opposed=process.argv.includes('--opposed')
const maxima=process.argv.includes('--maxima')
for(const key of Object.keys(opposedPages))delete opposedPages[key]
if(!opposed)for(const key of Object.keys(cellPages))delete cellPages[key]
if(!maxima&&!opposed)for(const key of Object.keys(connectedPages))delete connectedPages[key]
const [offers,guard,out,report]=process.argv.slice(2)
const points=observations(guard)
const {world,area,get}=district()
const accepted=[],rejected=[],ids=new Set()
const counts={}
const skip=(id,why)=>{
  rejected.push([id,why])
  counts[why]=(counts[why]||0)+1
}
function layout(m){
  if(attachedPlan(world,m))return
  const f=frontage({region:world},m)
  if(!f||!f.front||f.court||f.units||f.shutters||shelter(m,world,null,f))return
  const e=f.front
  const step=stepPlan(world,m,f)
  const openings=[f.door,f.garage||f.wing?.garage,f.service]
  if(f.door&&(!step||step.room<1.97||f.door.head-f.door.y<1.95))return
  const door=q=>q&&[q.x,q.z,q.nx,q.nz,q.y,q.w]
  const stair=step&&[step.y,step.run,step.rise,step.depth,step.width,step.l,step.r,
    step.turn,step.count,step.canopy]
  return {openings,step,signature:[e.x,e.z,e.nx,e.nz,f.period,...openings.map(door),stair]}
}
function access(m,next){
  const mesh={...m,r:next}
  const old=layout(m),now=layout(mesh)
  if(!old||!now)return 'unmatched'
  if(!same(old.signature,now.signature))return 'entry'
  const {r,s}=m
  const lines=edges(corners(r[1],s))
  const before=openingHeight(m,lines),after=openingHeight(mesh,lines)
  const base=r[2]*.1
  for(const e of lines){
    const n=Math.ceil(e.w/.56)
    const positions=Array.from({length:n+1},(_,i)=>i/n)
    for(const t of [...positions,...after.bends(e)]){
      const x=e.x+(e.u-e.x)*t,z=e.z+(e.v-e.z)*t
      const y=after(x,z)
      const margin=y<before(x,z)-.035?2.24:1.97
      if(!(y+base-world.terrain(x,z)>=margin))return 'clearance'
    }
  }
  for(const [k,q] of now.openings.entries())if(q){
    const y=k===0?Math.max(q.y,now.step.y):q.y
    for(let j=0;j<=8;j++){
      const t=q.w*(j/8-.5)
      const x=q.x+q.nz*t,z=q.z-q.nx*t
      const prior=before(x,z)-y,room=after(x,z)-y
      if(room<(k===0?2.11:1.99)||room<prior-.001&&room<(k===0?2.28:2.12))return 'lintel'
    }
  }
  if(r[13]?.length){
    const x=s.x+r[13][1]*.1,z=s.z+r[13][2]*.1
    if(r[13].length!==6||!within(r[1],x-s.x,z-s.z,.1)||lines.some(e=>nearSegment(x,z,e.x,e.z,e.u,e.v)<.94))
      return 'fitting'
    // Keep the measured shaft position and rise. A shift in the
    // flashing above 11.5 cm needs independent support around its base.
    const shift=Math.abs(after(x,z)-before(x,z))
    if(maxima&&shift>.115)return 'stack'
    if(shift>.115){
      let n=0,oldFit=0,newFit=0
      for(const [i,j,h] of points.get(m.id)){
        const u=i+s.x+.5,v=j+s.z+.5,d=Math.hypot(x-u,z-v)
        if(d<.8||d>3.1)continue
        const a=Math.abs(base+before(u,v)-h),b=Math.abs(base+after(u,v)-h)
        oldFit+=a
        newFit+=b
        n++
      }
      if(shift>.43||n<3||newFit>.17*n||newFit+.055*n>oldFit)return 'stack'
    }
  }
  // Highest-return grids use the sampled surface sensitivity test below.
  if(maxima)return now.signature
  // Require actual shape gain after removing each vertical bias. The
  // previous and revised absolute heights also face a separate mesh check.
  const samples=points.get(m.id)
  let oldBias=0,newBias=0,lo=0,hi=0
  const errors=samples.map(([i,j,h])=>{
    const x=i+s.x+.5,z=j+s.z+.5
    const a=base+before(x,z)-h,b=base+after(x,z)-h
    oldBias+=a
    newBias+=b
    lo+=Math.abs(a-.1)-Math.abs(b-.1)
    hi+=Math.abs(a+.1)-Math.abs(b+.1)
    return [a,b]
  })
  const n=errors.length
  if(Math.min(lo,hi)<0)return 'datum'
  const shape=errors.reduce((v,[a,b])=>v+Math.abs(a-oldBias/n)-Math.abs(b-newBias/n),0)
  if(shape<.026*n)return 'shape'
  return now.signature
}

const data=opposed?['// Opposing roof slopes from Auckland 2024 LiDAR. See scripts/auckland/roof-opposed.md.',
  'export const opposedPages={']:maxima?['// Auckland 2024 roof returns. See scripts/auckland/roof-cell-max.md.',
  'export const cellPages={']:['// Joint roof surveys from Auckland 2024 LiDAR. See scripts/auckland/roof-connected.md.',
  'export const connectedPages={']
const pages=readFileSync(offers,'utf8').trim().split('\n').map(q=>JSON.parse(q))
for(const [page,items] of pages){
  const [i,j]=page.split('_').map(Number)
  const file='Auckland-data/outlook/'+page+'.js'
  if(!existsSync(file)){
    for(const [id]of items)skip(id,'absent')
    continue
  }
  const s=get(page)
  const reserved=offsetPage(i,j)?.byId
  const houses=new Map(s.b.map(r=>[r[0],r]))
  const prior=primaryRoofs(i,j)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  assert.equal(raw.readUInt32BE(0),0x414b5632)
  const offset=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(offset),size=raw.readUInt32LE(offset+4),p=raw.subarray(offset+8)
  const candidates=new Map()
  for(const [id,stamp,base,h,y,kind,levels,shape,old,ring,profile,score,edges]of items){
    const r=houses.get(id),m={s,id,r}
    if(!r||r[9]||!dwelling(r)||kind>2||pitchStamp(r)!==stamp||prior?.has(id)||reserved?.has(id)||
       bandSurvey(r)||dripMask(m)){skip(id,'reserved');continue}
    assert.deepEqual([r[2],r[3],r[4],r[6],r[7],r[8],r[12]??null],[base,h,y,kind,levels,shape,old])
    const [wall,peak,...pitch]=profile
    const key=ring[0]*32768+ring[1]
    candidates.set(id,{id,key,stamp,ring,base,wall,peak,kind,n:levels,shape,pitch,connected:true,implicit:old?0:1,score,edges})
  }
  if(!candidates.size)continue
  const occupied=previous(i,j,p,n,size)
  const records=oldEnvelopes(i,j,p,n,undefined,candidates)??[]
  const found=records.filter(v=>candidates.get(v.r?.[0])?.pitch===v.r?.[12]&&v.r?.[12])
  const check=(maxima?cellComparison:roofComparison)(points,world,s,raw,found)
  const active=[]
  for(const {first,end,r} of found){
    const id=r[0],q=candidates.get(id)
    assert(q)
    candidates.delete(id)
    if(occupied.some(a=>a.first<end&&a.end>first)){skip(id,'overlap');continue}
    const src=houses.get(id)
    const m={s,r:src,id,...pathBounds(src[1],.1,s.x,s.z)}
    area(m.x,m.z,145)
    const next=src.slice()
    applyPitch(next,q)
    assert(next[12]===q.pitch)
    const state=access(m,next)
    if(typeof state==='string'){skip(id,state);continue}
    const samples=maxima?check(src,next,r,true):null
    // A good result at the calibrated radius alone is insufficient.
    // Require both meshes to improve at the two bracketing radii as well.
    if(samples&&samples.slice(1).some(([n,a,b,c,d])=>!(Math.min(a-b,c-d)>.01*n))){
      skip(id,'radius')
      continue
    }
    const comparison=samples?samples[0]:check(src,next,r)
    if(!comparison.every(Number.isFinite)){skip(id,'surface');continue}
    const [count,a,b,c,d]=comparison
    if(Math.max(b,d)>count*.244||Math.min(a-b,c-d)<count*.041){skip(id,'gain');continue}
    if(maxima&&Math.max(b,d)>count*.19){skip(id,'height');continue}
    assert(!ids.has(id))
    ids.add(id)
    active.push({...q,packed:shapeHash(p,n,first,end-first)})
    accepted.push({page,id,x:m.x,z:m.z,comparison,entry:state,bounds:samples?.slice(1)})
  }
  for(const id of candidates.keys())skip(id,'packed')
  if(!active.length)continue
  const bytes=pack(active.sort((a,b)=>a.id-b.id))
  const decoded=decodePitches(bytes,true)
  const verified=oldEnvelopes(i,j,p,n,undefined,decoded)??[]
  assert.deepEqual(new Set(verified.map(q=>q.r?.[0]).filter(id=>decoded.has(id))),new Set(decoded.keys()))
  data.push('  '+JSON.stringify(page)+':'+JSON.stringify(bytes)+',')
  if(process.env.VERBOSE&&!(data.length%100))console.error(page,accepted.length,counts)
}
const code=data.join('\n')+'\n}\n'
writeFileSync(out,code)
writeFileSync(report,JSON.stringify({accepted,rejected}))
console.log({pages:data.length-2,accepted:accepted.length,counts,bytes:code.length,gzip:gzipSync(code).length})
