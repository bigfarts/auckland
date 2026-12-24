// node test/architecture-landing.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {within} from '../src/auckland/world.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {landingLimits} from '../src/auckland/architecture-landing.js'

const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' ≠ '+b)
const p={x:0,y:.32,base:0,e:{cx:0,cz:0,nx:0,nz:1},l:-3,r:3,depth:1.46,
  width:1.49,canopy:true,count:3,run:.3}
function clip(q,hole,steps=p){
  const m={id:1}
  const r=[2,q,0,30,35,0,1]
  if(hole)r[11]=[hole]
  const h={id:2,s:{x:0,z:0},a:-8,c:8,b:-8,d:8,r}
  return landingLimits({houses:()=>[h]},m,steps)
}
// The crossing at 1.2 m cannot be detected at 21 cm or 61 cm.
{
  const a=clip([12,12,24,20,42,20,42,12])
  close(a.l,-3);close(a.r,.995)
  assert.equal(a.room,Infinity)
  // First intersect the inclined edge with the width of the tread.
  const b=clip([-20,17,20,25,20,39,-20,32])
  close(b.room,1.7+(2-.763)*.2-.065)
  const outer=[-40,-40,40,-40,40,40,-40,40]
  const hole=[-35,-20,35,-20,35,28,-35,28]
  assert.equal(clip(outer,hole),undefined)
  const c=clip(outer,[-35,-20,35,-20,35,21,-35,21])
  close(c.room,2.1-.065)
  const d=clip([12,4,15,4,15,10,12,10],null,
    {...p,l:-.779,r:.779,turn:1,originX:.779,originZ:.72,canopy:false})
  assert(d.across)
}

const {world,area}=district()
let probes=0
for(const [id,x,z] of [
  [3715204,-10960.75,467.1], // Shed at an angle to the porch
  [3945604,-123.2,4084.35],  // Return wing of the same building
  [3983020,7801.85,4821.65], // Inferred door in front of another wall
  [4005060,-1564.5,-1693.15]
]){
  area(x,z,215)
  const m=[...world.houses(x,z,1)].find(h=>h.id===id)
  assert(m)
  const f=frontage({region:world},m)
  const s=stepPlan(world,m,f),{e}=s
  close(s.x,f.door.t)
  assert(s.depth>.4&&s.r-s.l>1.45&&s.room>2.1)
  const check=(u,v,y)=>{
    const a=e.cx+u*e.nz+v*e.nx,b=e.cz-u*e.nx+v*e.nz
    for(const h of world.houses(a,b,0,true)){
      if(h.r[6]===11||h.r[6]===13)continue
      assert(!within(h.r[1],a-h.s.x,b-h.s.z,.1),'Blocked entrance '+id+' by '+h.id)
    }
    close(stoopHeight(world,m,a,b),s.base+y)
    probes++
  }
  for(let k=0;k<=20;k++)for(let j=1;j<=8;j++)
    check(s.l+.02+(s.r-s.l-.04)*k/20,s.depth*j/8,s.y)
  for(let i=0;i<s.count;i++)for(const offset of [-.49,0,.49])
    check(s.x+s.width*offset,s.depth+s.run*(i+.5),s.y-s.rise*(i+1))
}
console.log({sites:4,probes})
