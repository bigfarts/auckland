// node test/village-terrace.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {previousTerrace,compactTerraces} from '../src/auckland/architecture-compact-terraces.js'
import {formerSites,installPassages} from '../src/auckland/architecture-renewed.js'
import {spanSite} from '../src/auckland/architecture-span-plan.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const key='5_3',id=-169263485759,old=3970141,main=3971014
const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=read('sheets'),original=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
const {get,area,world}=district(),s=get(key),bare=unpackSheet(raw)
const pick=(q,x=id)=>q.b.find(r=>r[0]===x)
const r=pick(s),shed=pick(original,old),site=spanSite(r)
assert.deepEqual(r,pick(bare))
assert(!pick(bare,old)&&!pick(s,old)&&shed)
assert.equal(site.source[6],1)
assert.deepEqual(r.slice(6,9),[7,2,0])
assert.deepEqual(previousTerrace(key,r),site.source)
assert(!s.d.some(([x,z])=>[r,shed].some(q=>within(q[1],x,z,.1))))
const context={b:s.b.slice(),r:s.r,d:s.d}
// Reinsert in original order so the active signatures are identical.
context.b.splice(original.b.findIndex(a=>a[0]===old),0,shed)
function check(mutator,drop=false){
  const copy={b:structuredClone(context.b),r:structuredClone(context.r),d:structuredClone(context.d)}
  mutator(copy)
  installPassages(s.i,s.j,copy)
  assert.equal(!pick(copy,old),drop)
}
check(()=>{},true)
check(v=>pick(v,old)[4]++)
check(v=>pick(v,old).push('Survey'))
check(v=>pick(v)[1][3]++)
check(v=>pick(v,main)[1][0]++)
check(v=>v.r.find(a=>a[0]===98991079)[7][0]++)
check(v=>v.d.push([980,271,'221','Abbotts Way']))
for(const f of [q=>q[1][0]++,q=>q[4]++,q=>q[8]++,q=>q.push('new')]){
  const old=structuredClone(site.source),now=structuredClone(r)
  f(old)
  f(now)
  const rows=[old]
  compactTerraces(s.i,s.j,rows)
  assert.equal(rows[0],old)
  assert(!spanSite(now))
}

const buf=read('outlook'),k=16+buf.readUInt32LE(8)*14
const n=buf.readUInt32LE(k),length=buf.readUInt32LE(k+4),p=buf.subarray(k+8)
const rows=registeredBuildings(s.i,s.j,p,n,length)
const [,,first,count]=formerSites(s.i,s.j).find(r=>r[0]===old)
const altered=(bytes,a)=>registeredBuildings(s.i,s.j,bytes,n,length).find(v=>v.first===a)
const {city}=outlook(buf),used=new Set(city.index)
for(const [a,b] of [[first,count],site.span]){
  const q=rows.filter(v=>v.first<a+b&&v.end>a)
  assert.equal(q.length,1)
  if(a===first)assert.equal(q[0].r,null)
  else assert.equal(spanSite(q[0].r),site)
  for(let i=a;i<a+b;i++)assert(!used.has(i))
  const corrupt=Buffer.from(p)
  corrupt[a]^=1
  assert(!altered(corrupt,a))
}

const lines=q=>edges(corners(q[1],s))
const a=lines(r),v=lines(pick(s,main))
for(const [i,j] of [[0,65],[1,64],[5,66]]){
  assert.deepEqual([a[i].x,a[i].z,a[i].u,a[i].v],[v[j].u,v[j].v,v[j].x,v[j].z])
}
const {origin:[x,z],axis:[c,t],front,piers,recess}=site.terrace
const pt=(u,v)=>[s.x+x+c*u-t*v,s.z+z+t*u+c*v]
const m={s,r,id,...pathBounds(r[1],.1,s.x,s.z)}
area(m.x,m.z,160)
const blocked=([x,z])=>world.blocked(x,z,.22,q=>!insideArcade(q,x,z,.22,world))
for(const u of piers)assert(blocked(pt(u,front)))
for(let u=25;u<=45;u+=.12){
  assert(!blocked(pt(u,front+1.26)))
  assert(blocked(pt(u,front+recess+.11)))
  assert(!blocked(pt(u,front-1.31)))
}
assert(!blocked([s.x+980,s.z+269]))
const hits=[...piers.map(u=>pt(u,front)),pt(26,-12),pt(35,-14.5),pt(44,-10)]
const near=[]
for(let level=0;level<3;level++){
  const b=new District(world,m.x-.01,m.z-.01,.02,level,2)
  homes(b)
  const out=b.finish()
  const ray=rays(hits,'levels')
  for(const q of out.parts){
    assert(q.p.every(Number.isFinite)&&q.u.every(Number.isFinite)&&q.n.every(Number.isFinite))
    ray.mesh(q.p,q.i,b.ox,b.oz)
  }
  near.push(ray.error())
  assert(out.parts.some(q=>q.id==='urbanGlass'))
}
const ray=rays(hits.map(([u,v])=>[u-s.x-600,v-s.z-600]),'levels')
ray.mesh(city.position,city.index,0,0,1/32)
for(const a of [...near,ray.error()]){
  for(let k=0;k<a.length;k++)assert(Math.abs(a[k]-(k<4?42.894:41.64))<.033)
}
console.log({piers:piers.length,front,near:near[0],packed:ray.error()})
