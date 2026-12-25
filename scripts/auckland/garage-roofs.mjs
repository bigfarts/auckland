import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {isDeepStrictEqual as same} from 'node:util'
import {archivedSpans,locate,roofChecks} from './roof-facet-mesh.mjs'
import {district} from '../../test/district.mjs'
import {frontage} from '../../src/auckland/architecture-front.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'
import {facetPages} from '../../src/auckland/architecture-facet-data.js'
import {applyFacets} from '../../src/auckland/architecture-facet-plan.js'
import {outlook} from '../../src/auckland/outlook-build.js'
import {archived,owner} from './roof-halls-mesh.mjs'
import {packRoofs} from './packed-roofs.mjs'
import {previous} from './roof-spans.mjs'
import {shedFaces} from '../../src/auckland/architecture-garage-roof-data.js'
import {encodeFaces,cellSource} from './roof-cell-table.mjs'

// Rebuild without allowing existing revised heights to influence the baseline.
for(const key of Object.keys(shedFaces))delete shedFaces[key]
const [inputName,out]=process.argv.slice(2)
const input=readFileSync(inputName,'utf8').trim().split('\n').map(q=>JSON.parse(q))
const {world,area,get}=district()
const {palette,walk,sky}=roofChecks(world)
const known=new Set(Object.values(facetPages).flatMap(p=>p.slice(2).map(q=>q[3][0])))
const chosen=[],skipped=[]
const counts={}
const reject=(id,why,...extra)=>{
  skipped.push([id,why,...extra])
  counts[why]=(counts[why]||0)+1
}

function access(m,row){
  const f=h=>frontage({region:world},h)
  const a=f(m),b=f({...m,r:row})
  if(!a||!b||a.shutters||b.shutters||a.court||b.court)return 'custom'
  if(a.period!=='shed'||b.period!=='shed')return 'style'
  const frame=q=>q?[q.x,q.z,q.nx,q.nz,q.w,q.y]:null
  const doors=q=>[q.front,q.garage,q.service,q.door].map(frame)
  if(!same(doors(a),doors(b)))return 'entry'
  const e=edges(corners(row[1],m.s)),h=openingHeight({...m,r:row},e)
  for(const p of [b.garage,b.service,b.door])if(p){
    if(!Number.isFinite(p.y))return 'sill'
    for(let u=-4;u<=4;u++){
      const x=p.x+p.nz*u*p.w/8,z=p.z-p.nx*u*p.w/8
      if(h(x,z)-p.y<1.99)return 'height'
    }
  }
}

