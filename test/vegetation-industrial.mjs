// node test/vegetation-industrial.mjs --all
// Walk each industrial verge after fitting loading pads and footways.
// Include residential connectors where a shed and house share an edge.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {hash,nearSegment} from '../src/auckland/world.js'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {vergeLanes} from '../src/auckland/streetscape-verge.js'
import {restoredWalks} from '../src/auckland/streetscape-walkway.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import data from '../src/auckland/vegetation-industrial-data.js'

const {world,area}=district()
const full=process.argv.includes('--all')
const focus=[[-1649,-9958],[-7606,-49826],[-5981,-25789],[12509,11559],[12972,36797]]
const stands=new Map(),geometries=new Map()
for(const [page,encoded] of Object.entries(data)){
  const [i,j]=page.split('_').map(Number),d=Buffer.from(encoded,'base64')
  assert.equal(d.length%7,0)
  for(let p=0;p<d.length;p+=7){
    const x=i*1200+.025*d.readUInt16LE(p),z=j*1200+.025*d.readUInt16LE(p+2)
    if(!full&&!focus.some(([u,v])=>Math.hypot(x-u,z-v)<26))continue
    const a=60*Math.floor(x/60),b=60*Math.floor(z/60),tag=a+','+b
    if(!stands.has(tag))stands.set(tag,{a,b,keys:new Set()})
    stands.get(tag).keys.add(hash(x,z,63367))
  }
}

let plants=0,woodson=0,probes=0
const labels=new Set()
for(const {a,b,keys} of stands.values()){
  const block=new District(world,a,b,60,0,1)
  area(block.cx,block.cz,251)
  treesIn(block)
  const site=new PlantingSite(block)
  for(const t of block.crowns){
    if(!keys.has(t.key))continue
    const x=a+t.x,z=b+t.z,r=Math.max(t.rx,t.rz)
    assert.ok(site.inBerm(x,z,true)&&!site.paved(x,z))
    assert.ok(site.clearOfPaths(x,z,r)&&site.clearOfWalls(x,z,r))
    assert.ok(Math.abs(t.y-groundAt(block,x,z))<.006)
    assert.ok(!block.crowns.some(o=>o!==t&&!o.deck&&Math.hypot(t.x-o.x,t.z-o.z)<.41))
    if(Math.abs(x+1649.5)<1.3&&z< -9952&&z> -9962.1)woodson++
    plants++
    const road=world.roadAt(x,z,14,p=>p.k>=3&&p.k<=8&&!(p.flags&6))
    assert.ok(road&&road.d>road.road.half+r)
    labels.add(road.road.name)
    // Check the transformed mesh against all close traffic and walking
    // edges. A change of heading at a junction needs a larger clear zone.
    const edges=[]
    for(const line of world.segments(x,z)){
      if(line.flags&6)continue
      if(line.k<=8&&Math.abs(line.tx*road.road.tx+line.tz*road.road.tz)<.78)
        assert.ok(nearSegment(x,z,line.ax,line.az,line.bx,line.bz)>(line.half+4.3)**2)
      if(line.k!==17)edges.push(line)
      if(line.k===12)edges.push(...restoredWalks(world,line))
      if(line.k>=3&&line.k<=8&&line.flags&768)edges.push(...vergeLanes(line))
    }
    const nearby=edges.filter(p=>nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<(p.half+1.66*r)**2)
    if(!nearby.length)continue
    const [{data:m,form}]=treePacket([t],1)
    for(const [g] of plant(form,0,geometries)){
      const p=g.attributes.position.array
      for(let k=0;k<p.length;k+=3){
        const u=x+m[0]*p[k]+m[4]*p[k+1]+m[8]*p[k+2]
        const v=z+m[2]*p[k]+m[6]*p[k+1]+m[10]*p[k+2]
        for(const e of nearby){
          probes++
          assert.ok(nearSegment(u,v,e.ax,e.az,e.bx,e.bz)>Math.max(0,e.half-.06)**2)
        }
      }
    }
  }
}
assert.ok(plants>(full?750:34)&&woodson>=9)
assert.ok(labels.size>(full?65:2))
console.log({blocks:stands.size,streets:labels.size,plants,woodson,probes})
