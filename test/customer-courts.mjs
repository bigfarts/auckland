// node test/customer-courts.mjs
// Check the door coordinates from the renderer, the underlying mapped
// ground and the extra public strips from the same worker atlas.
import assert from 'node:assert/strict'
import {customerSites} from '../scripts/auckland/court_sites.mjs'
import {onPad} from '../scripts/auckland/shop_sites.mjs'
import {forecourts,accessPaths} from '../src/auckland/streetscape-access.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {propertySpans} from '../src/auckland/streetscape-fronts.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {courts,shopCrossings} from '../src/auckland/streetscape-shop-courts.js'

const keys=new Map(),issues=[]
const stats={buildings:0,faces:0,pours:0,probes:0,doors:0,clear:0,crossings:0}
const done=new Set()
for(const [[x,z]] of courts.values()){
  const i=Math.floor(x/1200),j=Math.floor(z/1200)
  keys.set(i*65536+j,[i,j])
}
const project=(p,u,v)=>[p.cx+p.nz*u+p.nx*v,p.cz-p.nx*u+p.nz*v]
for(const {id,world,m,e,missing,covered} of customerSites([...keys.values()].sort(([i,j],[a,c])=>i-a||j-c),courts)){
  const found=courts.get(id).some(([x,z])=>Math.abs(e.cx-x)+Math.abs(e.cz-z)<.002)
  if(!found)continue
  stats.faces++
  const pads=[...forecourts(world,e.cx,e.cz,5)].filter(p=>p.court&&p.entrance===id)
  if(!done.has(id)){
    done.add(id)
    stats.buildings++
    for(const p of pads){
      stats.pours++
      assert(p.points.length>=3&&Math.abs(p.nx*p.nx+p.nz*p.nz-1)<1e-6)
      const right=p.left+p.width-.13,front=p.back+p.depth-.113
      for(let u=p.left+.16;u<right;u+=.387)for(let v=.137;v<front;v+=.379){
        const [x,z]=project(p,u,v)
        if(!onPad(p,x,z))continue
        stats.clear++
        if(trunkInPath(x,z,x,z,.05,world))issues.push([id,'stem',x,z])
        if(world.blocked(x,z,.026,q=>q.id!==id&&!insideArcade(q,x,z,.026,world)))issues.push([id,'wall',x,z])
      }
    }
  }
  for(const d of missing){
    if(!pads.some(p=>onPad(p,...project(e,d.t,.61))))continue
    stats.doors++
    for(const u of [-.365,0,.365])for(const v of [.28,.571,.84,1.16,1.344]){
      const [x,z]=project(e,d.t+u,v)
      stats.probes++
      const reached=pads.some(p=>onPad(p,x,z))||covered(x,z)
      // A neighbouring wall can truncate the side of an angled lane,
      // but not the path down its middle.
      if(!reached&&(u===0||!world.blocked(x,z,.23,q=>q.id!==id&&!insideArcade(q,x,z,.23,world)))){
        issues.push([id,'gap',d.label.name,x,z,u,v])
      }
    }
  }
}
for(const id of courts.keys())if(!done.has(id))issues.push([id,'missing'])
for(const id of [3973002,3973006,3978541,3978551,-425029476])assert(!courts.has(id))
assert(courts.has(4023577)&&courts.has(3730642))

// A clipped crossing must refer to a present-day parcel of the same
// length and kind. Walk its surviving geometry to detect a gate that
// still carries rails or a panel across the threshold.
const {world,area}=district()
for(const [key,rows] of shopCrossings){
  const x=Math.round(key/8388608)/40,z=(key-Math.round(key/8388608)*8388608)/40
  area(x,z,220)
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  const lines=[...lotLines(world,b.cx,b.cz,30,1)]
  const spans=[...propertySpans(b,survey(b,31),accessPaths(b,15))]
  for(const [kind,size,a,c] of rows){
    const p=lines.find(p=>Math.abs(p.x-x)+Math.abs(p.z-z)<.01&&p.k===kind&&Math.round(p.length*100)===size)
    if(!p||c<=a||Math.max(Math.abs(a),Math.abs(c))>size*.5+1){
      issues.push([key,'parcel',kind,size,x,z])
      continue
    }
    stats.crossings++
    for(const s of spans)if(s.p===p&&s.l<c*.01-.004&&s.r>a*.01+.004)issues.push([key,'fence',x,z])
  }
}

console.log(stats)
assert.equal(stats.pours,[...courts.values()].flat().reduce((n,q)=>n+q.length-4,0))
assert.equal(stats.crossings,[...shopCrossings.values()].flat().length)
assert(stats.probes>14600&&stats.clear>360000&&stats.doors>=1000)
if(issues.length)console.log(issues.slice(0,15))
assert.equal(issues.length,0)