const final={}
let idx=0
for(const [key,items] of Object.entries(Object.groupBy(input,line=>line[0]))){
  if(idx++%30===0)console.log(idx,chosen.length,skipped.length)
  const s=get(key)
  if(!s){for(const [,id] of items)reject(id,'missing');continue}
  const {i,j}=s
  // Keep the same decoded sheet throughout this trial. The district
  // fixture drops old tiles when an adjacent sheet is requested, so
  // the world can otherwise point to an unmodified copy during a fit.
  function focus(x,z){
    area(x,z,150)
    assert(world.tiles.has(key))
    world.tiles.set(key,s)
  }
  let old
  try{old=archived(key)}catch(e){
    if(e.code!=='ENOENT'&&e.code!=='ERR_ASSERTION')throw e
    for(const [,id] of items)reject(id,'archive')
    continue
  }
  const {p,n,size,raw}=old
  const active=new Map(s.b.map(r=>[r[0],r]))
  const used=previous(i,j,p,n,size)
  let city
  const candidates=new Map()
  for(const [,id,stamp,[wall,peak,pitch],,detail] of items){
    const r=active.get(id)
    // A second acquisition can invalidate an existing pitch, provided
    // it is still the original signed outline, floor, wall and roof.
    const prior=detail[1]==='date'&&r?.[12]?.length&&r[12][0]!==-32768&&pitchStamp(r.slice(0,9))===stamp
    if(!r||!prior&&pitchStamp(r)!==stamp||r[6]!==9||r[7]!==1||r[9]||
       r[10]?.length||r[11]?.length||r[13]?.length||r[14]?.length||r[15]===false||known.has(id)){
      reject(id,'stale',r&&pitchStamp(r),stamp)
      continue
    }
    const ring=corners(r[1],s).flatMap(([x,z])=>[Math.round((x-s.x)*10),Math.round((z-s.z)*10)])
    candidates.set(id,{id,key:ring[0]*32768+ring[1],ring,base:r[2],wall,peak,kind:9,n:1,shape:1,pitch,connected:true,implicit:!r[12]?.length})
  }
  const fallback=archivedSpans(i,j,p,n,candidates)

  const page=[n,size],prepared=[]
  for(const [,id,,[w,h,pitch],data,detail] of items) {
    if(!candidates.has(id))continue
    const r=active.get(id),m=owner(s,r)
    focus(m.x,m.z)
    const at=fallback.get(id)??locate(packRoofs(i,j,[palette(m)]),p,n)??locate(packRoofs(i,j,[r]),p,n)
    if(!at){reject(id,'range');continue}
    if(used.some(t=>at[0]<t.end&&at[0]+at[1]>t.first)){reject(id,'owned');continue}
    const next=[id,r[1],r[2],w,h,r[5],9,1,1,'',[],[],pitch]
    const why=access(m,next)
    if(why){reject(id,why);continue}
    city??=outlook(raw).city
    const base=walk(m,data),far=sky(city,data)
    const before=r.slice()
    const record=[...at,palette({...m,r:next}),pitchStamp(r)]
    page.push(record)
    prepared.push({m,data,base,far,next,record,before,detail})
  }
  if(prepared.length===0)continue
  shedFaces[key]=encodeFaces(page)
  const actual=previous(i,j,p,n,size)
  applyFacets(i,j,prepared.map(q=>q.m.r),page)
  const revised=outlook(raw).city
  const rows=[n,size]
  for(const {m,data,base,far,next,record,before,detail} of prepared){
    const {id,x,z,r}=m
    if(!same(r[12],next[12])||r[3]!==next[3]||
       !actual.some(a=>a.first===record[0]&&a.r?.[0]===id&&same(a.r[12],r[12]))){
      reject(id,'link')
      continue
    }
    focus(x,z)
    const near=walk(m,data),distant=sky(revised,data)
    const gain=(a,b)=>Number.isFinite(a[0])&&b[0]<.179&&b[0]<a[0]*.77&&a[0]-b[0]>.073&&b[2]<.327
    if(!gain(base,near)||!gain(far,distant)){reject(id,'surface',base,near,far,distant);continue}
    const mid=walk(m,data,1),coarse=walk(m,data,2)
    if(!gain(base,mid)||!gain(base,coarse)){reject(id,'tier',base,mid,coarse);continue}
    chosen.push({key,id,x,z,coarseStamp:before[12]?.length?pitchStamp(before.slice(0,9)):null,n:data.length,base,far,near,distant,
      mid,coarse,detail,prior:before.slice(3,5),current:r.slice(3,5)})
    rows.push(record)
  }
  if(rows.length>2)final[key]=rows
}
const coarse={}
for(const row of chosen)if(row.coarseStamp)(coarse[row.key]??={})[row.id]=row.coarseStamp
writeFileSync(out+'.json',JSON.stringify({chosen,skipped,counts}))
assert.equal(skipped.length,0,'Inspect the stale record or changed approach in '+out+'.json')
writeFileSync(out+'.js',cellSource(final,'garages','shedFaces')+
  'export const shedBaseStamps='+JSON.stringify(coarse)+'\n')
console.log(chosen.length,'garage profiles in',Object.keys(final).length,'sheets')
