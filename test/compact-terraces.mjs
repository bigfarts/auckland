// node test/compact-terraces.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {terracePages,compactTerraces,previousTerrace} from '../src/auckland/architecture-compact-terraces.js'
import {homes} from '../src/auckland/homes.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {unpackSheet} from '../src/auckland/archive.js'

const read=f=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+f+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {world,area,get}=district(),key='-9_5',s=get(key)
area(-9880,6676,189)
const coarse=unpackSheet(read('sheets/'+key))
const buf=read('outlook/'+key),k=16+14*buf.readUInt32LE(8)
const n=buf.readUInt32LE(k),size=buf.readUInt32LE(k+4),vertices=buf.subarray(k+8)
const rows=registeredBuildings(s.i,s.j,vertices,n,size)
const {city}=outlook(buf),used=new Set(city.index)
const stats={doors:0,upper:0,packed:0,samples:0}
for(const {source,span} of terracePages[key].sites){
  const id=source[0],r=s.b.find(row=>row[0]===id)
  assert.deepEqual(r.slice(0,3),source.slice(0,3))
  assert.deepEqual(r.slice(5,8),[source[5],2,2])
  assert.deepEqual(previousTerrace(key,r),source)
  assert.deepEqual(coarse.b.find(row=>row[0]===id),r)
  const [first,count,,tint]=span
  const row=rows.find(entry=>entry.first===first)
  assert.deepEqual({...row.r,5:r[5]},{...r})
  assert.equal(row.r[5],tint)
  for(let h=first;h<first+count;h++)assert(!used.has(h),'Old shed still drawn')
  const replacement=blocks([[s.i,s.j,[row.r]]])
  const peak=Math.max(...replacement.position.filter((v,k)=>k%3===1))
  assert(Math.abs(peak-(r[2]+r[4])*.1)<.11,'Wrong skyline roof '+id+' '+peak)
  stats.packed++
  const m={s,id,r,...pathBounds(r[1],.1,s.x,s.z)}
  const address=s.d.filter(([x,z])=>within(r[1],x,z,.1))
  assert.equal(address.length,1)
  const [, ,number,street]=address[0]
  const batch=new District(world,m.x-.01,m.z-.01,.02,0,1)
  const f=frontage(batch,m),d=f.door
  assert(d&&!f.garage&&f.number===number&&f.street===street)
  assert(!world.blocked(d.x+d.nx*.83,d.z+d.nz*.83,.47))
  const plan=frontagePlan(batch,m)
  assert(plan.entry&&plan.foot)
  assert(stepPlan(world,m,f).room>2.31)
  homes(batch)
  const packet=batch.finish()
  assert(packet.labels.some(q=>q[0]===number))
  stats.doors++
  const panes=packet.parts.find(p=>p.id==='housePane')
  const y=panes.p.filter((v,k)=>k%3===1)
  assert(Math.max(...y)>r[2]*.1+4.5&&Math.min(...y)<r[2]*.1+2)
  stats.upper++
  if(source[12]){
    const lines=edges(corners(r[1],s))
    const before=openingHeight({...m,r:source},lines),after=openingHeight(m,lines)
    for(const e of lines)for(let t=0;t<e.w;t+=.11){
      const x=e.x+t*e.nz,z=e.z-t*e.nx
      assert(Math.abs(before(x,z)-after(x,z))<1e-7)
      stats.samples++
    }
  }
  for(const edit of [q=>q[1][0]++,q=>q[3]++,q=>q[9]='Revised',q=>q[12]=[5,6]]){
    const changed=structuredClone(source)
    edit(changed)
    const rows=[changed]
    compactTerraces(s.i,s.j,rows)
    assert.equal(rows[0],changed)
  }
}
assert.equal(stats.doors,5)
console.log(stats)
