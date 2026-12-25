// node test/grain-mill.mjs [held-out-side-returns.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {within} from '../src/auckland/world.js'
import {millEnvelope,supportedEnvelope} from '../src/auckland/architecture-support.js'
import {district} from './district.mjs'

const {area,world}=district()
area(9730,17792,381)
const owners=[...world.houses(9730,17792,105,true)]
const house=id=>owners.find(m=>m.id===id)
const mill=house(4079174),bin=house(4079972),{r,s}=mill
const far=JSON.parse(gunzipSync(Buffer.from(readFileSync('Auckland-data/skyline.js','utf8').split('"')[3],'base64')))
  .skyline.find(([i,j])=>i===8&&j===14)[2].find(q=>q[0]===mill.id)
const revised=millEnvelope(r)
assert.notEqual(revised,r)
assert.deepEqual(millEnvelope(far)[10],revised[10])
assert.deepEqual(supportedEnvelope(r),revised)
assert.deepEqual(revised.slice(0,10),r.slice(0,10))
assert.deepEqual(revised[10].map(q=>q[0]),[109,320])
assert.deepEqual(revised[10][1][1].slice(0,10),r[10][1][1].slice(0,10))
for(const k of [0,1,2,5,6,8,9,10,11,12,13]){
  const copy=structuredClone(r)
  // Day/night swatches vary independently of a signed structure.
  if(k===5){
    copy[k]^=1
    assert.deepEqual(millEnvelope(copy)[10],revised[10])
    continue
  }
  if(Array.isArray(copy[k]))copy[k].push(1)
  else copy[k]=(copy[k]??0)+1
  assert.equal(millEnvelope(copy),copy)
}

const A=-.4073,C=Math.cos(A),S=Math.sin(A)
const pt=(x,z)=>[9730.035+x*C-z*S,17792.29+x*S+z*C]
const position=pt(9.84,-18)
const checks=[position,pt(9.84,-23.4),pt(15,-23),pt(20,-29),pt(24,-33)]
const inside=(row,[x,z])=>within(row[10][1][1],x-s.x,z-s.z,.1)
assert(inside(r,position)&&!inside(revised,position))
assert.deepEqual(checks.map(q=>inside(revised,q)),[false,true,false,true,true])

function readVolume(level){
  const ray=rays(checks.map(p=>[...p,0]),'levels')
  for(const m of [mill,bin]){
    if(level<3){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,2)
      homes(b)
      const {parts,solids}=b.finish()
      if(m===bin)assert.equal(solids.length,12)
      for(const q of parts)ray.mesh(q.p,q.i,b.ox,b.oz)
    }else{
      const mesh=blocks([[8,14,[m.r]]])
      ray.mesh(mesh.position,mesh.index,0,0)
    }
    const h=ray.error()
    if(m===mill){
      for(const [k,w] of [32.1,53.2,32.1,53.2,53.2].entries()){
        assert(Math.abs(h[k]-w)<.11,[level,k,w,h[k]])
      }
    }else assert(Math.abs(h[0]-50.48)<.05,[level,h[0]])
  }
}
for(let k=0;k<4;k++)readVolume(k)

// The shadow volume must use the same separation on both voxel scales.
let open=0
for(const quality of [0,1]){
  const n=40,h=34,N=n*n,g=new Uint32Array(N*h)
  const options={n,h,spacing:quality?.68:1,ratio:6,below:17,quality}
  const {x0,z0,y0,step}=lightGrid(world,g,options,false,{x:position[0],z:position[1],y:41})
  for(let i=0;i<N;i++){
    const x=x0+(i%n+.5)*step,z=z0+(Math.floor(i/n)+.5)*step
    if(!inside(r,[x,z])||inside(revised,[x,z]))continue
    if(Math.hypot(x-position[0],z-position[1])>4)continue
    const at=y=>g[i+Math.floor((y-y0)/step)*N]
    assert(at(31.5)&&!at(35)&&!at(46))
    open++
  }
}
assert(open>41)

function meanDistance(row,samples){
  const p=row[10][1][1]
  let sum=0
  for(const [u,v] of samples){
    const x=u+9730-s.x,z=v+17792-s.z
    let best=Infinity
    for(let k=0,j=p.length-2;k<p.length;j=k,k+=2){
      const a=p[j]*.1,b=p[j+1]*.1,c=p[k]*.1-a,d=p[k+1]*.1-b
      const t=Math.max(0,Math.min(1,((x-a)*c+(z-b)*d)/(c*c+d*d)))
      best=Math.min(best,Math.hypot(x-a-c*t,z-b-d*t))
    }
    sum+=best
  }
  return sum/samples.length
}
if(process.argv[2]){
  const points=JSON.parse(readFileSync(process.argv[2]))
  const old=meanDistance(r,points),fit=meanDistance(revised,points)
  assert(points.length>380&&fit<.1&&fit<.2*old)
  console.log('Upper wall controls',points.length,old.toFixed(3),fit.toFixed(3))
}
console.log('Four mill and transfer meshes, lower roof daylight columns',open)
