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
import {pot} from '../src/auckland/vegetation-entry-boxes.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {spanPlants,eastRimReturn,spanSite} from '../src/auckland/architecture-span-plan.js'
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
for(const [i,j] of [[0,65],[1,64],[2,63],[3,62],[4,61],[14,66]]){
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
const {posts}=site.terrace.east
for(const q of posts)assert(blocked(pt(...q)),q)
for(let u=68.2;u<84;u+=.05){
  assert(!blocked(pt(u,-15.09)),u)
  assert(blocked(pt(u,-14.21)),u)
}
for(let u=48;u<58;u+=.05){
  assert(blocked(pt(u,-18.85)))
  assert(!blocked(pt(u,-19.78)))
}
const path=s.r.find(q=>q[0]===134493421)[7]
let cleared=0
for(let j=2;j<path.length;j+=2)for(let a=0;a<1;a+=.01){
  const u=s.x+(path[j-2]*(1-a)+path[j]*a)*.05
  const v=s.z+(path[j-1]*(1-a)+path[j+1]*a)*.05
  if(u<m.a-1||u>m.c+1||v<m.b-9||v>m.d+1)continue
  assert(!blocked([u,v]))
  cleared++
}
assert(cleared>900)
const hits=[...piers.map(u=>pt(u,front)),...posts.map(p=>pt(...p)),pt(26,-12),pt(35,-14.5),pt(44,-10)]
for(const p of [[50,-16.91],[62,-18.48],[72,-8.41],[83,-11.73],[94.05,-23.55],[103.31,-15.28]])hits.push(pt(...p))
const all=new District(world,6960,3780,120,0,2)
const trees=Array.from(correctedTrees(all))
for(const key of [1501045990,507634653,1304221922,784233506,336643421,2553425429]){
  assert(!trees.some(t=>t.key===key))
}
const sample={x:7026.5,z:3836.5,h:5.2}
assert(eastRimReturn(sample,world))
assert(!eastRimReturn({...sample,h:5.4},world))
assert(!eastRimReturn(sample,{at:()=>({b:[site.source]})}))
spanPlants(all,pot)
assert.equal(all.crowns.length,13)
for(const crown of all.crowns){
  const x=all.ox+crown.x,z=all.oz+crown.z
  assert(!within(r[1],x-s.x,z-s.z,.1))
  assert(Math.abs(crown.y-all.ground(x,z))<.17)
}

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
  // One continuous horizontal surface including the five colour
  // panels, with every triangle facing up and no decal overlap.
  const plaster=out.parts.find(q=>q.id==='plaster')
  let area=0
  for(let i=0;i<plaster.i.length;i+=3){
    const a=plaster.i[i]*3,c=plaster.i[i+1]*3,d=plaster.i[i+2]*3,P=plaster.p
    if([a,c,d].some(k=>Math.abs(P[k+1]-41.64)>.0001))continue
    const twice=(P[c+2]-P[a+2])*(P[d]-P[a])-(P[c]-P[a])*(P[d+2]-P[a+2])
    assert(twice>0)
    area+=twice*.5
  }
  assert(Math.abs(area-845.28)<.002,area)
  // Both upper rail faces meet at the turn between the two decks.
  // Check the mesh vertices on the top edge of the handrail.
  const paint=out.parts.find(q=>q.id==='paint')
  let joined=0
  for(let i=0;i<paint.p.length;i+=3){
    const [x,y,z]=paint.p.slice(i,i+3)
    if(Math.hypot(x+b.ox-6989.458,y-42.648,z+b.oz-3870.121)<.002)joined++
  }
  assert(joined>=2)
  near.push(ray.error())
  assert(out.parts.some(q=>q.id==='urbanGlass'))
}
const ray=rays(hits.map(([u,v])=>[u-s.x-600,v-s.z-600]),'levels')
ray.mesh(city.position,city.index,0,0,1/32)
for(const a of [...near,ray.error()]){
  for(let k=0;k<a.length;k++)assert(Math.abs(a[k]-(k<piers.length+posts.length?42.894:41.64))<.033,[k,a[k]])
}
console.log({piers:posts.length+piers.length,front,cleared,crowns:all.crowns.length,returns:hits.length})
