// Exercise the same non-parcel house alignments and walking cuts as the worker.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {axisGuide} from '../src/auckland/streetscape-axis.js'
import pages from '../src/auckland/streetscape-axis-data.js'
import {boundaryRuns,boundaries} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {nearSegment} from '../src/auckland/world.js'

let open=0,gaps=0,panels=0,pale=0
for(const data of Object.values(pages)){
  const rows=Buffer.from(data,'base64')
  assert.equal(rows.length%7,0)
  let prev=-1
  for(let i=0;i<rows.length;i+=7){
    const id=rows.readUInt32LE(i),a=rows[i+4],b=rows[i+5],h=rows[i+6]
    assert(id>prev)
    prev=id
    if(h===1){open++;continue}
    assert(Math.abs(b-a)>=36&&Math.max(Math.abs(a-128),Math.abs(b-128))<=94)
    if(h===0)gaps++
    else{
      assert((h&63)>=14&&(h&63)<=55)
      if(b<a)pale++
      panels++
    }
  }
}
assert.deepEqual({open,gaps,panels,pale},{open:5486,gaps:13112,panels:364,pale:1})

// Optionally match every record against the replayed house and road frames.
if(process.argv[2]){
  const tiles=new Map()
  let n=0
  for(const line of readFileSync(process.argv[2],'utf8').trim().split('\n')){
    const [id,u,v,road,x,z,tx,tz]=JSON.parse(line)
    const key=u+'_'+v
    if(!tiles.has(key))tiles.set(key,{i:u/1200,j:v/1200})
    const q={x,z,nx:tz,nz:-tx,rim:0,m:{id,s:tiles.get(key)},road:{id:road}}
    if(axisGuide(q))n++
  }
  assert.equal(n,open+gaps+panels)
}

const sites=[
  [3947604,36.9587,3899.5378,37],
  [3802471,4052.9173,-2935.365,33],
  [3803209,4451.9021,-2716.6738,0],
  [3803203,4469.9895,-2713.3609,1],
  [3961643,-552.0828,-751.4519,19],
  [3961484,-333.3651,-1098.1181,0],
  [3962932,-256.6882,-1385.2281,1],
  [3671455,-9887.3846,2089.7721,51],
  [3679429,-8556.4671,2287.4806,0],
  [3678638,-8636.112,2481.4301,1],
  [3810325,1999.9524,-9353.3199,41],
  [3865187,1232.6594,-12075.4416,0],
  [3865189,1250.3918,-12068.7794,1],
  [4041632,13561.5583,3142.396,34],
  [4152802,12018.1275,4387.2613,0],
  [4152675,12037.1905,4278.8192,1],
  [4231947,11674.0151,19636.2149,40],
  [4230517,11190.5447,22005.0992,0],
  [4230943,11036.6061,21645.8536,1],
  [4017522,-1986.1573,5126.5654,28],
  [3727942,-2451.5016,5338.2859,0],
  [3727950,-2417.929,5367.4461,1],
  [-175279634119,14284.9064,13451.1923,34],
  [4082813,19016.2432,10249.8893,0],
  [-180275646718,20303.579,11057.7496,1]
]
const {area,world}=district()
let walks=0
for(const [id,x,z,h] of sites){
  area(x,z,355)
  const m=[...world.houses(x,z,70)].find(m=>m.id===id)
  for(const level of [0,1]){
    const b=new District(world,x-30,z-30,60,level,1)
    const q=frontagePlan(b,m),p=axisGuide(q)
    assert.equal(p?.profile.hint,h,id+' registered')
    assert.equal(axisGuide({...q,x:q.x+.02}),undefined,id+' stale')
    assert.equal(axisGuide({...q,lot:{}}),undefined,id+' parcel')
    const {ax,az,tx,tz,profile}=p
    const along=(x,z)=>(x-ax)*tx+(z-az)*tz
    const on=(x,z)=>Math.abs((z-az)*tx-(x-ax)*tz)<.004&&Math.abs(along(x,z))<12
    const rows=boundaryRuns(b).filter(f=>on(f.ax,f.az)&&on(f.bx,f.bz))
    const clear=(x,z)=>assert(!rows.some(f=>nearSegment(x,z,f.ax,f.az,f.bx,f.bz)<.24**2),id+' blocked')
    if(h===1)assert(!rows.length,id+' open')
    else{
      const [a,d]=profile.runs[0]
      if(!h){
        for(let t=a+.71;t<d-.71;t+=.15)clear(ax+tx*t,az+tz*t)
      }else{
        assert(rows.length,id+' panel')
        for(const f of rows){
          assert(Math.abs(f.height-(h&63)*.04)<.001,id+' height')
          if(profile.pale)assert.equal(f.kind,'timber')
          for(const u of [along(f.ax,f.az),along(f.bx,f.bz)])
            assert(u>=a-.001&&u<=d+.001,id+' overrun')
        }
      }
    }
    for(const p of q.paths){
      walks++
      for(let t=0;t<=1;t+=.01)clear(p.ax+t*(p.bx-p.ax),p.az+t*(p.bz-p.az))
    }
    boundaries(b,survey(b,31))
    for(const part of b.finish().parts){
      assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite))
      assert(part.i.every(k=>k<part.p.length/3))
    }
  }
}
assert(walks>=2*sites.length)
console.log({open,gaps,panels,pale,sites:sites.length,walks})
