import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {bridgeOffices,officeFloor} from '../src/auckland/architecture-link-office-plan.js'
import {officeDeck} from '../src/auckland/architecture-link-bridge.js'

const {world,area}=district()
area(1740,124,255)
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  gardenSteps:{at(){return -Infinity}}
})
const checks=[]
for(const o of bridgeOffices){
  const m=[...world.houses(o.x,o.z,31,true)].find(m=>m.id===o.id)
  const ring=corners(m.r[1],m.s)
  const route=world.bridges.at(...o.point(o.u,1),26,o.y2)
  assert.equal(route.route.id,o.link)
  const counts=[]
  const builder=level=>new District(world,1710,89,101,level,1)
  for(const level of [0,1,2]){
    const b=builder(level)
    commercial(b,m,ring,edges(ring),m.r[2]*.1,null,m.r[5])
    assert(officeDeck(b,route))
    let n=0
    const data=b.finish()
    for(const {p,i,u} of data.parts){
      assert(p.every(Number.isFinite)&&u.every(Number.isFinite))
      assert(i.every(t=>t<p.length/3))
      n+=i.length/3
    }
    counts.push(n)
  }
  const b=builder(0)
  let samples=0,rise=0,penetration=-Infinity
  for(const offset of [-.42,-.23,0,.243,.421]){
    const start=({60:8.34,72:11.94,76:12.475,2:8.517})[o.number]
    const end=o.end+.03
    const steps=390
    for(const back of [0,1]){
      let prior=null
      for(let i=0;i<=steps;i++){
        const v=start+(end-start)*(back?steps-i:i)/steps
        const u=o.u+offset-(o.number===60?Math.min(1,Math.max(0,(v-2.6)/4))*1.97:0)
        const [x,z]=o.point(u,v),[a,c]=toVilla(x,z)
        const h=app.floor(a,c,prior)
        assert(!app.blocked(a,c,prior),'Blocked office '+[o.number,u,v])
        if(prior!==null)rise=Math.max(rise,Math.abs(h-prior))
        if(v<o.start)assert(Math.abs(h+home.alt-o.deck(u,v))<.002)
        samples++
        if(v<o.start||officeFloor(x,z)!=null){
          const q=groundAt(b,x,z)+.132-h-home.alt
          penetration=Math.max(penetration,q)
        }
        prior=h
      }
    }
  }
  assert(rise<.186,'Abrupt tread at '+o.number)
  assert(quantize(penetration)<0,'Terrain enters bridge at '+o.number)
  assert(counts[0]<19000&&counts[1]<5000&&counts[2]<2200)
  for(const side of [-1,1]){
    const q=toVilla(...o.point(o.u+side*(o.half-.116),1))
    assert(app.blocked(...q,o.y2-home.alt),'Rail should be solid at '+o.number)
  }
  const door=toVilla(...o.point(o.u,o.end-.301))
  assert(app.blocked(...door,o.y2-home.alt),'Glass doors must stay shut at '+o.number)
  checks.push({number:o.number,samples,counts,rise:quantize(rise),clearance:quantize(-penetration)})
}
function quantize(t){return Math.round(t*1e4)/1e4}
console.log('Measured office links',checks)
