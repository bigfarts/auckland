// node test/kawana.mjs [laser.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {kawana,point,east,west,kawanaCrossing} from '../src/auckland/architecture-kawana-plan.js'
import {depotAprons} from '../src/auckland/architecture-depot-plan.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {forecourts,forecourtBays} from '../src/auckland/streetscape-access.js'
import {falsePeak} from '../src/auckland/vegetation-returns.js'
import {treesIn} from '../src/auckland/forest.js'
import {roadLayers} from '../src/auckland/paving.js'
import {within} from '../src/auckland/world.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const {get,world,area}=district(),s=get('-1_-5')
const file=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=file('sheets/-1_-5'),page=file('outlook/-1_-5')
const size=raw.readUInt32LE(16),original=()=>JSON.parse(raw.subarray(-size))
const former=kawana.former.map(([id])=>id),isOld=r=>former.includes(r[0])
const old=original().b.filter(isOld),rows=kawana.units.map(q=>JSON.parse(q.record))
assert.equal(old.length,4)
for(const q of [s,unpackSheet(raw,false),unpackSheet(raw,true)]){
  assert.deepEqual(q.b.filter(kawana.unit),rows)
  assert(!q.b.some(isOld))
  for(const id of [3861477,3824424])assert(q.b.some(r=>r[0]===id))
  const addresses=q.d.filter(p=>p[2]==='18'&&p[3]==='Kawana Street')
  assert.equal(addresses.length,9)
  assert.deepEqual(rows.map(r=>addresses.filter(p=>within(r[1],p[0],p[1],.1)).length),[5,4])
}
assert(!JSON.parse(file('skyline')).skyline.some(([i,j,b])=>i===-1&&j===-5&&b.some(r=>isOld(r)||kawana.unit(r))))
for(const edit of [
  q=>q.b.find(r=>r[0]===3861477)[1][0]++,
  ...former.map(id=>q=>q.b.find(r=>r[0]===id)[7]++),
  q=>q.b.find(r=>r[0]===3824609)[9]='reported',
  q=>q.r.find(r=>r[0]===1184924021)[7][1]++,
  q=>q.r.find(r=>r[0]===1134401115)[2]++
]){
  const q=original()
  edit(q)
  const body=Buffer.from(JSON.stringify(q))
  const changed=Buffer.concat([raw.subarray(0,-size),body])
  changed.writeUInt32LE(body.length,16)
  const test=unpackSheet(changed)
  assert(!test.b.some(kawana.unit))
  assert.equal(test.b.filter(isOld).length,4)
  assert(!depotAprons(kawana,test,[]).length)
  assert(!kawanaCrossing(test,test.r.find(r=>r[0]===1184924021)))
}

const at=16+14*page.readUInt32LE(8),n=page.readUInt32LE(at),count=page.readUInt32LE(at+4)
const p=page.subarray(at+8),{city,trees}=outlook(page)
const ranges=[[42814,42836],[42836,42886],[44160,44252],[62657,62679]]
const change=()=>registeredBuildings(-1,-5,p,n,count)?.filter(q=>ranges.some(([a])=>q.first===a))??[]
assert.deepEqual(change(),ranges.map(([first,end],k)=>({first,end,r:rows[k]??null})))
for(const [a,b] of ranges){
  assert(city.index.every(q=>q<a||q>=b))
  for(const k of [a,2*n+b-1,5*n+b-1]){
    p[k]^=1
    assert(!change().length)
    p[k]^=1
  }
}
const cx=-605,cz=-5464
area(cx,cz,160)
for(let i=0;i<trees.stem.length;i+=4){
  assert(Math.hypot(trees.stem[i]+575.5,trees.stem[i+2]+5439.5)>.04)
}
const spike=[...world.trees(cx,cz,78)].find(t=>Math.hypot(t.x+575.5,t.z+5439.5)<.1)
assert(spike&&falsePeak(spike))
for(const flag of ['reference','tagged','inferred'])assert(!falsePeak({...spike,[flag]:true}))
assert(!falsePeak({...spike,h:spike.h+.2}))
const hosts=[...world.houses(cx,cz,96)].filter(h=>kawana.unit(h.r))
assert.equal(hosts.length,2)
const controls=[[12,4,15.68],[43,12,15.64],[54,19,15.45],[54,8,11.47],
  [7,14,19.02],[15,38,18.44],[11,67,19.76],[9,89,19.91],
  [44,32,18.45],[53,61,20.14],[50,90,19.94],[58,93,20.50],
  [22,27,14.53],[22,34,14.50],[22,72,15.61],[22,80,15.61],
  [36,32,14.63],[36,71,15.65],[36,79,15.69]].map(([u,v,y])=>[...point(u,v),y])
