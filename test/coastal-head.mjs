import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {gridSampler} from '../src/auckland/paving.js'
import {headWalk} from '../src/auckland/coastal-head-walk.js'
import {headAt,headPath,beachStairs,headSpur,hasHeadDeck} from '../src/auckland/coastal-head-level.js'
import {walkFloor,promenadeName} from '../src/auckland/coastal-boardwalk-level.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'

const {area,world}=district()
area(5680,-3210,470)
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=> -Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})


const key=(x,z)=>Math.floor(x/120)*65536+Math.floor(z/120)
const grids=new Map(),surfaces=[]
let triangles=0

// Project real walking positions to the emitted tread or slab. Preserve
// the diagonal so the top of a crossfall cannot hide a missing span.
function projection(ox,oz,{p,i}){
  return (x,z)=>{
    x-=ox;z-=oz
    let y=-Infinity
    for(let j=0;j<i.length;j+=3){
      const a=i[j]*3,b=i[j+1]*3,c=i[j+2]*3
      const dx=x-p[a],dz=z-p[a+2]
      const u=p[b]-p[a],v=p[b+2]-p[a+2]
      const r=p[c]-p[a],s=p[c+2]-p[a+2]
      const det=u*s-v*r
      if(det> -1.e-8)continue
      const l=(dx*s-dz*r)/det,m=(u*dz-v*dx)/det
      if(l>=0&&m>=0&&l+m<=1)y=Math.max(y,p[a+1]*(1-l-m)+p[b+1]*l+p[c+1]*m)
    }
    return y
  }
}
for(let ox=5520;ox<=5640;ox+=120)for(let oz=-3360;oz<=-3120;oz+=120){
  const b=new District(world,ox,oz,120,0,1)
  const step=groundStep(b),n=120/step+1
  const h=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)h[i+j*n]=meshVertex(b,ox+i*step,oz+j*step,step)
  grids.set(key(ox,oz),gridSampler(b,h,n,step))
  headWalk(b)
  path.groups.set(key(ox,oz),{solids:b.obstacles})
  for(const [id,g] of b.batches){
    assert([g.p,g.i,g.n,g.c,g.u].every(q=>q.every(Number.isFinite)),id)
    if(id==='lookoutDeck'||id==='aggregate')surfaces.push(projection(ox,oz,g))
    triangles+=g.i.length/3
  }
}
path.apply(1)
assert(triangles>12000&&triangles<55000)
assert.equal(beachStairs.reduce((s,e)=>s+e.n,0),100)
assert(hasHeadDeck(23616403)&&hasHeadDeck(958324132))
assert(hasHeadDeck(654182617)&&!hasHeadDeck(654182623))
let count=0,checks=0,ascent=0,gap=0
const eye=path.view.camera.position
for(const list of [beachStairs,headPath,headSpur]){
  for(const v of [-.4,-.26,-.079,0,.137,.287,.4]){
    const line=[]
    for(const e of list){
      const {a,b}=e
      const n=Math.ceil(e.d*16)
      for(let j=0;j<n;j++){
        const t=(j+.5)/n
        if(e.last&&!e.wood&&(1-t)*e.d<.86)continue
        const x=(a.x+a.nx*v)*(1-t)+(b.x+b.nx*v)*t
        const z=(a.z+a.nz*v)*(1-t)+(b.z+b.nz*v)*t
        const q=headAt(x,z)
        assert.equal(q?.e,e)
        const y=walkFloor(x,z)
        assert.equal(q.h,y)
        const grade=grids.get(key(x,z))(x,z)+.132
        assert(grade<y-.008,String([x,z,y,grade]))
        if(j%7===3&&(!e.n||Math.abs((t*e.n)%1-.5)<.39)){
          const h=Math.max(...surfaces.map(f=>f(x,z)))
          gap=Math.max(gap,Math.abs(h-y))
          assert(Math.abs(h-y)<.005,String([x,z,y,h]))
          checks++
        }
        line.push([x,z,y])
      }
    }
    for(const points of [line,line.slice().reverse()]){
      let last=null
      for(const [x,z,h] of points){
        const [u,v]=toVilla(x,z)
        const y=path.floor(u,v,last)
        assert(Math.abs(y+home.alt-h)<.00001,String([x,z,h,y+home.alt]))
        assert(!path.blocked(u,v,last),String([x,z,h,list[0].id,v]))
        ascent=Math.max(ascent,Math.abs(y-(last??y)))
        last=y
        eye.x=u;eye.y=y+1.67;eye.z=v
        count++
      }
    }
  }
}
assert.equal(promenadeName(5601.699,-3337.432),'Cheltenham Steps')
assert.equal(promenadeName(5745.689,-3177.161),'Maungauika Coastal Track')
assert(count>55500&&checks>3890&&ascent<.171)
console.log('Maungauika coastal walk and 100 Cheltenham steps',count,'walking samples,',
  checks,'deck projections, peak error',gap.toFixed(6),'m,',triangles,'triangles')
