// Rendered kerb, the walking surface and the lane coordinates should
// agree even on overlapping bridge widths or at a turning ramp.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {bridgeMeshes} from '../src/auckland/bridges.js'
import {spanWays} from '../src/auckland/terrain-span-geometry.js'
import {pavementY,pavementEdge,laneOffsets} from '../src/auckland/terrain-sidewalk-data.js'

const {world,area}=district()
const deck=world.bridges,ways=spanWays(deck)
const nodes=new Map()
for(const [id,r] of ways)for(const s of r.segments)for(const p of [s.a,s.b]){
  const key=Math.round(p.x*20)+'/'+Math.round(p.z*20)
  if(!nodes.has(key))nodes.set(key,new Map())
  nodes.get(key).set(id,p.y)
}
let links=0
for(const [key,entries] of nodes){
  if(entries.size<2||![...entries.keys()].some(id=>pavementY.has(id)))continue
  const h=[...entries.values()]
  assert(Math.max(...h)-Math.min(...h)<.0011,'Landing gap at '+key)
  links++
}
assert(links>=87)
for(const [id,[l,r]] of laneOffsets){
  const way=ways.get(id)
  assert((l+r)/Math.max(1,way.lanes)>=2425)
  assert(Math.abs(way.lining.centre-way.lining.half+l*.001)<1e-6)
  assert(Math.abs(way.lining.centre+way.lining.half-r*.001)<1e-6)
}
function xyz({a,b},t,r){
  const x=a.x+(b.x-a.x)*t+(a.nx+(b.nx-a.nx)*t)*r
  const z=a.z+(b.z-a.z)*t+(a.nz+(b.nz-a.nz)*t)*r
  return [x,z,a.y+(b.y-a.y)*t]
}
const checks=new Set([1122814565,1561483506,964808199,1222393465,717822410,1147282486])
const blocks=new Map()
function surfaces(s){
  const i=Math.floor(s.x/60),j=Math.floor(s.z/60),key=i*32768+j
  if(!blocks.has(key)){
    area(s.x,s.z,130)
    const b=new District(world,i*60,j*60,60,0,1)
    bridgeMeshes(b)
    blocks.set(key,districtHeights([b]))
  }
  return blocks.get(key)
}
let length=0,steps=0,paint=0,walking=0,rays=0,maxGrade=0,minRise=1,minClear=1
for(const [id,[road,side]] of pavementEdge){
  const w=ways.get(id),line=laneOffsets.get(road)
  assert.equal(w.roadBelow,road)
  assert.equal(w.kerbSide,-side)
  for(const s of w.segments){
    maxGrade=Math.max(maxGrade,Math.abs(s.a.y-s.b.y)/s.d)
    length+=s.d
    for(const t of [.09,.28,.5,.72,.91]){
      const edge=-(w.half+.04)*side
      const [x,z,y]=xyz(s,t,edge)
      const h=deck.at(x,z,-99,null,.002,{id:road})
      if(h){
        minRise=Math.min(minRise,y-h.height)
        assert(y-h.height>.045,'Submerged kerb at '+[id,x,z])
        steps++
        if(line){
          minClear=Math.min(minClear,Math.abs(h.off)-line[h.off>0?1:0]*.001)
          paint++
        }
      }
      const [u,v]=xyz(s,t,edge+side*.139)
      const top=deck.at(u,v,-99,h?.height??y+.052,.001)
      // At a shared end the next road can be higher. The selected
      // surface must never switch to a lower lane underneath the kerb.
      assert(top&&top.height>=y-.015&&top.height<=y+(h ? .015 : .108),
        'Kerb crossing at '+[id,u,v,y,top?.height])
      walking++
      if(!checks.has(id))continue
      const [a,b]=xyz(s,t,edge+side*.083)
      let kerb=false,surface=false
      surfaces(s)(a,b,(material,Y)=>{
        if(material==='kerb'&&Math.abs(Y-y-.059)<.008)kerb=true
        if(material==='path'&&Math.abs(Y-y-.052)<.008)surface=true
      })
      assert(kerb&&surface,'No rendered kerb at '+[id,a,b])
      rays++
    }
  }
}
for(const [id,offsets] of [[846248018,[1105741485,-1]],[951678061,[1210677124,1]]]){
  const [road,side]=offsets
  const w=ways.get(id)
  let n=0
  for(const s of w.segments)for(const t of [.09,.28,.5,.72,.91]){
    const [x,z,y]=xyz(s,t,-side*(w.half+.04))
    const h=deck.at(x,z,-99,null,.002,{id:road})
    // Exclude the extrapolated 0.86 m navigation margin before the road.
    if(!h||h.dist<0)continue
    assert(y>h.height+.041,'Split kerb at '+[id,x,z,y,h.height])
    const line=laneOffsets.get(road)
    assert(Math.abs(h.off)-line[h.off>0?1:0]*.001>.08,'Split line at '+[id,x,z])
    n++
  }
  assert(n>5)
}
assert(length>2050&&steps>=2040&&maxGrade<.127&&paint>1900&&minClear>.108&&rays>=290)
console.log({length,steps,links,maxGrade,walking,minRise,paint,minClear,rays})
