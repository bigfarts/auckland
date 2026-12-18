import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {gridSampler} from '../src/auckland/paving.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {tihiFloor} from '../src/auckland/maungawhau-level.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {gateDecks,puhi,puhiWalk,puhiRail,puhiPost} from '../src/auckland/maungawhau-puhi.js'
import {puhiKerb} from '../src/auckland/maungawhau-puhi-kerb.js'

const {area,world}=district()
area(1245,2310,460)
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=> -Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})

const key=(x,z)=>Math.floor(x/120)*65536+Math.floor(z/120)
const grids=new Map()
let triangles=0
for(let ox=1080;ox<=1200;ox+=120)for(let oz=2040;oz<=2280;oz+=120){
  const b=new District(world,ox,oz,120,0,1)
  const step=groundStep(b),n=120/step+1
  const h=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)h[i+j*n]=meshVertex(b,ox+i*step,oz+j*step,step)
  grids.set(key(ox,oz),gridSampler(b,h,n,step))
  puhiKerb(b)
  path.groups.set(key(ox,oz),{solids:b.obstacles})
  for(const [id,g] of b.batches){
    assert([g.p,g.i,g.n,g.c,g.u].every(q=>q.every(Number.isFinite)),id)
    triangles+=g.i.length/3
  }
}
path.apply(1)
assert(triangles>6300&&triangles<24000)

// Only the lower gate post and the two fitted W-beams are replaced.
// Preserve the remaining barrier on the separate downhill road.
const all=survey(new District(world,1080,2040,300,0,1),44)
assert.equal(all.lines.filter(line=>line.k===8&&puhiRail(line)).length,39)
assert.equal(all.points.filter(puhiPost).length,1)
assert(!puhiRail({ax:1121.6,az:2292,bx:1123.8,bz:2288}))

// Check the actual top triangles. Both the concrete deck and the
// level resolver split on A-C, including where the kerb changes slope.
let probes=0,clearance=Infinity
for(const {a,b,c,d,step} of puhiWalk){
  for(const [p,q,r] of [[a,b,c],[a,c,d]]){
    for(let l=0;l<=12;l++)for(let k=0;k<=12-l;k++){
      const [x,y,z]=p.map((v,j)=>v+(q[j]-v)*l/12+(r[j]-v)*k/12)
      if(!step)clearance=Math.min(clearance,y-grids.get(key(x,z))(x,z)-.132)
      if(l&&k&&l+k!==12)assert(Math.abs(tihiFloor(x,z)-y)<.001)
      probes++
    }
  }
}
assert(clearance>.005,String(clearance))

let gateProbes=0,low=Infinity,high=-Infinity,worst=0
for(const {a,b,c,d} of gateDecks){
  for(const [p,q,r] of [[a,b,c],[a,c,d]]){
    for(let l=1;l<10;l++)for(let k=1;k+l<10;k++){
      const [x,y,z]=p.map((v,j)=>v+(q[j]-v)*l/10+(r[j]-v)*k/10)
      const diff=y-grids.get(key(x,z))(x,z)
      low=Math.min(low,diff)
      high=Math.max(high,diff)
      worst=Math.max(worst,Math.abs(tihiFloor(x,z)-y))
      gateProbes++
    }
  }
}
assert(low>.005&&high<.152&&worst<.001)
function routes(){
  const result=[]
  function line(name,points){
    const marked=[]
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[a,b]=points[i]
      const n=Math.ceil(Math.hypot(a-x,b-z)*16)
      for(let k=0;k<n;k++)marked.push([x+(a-x)*k/n,z+(b-z)*k/n])
    }
    result.push([name,marked])
  }
  const foot=([,,,c,d,,,j,k],t)=>[c+(j-c)*t,d+(k-d)*t]
  for(const off of [.194,.5,.806]){
    line('Puhi path '+off,puhi.map(p=>foot(p,off)))
  }
  line('Puhi ascent',puhi.slice(3).map(([,,,c,d,,,j,k])=>{
    const dx=j-c,dz=k-d,l=Math.hypot(dx,dz)
    return [c-dx*1.088/l,d-dz*1.088/l]
  }))
  line('Puhi steps',[[1207.285,2253.403],[1208.816,2254.762],[1209.11,2255.45],[1209.331,2256.71],[1213.096,2255.55]])
  line('Puhi old north',[[1206.77,2252.74],[1207.984,2254.23],[1209.331,2256.71],[1213.096,2255.55]])
  line('Puhi gate',[[1226.27,2063.5],[1225.4,2067.5],[1225.24,2071.78],[1225.1,2074.22],[1224.748,2080.175]])
  line('Puhi turnout',[[1156.912,2290.312],[1158.369,2289.741],[1159.418,2288.531]])
  return result
}

let count=0,maxStep=0
const eye=path.view.camera.position
for(const [name,line] of routes()){
  for(const list of [line,line.slice().reverse()]){
    let prior=null
    for(const [x,z] of list){
      const [a,b]=toVilla(x,z)
      const y=path.floor(a,b,prior)
      assert(Number.isFinite(y)&&!path.blocked(a,b,prior),String([name,x,z,y]))
      maxStep=Math.max(maxStep,Math.abs(y-(prior??y)))
      prior=y
      eye.x=a;eye.y=y+1.67;eye.z=b
      count++
    }
  }
}
assert(maxStep<.201)
console.log('Puhi Huia Road',count,'walk samples,',probes+gateProbes,'slab probes,',triangles,
  'triangles, clearance',clearance.toFixed(3),'m, peak step',maxStep.toFixed(3),'m')
