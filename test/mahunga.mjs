// node test/mahunga.mjs [laser.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {mahunga,point} from '../src/auckland/architecture-mahunga-plan.js'
import {depotAprons} from '../src/auckland/architecture-depot-plan.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {puhiRings} from '../src/auckland/maungawhau-court-plan.js'
import {accessPaths,forecourts,forecourtBays} from '../src/auckland/streetscape-access.js'
import {within} from '../src/auckland/world.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const {get,world,area}=district(),s=get('3_8')
const file=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=file('sheets/3_8'),page=file('outlook/3_8')
const current=s.b.find(mahunga.unit)
assert(current)
for(const q of [s,unpackSheet(raw,false),unpackSheet(raw,true)]){
  assert.deepEqual(q.b.filter(mahunga.unit),[current])
  assert(!q.b.some(r=>r[0]===4161649))
  assert(q.b.some(r=>r[0]===4076293))
  assert(q.b.some(r=>r[0]===4162826))
  assert(q.d.some(p=>p[2]==='13'&&p[3]==='Mahunga Drive'&&within(current[1],p[0],p[1],.1)))
}
assert(!JSON.parse(file('skyline')).skyline.some(([i,j,r])=>i===3&&j===8&&r.some(q=>q[0]===4161649||mahunga.unit(q))))
const size=raw.readUInt32LE(16)
for(const edit of [
  q=>q.b.find(r=>r[0]===4076293)[1][0]++,
  q=>q.b.find(r=>r[0]===4161649)[7]++,
  q=>q.b.find(r=>r[0]===4161649)[9]='updated',
  q=>q.r.find(r=>r[0]===613114609)[7][1]++,
  q=>q.r.find(r=>r[0]===1511159898)[2]++
]){
  const q=JSON.parse(raw.subarray(-size))
  edit(q)
  const body=Buffer.from(JSON.stringify(q))
  const changed=Buffer.concat([raw.subarray(0,-size),body])
  changed.writeUInt32LE(body.length,16)
  const test=unpackSheet(changed)
  assert(!test.b.some(mahunga.unit))
  assert(test.b.some(r=>r[0]===4161649))
  assert(!depotAprons(mahunga,test,[]).length)
}

const at=16+14*page.readUInt32LE(8),n=page.readUInt32LE(at),count=page.readUInt32LE(at+4)
const p=page.subarray(at+8),city=outlook(page).city
const change=()=>registeredBuildings(3,8,p,n,count)?.filter(q=>q.r&&mahunga.unit(q.r))??[]
assert.deepEqual(change(),[{first:40882,end:40904,r:current}])
assert(city.index.every(q=>q<40882||q>=40904))
for(const k of [40882,2*n+40899,5*n+40903]){
  p[k]^=1
  assert(!change().length)
  p[k]^=1
}
area(3780,9810,150)
const host=[...world.houses(3780,9810,96)].find(q=>q.id===current[0])
const controls=[[12,1,13.76],[20,7,13.36],[8,11,16.02],[33,12,16.09],
  [24,23,16.89],[39,27,16.57],[8,35,16.03],[48,26,13.81],[49,34,13.89]]
  .map(([u,v,h])=>[...point(u,v),h])
const laser=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
let obstacles
for(const level of [0,1,2,3]){
  const test=rays(controls,true),extra=laser&&rays(laser,true)
  const mesh=(...args)=>{
    test.mesh(...args)
    extra?.mesh(...args)
  }
  if(level===3)mesh(city.position,city.index,4200,10200,1/32)
  else{
    const b=new District(world,host.x-.5,host.z-.5,1,level,2)
    homes(b)
    const {parts,solids,labels}=b.finish()
    if(!level)obstacles=solids
    assert.equal(solids.length,8)
    assert(parts.some(q=>q.id==='urbanGlass'&&q.i.length>=48))
    assert(parts.reduce((n,q)=>n+q.i.length/3,0)<3450)
    assert(!labels.length)
    for(const q of parts){
      assert(q.p.every(Number.isFinite))
      mesh(q.p,q.i,b.ox,b.oz)
    }
  }
  assert(test.error().every(e=>e<.052),JSON.stringify(test.error()))
  if(extra){
    const e=extra.error().sort((a,b)=>a-b),med=e[Math.floor(.5*e.length)]
    const mean=e.reduce((a,b)=>a+b,0)/e.length
    console.log(level,e.length,med,mean,e[Math.floor(.95*e.length)])
    assert(Number.isFinite(mean)&&mean<.112&&med<.045)
  }
}

