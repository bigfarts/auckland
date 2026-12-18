// Ground truth checks use the survey mesh, the generated treads and the
// walker. No DOM, simulated frame, network or audio context is needed.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {meshVertex} from '../src/auckland/streetscape-height.js'
import {gridSampler} from '../src/auckland/paving.js'
import {schoolWalks,schoolFloor,schoolPortico,stairSurface} from '../src/auckland/school-levels.js'
import {schoolEntries,schoolDoorHints,schoolAprons} from '../src/auckland/school-grounds-data.js'
import {schoolCourts,schoolStairs} from '../src/auckland/school-grounds.js'

const {world,area}=district()
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),groups:new Map(),
  gardenSteps:new GardenSteps()
})
const local=(p,u,v)=>[p.x+p.tx*u-p.tz*v,p.z+p.tz*u+p.tx*v]
const rounded=x=>Math.round(x*1000)/1000
const central=schoolEntries[3926865]
assert.equal(central.length,3)
for(const [x,z] of [[1677.174,1411.137],[1665.676,1402.256],[1688.693,1420.06]]){
  const door=central.find(([a,c])=>Math.hypot(x-a,z-c)<.08)
  assert(door)
  assert(Math.abs(door[5]-93.88)<.061)
}
for(const [fid,doors] of Object.entries(schoolDoorHints)){
  for(const [x,z,nx,nz,w,y] of doors){
    assert(Math.abs(Math.hypot(nx,nz)-1)<.000003&&Number.isFinite(y)&&w>.74)
    assert(!schoolPortico(fid,x,z,.218))
  }
}

const surfaces=new Map(),triangles=[]
function sheet(x,z,level){
  const ox=Math.floor(x/120)*120,oz=Math.floor(z/120)*120
  const key=ox+'_'+oz+'_'+level
  if(surfaces.has(key))return surfaces.get(key)
  const b=new District(world,ox,oz,120,level,1)
  const step=1+level,n=120/step+1,h=new Float32Array(n*n)
  for(let k=0;k<n*n;k++)h[k]=meshVertex(b,ox+(k%n)*step,oz+Math.floor(k/n)*step,step)
  if(level)stairSurface(b,h,n,step)
  const fitted=gridSampler(b,h,n,step,null)
  surfaces.set(key,fitted)
  return fitted
}
const looks=new Set()
for(const p of schoolWalks){
  const ox=Math.floor((p.xmin+p.xmax)/240)*120,oz=Math.floor((p.zmin+p.zmax)/240)*120
  const key=ox+'_'+oz
  if(looks.has(key))continue
  looks.add(key)
  const b=new District(world,ox,oz,120,0,1)
  schoolStairs(b)
  for(const [id,{i,p:xyz,n}] of b.batches){
    assert(xyz.every(Number.isFinite)&&n.every(Number.isFinite))
    for(let j=0;j<i.length;j+=3){
      const vertices=i.slice(j,j+3).map(k=>new T.Vector3(xyz[3*k]+ox,xyz[3*k+1],xyz[3*k+2]+oz))
      triangles.push({vertices,bounds:new T.Box3().setFromPoints(vertices)})
    }
  }
}
const ray=new T.Ray(),hit=new T.Vector3()
function onMesh(x,y,z){
  ray.origin.set(x,y+1.64,z)
  ray.direction.set(0,-1,0)
  for(const {vertices,bounds} of triangles){
    if(x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)continue
    if(ray.intersectTriangle(...vertices,true,hit)&&Math.abs(hit.y-y)<.001)return true
  }
  return false
}
let min=Infinity,footsteps=0,biggest=0,checks=0,runs=0,doors=0
for(const p of schoolWalks){
  area(p.x,p.z,142)
  const [q]=p.parts,r=p.parts.at(-1)
  const entry=Object.entries(schoolEntries).flatMap(([fid,rows])=>rows.map(row=>[fid,row]))
    .find(([id,[x,z]])=>Math.hypot(...local(p,r.start,(r.l+r.r)/2).map((n,j)=>n-[x,z][j]))<1.23)
  const points=[]
  for(const {start,top,low,high,l,r,min:a,max:c,count} of p.parts){
    if(count)runs++
    const at=(u,s)=>{
      const t=(u-start)/(top-start)
      const left=l+(a-l)*t,right=r+(c-r)*t
      return local(p,u,left*(1-s)+right*s)
    }
    const steps=1+Math.ceil((top-start)/.069)
    for(let i=0;i<steps;i++){
      const d=start+(i+.37)*(top-start)/steps
      if(!entry||d<entryDistance(p,entry[1])+.23)points.push([d,at])
      for(let j=0;j<=24;j++){
        const [x,z]=at(d,(j+.013)/24.026),y=schoolFloor(x,z)
        assert(y!=null)
        for(const level of [0,1]){
          const bottom=sheet(x,z,level)(x,z)+.132
          min=Math.min(min,y-bottom)
          assert(y-.006>bottom,[p.id,level,x,z,y,bottom].join(' '))
          checks++
        }
      }
    }
  }
  for(const sign of [1,-1])for(const lateral of [.33,.5,.67]){
    let h=null
    for(const [u,at] of sign===1?points:points.slice().reverse()){
      const [x,z]=at(u,lateral),[a,c]=toVilla(x,z)
      assert(!app.blocked(a,c,h),[p.id,x,z,h].join(' '))
      const next=app.floor(a,c,h)
      if(h!=null)biggest=Math.max(biggest,Math.abs(next-h))
      assert(onMesh(x,next+home.alt,z),[p.id,x,z,next+home.alt].join(' '))
      h=next
      footsteps++
    }
  }
  if(entry){
    const [fid,[x,z,nx,nz,w,height]]=entry
    assert(schoolPortico(fid,x,z,.218))
    assert(!schoolPortico(fid,x+nz*w*.5,z-nx*w*.5,.218))
    assert(Math.abs(schoolFloor(x,z)-height)<.04)
    doors++
  }
}
function entryDistance(p,[x,z]){return (x-p.x)*p.tx+(z-p.z)*p.tz}
assert(doors>=3&&runs>=7&&biggest<=.19)
assert.equal(schoolFloor(1500,1200),null)

