import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {circuits,originalSummitEdge,originalSummitBank,roadWall} from '../src/auckland/maungakiekie-road.js'
import {summitWalls} from '../src/auckland/maungakiekie-walls.js'
import {survey} from '../src/auckland/streetscape-survey.js'

const {area,world}=district()
area(2874,4873,380)
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=> -Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
path.apply(1)

// The retained line containing both bends crosses the lane drawn from
// LiDAR. Its automatic near-field terrain cut used to lift the walking
// surface 1.29 m above the visible pavement on the western climb.
const b=new District(world,2760,4800,240,0,1)
const all=survey(b,32)
const replaced=all.lines.filter(originalSummitEdge)
for(const k of [5,6])assert.equal(replaced.filter(p=>p.k===k).length,50)
const sheet=world.at(2874,4873)
const previous=sheet.l.filter(([k,,,p])=>k===6&&originalSummitBank(sheet,p))
assert.equal(previous.length,1)
const foreign=previous[0][3].slice()
foreign[20]++
assert(!originalSummitBank(sheet,foreign))
assert(!originalSummitBank({...sheet,i:1},previous[0][3]))
assert(!originalSummitEdge({...replaced[0],k:4}))
assert(!originalSummitEdge({...replaced[0],bx:replaced[0].bx+.2}))
const crossing=[2843.39,4871.41]
assert(Math.abs(groundAt(b,...crossing)-world.terrain(...crossing))<.055)

function routes(circuits){
  const result=[]
  function line(name,points){
    const samples=[]
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[a,b]=points[i]
      const n=Math.ceil(Math.hypot(a-x,b-z)*12)
      for(let k=0;k<n;k++)samples.push([x+(a-x)*k/n,z+(b-z)*k/n])
    }
    result.push([name,samples])
  }
  for(const [j,road] of circuits.entries())for(const off of [-.66,0,.66]){
    const points=[...road.map(p=>p.a),road.at(-1).b].map(p=>{
      const u=.5*(p.w-p.m)+off
      return [p.x+p.nx*u,p.z+p.nz*u]
    })
    if(j===0)points.push([2823.56,4947.909],[2820.34,4948.022],[2818.54,4947.61])
    line('Road '+j+' at '+off,points)
  }
  line('Road lower fork',[[2811.2,4954.41],[2817.3,4949.19],[2823.751,4948.02],[2828.74,4947.12],[2834.02,4946.82]])
  line('Road top fork',[[2867.42,4825.31],[2871.93,4825.37],[2874.67,4826.26],[2875.541,4827.445],[2874.66,4828.894],[2873.12,4830.013],[2867.95,4834.236]])
  line('Road west flight',[[2860.98,4843.81],[2861.195,4845.63],[2862.04,4847.23],[2864.642,4848.819],[2866.02,4850.57],[2867.392,4856.448]])
  line('Road east flight',[[2896.55,4873.532],[2892.32,4871.744],[2887.31,4868.57],[2885.49,4866.88],[2885.693,4862.513]])
  line('Road reserve trail',[[2839.067,4836.854],[2837.9,4834.1],[2838.55,4831.55],[2839,4830.1],[2841,4829.2]])
  return result
}
const eye=path.view.camera.position
let count=0,highest=0
for(const [name,points]of routes(circuits)){
  for(const series of [points,points.slice().reverse()]){
    let previous=null
    for(const [x,z]of series){
      const [u,v]=toVilla(x,z)
      const y=path.floor(u,v,previous)
      const step=Math.abs(y-(previous??y))
      assert(Number.isFinite(y)&&!path.blocked(u,v,previous)&&step<.198,String([name,x,z,y,step]))
      highest=Math.max(highest,step)
      previous=y
      eye.x=u;eye.z=v;eye.y=y+1.67
      count++
    }
  }
}
assert(count>40000)

// Compare rendered support against the measured cross sections at
// walking and coarser resolutions, including both corners of the road.
let residual=0,probes=0
for(const level of [0,1,2]){
  b.level=level
  for(const loop of circuits)for(const {a,b:q} of loop){
    if(a.h>.2)assert(roadWall((a.u+q.u)/2,(a.v+q.v)/2,0))
    for(const off of [-.52,0,.52]){
      const s=(a.w-a.m)*.5+off
      const x=a.x+a.nx*s,z=a.z+a.nz*s
      const h=a.y+(a.k-a.y)*s/a.w
      const gap=Math.abs(groundAt(b,x,z)+.132-h)
      residual=Math.max(residual,gap)
      probes++
    }
  }
}
assert(residual<.061,String(residual))
const costs=[]
for(const level of [0,1,2]){
  let n=0
  for(let x=2760;x<=2940;x+=60)for(let z=4800;z<=4980;z+=60){
    const block=new District(world,x,z,60,level,1)
    summitWalls(block)
    for(const [id,g]of block.batches){
      assert.equal(id,'basaltWall')
      n+=g.i.length/3
      assert([g.p,g.i,g.n,g.c,g.u].every(a=>a.every(Number.isFinite)))
      for(let j=0;j<g.n.length;j+=3)assert(Math.hypot(g.n[j],g.n[j+1],g.n[j+2])>.99)
    }
  }
  assert(n>1900&&n<(level===2?3200:39000))
  costs.push(n)
}
console.log('Maungakiekie summit roads',count,'walk samples,',probes,'grade checks,',
  costs,'triangles, peak step',highest.toFixed(3),'m, road fit',residual.toFixed(3),'m')
