// node test/architecture-cut-plinths.mjs
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {terrainBand,foundation} from '../src/auckland/architecture-foundation.js'
import {footing} from '../src/auckland/architecture-recess.js'
import {district} from './district.mjs'

// A cut bank starts above the timber piles on the downhill end. Neither
// the porch nor a recessed roller door may be sealed by an uphill course.
const {world,area}=district()
const block=level=>new District(world,0,0,60,level,1)
const grade=(x,z)=>.407+.229*x+.125*z
const plan={steps:{l:-.376,r:.692},garage:{t:5,w:2.75},
  windows:[{l:1.414,r:2.924,a:1.614},{l:7.198,r:8.076,a:2.185}]}
const trim={old:true,trim:0xdbdad5}
let steps=0
for(const level of [0,1,2]){
  const b=block(level),band=terrainBand(grade,18,null,level)
  foundation(b,trim,band,-9,9,.15,grade,plan,5)
  const g=b.batches.get('archBlock')
  if(level){assert.equal(g,undefined);continue}
  for(let i=0;i<g.p.length;i+=12){
    const [l,a,d,r,,,,c]=g.p.slice(i,i+8)
    assert.ok(d>.126&&d<.135,'plinth must clear the picture-panel drip')
    assert.ok(r-l>.1&&a<c&&a<grade(l,d))
    assert.ok(r<plan.steps.l-.15||l>plan.steps.r+.15)
    assert.ok(r<plan.garage.t-plan.garage.w*.5-.2||l>plan.garage.t+plan.garage.w*.5+.2)
    for(const w of plan.windows)if(l<w.r+.16&&r>w.l-.16)assert.ok(c+.037<w.a-.17)
    steps++
  }
  assert.ok(steps>=3&&steps<14)
}

// Preserve a single quad on a plane. When the bank crests in the centre
// the contact strip must follow the crest on both sides.
for(const slope of [0,.22]){
  const b=block(0)
  const grade=(x,z)=>-.13*z-slope*Math.abs(x)
  footing(b,grade,-.8,.8)
  const {p}=b.batches.get('archRecess')
  assert.equal(p.length,slope?24:12)
  for(let i=0;i<p.length;i+=12){
    const x=(p[i]+p[i+6])*.5,z=(p[i+2]+p[i+8])*.5
    assert.ok(Math.abs((p[i+1]+p[i+7])*.5-grade(x,z)-.147)<1e-6)
  }
}

// Wall probes in local NZTM metres. The last column is the nearest 1 m
// 2024 Auckland DEM sample. Each has a high DSM return 1.3 m inside and
// low ground outside. The samples verify grade, not foundation material.
const controls=[
  [2736330,-6992.345,-49337.144,.345,.939,71.40],    // McKinney Road
  [4047687,21612.597,3585.662,-.241,.971,13.80],     // Beachlands Road
  [3930955,-3942.177,1398.947,-.523,-.852,25.47],    // Alberta Street
  [4113861,14089.212,1977.382,-.260,-.966,5.33],     // Eastern Beach Road
  [3804145,-1419.154,-11500.091,.573,-.820,62.87],   // Laurina Road
  [3690112,-12147.350,3471.150,.316,-.949,32.61],    // San Vito Place
  [3774776,-4959.562,-5198.806,-.205,.979,41.52],    // Island Bay Road
  [3983800,5675.174,4495.887,-.911,-.412,51.90],     // Amy Street
  [4203415,11541.617,22201.986,-.403,-.915,12.98]    // Carnoustie Drive
]
const a=new Vector3(),d=new Vector3(),c=new Vector3(),hit=new Vector3()
let probes=0
for(const [id,x,z,nx,nz,dem] of controls){
  area(x,z,211)
  const m=[...world.houses(x,z,42,true)].find(q=>q.id===id)
  assert.ok(m,'missing house '+id)
  const b=new District(world,m.x-.005,m.z-.005,.01,0,1)
  homes(b)
  const {parts}=b.finish()
  assert.ok(Math.abs(groundAt(b,x,z)-dem)<.13,'grade changed '+id)
  // The visible toe stays inside the walking clearance of the wall.
  const u=x+.131*nx,v=z+.131*nz
  assert.ok(world.blocked(u,v,.18)&&!world.blocked(x+.41*nx,z+.41*nz,.18))
  const y=groundAt(b,u,v)+.132
  const ray=new Ray(new Vector3(x+.253*nx-b.ox,y+.016,z+.253*nz-b.oz),new Vector3(-nx,0,-nz))
  let seated=false
  for(const part of parts){
    if(part.id!=='archBlock')continue
    assert.ok(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite))
    for(let j=0;j<part.i.length;j+=3){
      a.fromArray(part.p,3*part.i[j])
      d.fromArray(part.p,3*part.i[j+1])
      c.fromArray(part.p,3*part.i[j+2])
      if(ray.intersectTriangle(a,d,c,true,hit)&&Math.abs(ray.origin.distanceTo(hit)-.122)<.004)seated=true
    }
  }
  assert.ok(seated,'missing return '+id)
  probes++
}
console.log('Cut foundations',{steps,probes})