// A chain may change its mapped way and turn a corner without changing
// level. Exercise the exposed gap between physical stair slabs in both
// directions, including the approach to the right-hand rail.
const promenade=schoolWalks.find(p=>p.id===1339969970)
const west=schoolWalks.find(p=>p.id===1339969968)
assert.equal(promenade.parts.filter(p=>p.count).length,4)
assert(promenade.parts.every(p=>p.r-p.l>1.43&&p.max-p.min>1.43))
assert(schoolWalks.find(p=>p.id===1339701671).parts.filter(p=>p.count).length===2)
area(1672,1377,118)
let links=0
for(const off of [-.22,0,.22]){
  const path=[]
  for(let i=0;i<=92;i++)path.push(local(promenade,promenade.parts.at(-1).top-.25+i*.02,off-.22))
  for(let i=1;i<=23;i++)path.push(local(west,i*.051,.01+off))
  for(const sign of [1,-1]){
    let h=null
    for(const [x,z] of sign===1?path:path.slice().reverse()){
      const [a,c]=toVilla(x,z)
      assert(!app.blocked(a,c,h))
      const next=app.floor(a,c,h)
      if(h!=null)assert(Math.abs(next-h)<.112)
      h=next
      links++
    }
  }
}

const rings=[]
const g={
  beginPath(){this.rings=[]},moveTo(x,z){this.rings.push([[x,z]])},
  lineTo(x,z){this.rings.at(-1).push([x,z])},closePath(){},
  fill(rule){assert.equal(rule,'evenodd');rings.push(this.rings)}
}
schoolCourts(g,{ox:1600,oz:1320,size:160},2,'#00c400')
const hitCourt=(x,z)=>rings.some(p=>{
  let inside=false
  for(const path of p)for(let i=0,j=path.length-1;i<path.length;j=i++){
    const [a,c]=path[i],[e,f]=path[j]
    if((c>z)!==(f>z)&&x<a+(z-c)*(e-a)/(f-c))inside=!inside
  }
  return inside
})
assert(!hitCourt(1690,1392),'lawn')
assert(hitCourt(1683.5,1402.1),'stair toe')
assert(hitCourt(1695.4,1405.8),'drive')
console.log({courts:schoolAprons.length,walks:schoolWalks.length,runs,doors,checks,links,
  minClearance:rounded(min),steps:footsteps,maxRise:rounded(biggest),triangles:triangles.length})
