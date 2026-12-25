// Replay the surveyed frontages on the actual walk meshes.
// Coordinates follow each survey's local U,W,H frame in metres.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {registeredElevation} from '../src/auckland/architecture-band-plan.js'
import {sectionData} from '../src/auckland/architecture-section-data.js'
import {alignmentPage} from '../src/auckland/architecture-infill.js'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {height} from './terrace-rays.mjs'

const {area,world}=district()
const sides=[
  {id:-886342454,entry:2.57,bay:6.49,width:4.82,
    glass:[[-.88,1.2,-1.64,.28,2.34],[-.8,1.14,-.72,4.11,4.98]],
    under:[[6.42,2.48,3.41],[6.43,5.10,4.05]]},
  {id:-1106772411,entry:.805,bay:-2.76,width:4.47,post:[.267,.461],
    glass:[[2.19,4.37,.4,.21,2.52],[2.19,4.37,.4,3.28,5.16],[-3.01,-1.41,2.67,3.88,5.07]],
    under:[[-2.5,2.39,3.135],[-3.82,5.02,3.84]]},
  {id:-886342453,entry:7.56,bay:11.32,width:5.01,post:[8.28,.16],
    glass:[[1.19,3.69,.22,.88,2.40],[1.19,3.69,.22,3.93,5.23],
      [6.51,7.48,1.13,4.03,5.10],[9.82,10.76,1.13,4.03,5.10]],
    under:[[9.31,.88,2.84],[11.04,3.42,4.04]]},
  {id:-1106772409,entry:7.49,bay:3.86,width:4.77,post:[6.91,-.24],
    glass:[[3.58,6.20,1.94,4.01,5.46],[8.74,10.80,-.25,.20,2.53],[8.73,10.96,-.25,3.23,5.47]],
    under:[[4.58,1.69,3.37],[2.67,3.91,3.76]]}
]
for(const {id,entry,bay,width,post,glass,under} of sides){
  const {sections:{base:[x,z,c,s],material,elevation}}=sectionData.find(q=>q.id===id)
  area(x,z,160)
  const m=world.houses(x,z,50).find(q=>q.id===id)
  assert.equal(registeredElevation(m.r),elevation)
  const i=Math.floor(x/1200),j=Math.floor(z/1200),low=m.r[2]*.1
  const source=alignmentPage(i,j).byId.get(id)[3]
  for(const k of [1,2,4,6,12]){
    const r=structuredClone(source)
    if(Array.isArray(r[k]))r[k][0]++
    else r[k]++
    assert.equal(registeredElevation(surveyBuildings(i,j,[r])[0]),undefined,'stale '+[id,k])
  }
  const local=(X,Z)=>[(X-x)*c+(Z-z)*s,(X-x)*s-(Z-z)*c]
  for(const level of [0,1,2]){
    const b=new District(world,m.x-.05,m.z-.05,.1,level,1)
    const f=frontage(b,m)
    const garage=f.garage??f.wing?.garage
    assert(f.slab&&garage&&f.door)
    assert(Math.abs(local(f.door.x,f.door.z)[0]-entry)<.04)
    assert(Math.abs(local(garage.x,garage.z)[0]-bay)<.04&&garage.w===width)
    homes(b)
    const {parts,solids}=b.finish()
    const posts=solids.map(([X,Z])=>local(X,Z))
    if(post)assert(posts.some(([u,w])=>Math.hypot(u-post[0],w-post[1])<.02))
    if(id===-1106772411&&level<2){
      assert.equal(posts.filter(([u,w])=>w>16&&Math.abs(u)<3.5).length,4)
      assert(!world.blocked(x+18*s,z-18*c,.42))
    }
    if(id===-1106772409&&level<2){
      assert.equal(posts.filter(([u,w])=>w>15&&u>5&&u<10).length,4)
      assert(!world.blocked(x+7*c+17*s,z+7*s-17*c,.33))
    }
    const pane=parts.find(q=>q.id==='housePane').p
    for(const [l,r,w,a,d] of glass)for(const u of [l,r])for(const h of [a,d]){
      let found=false
      for(let k=0;k<pane.length;k+=3){
        const [U,W]=local(b.ox+pane[k],b.oz+pane[k+2])
        if(Math.abs(U-u)<.115&&Math.abs(W-w)<.195&&Math.abs(pane[k+1]-low-h)<.06)found=true
      }
      assert(found,'Missing glass corner '+[id,level,u,w,h])
    }
    // A top-down ray alone misses a hole beneath the overhanging
    // upper sheet. Also cast directly against the lower garage cap.
    const lower=parts.filter(q=>q.id===material).map(q=>{
      const i=[]
      for(let k=0;k<q.i.length;k+=3)if(q.p[q.i[k]*3+1]<low+4.9)i.push(q.i[k],q.i[k+1],q.i[k+2])
      return {p:q.p,i}
    })
    for(const [u,w,y] of under){
      const h=height(lower,x+c*u+s*w-b.ox,z+s*u-c*w-b.oz)-low
      assert(Math.abs(h-y)<.09,'Uncovered garage eave '+[id,level,u,w,h])
    }
  }
}
console.log('Four facades, three walk levels, twelve window groups and eight under-eave samples')
