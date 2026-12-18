// Walk all scheduled passenger vessel layouts. Verify the same point
// remains underfoot through departures, large jumps, turns and arrivals.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {FerrySchedule} from '../src/auckland/ferry-schedule.js'
import {FerryService} from '../src/auckland/ferry-service.js'
import {shorePoint} from '../src/auckland/ferry-slips.js'
import {deckIndex} from '../src/auckland/quay-access.js'
import {ferries,passengerDecks,ferryBlocked,ferryPoint,ferryLocal} from '../src/auckland/quay-ferries.js'
import {catamaran} from '../src/auckland/quay-catamaran.js'
import {District} from '../src/auckland/batch.js'

const text=readFileSync(new URL('../Auckland-data/ferries.js',import.meta.url),'utf8')
const schedule=await new FerrySchedule(JSON.parse(gunzipSync(Buffer.from(text.split('"')[3],'base64')))).ready
const sim=await new FerryService(schedule).ready
const expected=new Set(),trials=new Map()
const key=f=>f.id+'/'+f.gate
for(const {f} of sim.paths.values())expected.add(key(f))
for(let day=schedule.first;day<=schedule.last&&trials.size<expected.size;day+=86400000){
  schedule.set(day,0)
  for(const leg of schedule.sailings){
    if(!leg.pickup||!leg.dropOff||leg.departure<5||leg.arrival>86380)continue
    const f=sim.path(leg)?.f
    if(f&&!trials.has(key(f)))trials.set(key(f),{day,leg})
  }
}
assert.deepEqual(new Set(trials.keys()),expected)
assert.ok(trials.size>=5)
const near=(a,b)=>Math.abs(a-b)<.0001
let steps=0,transfers=0,highest=0
// Cast a vertical probe through both the exterior and interior meshes.
// This catches a missing landing, an uncut cabin roof, or a fitting
// intruding on the stair even if the analytic floor is continuous.
const columns=new Map()
const cell=(u,d)=>Math.floor(u)*128+Math.floor(d)
function addFaces(p,i,id){
  for(let j=0;j<i.length;j+=3){
    const a=i[j]*3,b=i[j+1]*3,c=i[j+2]*3
    const x=p[a],z=-p[a+2],u=p[b]-x,v=-p[b+2]-z,k=p[c]-x,t=-p[c+2]-z
    const det=u*t-v*k
    if(Math.abs(det)<.00001)continue
    const y=p[a+1],A=p[b+1]-y,B=p[c+1]-y
    const tri={x,z,u,v,k,t,det,y,A,B,id}
    for(let l=Math.floor(x+Math.min(0,u,k));l<=x+Math.max(0,u,k);l++){
      for(let r=Math.floor(z+Math.min(0,v,t));r<=z+Math.max(0,v,t);r++){
        const key=cell(l,r)
        if(!columns.has(key))columns.set(key,[])
        columns.get(key).push(tri)
      }
    }
  }
}
function probe(X,Z,y,why){
  let contact=false
  for(const q of columns.get(cell(X,Z))??[]){
    const x=X-q.x,z=Z-q.z
    const a=(x*q.t-z*q.k)/q.det,b=(z*q.u-x*q.v)/q.det
    if(a<-.0001||b<-.0001||a+b>1.0001)continue
    const height=q.y+q.A*a+q.B*b-y
    if(Math.abs(height)<.132)contact=true
    assert.ok(height<.188||height>1.796,'Headroom '+why+' '+height+' '+q.id)
  }
  assert.ok(contact,'No visible floor '+why)
}
function build(f){
  columns.clear()
  for(const level of [0,1]){
    const b=new District(null,0,0,0,level,1)
    catamaran(b,{...f,x:0,z:0,r:0,c:1,s:0})
    for(const {p,n,u,i,id} of b.finish().parts){
      addFaces(p,i,id)
      assert.ok(p.every(Number.isFinite)&&n.every(Number.isFinite)&&u.every(Number.isFinite))
      assert.ok(i.every(k=>k<p.length/3))
    }
  }
}
function walk(b,path,from,to){
  const f=b.model
  assert.equal(sim.deck,from)
  let eye
  for(let i=1;i<path.length;i++){
    const [a,c]=path[i-1],[p,q]=path[i],n=Math.ceil(Math.hypot(p-a,q-c)/.051)
    for(let j=0;j<=n;j++){
      const u=a+(p-a)*j/n,d=c+(q-c)*j/n
      const [x,z]=ferryPoint(f,u,d)
      const why=[key(f),sim.deck,u,d].join(' ')
      assert.ok(!sim.blocked(x,z),'Blocked '+why)
      const y=sim.floor(x,z)
      assert.ok(Number.isFinite(y),'Missing floor '+why)
      probe(u,d,y,why)
      if(eye)highest=Math.max(highest,Math.abs(y-eye.y))
      assert.ok(highest<.101,'Abrupt step '+why)
      sim.tick(sim.day,sim.second,x,z)
      eye=sim.carry(x,z)
      assert.ok(eye&&near(eye.x,x)&&near(eye.z,z)&&near(eye.y,y),'Lost rider '+why)
      steps++
    }
  }
  assert.equal(sim.deck,to)
  for(const c of f.decks.chairs)if(c.level===to)
    assert.ok(sim.blocked(...ferryPoint(f,c.u,c.d)),'Walked through a seat')
  return eye
}