const laser=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
const obstacles=[]
for(const level of [0,1,2,3]){
  const test=rays(controls,true),extra=laser&&rays(laser,true)
  const mesh=(...args)=>{
    test.mesh(...args)
    extra?.mesh(...args)
  }
  if(level===3)mesh(city.position,city.index,-600,-5400,1/32)
  else for(const host of hosts){
    const b=new District(world,host.x-.5,host.z-.5,1,level,2)
    homes(b)
    const {parts,solids,labels}=b.finish()
    if(!level)obstacles.push(...solids)
    assert.equal(solids.length,host.id===east.id?4:0)
    assert(parts.some(q=>q.id==='urbanGlass'&&q.i.length>=72))
    assert(parts.reduce((n,q)=>n+q.i.length/3,0)<2550)
    assert(!labels.length)
    for(const q of parts){
      assert(q.p.every(Number.isFinite))
      mesh(q.p,q.i,b.ox,b.oz)
    }
  }
  assert(test.error().every(e=>e<.07),JSON.stringify(test.error()))
  if(extra){
    const e=extra.error().sort((a,b)=>a-b),med=e[Math.floor(.5*e.length)]
    const mean=e.reduce((a,b)=>a+b,0)/e.length
    console.log(level,e.length,med,mean,e[Math.floor(.95*e.length)])
    assert(Number.isFinite(mean)&&mean<.125&&med<.045)
  }
}

const clear=(x,z)=>!world.blocked(x,z,.206)&&!obstacles.some(([a,b,w,d,t])=>{
  const c=Math.cos(t),s=Math.sin(t)
  return Math.abs((x-a)*c-(z-b)*s)<w+.206&&Math.abs((x-a)*s+(z-b)*c)<d+.206
})
const own=q=>q===east.id||q===west.id
const pads=[...forecourts(world,cx,cz,96)].filter(q=>own(q.entrance))
assert.equal(pads.length,4)
for(const [id,,flat] of depotAprons(kawana,s,[])){
  assert(pads.some(q=>q.entrance===id&&q.points.every(([x,z],k)=>
    Math.hypot(x+1200-.1*flat[2*k],z+6000-.1*flat[2*k+1])<.071)))
}
const paved=(x,z)=>pads.some(q=>within(q.points.flat(),x,z))
let walked=0,prior=0,drive=0
const routes=new Set(),affected=new Set()
for(const e of world.segments(cx,cz,105)){
  if(!kawana.routes.some(([id])=>e.id===id))continue
  for(let t=.02;t<e.len;t+=.22){
    const x=e.ax+t*e.tx,z=e.az+t*e.tz
    if(Math.hypot(x-cx,z-cz)>77)continue
    routes.add(e.id)
    for(const u of [-.66,0,.66]){
      const X=x+e.tz*u,Z=z-e.tx*u
      const priorWall=old.find(r=>within(r[1],X+1200,Z+6000,.1))
      if(priorWall){
        prior++
        affected.add(priorWall[0])
        assert.equal(e.id,1184924021)
      }
      if(e.id===1184924021)drive++
      assert(clear(X,Z),JSON.stringify([e.id,X,Z]))
      walked++
    }
  }
}
console.log({walked,prior,drive,routes,affected})
assert.equal(routes.size,6)
assert(walked>6800&&drive>1460&&prior>850)
assert.deepEqual(affected,new Set([3824571,3860733,3824609]))
const lane=s.r.find(r=>r[0]===1184924021)
assert.deepEqual(kawanaCrossing(s,lane),lane[7].slice(0,4))
const paving=roadLayers(new District(world,-660,-5580,180,0,2))
const drivePaint=paving.items.find(e=>e.id===lane[0])
assert.equal(drivePaint.p.length,6)
assert.deepEqual(drivePaint.crossing,[11955,9546,11951,9637])
const keys=new Set()
let saplings=0
for(let i=-11;i<=-10;i++)for(let j=-93;j<=-92;j++){
  const block=new District(world,i*60,j*60,60,0,2)
  treesIn(block)
  for(const q of block.crowns){
    if(!q.vessel)continue
    const x=q.x+block.ox,z=q.z+block.oz
    if(Math.hypot(x+583,z+5506)>15)continue
    assert(!keys.has(q.key)&&!world.blocked(x,z,.15))
    keys.add(q.key)
    if(q.form==='verge'){
      assert(!paved(x,z))
      saplings++
    }
  }
}
assert.equal(keys.size,40)
assert.equal(saplings,3)
assert(!clear(...point(44.5,8.4)))
for(const [u,v,h] of [[39.93,12.31,7.565],[49.798,11.54,7.565],[18.136,1.39,7.957]]){
  const y=world.terrain(...point(u,v))
  assert(y<=h&&h-y<.162,JSON.stringify([u,v,y,h]))
}
const bays=[...forecourtBays(world,cx,cz,96)].filter(q=>own(q.id))
assert.equal(bays.length,51)
for(const {x,z,tx,tz,id,index} of bays)for(const u of [-1.24,0,1.24])for(const d of [-2.49,0,2.49]){
  const p=[x+tz*u+tx*d,z-tx*u+tz*d]
  assert(clear(...p)&&paved(...p),JSON.stringify([id,index,u,d,p,clear(...p),paved(...p)]))
}
for(const [a,b,c,d] of [[28,-4.97,28,102],[30.7,-4.97,30.7,102],[30.7,6.8,49.61,6.8],
  [49.798,6.8,49.798,11.2],[18.186,1.03,18.186,.145],[18.186,.145,28,.145],
  ...kawana.units.flatMap(q=>q.covers.map(([t,d])=>[29,(t+d)/2,q.wall+q.sign*.437,(t+d)/2]))]){
  for(let i=0;i<=80;i++){
    const p=point(a+(c-a)*i/80,b+(d-b)*i/80)
    assert(clear(...p)&&paved(...p),JSON.stringify([a,b,c,d,i,p,clear(...p),paved(...p)]))
  }
}
