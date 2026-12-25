// Eastern continuation of Twin Parks Rise. Replay both sheet orders,
// real street edges, crossings and private entrances near the bends.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {vergeLanes} from '../src/auckland/streetscape-verge.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {variableSeal} from '../src/auckland/streetscape-path-fit.js'
import {streetAxes} from '../src/auckland/streetscape-axes.js'

const {get,world,area}=district(),west=get('15_18'),east=get('16_18')
const app=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),traffic:{used:false},trains:{},marina:{},mat:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
const twin=460139116,north=629450350,captain=634041280,melgran=629450345
const row=(s,id)=>s.r.find(q=>q[0]===id)[7]
const points=(s,id)=>row(s,id).map((n,i)=>n+(i%2?s.z:s.x)*20)
const includes=(p,x,z)=>p.some((n,i)=>!(i%2)&&n===x&&p[i+1]===z)
for(const [u,v,ids]of [
  [19272.25,21993.15,[captain,twin]],
  [19294.95,21969.95,[634041279,twin]],
  [19357.55,21897.95,[melgran,twin,1009503933]],
  [19377.75,21874.70,[twin,north]],
  [19387.65,21861.20,[north,629450357]]
]){
  for(const id of ids)assert(includes(points(east,id),Math.round(u*20),Math.round(v*20)))
}

// The road runs overlap beyond the 8 m seal collars. Neither clip
// should depend on loading its neighbour for the active side to fit.
let seam=0
for(const [id,z,count]of [[captain,21954.87,2],[twin,22028.31,3],[melgran,21872.92,5]]){
  assert.deepEqual(points(west,id).slice(-count*2),points(east,id).slice(0,count*2))
  const axis=q=>q.id===id
  for(let j=-6;j<=6;j+=.1){
    const d=s=>sealDistance({at:()=>s},19200,z+j,5)
    seam=Math.max(seam,Math.abs(d(east)-d(west)))
  }
  for(const sign of [-1,1]){
    const x=19200+sign*.01
    area(x,z,.005)
    assert.equal(world.tiles.size,1)
    const sample=()=>{
      const hit=world.roadAt(x,z,.25,axis,true)
      assert(hit&&hit.d<.03)
      return [-2,0,2].map(d=>[app.floor(...toVilla(x,z+d)),sealDistance(world,x,z+d,5)])
    }
    const solo=sample()
    area(x,z,1)
    assert.equal(world.tiles.size,2)
    assert.deepEqual(sample(),solo)
    for(let d=-2;d<=2;d+=.5){
      const h=t=>app.floor(...toVilla(19200+t,z+d))
      assert(Math.abs(h(.05)-h(-.05))<.04)
    }
  }
}
assert(seam<.05)

const x=19341,z=21910,r=125,ids=streetAxes['16_18'].ways.map(a=>a[0])
area(x,z,360)
for(const [id,u,v,span]of [
  [twin,19310,21952.66,7.95],[twin,19326.4,21933.78,8],
  [twin,19341.16,21916.8,7.95],[twin,19369.04,21884.72,7.9],
  [north,19393.25,21840,6],[north,19393.11,21830,6],
  [north,19392.64,21817,6],[melgran,19308.8,21869.14,8],
  [melgran,19323,21871.8,8],[melgran,19338.18,21880.98,8],
  [captain,19245.02,21963.56,8],[captain,19255.39,21973.04,8]
]){
  const hit=world.roadAt(u,v,.26,q=>q.id===id,true)
  assert(hit&&variableSeal(hit.road),'missed control '+[id,u,v,hit?.d])
  const {tx,tz}=hit.road
  for(const d of [-span*.5,span*.5]){
    const delta=sealDistance(world,u+tz*d,v-tx*d)
    assert(Math.abs(delta)<.26,'kerb control '+[u,v,d,delta])
  }
}

function atEntrance(x,z){
  return east.throughWalks.some(([ax,az,bx,bz,w])=>{
    const n=Math.hypot(bx-ax,bz-az),u=(bx-ax)/n,v=(bz-az)/n
    const t=(x-ax)*u+(z-az)*v,d=(z-az)*u-(x-ax)*v
    return t>-.3&&t<n+.3&&Math.abs(d)<w
  })
}
let roads=0,walks=0,entries=0
for(const q of world.segments(x,z,220)){
  if(!ids.includes(q.id)||!variableSeal(q))continue
  for(const p of [q,...vergeLanes(q)]){
    const n=Math.ceil(Math.hypot(p.bx-p.ax,p.bz-p.az)/.2)
    for(let j=0;j<=n;j++){
      const u=p.ax+(p.bx-p.ax)*j/n,v=p.az+(p.bz-p.az)*j/n
      if(u<19237||v<21816||v>22012||u>19423)continue
      const d=sealDistance(world,u,v)
      if(p===q){
        assert(d< -1.1)
        roads++
      }else{
        if(d<.5){
          assert(atEntrance(u,v),'footway on live road '+[u,v,d])
          entries++
        }
        walks++
      }
      assert(!world.blocked(u,v,.32))
      assert(!trunkInPath(u,v,u,v,.42,world))
    }
  }
}
assert(roads>2600&&walks>3700&&entries>100)
const b=new District(world,x-r,z-r,2*r,0,1)
const homes=[...world.houses(x,z,r)].filter(m=>frontagePlan(b,m)?.paths?.length)
assert(homes.length>=24)
const drive=frontagePlan(b,homes.find(m=>m.id===-180292217501)).drive
assert(drive&&!drive.joined&&Math.abs(drive.ax-19278.43)<.025)
const drives=accessPaths(b,6).filter(p=>p.drive&&!p.joined&&Math.hypot(p.bx-x,p.bz-z)<r&&
  world.roadAt(p.bx,p.bz,12,q=>ids.includes(q.id),true))
assert(drives.length>=4)
for(const p of drives)assert(sealDistance(world,p.bx,p.bz)<.2)
console.log('Melgran and Twin Parks Rise',{roads,walks,entries,seam})
