import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {treesIn} from '../src/auckland/forest.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {bandSite,platformFloor} from '../src/auckland/architecture-bandstands-plan.js'
import {parkStage} from '../src/auckland/architecture-bandstands.js'
import {oldTram,oldStages} from '../src/auckland/architecture-bandstands-shell.js'
import {tram,tramApproach,shelterApron,screenWalls,cover} from '../src/auckland/architecture-tram-plan.js'
import {dwelling,frontage} from '../src/auckland/architecture-front.js'
import {trafficLights} from '../src/auckland/traffic-lights.js'
import {streetParking} from '../src/auckland/parking.js'

import {galleryClearance} from '../src/auckland/streetscape-cover.js'

const {world,area}=district()
const [x,z,a]=tram.axis
const pt=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
const uv=(X,Z)=>[(X-x)*Math.cos(a)+(Z-z)*Math.sin(a),(Z-z)*Math.cos(a)-(X-x)*Math.sin(a)]
area(x,z,210)
const m=[...world.houses(x,z,18)].find(m=>m.id===tram.id)
const {r}=m
const moved=[r[0],r[1],r[2]+1]
assert.equal(bandSite(r),tram)
assert(!bandSite(moved))
assert(!dwelling(r))
assert(!frontage({region:world},m))
assert.equal(platformFloor(...pt(0,.8),world),tram.deck)
assert.equal(platformFloor(...pt(0,3.2),world),null)
assert.equal(platformFloor(...pt(0,.8),{at:()=>({b:[moved]})}),null)
const walls=screenWalls(r)
assert.equal(walls.length,2)
for(const wall of walls){
  assert.equal(wall.length,7)
  assert(Math.abs(wall[0][0])>6.5&&Math.abs(wall[0][0])<7)
  assert(wall[0][1]>2.32&&wall[0][1]<2.53)
}
const line=[5,0,'',[402,1994,407,1996,410,1999,412,2003,413,2008,412,2012,410,2016]]
const updated=structuredClone(line)
updated[3][3]++
const trial={b:[moved],l:[line,updated,[5,11,'brick',line[3]]]}
tramApproach(trial)
assert.equal(trial.l.length,3)
trial.b=[structuredClone(r)]
tramApproach(trial)
assert.equal(screenWalls(trial.b[0]).length,1)
assert.equal(trial.l.length,2)
assert.equal(trial.l[0],updated)
let apron
const g={save(){},restore(){},transform(){},fillRect(...q){apron=q}}
shelterApron(g,{region:{at:()=>({b:[moved]})}},'path')
assert(!apron)
shelterApron(g,{region:world},'path')
assert(apron[0]<-6.5&&apron[0]+apron[2]>6.9&&Math.abs(apron[1]+apron[3]-5.97)<.01)
assert.equal(g.fillStyle,'path')

// The quadratic is checked against measured bins, not just its limits.
for(const [v,h] of [[2.83,75.48],[3.47,75.55],[3.79,75.55],[4.11,75.45],[4.59,75.36],[4.91,75.28]])
  assert(Math.abs(cover(v)-h)<.071)