for(const {day,leg} of trials.values()){
  const gate=sim.path(leg).from,at=shorePoint(gate)
  sim.detach()
  sim.tick(day,leg.departure-4,at.x,at.z)
  const b=sim.active.find(v=>v.legId===leg.legId)
  assert.ok(sim.toggle(at.x,at.z)?.aboard)
  const f=b.model,p=f.decks,[a,c]=p.stairs
  build(f)
  const stop=f.gate>5?6.208:4.169
  const path=a.across?[[0,f.gate],[.671,f.gate],[.671,a.x],[-2.418,a.x],[-2.418,stop],[0,stop]]:
    [[0,f.gate],[0,1.321],[a.x,1.321],[a.x,stop],[0,stop]]
  const cabin=[path.at(-1),[0,p.tail-.749]]
  const q=walk(b,path,0,1)
  assert.ok(near(q.y,f.y+p.mid))
  walk(b,cabin,1,1)
  walk(b,cabin.reverse(),1,1)
  walk(b,[...path].reverse(),1,0)
  let eye=walk(b,path,0,1)
  if(c){
    const top=[path.at(-1),[0,6.449],[c.x,6.449],[c.x,2.237],[0,2.237],[0,p.tail-1.138]]
    eye=walk(b,top,1,2)
    assert.ok(near(eye.y,f.y+p.top))
    walk(b,[...top].reverse(),2,1)
    eye=walk(b,top,1,2)
  }
  const [u,d]=ferryLocal(f,eye.x,eye.z)
  for(const t of [leg.departure+4,(leg.arrival+leg.departure)/2,leg.arrival+1]){
    sim.tick(day,t,eye.x,eye.z)
    eye=sim.carry(eye.x,eye.z)
    const m=sim.active.find(v=>v.legId===leg.legId).model
    const [x,z]=ferryPoint(m,u,d)
    assert.ok(near(eye.x,x)&&near(eye.z,z)&&near(eye.y,m.y+(c?p.top:p.mid)))
    assert.ok(!sim.blocked(x,z))
    transfers++
  }
  assert.equal(sim.toggle(eye.x,eye.z)?.aboard,false)
  assert.equal(sim.deck,0)
}
console.log(trials.size,'passenger layouts,',steps,'walking samples,',transfers,
  'moving deck checks,',Math.ceil(highest*100),'cm maximum rise.')


// Moored boats use the previous physical level rather than a rider id.
// Ascend and descend each access route before returning to its gangway.
const surface=deckIndex(passengerDecks())
let moored=0
for(const f of ferries){
  const {decks:p,gate,side}=f,[a,b]=p.stairs
  build(f)
  const reached=a.across?4.169:6.208
  const points=[[side*(f.w+.146),gate],[0,gate]]
  if(a.across){
    if(f.id==='queensN')points.push([0,2.829])
    points.push([.671,points.at(-1)[1]],[.671,a.x],[-2.418,a.x],[-2.418,reached])
  }else points.push([0,1.321],[a.x,1.321],[a.x,reached])
  points.push([0,reached],[0,p.tail-.749])
  if(b)points.push([0,6.449],[b.x,6.449],[b.x,2.237],[0,2.237],[0,p.tail-1.138])
  let reachedTop=false,y=surface(...ferryPoint(f,...points[0]))
  points.push(...points.slice(0,-1).reverse())
  for(let i=1;i<points.length;i++){
    const [u,d]=points[i-1],[v,e]=points[i]
    const n=Math.ceil(Math.hypot(v-u,e-d)/.051)
    for(let j=0;j<=n;j++){
      const q=u+(v-u)*j/n,t=d+(e-d)*j/n,[x,z]=ferryPoint(f,q,t)
      const next=surface(x,z,y),why=[f.id,q,t,y].join(' ')
      assert.ok(!ferryBlocked(x,z,false,y),'Moored obstruction '+why)
      assert.ok(Number.isFinite(next)&&Math.abs(next-y)<.167,'Moored step '+why)
      if(Math.abs(q)<f.w-f.sill-.018)probe(q,t,next,why)
      y=next
      if(near(y,f.y+(b?p.top:p.mid)))reachedTop=true
      moored++
    }
  }
  assert.ok(reachedTop,'Did not reach the top deck '+f.id)
  assert.ok(near(surface(...ferryPoint(f,0,gate)),f.y))
}
console.log(ferries.length,'moored layouts,',moored,'walking samples.')
