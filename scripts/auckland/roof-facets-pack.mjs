// Test measured roof faces on the same registered plans and quantised
// skyline origins. Old AKV2 cells are never selected by a centre alone.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {isDeepStrictEqual as same} from 'node:util'
import {district} from '../../test/district.mjs'
import {withSeed} from '../../src/mesh.js'
import {District} from '../../src/auckland/batch.js'
import {homes,roofColour} from '../../src/auckland/homes.js'
import {hash} from '../../src/auckland/world.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {housePeriod,frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {finishes} from '../../src/auckland/architecture-residence.js'
import {attachedPlan} from '../../src/auckland/architecture-attached.js'
import {shelter} from '../../src/auckland/architecture-overhang.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'
import {facetPages} from '../../src/auckland/architecture-facet-data.js'
import {applyFacets} from '../../src/auckland/architecture-facet-plan.js'
import {oldEnvelopes} from '../../src/auckland/architecture-recovery-far.js'
import {outlook} from '../../src/auckland/outlook-build.js'
import {archived,owner} from './roof-halls-mesh.mjs'
import {observations,rays} from './roof-compound-surface.mjs'
import {packRoofs} from './packed-roofs.mjs'
import {previous} from './roof-spans.mjs'
import {cellFaces} from '../../src/auckland/architecture-cell-facets-data.js'
import {extraFaces} from '../../src/auckland/architecture-extra-facets.js'
import {markEntryPitch} from '../../src/auckland/architecture-entry-facets.js'
import {encodeFaces,cellSource} from './roof-cell-table.mjs'
import {stackRecords} from '../../src/auckland/architecture-stack-survey.js'
import {roofJunctions} from '../../src/auckland/architecture-stack-ridges.js'
import {stackSites} from '../../src/auckland/architecture-stack-covers.js'

const [proposals,check,code,report]=process.argv.slice(2)
const entries=process.argv.includes('--entries')
const cells=entries||process.argv.includes('--cells')
const heldRoofs=new Set([...Object.values(roofJunctions).flat(),...stackSites].map(q=>q[0]))
if(!entries)for(const key of Object.keys(cellFaces))delete cellFaces[key]
for(const key of Object.keys(extraFaces))delete extraFaces[key]
const checks=observations(check)
const controls=new Map(JSON.parse(readFileSync(new URL('roof-facets.json',import.meta.url))).controls
  .map(([key,id,,[base,w,h],[kind,n,style],ring])=>[id,{key,r:[id,ring,base,w,h,0,kind,n,style]}]))
const input=readFileSync(proposals,'utf8').trim().split('\n').map(q=>JSON.parse(q))
const {world,area,get}=district()
if(!cells)for(const key of Object.keys(facetPages))delete facetPages[key]
const known=new Set(Object.values(facetPages).flatMap(p=>p.slice(2).map(q=>q[3][0])))
const chosen=[],skipped=[]
const counts={}
const reject=(id,why,...extra)=>{
  skipped.push([id,why,...extra])
  counts[why]=(counts[why]||0)+1
}

function locate(block,p,n){
  const count=block.readUInt32LE(0)
  if(!count)return
  const coords=block.subarray(8)
  let start=-1
  outer:for(let k=0;k+count<=n;k++){
    if(p[k]!==coords[0]||p[k+n]!==coords[count])continue
    for(let a=0;a<6;a++){
      if(!p.subarray(k+a*n,k+a*n+count).equals(coords.subarray(a*count,(a+1)*count)))continue outer
    }
    if(start!==-1)throw Error('Ambiguous skyline sequence')
    start=k
  }
  if(start>=0)return [start,count,shapeHash(p,n,start,count)]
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
  if(!same(old.signature,now.signature))return 'entry-'+old.signature.findIndex((q,k)=>!same(q,now.signature[k]))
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
}

