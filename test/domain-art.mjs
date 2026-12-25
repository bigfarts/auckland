// node test/domain-art.mjs. Pass --laser via scripts/auckland/domain-art.py.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Triangle} from '../vendor/three/three.core.js'
import {V} from '../src/mesh.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {domainArt} from '../src/auckland/streetscape-domain-art.js'
import {streetscape} from '../src/auckland/streetscape.js'

const samples=process.argv.includes('--laser')?JSON.parse(readFileSync(0,'utf8')):null
const {world,get,area}=district(),s=get('21_-6')
area(26052,-6050,145)
const sizes=[]
for(const [name,x,z,rise,sign,px] of [
  ['ram',26032.01,-6037.84,2.41,.98,8316],
  ['pod',26056.62,-6029.28,3.17,-Math.PI/2,8566]
]){
  const site=(level,region=world)=>new District(region,x-8,z-8,16,level,1)
  const host=site(0),q=survey(host,6)
  assert(!world.roadAt(x,z,1.48,()=>true)&&!world.blocked(x,z,1.48))
  for(const t of [...q.points,...q.posts,...correctedTrees(host)]){
    if(t.k!==49)assert(Math.hypot(t.x-x,t.z-z)>4)
  }
  for(const mutate of [
    p=>p.p.find(r=>r[1]===px&&r[0]===49)[1]++,
    p=>p.p.find(r=>r[1]===px&&r[0]===49)[4]='different',
    p=>p.b.find(r=>r[0]===4265028)[1][0]++,
    p=>p.r[54][7][0]++
  ]){
    const copy=structuredClone(Object.fromEntries(['x','z','i','j','b','r','a','d','p'].map(k=>[k,s[k]])))
    mutate(copy)
    const b=site(0,Object.assign(Object.create(world),{at:()=>copy}))
    domainArt(b)
    assert(!b.batches.size&&!b.obstacles.length)
  }
  for(const level of [0,1,2]){
    const b=site(level),base=groundAt(b,x,z)+.132
    domainArt(b)
    assert.equal(b.obstacles.length,1)
    const [u,v,w,d,theta]=b.obstacles[0]
    assert(Math.abs(x-u)+Math.abs(z-v)+Math.abs(theta-sign)<1e-8)
    assert(w>0&&d>0&&Math.hypot(w,d)<1.48)
    assert.equal(b.crowns.length,!level&&name==='ram'?4:0)
    if(level<2)assert(b.batches.has('outcrop')&&b.batches.has('plaster')&&!b.batches.has('rock'))
    for(const t of b.crowns){
      const a=b.ox+t.x,c=b.oz+t.z
      assert(Math.hypot(a-x,c-z)<.914&&t.h<.35)
      if(samples)assert(samples.edge.some(([u,h,v,k])=>Math.hypot(u-a,v-c)<.01&&
        (k===4||k===18)&&Math.abs(h-t.h)<.082))
    }
    const check=site(level)
    streetscape(check)
    assert.deepEqual(check.obstacles.filter(([a,c])=>Math.hypot(x-a,z-c)<2),b.obstacles)
    const triangles=[]
    let lo=Infinity,hi=-Infinity
    for(const [key,{p,n,i}] of b.batches){
      assert((level===2)===(key==='far'))
      for(let k=0;k<p.length;k+=3){
        const h=p[k+1],a=p[k]+b.ox,c=p[k+2]+b.oz
        lo=Math.min(lo,h-base)
        hi=Math.max(hi,h-base)
        if(h>base+.27)assert(Math.hypot(a-x,c-z)<1.5)
        assert(Math.abs(V().fromArray(n,k).length()-1)<1e-6)
      }
      const point=j=>V().fromArray(p,j*3).add(V(b.ox,-base,b.oz))
      for(let k=0;k<i.length;k+=3){
        const a=i[k],c=i[k+1],d=i[k+2]
        const tri=new Triangle(point(a),point(c),point(d))
        const N=V().fromArray(n,3*a).add(V().fromArray(n,3*c)).add(V().fromArray(n,3*d))
        assert(tri.getArea()>1e-6&&tri.getNormal(V()).dot(N)>0)
        triangles.push(tri)
      }
    }
    assert(lo<-.1&&lo>-.24&&Math.abs(hi-rise)<.055)
    assert(triangles.length<[5480,2550,925][level])
    sizes.push(triangles.length)
    if(samples){
      const error=samples[name].map(([x,y,z])=>{
        const p=V(x,y,z),closest=V()
        let best=Infinity
        for(const tri of triangles)best=Math.min(best,tri.closestPointToPoint(p,closest).distanceTo(p))
        return best
      }).sort((a,b)=>a-b)
      const n=error.length,median=.5*(error[n/2-1]+error[n/2]),q90=error[Math.ceil(n*.9)-1]
      assert.equal(n,name==='ram'?18:46)
      console.log(name,level,'count',n,'median',median.toFixed(3),'p90',q90.toFixed(3),'max',error.at(-1).toFixed(3))
      assert(median<.12&&q90<.24&&error.at(-1)<.4)
    }
  }
}
// Island boundary and ram are clear of the southern approach.
const b=new District(world,26020,-6060,48,0,1)
domainArt(b)
assert.equal(b.obstacles.length,2)
for(let j=0;j<=30;j++){
  const x=26035.2+.075*(245+117*j/30),z=-6086.4+.075*(809+22*j/30)
  assert(!world.blocked(x,z,.32))
  for(const [u,v,w,d] of b.obstacles)assert(Math.hypot(x-u,z-v)>Math.hypot(w,d)+1.6)
}
console.log('Ostend Domain sculptures, triangles by LOD',sizes)
