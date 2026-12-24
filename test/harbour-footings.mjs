import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {District} from '../src/auckland/batch.js'
import {oldBase} from '../src/auckland/coastal-mesh.js'
import {bridgePoint} from '../src/auckland/crossing.js'

const returns=process.argv.includes('--survey')?JSON.parse(readFileSync(0,'utf8')):null
const origin=bridgePoint(999.5,1.23)
for(const level of [0,1,2]){
  const size=[60,120,240][level],ox=Math.floor(origin[0]/size)*size,oz=Math.floor(origin[1]/size)*size
  const b=new District(null,ox,oz,size,level,1)
  oldBase(b)
  const {p,i}=b.finish().parts.find(g=>g.id==='tidalConcrete')
  function top(x,z){
    let height=-Infinity
    for(let j=0;j<i.length;j+=3){
      const a=i[j]*3,c=i[j+1]*3,d=i[j+2]*3
      const dx=x-ox-p[a],dz=z-oz-p[a+2]
      const ux=p[c]-p[a],uz=p[c+2]-p[a+2],vx=p[d]-p[a],vz=p[d+2]-p[a+2]
      const det=ux*vz-uz*vx
      if(Math.abs(det)<1e-8)continue
      const u=(dx*vz-dz*vx)/det,v=(dz*ux-dx*uz)/det
      if(u<0||v<0||u+v>1)continue
      height=Math.max(height,p[a+1]+u*(p[c+1]-p[a+1])+v*(p[d+1]-p[a+1]))
    }
    return height
  }
  // Medians of the end groups and the low east connecting strip.
  for(const [s,r,h] of [[-2,-19,.62],[4,-19,.61],[-2,-9,.60],[4,-9,.58],[-2,16,.61],[1,16,.68],[4,16,.63]]){
    assert(Math.abs(top(...bridgePoint(999.5+s,1.23+r))-h)<.015)
  }
  for(const [r,h] of [[-19,-.36],[-9,-.56],[17.38,-.65]]){
    assert(Math.abs(top(...bridgePoint(1000.5,1.23+r))-h)<.035)
  }
  assert.equal(top(...origin),-Infinity)
  if(returns){
    assert.equal(returns.length,105)
    const errors=returns.map(([x,z,y])=>Math.abs(top(x,z)-y))
    const close=errors.filter(e=>e<.13).length
    const median=errors.sort((a,b)=>a-b)[52]
    console.log({level,close,median})
    assert(close>=89&&median<.055)
  }
}
console.log('The intertidal remains have separate caps and submerged bases at all levels')
