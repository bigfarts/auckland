// Replay the actual worker planting and instanced tree meshes against
// the floor of every exterior approach to Auckland's railway platforms.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {plant,gardenForms} from '../src/auckland/vegetation-flora.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {connections,tread} from '../src/auckland/station-routes.js'

const {world,area}=district()
const forms=new Map(),pages=new Map()
const moved=new Set([2362652989,269962377,1662986622])
const spikes=new Set([2617879677,856196561,686780845,3968642260,2404972714,3980446308,1825906784])
let routes=0
for(const q of connections){
  if(q.hidden||q.indoor||q.void||q.subway)continue
  const {x,z,tx,tz,span,half}=q
  const X=x+tx*span,Z=z+tz*span,margin=half+14
  for(let i=Math.floor((Math.min(x,X)-margin)/60);i<=Math.floor((Math.max(x,X)+margin)/60);i++)
    for(let j=Math.floor((Math.min(z,Z)-margin)/60);j<=Math.floor((Math.max(z,Z)+margin)/60);j++){
      const k=i+'_'+j
      if(!pages.has(k))pages.set(k,{x:i*60,z:j*60,paths:[]})
      pages.get(k).paths.push(q)
    }
  routes++
}
let plants=0,candidates=0,vertices=0
for(const {x,z,paths} of pages.values()){
  area(x+30,z+30,235)
  const b=new District(world,x,z,60,0,1)
  treesIn(b)
  plants+=b.crowns.length
  for(const t of b.crowns){
    moved.delete(t.key)
    assert(!spikes.has(t.key),'Elevated hardware mistaken for a crown '+t.key)
    const X=x+t.x,Z=z+t.z,r=Math.max(t.rx,t.rz)*1.41+Math.hypot(t.dx,t.dz)*1.19+.282
    const near=[]
    for(const q of paths){
      const low=q.y+Math.min(0,q.rise)-.32,high=q.y+Math.max(0,q.rise)+2.167
      if(t.h<.37||low>t.y+t.h*1.301||high<t.y)continue
      const u=(X-q.x)*q.tx+(Z-q.z)*q.tz
      const v=(Z-q.z)*q.tx-(X-q.x)*q.tz
      if(Math.hypot(Math.max(0,-u,u-q.span),Math.max(0,Math.abs(v)-q.half))>r)continue
      near.push({q,u,v,low,high})
    }
    if(!near.length)continue
    candidates++
    const [{form,data:m}]=treePacket([t],1)
    for(const lod of [0,1,2]){
      const parts=gardenForms.has(form)?plant(form,lod,forms):crown(form,lod,forms)
      for(const [mesh,material] of parts){
        // Test the entire close mesh. At distance, ignore just the
        // transparent corners of the leaf clusters.
        const reach=material.startsWith('treeWood')?1:[1,.94,.84][lod]
        const pos=mesh.attributes.position.array
        vertices+=pos.length/3
        for(const {q,u,v,low,high} of near){
          const inner=q.half-.117
          for(let k=0;k<pos.length;k+=3){
            const a=pos[k],p=pos[k+1],e=pos[k+2]
            const y=m[13]+m[1]*a+m[5]*p+m[9]*e
            if(y<low||y>high)continue
            const dx=(m[0]*a+m[4]*p+m[8]*e)*reach,dz=(m[2]*a+m[6]*p+m[10]*e)*reach
            const side=v+dz*q.tx-dx*q.tz
            if(Math.abs(side)>inner)continue
            let d=u+dx*q.tx+dz*q.tz
            if(q.miter)d=(d-side*q.miter[0])*q.span/(q.span+(q.miter[1]-q.miter[0])*side)
            if(d<.045||d>q.span-.045)continue
            const rel=y-tread(q,d,side)
            if(rel>=-.166&&rel<=2.097)assert.fail('Plant intersects '+q.s.name+' walk '+[t.key,form,lod,X+dx,Z+dz,y])
          }
        }
      }
    }
  }
}
assert.equal(moved.size,0,'A crown replanted beside the walkway was lost')
assert(routes>630&&candidates>=48&&vertices>1300000)
console.log({routes,pages:pages.size,plants,candidates,vertices})
