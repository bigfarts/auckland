// Register exact AKV2 wall ranges for measured low waterfront buildings.
// Written before fitting the street and far shells. Never take over a
// different building or a previously claimed range.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {homes,roofColour} from '../../src/auckland/homes.js'
import {corners,edges} from '../../src/auckland/roofs.js'
import {frontage,addresses} from '../../src/auckland/architecture-front.js'
import {oldEnvelopes} from '../../src/auckland/architecture-recovery-far.js'
import {outlook} from '../../src/auckland/outlook-build.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {owner,archived} from './roof-halls-mesh.mjs'
import {rays} from './roof-compound-surface.mjs'
import {previous} from './roof-spans.mjs'

const checking=process.argv.includes('--check')
const path='src/auckland/coastal-storage-data.js'
const {world,get,area}=district()
const pages={}
const rows=readFileSync(0,'utf8').trim().split('\n').map(line=>JSON.parse(line))
assert.equal(new Set(rows.map(a=>a[1])).size,3)
let count=0,street=0,far=0
for(const [key,id,base,ring,h,faces,[R,G,B],samples] of rows){
  const s=get(key),{i,j}=s,{raw,n,p,size}=archived(key)
  const source=s.b.find(r=>r[0]===id),m=owner(s,source)
  area(m.x,m.z,80)
  const outline=corners(source[1],s),lines=edges(outline)
  const local=outline.flatMap(([x,z])=>[Math.round((x-s.x)*10),Math.round((z-s.z)*10)])
  assert.deepEqual(local,ring)
  const original=[id,source[1],base,32,50,0,1,1,1]
  const tint=roofColour((R<<16)|(G<<8)|B)
  const adjusted=[id,source[1],base,Math.floor(Math.min(...h)/100),Math.ceil(Math.max(...h)/100),tint,9,1,3]
  const updated=source[6]===9
  assert.deepEqual(source,updated?adjusted:original)
  const before={...m,r:original}
  assert(!hasEntry(before)&&!measuredSides(before))
  const f=frontage({region:world},before,lines)
  assert(f&&!f.number&&!f.service&&!f.garage&&!f.wing&&!f.units?.length)
  const radius=Math.max(...outline.map(([x,z])=>Math.hypot(x-m.x,z-m.z)))+9
  for(const a of addresses(world,m.x,m.z,radius))assert(Math.hypot(a.x-m.x,a.z-m.z)>radius)
  const plan={id,key:ring[0]*32768+ring[1],base,ring,wall:32,peak:50,kind:1,n:1,shape:1,pitch:[],implicit:true}
  const matches=oldEnvelopes(i,j,p,n,undefined,new Map([[id,plan]]),undefined,undefined,undefined,undefined)
  const spans=matches?.filter(a=>a.r?.[0]===id)
  assert.equal(spans?.length,1)
  const [{first,end}]=spans
  const prior=previous(i,j,p,n,size).filter(a=>a.first<end&&a.end>first)
  assert.equal(prior.length,+updated)
  if(updated)assert.deepEqual(prior[0],{first,end,r:source})
  const page=pages[key]??=[n,size]
  page.push([first,end-first,shapeHash(p,n,first,end-first),adjusted,h,faces])
  const centres=samples.map(([u,v,y])=>[u+.5,v+.5,y])
  const walking=rays(centres,'levels'),packed=rays(centres,'levels')
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  homes(b)
  for(const part of b.finish().parts)walking.mesh(part.p,part.i,b.ox-s.x,b.oz-s.z)
  const {city}=outlook(raw)
  packed.mesh(city.position,city.index,600,600,1/32)
  const error=a=>a.error().reduce((v,y,k)=>v+Math.abs(y-samples[k][2]),0)
  const near=error(walking),sky=error(packed)
  assert(Number.isFinite(near+sky))
  if(checking)assert(updated&&Math.max(near,sky)<samples.length*.05)
  count+=samples.length;street+=near;far+=sky
  console.log(id,samples.length,'held, walking and AKV2 m',near/samples.length,sky/samples.length)
}
console.log(count,'held, walking and AKV2 m',street/count,far/count)
const file='// LINZ 2024 surfaces. Boat use © OpenStreetMap contributors, ODbL 1.0. See coastal-storage.md.\n'+
  'export const storageRanges='+JSON.stringify(pages)+'\n'
if(checking)assert.equal(readFileSync(path,'utf8'),file)
else writeFileSync(path,file)
