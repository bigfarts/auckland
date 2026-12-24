// Fit a deeper, supported return or a measured wall/lip pair to
// unchanged plans. All other wall offsets keep their previous values.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {join} from 'node:path'
import {district} from '../../test/district.mjs'
import {pathBounds,within} from '../../src/auckland/world.js'
import {dripStrips} from '../../src/auckland/architecture-drip-strips.js'
import {dripRecord,innerWalls,serviceFree,joinReturns,dripInset} from '../../src/auckland/architecture-dripline.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import {shelter} from '../../src/auckland/architecture-overhang.js'
import {partyLevel} from '../../src/auckland/architecture-household.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {corners,edges,eaveCorners} from '../../src/auckland/roofs.js'
import {clearance,verify,protectedPlan} from './eave-site.mjs'

const [file,outlines,output,report]=process.argv.slice(2)
const reserved=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]] of JSON.parse(readFileSync(join(outlines,name+'.json'))))reserved.add(id)
}
const groups=new Map()
for(const [key,id,j,stamp,kind,depth,cover] of JSON.parse(readFileSync(file))){
  if(reserved.has(id))continue
  if(!groups.has(key))groups.set(key,new Map())
  const page=groups.get(key)
  if(!page.has(id))page.set(id,[])
  page.get(id).push({j,stamp,kind,depth,cover:cover??undefined})
}
for(const k in dripStrips)delete dripStrips[k]
const {world,area,get}=district()
const stats={pages:0,plans:0,newPlans:0,newEdges:0,grid:0,lip:0,pair:0,width:0},log=[]

function projection(m,plan,standard){
  const {sides,path}=plan
  eaveCorners(sides)
  joinReturns(sides,standard)
  for(let i=0;i<sides.length;i++){
    const e=sides[i]
    if(!e.coverDepth&&!sides[(i+1)%sides.length].coverDepth&&!sides[(i+sides.length-1)%sides.length].coverDepth)continue
    const d=e.coverDepth??standard
    const a=e.x+e.left[0]*d,b=e.z+e.left[1]*d
    const c=e.u+e.right[0]*d,f=e.v+e.right[1]*d
    if((c-a)*e.nz-(f-b)*e.nx<.46)return false
    const n=Math.ceil(e.w/.45)
    for(let k=0;k<=n;k++){
      const x=a+(c-a)*k/n,z=b+(f-b)*k/n
      if(within(path,x,z)||world.blocked(x,z,.172,q=>q.id!==m.id))return false
    }
  }
  return true
}

function pack(rows){
  const bytes=[]
  const uint=n=>{
    assert(n>0&&n<0x80000000&&Number.isInteger(n))
    while(n>127){bytes.push((n&127)|128);n>>>=7}
    bytes.push(n)
  }
  let previous=0
  for(const {id,stamp,detail} of rows.sort((a,b)=>a.id-b.id)){
    uint(id-previous)
    previous=id
    for(let i=0;i<32;i+=8)bytes.push(stamp>>i&255)
    const mask=detail.reduce((n,q,j)=>q?n|1<<j:n,0)
    uint(mask)
    for(const q of detail)if(q){
      const d=q.depth,w=q.cover
      const code=d===.343?1:d===.414?2:d===dripInset?3:Math.round(d*100)
      assert(code>=1&&code<128)
      bytes.push(code|(w?128:0))
      if(w)bytes.push(Math.round(w*100))
    }
  }
  return Buffer.from(bytes).toString('base64')
}

for(const [key,page] of groups){
  const s=get(key),atlas=new Map(s.b.map(r=>[r[0],r])),solar=solarPage(s.x,s.z)
  const entries=[]
  let ready=false
  for(const [id,rows] of page){
    const r=atlas.get(id)
    if(!r||r[1].length>40||r[7]>2||r[8]!==1&&r[8]!==2||bandSurvey(r)||recoverRoof(r)!==r)continue
    const m={s,r,id,...pathBounds(r[1],.1,s.x,s.z)}
    const ring=corners(r[1],s),lines=edges(ring)
    if(protectedPlan(m,ring,lines,solar))continue
    const stamp=pitchStamp(r)
    const old=dripRecord(m)?.mask??0
    if(!ready){area(s.x+600,s.z+600,750);ready=true}
    const f=frontage({region:world},m,lines)
    if(!f||serviceFree(lines,f,old)!==old||schoolBuilding(m,world)||shelter(m,world,lines,f)||
       lines.some(e=>partyLevel(e,f.neighbours)!=null))continue
    const detail=[]
    let mask=old
    for(const q of rows){
      const bit=1<<q.j
      if(q.j>=lines.length||q.stamp!==stamp&&!(q.kind==='grid'&&old&bit))continue
      if(serviceFree(lines,f,bit)!==bit||!clearance(world,m,lines,q.j))continue
      detail[q.j]=q
      const next=mask|bit
      if(!verify(world,m,lines,next,detail)){
        delete detail[q.j]
        continue
      }
      if(detail.some(d=>d?.cover)){
        const plan=innerWalls(lines,next,detail)
        if(!projection(m,plan,.209)||!projection(m,plan,.576)){
          delete detail[q.j]
          continue
        }
      }
      mask=next
    }
    if(!detail.some(Boolean))continue
    entries.push({id,stamp,mask,detail})
    stats.plans++
    if(!old)stats.newPlans++
    for(const q of detail)if(q){
      const earlier=old&1<<q.j?dripInset:0
      if(!earlier)stats.newEdges++
      stats[q.kind]++
      log.push([key,id,q.j,q.kind,q.depth,q.cover,earlier])
    }
  }
  if(!entries.length)continue
  stats.pages++
  dripStrips[key]=pack(entries)
  const clone={...s}
  for(const {id,mask,detail} of entries){
    const observed=dripRecord({s:clone,id,r:atlas.get(id)})
    assert.equal(observed?.mask,mask)
    for(const q of detail)if(q){
      const check=observed.detail[q.j]
      assert(Math.abs(check.depth-q.depth)<1e-7&&Math.abs((check.cover??0)-(q.cover??0))<1e-7)
    }
  }
  if(stats.pages%100===0)console.error(stats.pages,stats.plans)
}
const js=['// Inward surface transitions and classified laser strips. See eave-lines.md.',
  'export const dripStrips={',...Object.keys(dripStrips).sort().map(k=>'  "'+k+'":"'+dripStrips[k]+'",'),'}',''].join('\n')
console.log({...stats,bytes:js.length,gzip:gzipSync(js).length})
writeFileSync(output,js)
writeFileSync(report,JSON.stringify(log))