const counts=[]
let peak,obstacles
for(const level of [0,1,2,0]){
  const b=new District(world,Math.floor(m.x)-1,Math.floor(m.z)-1,3,level,1)
  if(counts.length===3)homes(b)
  else assert(parkStage(b,r))
  let cost=0,high=0,low=Infinity,tip=0,back=0
  const {parts,solids}=b.finish()
  for(const {p,i,n,u,id} of parts){
    assert(i.every(k=>k<p.length/3)&&p.every(Number.isFinite)&&u.every(Number.isFinite))
    assert(!['urbanGlass','housePane','retailGlass','siding'].includes(id))
    cost+=i.length/3
    for(let k=0;k<p.length;k+=3){
      const [s,t]=uv(p[k]+b.ox,p[k+2]+b.oz)
      const h=p[k+1]
      assert(Math.hypot(n[k],n[k+1],n[k+2])>=124)
      high=Math.max(high,h)
      if(Math.abs(s)<1.125&&t>.68&&t<2.56&&h>tram.deck+.1)low=Math.min(low,h)
      if(id==='roof'&&t>4.71)tip=Math.max(tip,t)
      if(id==='roof'&&t< -2.51)back=Math.max(back,h)
    }
  }
  assert(low>tram.deck+1.905&&low<tram.deck+2.83)
  assert(Math.abs(tip-4.903)<.01&&Math.abs(back-76.52)<.01)
  assert(high>77.58&&high<78.071)
  peak??=high
  assert.equal(peak,high)
  obstacles??=solids
  assert.deepEqual(obstacles,solids)
  counts.push(cost)
  for(let j=-15;j<=15;j++)for(let k=0;k<=24;k++){
    const [u,v]=pt(j*.07,k*.101+.132)
    assert(groundAt(b,u,v)+.136<tram.deck)
  }
}
assert.equal(counts.pop(),counts[0])
assert(counts.every((v,i)=>v<[17700,12000,4200][i]))
const b=new District(world,1200,180,60,0,1)
homes(b)
treesIn(b)
streetscape(b)
trafficLights(b)
streetParking(b)
const solids=b.obstacles
const ctx={w:world,b}
assert.equal(galleryClearance(ctx,...pt(0,4.89)),75.052)
assert.equal(galleryClearance(ctx,...pt(-3.41,4.89)),Infinity)
const posts=solids.filter(([x,z,w,d])=>{
  const [u,v]=uv(x,z)
  return w<.049&&d<.049&&Math.abs(u)<6&&v>3.03
})
assert.equal(posts.length,1)
const [postX,postZ]=posts[0]
const [postU,postV]=uv(postX,postZ)
assert(postU< -3.307&&postV>4.62)
assert.equal(galleryClearance(ctx,postX,postZ),Infinity)
const position={}
const walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  groups:new Map([[1,{solids}]]),reindex:true,ready:[],stats:{compile:0},
  view:{camera:{position}},gardenSteps:{rebuild(){},at(){return -Infinity}}
})
walker.apply()
let samples=0,rise=0
function walk(line){
  for(const path of [line,line.slice().reverse()]){
    let prior=null
    for(let j=1;j<path.length;j++){
      const [a,b]=path[j-1],[c,d]=path[j]
      const n=Math.ceil(Math.hypot(c-a,d-b)*20)
      for(let i=0;i<=n;i++){
        const u=a+(c-a)*i/n,v=b+(d-b)*i/n
        const [x,z]=toVilla(...pt(u,v))
        const h=walker.floor(x,z,prior)
        if(prior!==null){
          rise=Math.max(rise,Math.abs(h-prior))
          assert(!walker.blocked(x,z,prior),'Path blocked '+[u,v])
        }
        position.x=x
        position.z=z
        prior=h
        samples++
      }
    }
  }
}
for(const v of [3.03,3.54,4.27,4.55,5.46])walk([[-8.5,v],[8.5,v]])
for(const d of [-.87,-.28,0,.28,.87])walk([[d,4.61],[d,.75]])
for(const s of [-1,1]){
  for(const d of [-.145,0,.145])walk([[5.65*s,4.36],[5.65*s,1.653+d],[5.142*s,1.653+d]])
  for(const [u,v] of [[1.743,2.388],[3.204,1.22],[4.572,1.63]])
    assert(walker.blocked(...toVilla(...pt(s*u,v)).slice(0,2)))
}
assert(rise<.164,'Largest step '+rise)
for(const wall of walls)for(const [u,v] of wall)assert(walker.blocked(...toVilla(...pt(u,v)).slice(0,2)))
assert(walker.blocked(...toVilla(...pt(0,.057)).slice(0,2)))

// Keep the independent Domain range on the same historical page.
const file=new URL('../Auckland-data/outlook/1_0.js',import.meta.url)
const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
const start=16+raw.readUInt32LE(8)*14,p=raw.subarray(start+8)
const n=raw.readUInt32LE(start),len=raw.readUInt32LE(start+4)
const prior=oldStages(1,0,p,n,len,null)
const rows=oldTram(1,0,p,n,len,prior)
assert.equal(rows.length,prior.length+1)
assert.equal(oldTram(1,0,p,n,len,rows),rows)
assert.equal(oldTram(1,0,p,n+1,len,prior),prior)
const {first,end}=rows.find(q=>q.platform===tram)
const city=outlook(raw,false).city
assert(city.index.every(k=>k<first||k>=end))
const far=blocks([[1,0,[r]]]),xyz=new Set()
for(const k of city.index)if(k>=n)xyz.add([...city.position.subarray(3*k,3*k+3)].join(','))
let high=0
for(let k=0;k<far.position.length;k+=3){
  const q=far.position
  const pos=[q[k]-1800,q[k+1],q[k+2]-600]
  high=Math.max(high,q[k+1])
  assert(xyz.has(pos.map(s=>Math.round(s*32)).join(',')))
}
assert(Math.abs(high-peak)<.081)
p[first]^=1
assert.equal(oldTram(1,0,p,n,len,prior),prior)
console.log({samples,rise,counts,peak,packed:far.index.length/3})
