// node test/architecture-display.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {hash} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {roofColour} from '../src/auckland/homes.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {displayFrontage,measuredSides} from '../src/auckland/architecture-street-cladding.js'

const {world,area}=district()
area(16880,4430,185)
const m=[...world.houses(16880,4430,40)].find(m=>m.id===4075724)
const base=m.r[2]*.1,outline=corners(m.r[1],m.s),lines=edges(outline)
const q=displayFrontage(m.r),layout=frontage({region:world},m,lines)
assert(q&&layout.door.observed.display===q)
for(const k of [1,2,3,4,6,7,8,9,10,11,13,14]){
  const r=m.r.slice()
  if(k===1){r[k]=r[k].slice();r[k][0]++}
  else r[k]=k<10?(r[k]||0)+1:[1]
  assert.equal(displayFrontage(r),undefined,'stale field '+k)
  assert.equal(measuredSides({...m,r}),undefined)
}
const e=layout.front
const at=(t,z)=>[e.x+e.nz*t+e.nx*z,e.z-e.nx*t+e.nz*z]
const {flights}=stepPlan(world,m,layout)
assert.equal(flights.length,2)
const near=(a,b)=>Math.abs(a-b)<.001
let samples=0,worst=0
for(const [i,f] of flights.entries()){
  const x=f.x+e.w*.5
  assert(near(x,[7.27,11.805][i])&&near(f.y,.53))
  assert.equal(f.count,i+2)
  for(const side of [-.3,0,.3])for(const dir of [1,-1]){
    let previous
    for(let j=0;j<=80;j++){
      const d=.25+(dir===1?j:80-j)*.016
      const [u,v]=at(x+side,d)
      assert(!world.blocked(u,v,.19))
      const y=stoopHeight(world,m,u,v)??world.terrain(u,v)
      if(previous!=null)worst=Math.max(worst,Math.abs(y-previous))
      previous=y;samples++
    }
  }
}
assert(worst<=.19)

// Transform the emitted worker triangles back into wall coordinates.
// A front quad, sill, rail, entry or awning must actually occupy the
// registered interval at each level, independently of the plan lookup.
function faces(b){
  const list=[]
  for(const [name,{p,i,u}] of b.batches){
    assert(p.every(Number.isFinite)&&u.every(Number.isFinite))
    for(let k=0;k<i.length;k+=3){
      let l=Infinity,r=-Infinity,a=Infinity,c=-Infinity,d=Infinity,h=-Infinity
      for(let j=k;j<k+3;j++){
        const n=i[j]*3,dx=p[n]+b.ox-e.x,dz=p[n+2]+b.oz-e.z
        const x=dx*e.nz-dz*e.nx,z=dx*e.nx+dz*e.nz,y=p[n+1]-base
        l=Math.min(l,x);r=Math.max(r,x);a=Math.min(a,y);c=Math.max(c,y)
        d=Math.min(d,z);h=Math.max(h,z)
      }
      if(h>-.75&&d<2.5&&l>-.06&&r<e.w+.06)list.push({name,l,r,a,c,d,h})
    }
  }
  return list
}
for(const level of [0,1,2]){
  const b=new District(world,m.x-30,m.z-30,60,level,1)
  withSeed(hash(m.x,m.z,m.id),()=>residence(b,m,outline,lines,base,null,roofColour(m.r[5])))
  const tr=faces(b)
  const glass=tr.filter(t=>t.name==='housePane')
  for(const [l,r,d] of [[5.27,6.79,-.045],[7.75,9.28,-.045],[12.22,15.09,-.045],
                         [6.79,7.75,-.57],[11.39,12.22,-.05]]){
    const mid=(l+r)*.5
    assert(glass.some(t=>near(t.d,d)&&near(t.h,d)&&near((t.l+t.r)*.5,mid)&&t.c>2.47&&t.a<1.05))
    assert(!tr.some(t=>t.name==='siding'&&t.a<1.54&&t.c>1.53&&t.l<mid&&t.r>mid))
  }
  for(const [l,r,top] of [[3.24,11.34,3.61],[11.34,15.15,3.24]])
    assert(tr.some(t=>t.name==='metal'&&near(t.l,l-.007)&&near(t.r,r+.007)&&
      near(t.c,top)&&near(t.a,top)&&near(t.h,1.852)))
  const peak=tr.filter(t=>t.name==='siding').reduce((y,t)=>Math.max(y,t.c),0)
  assert(near(peak,5.01))
  assert(tr.some(t=>t.name==='quayEnsign'&&t.c>6.5))
  assert(!b.labels.length)
  if(level>1)continue
  for(const x of [4.34,6.26,8.13,10.27]){
    assert(tr.some(t=>t.name==='metal'&&t.a<3.63&&t.c>4.26&&Math.abs(t.r-x)<.018&&Math.abs(t.l-x)<.018&&t.h>1.74))
  }
  for(const s of flights)for(let n=0;n<=s.count;n++){
    const x=s.x+e.w*.5,d=n?s.depth+s.run*(n-.5):.2
    const y=stoopHeight(world,m,...at(x,d))-base
    assert(near(y,s.y-n*s.rise))
    assert(tr.some(t=>t.name==='paint'&&near(t.a,y)&&near(t.c,y)&&near(t.l,s.l+e.w*.5)&&
      near(t.r,s.r+e.w*.5)&&t.d<d&&t.h>d))
  }
}
console.log('Two display entrances and suspended awnings at three levels',{samples,worst})
