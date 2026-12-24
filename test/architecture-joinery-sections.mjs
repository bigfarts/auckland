// node test/architecture-joinery-sections.mjs
// Probe the emitted mesh with back-face culling. An open edge, reversed
// lip or levelling the underside of the sill must not pass unnoticed.
import assert from 'node:assert/strict'
import {Ray,Triangle,Vector3} from '../vendor/three/three.core.js'
import {withSeed} from '../src/mesh.js'
import {District} from '../src/auckland/batch.js'
import {recessedWindow} from '../src/auckland/architecture-casements.js'
import {doorOpening,entrance} from '../src/auckland/architecture-joinery.js'
import {entryDoor} from '../src/auckland/architecture-entry-doors.js'

const v=(...args)=>new Vector3(...args)
function surface({p,n,i}){
  const triangles=[]
  for(let k=0;k<i.length;k+=3){
    const t=new Triangle(...i.slice(k,k+3).map(j=>v().fromArray(p,3*j)))
    const normal=t.getNormal(v())
    assert(normal.dot(v().fromArray(n,3*i[k]))>.999,'invalid section')
    triangles.push(t)
  }
  return (origin,direction=v(0,0,-1))=>{
    const ray=new Ray(origin,direction),point=v()
    let closest=Infinity,hit
    for(const {a,b,c} of triangles){
      if(!ray.intersectTriangle(a,b,c,true,point))continue
      const d=origin.distanceToSquared(point)
      if(d<closest){closest=d;hit=point.clone()}
    }
    assert(hit,'open edge at '+origin.toArray())
    return hit
  }
}

// A horizontal ray across the jamb must encounter one inside face,
// including where the reveal transitions to moulded trim.
function checkJamb(b,{l,r},depths=[-.017,.006,.019,.053]){
  const point=v()
  for(const side of [-1,1])for(const z of depths){
    const ray=new Ray(v((l+r)*.5,1.11913,z),v(side,0,0))
    let hits=0
    for(const {p,i} of b.batches.values())for(let j=0;j<i.length;j+=3){
      const [a,d,c]=i.slice(j,j+3).map(q=>v().fromArray(p,q*3))
      if(ray.intersectTriangle(a,d,c,true,point)&&Math.abs(point.x-(side<0?l:r))<1e-5)hits++
    }
    assert.equal(hits,1,'overlapping or open jamb at '+[side,z])
  }
}

const frame={frame:0x373638,trim:0xebe7df,modern:true,salt:4,period:'modern'}
const win={x:0,y:1.61,w:2.74,h:1.46,l:-1.416,r:1.416,a:.839,c:2.383,panes:[0,.5,1],seed:.36}
let profiles=0
for(const material of ['plaster','siding']){
  const b=new District(null,0,0,12,0,1)
  withSeed(408,()=>recessedWindow(b,{...frame,material},win))
  const {a,c}=win,hit=surface(b.batch('paint'))
  const d=material==='siding'?.218:.121
  const top=z=>hit(v(0,a+.3,z),v(0,-1,0)).y
  const base=z=>hit(v(0,a-.3,z),v(0,1,0)).y
  assert(top(.034)>top(d-.014)+.009,'sill must fall away from the opening')
  assert(top(d-.014)>top(d-.001)+.008,'missing leading bevel')
  assert(base(d-.023)>Math.max(base(d-.002),base(d-.036))+.009,'missing drip')
  for(const side of [-1,1]){
    const end=hit(v(2*side,a-.034,d-.008),v(-side,0,0))
    assert(Math.abs(end.x)>win.r,'unsealed sill end')
    const head=hit(v((win.r+.031)*side,c+.218,.031),v(0,-1,0))
    assert(head.y<c+.044,'jamb through the flashing')
  }

  // Both bevels meet the same original sheet of glass. Probe the
  // edge of each stop and the joint towards the glass separately.
  const glass=b.batch('housePane')
  assert.equal(glass.i.length,6)
  const z=glass.p[2]
  for(const sign of [-1,1])for(const vertical of [true,false]){
    const probe=t=>hit(vertical?v(t*sign,win.y,.27):
      v(.13,win.y+sign*(win.h*.5-t),.27)).z-z
    assert(probe(.018)>.035)
    assert(probe(.025)>probe(.029)+.004)
    assert(probe(.029)>0&&probe(.029)<.006)
  }
  profiles++
}

for(const brick of [true,false]){
  const p={...frame,brick,body:0xc77448,material:brick?'archBrick':'plaster'}
  const b=new District(null,0,0,12,0,1)
  withSeed(408,()=>recessedWindow(b,p,win))
  checkJamb(b,win,[-.017,.0041,.009,brick?.017:.027])
  profiles++
}

for(const old of [true,false]){
  const p={...frame,material:'siding',old,bungalow:old,modern:!old,period:old?'bungalow':'modern',accent:0x7d8579}
  const window=new District(null,0,0,12,0,1)
  withSeed(408,()=>recessedWindow(window,p,win))
  checkJamb(window,win)
  const door=new District(null,0,0,12,0,1)
  const s={x:0,y:0,l:-1,r:1,depth:.534,room:2.9,flush:true,count:0}
  const hole=doorOpening(p,s)
  withSeed(408,()=>entrance(door,p,{front:{w:4}},s,()=>0,hole,[hole]))
  checkJamb(door,hole)
  profiles+=2
}

for(const tall of [true,false]){
  const b=new District(null,0,0,12,0,1)
  const h=tall?2.15:2.024
  entryDoor(b,frame,0,0,0,h,tall,true,0x414c4b)
  const hit=surface(b.batch('paint'))
  for(const sign of [-1,1]){
    const at=x=>hit(v(sign*x,.712,.4)).z
    assert(at(.483)>.18&&at(.483)>at(.474),'stop must cover the edge of the leaf')
    assert(at(.497)<at(.493)-.012,'missing return to jamb')
  }
  assert(hit(v(.187,h+.006,.4)).z>.18,'missing head stop')
  profiles++
}
console.log({profiles})
