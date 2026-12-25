// node test/sign-setbacks.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {survey,junctions,controlAt} from '../src/auckland/streetscape-survey.js'
import {signposts} from '../src/auckland/streetscape-signs.js'

// Site name, inventory and observed support in the local NZTM frame.
// The first two observations are intersected KartaView rays. The rest
// use the isolated laser clusters described in sign-setbacks.md.
const sites=[
  ['Dunkineely',14461.7,13287.6,14460.84,13287.23],
  ['Peihana',-7558.2,-7242.2,-7557.54,-7241.78],
  ['Koura',-4473.8,-27591.3,-4475.56,-27589.22],
  ['Taikura',-4217.8,-27463.6,-4217.98,-27463.70],
  ['Albert Hall',-3867.5,-27467.4,-3866.86,-27469.64],
  ['Settlers',-8940.4,-6843.6,-8937.85,-6842.50],
  ['Atalanta',23129.9,3214.8,23131.08,3214.89],
  ['Gilston',14649.4,12662.8,14650.51,12663.24],
  ['Urney',14139.6,13275.9,14140.10,13277.27],
  ['Bruckless',14116,13347,14117.26,13347.98],
  ['Hughs',14239.8,13454,14239.58,13454.38],
  ['Andalusian',14658,25008.9,14657.64,25009.10],
  ['Gelderland',14609.4,25239.9,14609.61,25240.18]
]

class Audit extends District{
  boxes=[]
  faces=[]
  box(x,y,z,w,h,d){
    this.boxes.push({p:this.worldPoint(x,y,z),w,h,d})
  }
  label(face,x,y,z,w,h){
    this.faces.push({p:this.worldPoint(x,y,z),w,h,type:face.type})
  }
  face(){} pipe(){}
}

const {area,world}=district()
const distance=(a,x,z)=>Math.hypot(a.x-x,a.z-z)
function solve(x,z,level=0){
  const b=new Audit(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,level,1)
  const all=survey(b,31)
  all.nodes=junctions(b)
  signposts(b,all)
  const post=all.signs.find(s=>s.origin&&distance(s.origin,x,z)<.01)
  assert(post,'missing control at '+[x,z])
  return {b,post,hit:controlAt(post.origin,all.nodes)}
}

let sum=0,rails=0
for(const [name,x,z,u,v] of sites){
  area(x,z,190)
  const {b,post,hit}=solve(x,z)
  assert.equal(post.items[0].face.type,'give')
  assert.equal(hit.e.key,post.arm)
  assert(distance(post,x,z)<=1.081,name)
  const error=distance(post,u,v)
  assert(error<2.99,name)
  sum+=error
  const dx=post.x-hit.j.x,dz=post.z-hit.j.z
  assert(dx*hit.e.tz-dz*hit.e.tx>hit.e.width*.5)
  assert(sealDistance(world,post.x,post.z)>.3)
  for(const t of accessPaths(b,15))
    assert(nearSegment(post.x,post.z,t.ax,t.az,t.bx,t.bz)>(t.half+.198)**2,name)
  const far=solve(x,z,1).post
  assert(distance(far,post.x,post.z)<.001,name)
  const face=b.faces.find(f=>distance(f.p,post.x,post.z)<.1&&f.type==='give')
  assert(face,name)
  const shaft=b.boxes.find(q=>distance(q.p,post.x,post.z)<.01&&q.h>1.9)
  assert(shaft&&shaft.w>.07&&shaft.w<.10,name)
  assert(shaft.p.y-shaft.h*.5<b.ground(post.x,post.z)+.132,name)
  // Both rails terminate inside the tapered panel even at their
  // lower corner, and each front edge meets the back of the plate.
  const bars=b.boxes.filter(q=>distance(q.p,post.x,post.z)<.07&&q.w>.15&&q.h<.04)
  assert.equal(bars.length,2,name)
  for(const {p,w,h,d} of bars){
    const span=face.w*.986*((p.y-h*.5-face.p.y)/face.h+.491)/.981
    assert(w<span,name)
    assert(Math.abs(distance(p,face.p.x,face.p.z)-.01-d*.5)<.002,name)
    rails++
  }
}
assert(sum/sites.length<1.6)
// These two AT points lie inside the modelled carriageway. The third
// is a Stop sign. None warrants the upstream Give Way exception.
for(const [x,z] of [[-4416.3,-27537.2],[-4318.1,-27737.5],[8632,10867.8]]){
  area(x,z,178)
  const {post,hit}=solve(x,z)
  const {j,e}=hit
  assert(Math.abs((j.x-post.x)*e.tx+(j.z-post.z)*e.tz-hit.distance)<4.11)
}
console.log('Approach posts',sites.length,'rear rails',rails,'mean metres',+(sum/sites.length).toFixed(2))
