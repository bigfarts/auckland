// Run from the Auckland project root with node test/terrace-openings.mjs.
// Exercise real surveyed rows and the width/height limits of the facade
// grammar, including shallow sites where a long hood cannot be fitted.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {attachedCandidate,attachedPlan,attachedSides} from '../src/auckland/architecture-attached.js'
import {terraceOpenings,terraceCuts} from '../src/auckland/architecture-terrace-openings.js'
import {hash} from '../src/auckland/world.js'

const {world,area}=district()
const x=2346.8845,z=-795.3905
area(x,z,240)
const triangles=[0,0]
const totals={rows:0,units:0,doors:0,garages:0,windows:0,samples:0,lamps:0}
function check(m,q){
  const cuts=terraceCuts(m,q)
  if(q.french){
    const balconies=cuts.filter(f=>f.storey===1)
    assert.equal(balconies.length,1)
    const [outer]=balconies
    assert(outer.french&&outer.slide&&outer.x===0&&outer.c-outer.a>1.95)
  }
  for(const kind of ['door','garage']){
    const opening=cuts.find(f=>f.kind===kind)
    const t=q[kind]
    if(!t){assert(!opening);continue}
    assert(opening)
    assert(opening.l<t.x&&opening.r>t.x)
    assert(Math.abs(opening.x-t.x)<.001)
    assert(Math.abs(opening.a-q.y)<.001)
    assert(opening.c-opening.a>=1.91)
    if(kind==='door')totals.doors++
    else totals.garages++
  }
  for(let i=0;i<cuts.length;i++){
    const f=cuts[i]
    if(f.kind==='light')totals.windows++
    if(q.side)assert(!f.slide)
    assert(f.r>f.l&&f.c>f.a&&f.a>=q.y)
    for(const g of cuts.slice(i+1)){
      const shared=Math.min(f.r,g.r)-Math.max(f.l,g.l)
      const height=Math.min(f.c,g.c)-Math.max(f.a,g.a)
      assert(shared<=0||height<=0)
    }
  }
  for(const level of [0,1]){
    const b=new District(world,0,0,60,level,1)
    terraceOpenings(b,m,{...q,cut:!level})
    const w=q.w*.5-.1099
    let left=1e5,right=-1e5,top=-1e5,depth=-1e5
    for(const [id,part]of b.batches){
      for(const v of [part.p,part.n,part.c,part.u])assert(v.every(Number.isFinite),id)
      triangles[level]+=part.i.length/3
      for(let i=0;i<part.p.length;i+=3){
        const x=part.p[i],y=part.p[i+1],z=part.p[i+2]
        left=Math.min(left,x)
        right=Math.max(right,x)
        top=Math.max(top,y)
        depth=Math.max(depth,z)
        if(y<q.y+2)assert(z<(q.front?q.limit:.05)+.0001,id+' intrudes into the footway')
      }
      if(id==='housePane')for(let i=0;i<part.u.length;i+=8){
        assert(part.u[i]>=2&&part.u[i+1]>=2)
        assert.equal(part.u[i+2]-part.u[i],1)
      }
    }
    const at=m.id+' unit '+q.index+' '+q.style+' '+q.w.toFixed(2)
    assert(left>=-w&&right<=w,at+' crosses a party wall')
    assert(top<=q.h-.2499,at+' intersects the eave zone')
    assert(depth<=q.clearance+.0001,at+' projects beyond its site')
    for(const [x,z,y,h]of b.canopyLights??[]){
      assert([x,z,y,h].every(Number.isFinite))
      assert(h>=1.935&&h<3.01)
      assert(Math.abs(y-q.y-h)<.0001)
      totals.lamps++
    }
    assert.equal(b.obstacles.length,0)
  }
  totals.samples++
}
for(const m of world.houses(x,z,152)){
  if(!attachedCandidate(m.r))continue
  const row=attachedPlan(world,m)
  if(!row?.length)continue
  totals.rows++
  totals.units+=row.length
  for(const q of row){
    check(m,q)
  }
  for(const q of attachedSides(world,m))if(q.w>=3.05&&q.h-q.y>=2.31)check(m,q)
}
assert(totals.rows>=3&&totals.units>=24)
for(const style of ['board','brick','render','metal'])for(const floors of [1,2,3]){
  for(const w of [3.05,3.92,4.53,5.12,6.06,7.8,11.8]){
    const m={x:w*18,z:w*7,id:hash(w,floors)}
    const seed=hash(w,48,floors)
    const y=27.1
    const drive=w>4.51
    const span=Math.min(2.893,w-2.21)
    const q={style,body:0x777e81,trim:0xe2e2d6,roof:0x383738,w,y,h:y+floors*2.368,
      floors,seed,index:1,count:6,front:true,number:'1A',limit:.18,clearance:.416,
      door:{x:w*.5-.968,w:.994},
      garage:drive?{x:-w*.5+.394+span*.5,w:span}:null}
    check(m,q)
    check(m,{...q,front:false,side:true,garage:null,door:null})
  }
}
console.log({...totals,triangles:triangles.map(n=>Math.round(n/totals.samples))})