const clear=(x,z,include)=>!world.blocked(x,z,.206,include)&&!obstacles.some(([a,b,w,d,t])=>{
  const c=Math.cos(t),s=Math.sin(t)
  return Math.abs((x-a)*c-(z-b)*s)<w+.206&&Math.abs((x-a)*s+(z-b)*c)<d+.206
})
const pads=[...forecourts(world,3780,9810,65)].filter(q=>q.entrance===current[0])
assert.equal(pads.length,2)
for(const [id,,flat] of depotAprons(mahunga,s,[])){
  assert(pads.some(q=>q.entrance===id&&q.points.every(([x,z],k)=>
    Math.hypot(x-3600-.1*flat[2*k],z-9600-.1*flat[2*k+1])<.071)))
}
const paved=(x,z)=>pads.some(q=>within(q.points.flat(),x,z))
const cuts=accessPaths(new District(world,3720,9760,145,0,2)).garageCuts
assert.equal(cuts.length,2)
for(const cut of cuts){
  const b=new District(world,3720,9760,145,0,2)
  const events=[]
  for(const rings of puhiRings(s))for(const ring of rings){
    events.push(...kerbOutline(b,s.x,s.z,ring,ring!==rings[0],[cut],[]).events)
  }
  assert.equal(events.length,1)
  assert(events[0].w>cut.half)
  const {ax,az,bx,bz}=cut
  const dist=Math.hypot(bx-ax,bz-az)
  for(const u of [-.86,0,.86])for(let j=0;j<=16;j++){
    const x=ax+(bx-ax)*j/16+u*cut.half*(bz-az)/dist
    const z=az+(bz-az)*j/16-u*cut.half*(bx-ax)/dist
    assert(clear(x,z),JSON.stringify([x,z]))
    assert(paved(x,z)||world.roadAt(x,z,.15,q=>q.id===613114609))
  }
}
let walked=0,prior=0
for(const e of world.segments(3780,9810,80)){
  if(!mahunga.routes.some(([id])=>e.id===id))continue
  for(let t=.02;t<e.len;t+=.22){
    const x=e.ax+t*e.tx,z=e.az+t*e.tz
    if(Math.hypot(x-3780,z-9810)>41)continue
    for(const u of [-.66,0,.66]){
      const X=x+e.tz*u,Z=z-e.tx*u
      // Eight points on the northern return of the service aisle
      // already touch the corner of 4076293. Keep its plan unchanged.
      const old=e.id===1428432986&&world.blocked(X,Z,.206,m=>m.id===4076293)
      if(old)prior++
      assert(clear(X,Z,old?m=>m.id!==4076293:null),JSON.stringify([e.id,x,z]))
      walked++
    }
  }
}
assert(walked>1200)
assert.equal(prior,8)
const bays=[...forecourtBays(world,3780,9810,64)].filter(q=>q.id===current[0])
assert.equal(bays.length,1)
for(const {x,z,tx,tz} of bays)for(const u of [-1.24,0,1.24])for(const d of [-2.49,0,2.49]){
  const p=[x+tz*u+tx*d,z-tx*u+tz*d]
  assert(clear(...p)&&paved(...p))
}
for(const [a,b,c,d] of [[57,11.1,44.42,11.1],[44.42,11.1,44.42,6.4],[44.42,6.4,33.94,6.4],
  [6.03,3.42,48,3.42],[14.63,1.29,14.63,8.61],[33.94,.26,33.94,8.61],
  [47.7,21.46,47.7,21.8]]){
  for(let i=0;i<=80;i++){
    const p=point(a+(c-a)*i/80,b+(d-b)*i/80)
    assert(clear(...p)&&paved(...p),JSON.stringify([a,b,i]))
  }
}
for(const [u,v,h] of [[47.7,22.11,6.744],[50.74,32.54,7.412]]){
  const ground=world.terrain(...point(u,v))
  assert(h>ground&&h-ground<.15)
}
console.log({walked})