function palette(m){
  const {r,x,z,id}=m
  const far=r.slice()
  withSeed(hash(x,z,id),()=>{
    far[5]=roofColour(r[5])
    if((r[6]===9||dwelling(r))&&!landmark(x,z,id)){
      const p=finishes(m,housePeriod(world,m),far[5],true)
      far[9]=[p.body,p.salt,p.shed?10:p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
    }
  })
  return far
}
function score(ray,data){
  const levels=ray.error()
  const err=data.map((q,k)=>Math.abs(levels[k]-q[2])).sort((a,b)=>a-b)
  return [err.reduce((a,b)=>a+b,0)/err.length,err[err.length>>1],err[Math.floor(err.length*.9)],Math.max(...levels)]
}
function walk(m,data,level=0){
  const {s,x,z}=m
  const b=new District(world,x-.01,z-.01,.02,level,1)
  homes(b)
  const ray=rays(data,'levels')
  for(const part of b.finish().parts)ray.mesh(part.p,part.i,b.ox-s.x,b.oz-s.z)
  return score(ray,data)
}
function sky(city,data){
  const ray=rays(data,'levels')
  ray.mesh(city.position,city.index,600,600,1/32)
  return score(ray,data)
}

const final={}
for(const [key,items] of Object.entries(Object.groupBy(input,line=>line[0]))){
  const s=get(key),{i,j}=s,{n,size,p,raw}=archived(key)
  const used=previous(i,j,p,n,size)
  const oldCity=outlook(raw).city
  const candidates=new Map()
  for(const [,id,source,,[wall,peak,kind,levels,shape,pitch]] of items){
    const r=s.b.find(row=>row[0]===id)
    if(!r||!source||pitchStamp(r)!==source)continue
    const ring=corners(r[1],s).flatMap(([x,z])=>[Math.round((x-s.x)*10),Math.round((z-s.z)*10)])
    candidates.set(id,{id,key:ring[0]*32768+ring[1],ring,base:r[2],wall,peak,kind,n:levels,
      shape,pitch,connected:true,implicit:!r[12]?.length})
  }
  const fallback=new Map()
  // Some AKV2 cells predate the insertion of primary ridge surveys.
  // Require the same signed ring, grade, wall salt and page in both cases.
  for(const second of [false,true]){
    if(second)for(const q of candidates.values())q.implicit=!q.implicit
    for(const {first,end,r} of oldEnvelopes(i,j,p,n,undefined,candidates)||[]){
      if(!r?.[12]||r[12]!==candidates.get(r[0])?.pitch)continue
      assert(!fallback.has(r[0]),'Duplicate registered skyline '+r[0])
      fallback.set(r[0],[first,end-first,shapeHash(p,n,first,end-first)])
    }
  }
  const prepared=[]
  const page=[n,size]
  for(const [,id,source,tile,profile] of items){
    if(cells&&(heldRoofs.has(id)||stackRecords(s)?.has(id))){reject(id,'survey');continue}
    if(known.has(id)){reject(id,'direct');continue}
    const r=s.b.find(r=>r[0]===id),data=checks.get(id)
    const control=source===null&&controls.get(id)
    if(source===null&&(!control||control.key!==key||tile!=='survey'))throw Error('Unknown survey control '+id)
    const review=!!control,stamp=review?pitchStamp(control.r):source
    if(!r||!data?.length||pitchStamp(r)!==stamp||r[9]||r[10]?.length||r[11]?.length||r[14]?.length||r[15]===false){
      reject(id,'stale')
      continue
    }
    const m=owner(s,r)
    if(landmark(m.x,m.z,id)){reject(id,'landmark');continue}
    const [w,h,k,levels,style,pitch]=profile
    const recalc=(wall,heights)=>{
      const row=r.slice()
      const update=[id,r[1],r[2],wall,h,r[5],k,levels,style,'',[],[],heights]
      applyFacets(i,j,[row],[n,size,[0,0,0,update,pitchStamp(r)]])
      return row
    }
    let next=recalc(w,pitch)
    if(!review&&(!dwelling(r)||!dwelling(next)||r[6]!==k||r[7]!==levels)){
      reject(id,'use')
      continue
    }
    area(m.x,m.z,165)
    const before=palette(m)
    const at=fallback.get(id)??locate(packRoofs(i,j,[before]),p,n)??locate(packRoofs(i,j,[r]),p,n)
    if(!at){reject(id,used.some(a=>a.r?.[0]===id)?'occupied':'range',r[12]?.length??0);continue}
    if(used.some(t=>at[0]<t.end&&at[0]+at[1]>t.first)){reject(id,'owned');continue}
    let why=review?null:access(m,next)
    // The eave is a datum, not a surveyed first-floor elevation. Shift
    // all plane offsets in the opposite direction to retain the original
    // entrance where possible. Check the clipped perimeter after shifting.
    if(!entries&&cells&&why?.startsWith('entry-')&&r[3]!==w&&r[3]<h-2){
      const shifted=pitch.slice()
      const amount=(w-r[3])*100
      shifted[1]+=amount
      for(let j=5;j<3+shifted[2]*3;j+=3)shifted[j]+=amount*10
      const fresh=recalc(r[3],shifted)
      const lines=edges(corners(r[1],s))
      const a=openingHeight({...m,r:next},lines),b=openingHeight({...m,r:fresh},lines)
      let diff=0
      for(const e of lines)for(const t of [0,.25,.5,.75,1,...a.bends(e),...b.bends(e)]){
        const x=e.x+(e.u-e.x)*t,z=e.z+(e.v-e.z)*t
        diff=Math.max(diff,Math.abs(a(x,z)-b(x,z)))
      }
      if(diff<=.29){
        why=access(m,fresh)
        if(!why)next=fresh
      }
    }
    if(entries){
      if(!why?.startsWith('entry-')){reject(id,'not-entry');continue}
      markEntryPitch(next[12])
      why=access(m,next)
    }
    if(why){reject(id,why);continue}
    if(r[13]?.length){
      const lines=edges(corners(r[1],s))
      const a=openingHeight(m,lines),b=openingHeight({...m,r:next},lines)
      const x=s.x+r[13][1]*.1,z=s.z+r[13][2]*.1
      if(r[13].length!==6||Math.abs(a(x,z)-b(x,z))>.115){reject(id,'fixture');continue}
    }
    const base=walk(m,data),far=sky(oldCity,data)
    const record=[...at,palette({...m,r:next}),pitchStamp(r)]
    page.push(record)
    prepared.push({m,data,base,far,next,record,review})
  }
  if(page.length<3)continue
  if(entries)extraFaces[key]=encodeFaces(page)
  else facetPages[key]=[...(facetPages[key]||page.slice(0,2)),...page.slice(2)]
  const actual=previous(i,j,p,n,size)
  applyFacets(i,j,prepared.map(q=>q.m.r),page)
  const city=outlook(raw).city
  const rows=[n,size]
  for(const {m,data,base,far,next,record,review} of prepared){
    const {id,x,z,r}=m
    assert.deepEqual(r,next)
    assert(actual.some(a=>a.first===record[0]&&a.r?.[0]===id&&same(a.r[12],r[12])))
    const near=walk(m,data),distant=sky(city,data)
    const gain=(a,b)=>Number.isFinite(a[0])&&b[0]<.225&&b[0]<a[0]*.8&&a[0]-b[0]>.049&&b[1]<.126&&b[2]<.35
    if(!gain(base,near)||!gain(far,distant)){reject(id,'surface',base,near,far,distant);continue}
    const mid=walk(m,data,1),coarse=walk(m,data,2)
    if(!gain(base,mid)||!gain(base,coarse)){reject(id,'tier',base,mid,coarse);continue}
    chosen.push({key,id,x,z,review,n:data.length,base,far,near,distant,mid,coarse})
    rows.push(record)
  }
  if(rows.length>2)final[key]=rows
}
let output='// Measured planes in NZTM. Generated with scripts/auckland/roof-facets-pack.mjs\nexport const facetPages={\n'
for(const [key,page] of Object.entries(final))output+='  '+JSON.stringify(key)+':'+JSON.stringify(page)+',\n'
output+='}\n'
writeFileSync(code,entries?cellSource(final,'entries','entryFaces'):cells?cellSource(final):output)
writeFileSync(report,JSON.stringify({chosen,skipped,counts}))
console.log(chosen.length,counts)
