// Exercise the rendered ramp, independently of the mast solver.
// Clip each triangle to the same visible UV range as tactileMaterial.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {signalColumns} from '../src/auckland/traffic-lights.js'
import {markings} from '../src/auckland/streetscape-markings.js'

import {roadLayers} from '../src/auckland/paving.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {createKerbs,kerbNormal} from '../src/auckland/streetscape-curbs.js'

function kerbsAt(b){
  const {cuts}=markings(b)
  const {kerbs,items}=roadLayers(b)
  createKerbs(b,kerbs,new Uint8Array(256*256*4),256,items,accessPaths(b,4),cuts,(x,z)=>groundAt(b,x,z))
  const buf=b.batches.get('tactile')
  if(!buf)return []
  const {i,p,u}=buf
  const polys=[]
  for(let k=0;k<i.length;k+=3){
    let shape=[]
    for(let j=k;j<k+3;j++){
      const a=i[j]
      shape.push([p[a*3]+b.ox,p[a*3+2]+b.oz,u[a*2+1]])
    }
    for(const [depth,sign] of [[.3,1],[.9,-1]]){
      const clipped=[]
      let prev=shape.at(-1)
      for(const q of shape){
        const a=(prev[2]-depth)*sign,c=(q[2]-depth)*sign
        if(a*c<0)clipped.push(prev.map((x,l)=>x+(q[l]-x)*a/(a-c)))
        if(c>=0)clipped.push(q)
        prev=q
      }
      shape=clipped
    }
    if(shape.length>=3)polys.push(shape)
  }
  return polys
}
function clearance({x,z,arm},polys){
  let best=Infinity
  for(const poly of polys){
    let [u,v]=poly.at(-1),cnt=0
    for(const [a,c] of poly){
      const dx=a-u,dz=c-v
      const d=((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)
      const t=Math.min(1,Math.max(0,d))
      best=Math.min(best,(x-u-t*dx)**2+(z-v-t*dz)**2)
      if((v>z)!==(c>z)&&u+(z-v)*dx/dz>x)cnt++
      u=a;v=c
    }
    if(cnt%2)best=0
  }
  return Math.sqrt(best)-(arm?.189:.127)
}

// Long, straight kerbs between unequal returns. At a 1.2 m landing
// depth, the end of a band must stay transverse to its crossing.
for(const sign of [-1,1])for(const angle of [0,.76,2.38]){
  const tx=Math.cos(angle),tz=Math.sin(angle)
  const end=skew=>({nx:sign*(-tz+tx*skew),nz:sign*(tx+tz*skew)})
  const l=end(-1.11),r=end(-.64)
  let prior
  for(let k=0;k<=380;k++){
    const t=k*.1
    const [x,z]=kerbNormal(l,r,tx,tz,sign,t,38)
    const u=t+(tx*x+tz*z)*1.2
    if(!k||k===380){
      const point=k?r:l
      assert(Math.hypot(x-point.nx,z-point.nz)<1e-8,'open mitre')
    }
    if(t>2.8&&t<35.2)assert(Math.abs(u-t)<1e-8,'skewed tactile strip')
    if(k)assert(u>prior,'folded concrete')
    prior=u
  }
}

// Straight and divided crossings, angled corners and two-way approaches.
const sites=[[-216.1,3130.25,2],[-558.75,-1096.85,4],[1282.85,-6459.15,2],
  [11526.6,15376.95,2],[1191.4,-289.05,2],[-5536.95,5097.1,3]]
const {world,area}=district()
let tested=0,min=Infinity
for(const [x,z,n] of sites){
  area(x,z,352)
  const b=new District(world,Math.floor(x/2)*2-34,Math.floor(z/2)*2-34,68,0,1)
  const pads=kerbsAt(b)
  const posts=[...signalColumns(b)].filter(p=>Math.hypot(p.j.x-x,p.j.z-z)<.01)
  assert.equal(posts.length,n,'signals missing at '+[x,z])
  for(const p of posts){
    const gap=clearance(p,pads)
    assert(gap>.035&&gap<.36,p.e.name+' tactile gap '+gap)
    const chunk=new District(world,60*Math.floor(p.x/60),60*Math.floor(p.z/60),60,1,0)
    const local=[...signalColumns(chunk)].find(q=>q.e.key===p.e.key)
    assert(local&&Math.hypot(local.x-p.x,local.z-p.z)<.0001,'unstable base at '+[p.x,p.z])
    min=Math.min(gap,min)
    tested++
  }
}
console.log(tested+' bases, minimum tactile gap '+min.toFixed(3)+' m')
