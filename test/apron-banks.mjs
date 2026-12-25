import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {surfaceAt,home,toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {nearCut} from '../src/auckland/streetscape-retaining.js'
import {retain} from '../src/auckland/streetscape-cut.js'
import {groundAt,groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {gridSampler} from '../src/auckland/paving.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {apronBanks} from '../src/auckland/terrain-apron-banks.js'

const {world,area}=district()
const stream=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),traffic:{used:false},trains:{},marina:{},mat:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
const controls=JSON.parse(readFileSync(new URL('../scripts/auckland/apron-banks.json',import.meta.url)))
area(-2076,-7474,310)
const m=[...world.houses(-2076,-7474,51)].find(m=>m.id===3846183)
const {s,r}=m
const reject=()=>assert.fail('Transferred retaining face')
apronBanks({...s,b:[...s.b,r.slice()]},reject)
apronBanks({...s,b:[[r[0],r[1],r[2]+1]]},reject)
apronBanks({...s,r:s.r.filter(r=>r[0]!==31520714)},reject)
let samples=0,steps=0,raw=0,fit=0,maxRise=0,walkError=0,cuts=0
for(const level of [0,1]){
  const b=new District(world,-2160,-7560,120,level,1)
  const q=frontagePlan(b,m)
  const xy=(u,v)=>[q.foot.bx+u*q.tx+v*q.nx,q.foot.bz+u*q.tz+v*q.nz]
  const step=groundStep(b),n=120/step+1,heights=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    heights[j*n+i]=meshVertex(b,b.ox+i*step,b.oz+j*step,step)
  }
  const packet=retain(b,heights,new Int16Array(2*n*n),n,step)
  cuts+=packet.cuts.length
  assert(b.obstacles.length>16)
  const sample=gridSampler(b,heights,n,step,packet)
  // Compare the unsplit grid and the actual cut triangles to the
  // neighbouring clear DSM/DEM samples on each side of the bank.
  for(const [u,v,du,dv,top,toe] of controls){
    const high=xy(u+du*.22,v+dv*.22),low=xy(u-du*.22,v-dv*.22)
    assert(sample(...high)>sample(...low)+.46)
    for(const [point,ref] of [[high,top],[low,toe]]){
      raw+=Math.abs(surfaceAt(s,...point)-ref[2])
      fit+=Math.abs(sample(...point)-ref[2])
      samples++
    }
  }
  // Both lanes and the public paths must remain on the low side.
  for(const lane of q.paths.filter(p=>p.drive&&!p.joined)){
    const {ax,az,bx,bz,half,kerbHalf}=lane
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
    for(const f of [-.78,0,.78]){
      const route=[]
      for(let a=.36;a<len-1.93;a+=.125){
        const d=f*(half+(kerbHalf-half)*a/lane.kerbRun)
        const x=ax+(dx*a+dz*d)/len,z=az+(dz*a-dx*d)/len
        assert(!nearCut(world,x,z,2.32)?.upper)
        assert(Math.abs(sample(x,z)-groundAt(b,x,z))<.00001)
        for(const [u,v,w,h,angle] of b.obstacles){
          const dx=x-u,dz=z-v,c=Math.cos(angle),s=Math.sin(angle)
          assert(Math.abs(dx*c-dz*s)>w+.204||Math.abs(dx*s+dz*c)>h+.204)
        }
        route.push([x,z])
      }
      if(level)continue
      for(let direction=0;direction<2;direction++){
        let prior=null
        for(const [x,z] of route.reverse()){
          const [u,v]=toVilla(x,z)
          const h=stream.floor(u,v,prior)
          assert(!stream.blocked(u,v,prior))
          walkError=Math.max(walkError,Math.abs(h+home.alt-sample(x,z)-.132))
          if(prior!==null)maxRise=Math.max(maxRise,Math.abs(h-prior))
          prior=h
          steps++
        }
      }
    }
    for(let d=-1;d<1.75;d+=.12){
      const x=bx-d*dx/len,z=bz-d*dz/len
      assert.equal(world.terrain(x,z),surfaceAt(s,x,z))
    }
  }
}
assert(steps>1500&&cuts>60&&maxRise<.052&&walkError<.00001)
assert(fit<raw*.25&&fit/samples<.09)
console.log({steps,cuts,maxRise,walkError,raw:raw/samples,fit:fit/samples})
