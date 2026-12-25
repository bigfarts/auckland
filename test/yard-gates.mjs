// Use the actual worker batches and the projected regional camera.
// The mounting posts must remain fixed while the gate rises, even if
// two leaves share one material batch.
import * as T from 'three'
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {boundaries,frontageFences} from '../src/auckland/streetscape-fronts.js'
import {nearSegment} from '../src/auckland/world.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {mountGates,gateFrame} from '../src/auckland/streetscape-gates.js'
import {moveLeaf} from '../src/auckland/streetscape-gate-motion.js'
import {picketBoard} from '../src/auckland/streetscape-pickets.js'
const {world,area}=district()
const examples=[
  [16838.28,4490.602,'Selwyn Road palings',true],
  [16804.427,4513.947,'Selwyn Road arch',true],
  [16872.334,4470.341,'Selwyn Road return',true],
  [6692.865,1767.91,'Lucia Glade',false],
  [7169.644,2221.122,'Pyatt Crescent',false],
  [-1054.162,-1084.888,'John Street',true],
  [13729.477,38180.916,'East Street',false],
  [-302.11,2569.87,'King Edward Street',true],
  [-479.338,3236.918,'Dunbar Road',true,-1],
  [-793.367,2532.575,'Paice Avenue',true],
  [-770.04,2629.788,'Gribblehirst Road',true],
  [-7088.28,5267.99,'Hinekohu Street',true],
  [-3072.137,2258.751,'Fifth Avenue',true],
  [-598.262,3459.031,'Volcanic Street',true],
  [-4223.842,-156.362,'Harbour View Road',true],
  [2769.031,11191.754,'Wallace Road',true]
]
const p=new T.Vector3(),plate=new T.MeshBasicMaterial()

// Every gate has the same head shape as its front fence. Include on-edge
// cases, where a split shoulder could produce a zero or inverted normal.
{
  const u=new T.Vector3(),v=u.clone()
  let n=0,grain=0,returns=0,heads=0
  for(let key=0;key<8;key++){
    const b=new District(world,0,0,60,0,1)
    picketBoard(b,0,.036,1,.07,0xffffff,key<<4,2,1.018)
    for(const {id,i,p:points,n:normals,u:uv} of b.finish().parts){
      for(let j=0;j<i.length;j+=3){
        const a=i[j],c=i[j+1],d=i[j+2]
        p.fromArray(points,3*a)
        u.fromArray(points,3*c).sub(p).cross(v.fromArray(points,3*d).sub(p))
        assert(u.lengthSq()>1e-16)
        assert(u.normalize().dot(v.fromArray(normals,3*c))>126)
        n++
      }
      if(id==='paling'){
        for(let j=1;j<uv.length;j+=2){
          assert(uv[j]>=1536&&uv[j]<1920)
          if(Math.abs(uv[j-1])>=256){
            assert(uv[j-1]<0,'No head or screw on a narrow return')
            returns++
          }else if(j<32)grain++
          else{
            const k=(j-1)*1.5
            const t=(points[k]+.035)/.07
            const expectedU=uv[0]+t*(uv[2]-uv[0])
            const expectedV=uv[1]+points[k+1]-.036
            assert(Math.abs(Math.abs(uv[j-1])-expectedU)<.00003)
            assert(Math.abs(uv[j]-expectedV)<.00013)
            heads++
          }
        }
      }
    }
  }
  assert(n<220&&grain===64&&returns===grain&&heads>50)
}
let skipped=0,gates=0,rising=0,vertices=0,gap=Infinity,clear=Infinity
for(const [x,z,street,expected,west=0] of examples){
  area(x,z,516)
  const b=new District(world,60*(Math.floor(x/60)+west),60*Math.floor(z/60),60,0,1)
  b.box(x,54,z,1,1,1,0xffffff,'metal')
  b.flush()
  boundaries(b,survey(b,31))
  const data=b.finish(),group=new T.Group(),scene=new T.Scene()
  scene.add(group)
  for(const part of data.parts){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(part.p,3))
    g.setAttribute('normal',new T.BufferAttribute(part.n,3,true))
    group.add(new T.Mesh(g,plate))
  }
  const eye=new T.Vector3(),region={view:{camera:{position:eye}}}
  mountGates(region,group,data)
  const all=region.yardGates??new Set()
  const items=[...all].flat()
  assert.equal(items.length,data.decor.filter(r=>r.kind==='gardenGate').length,street)
  const entry=items.find(({row:r})=>Math.hypot(x-r.x,z-r.z)<.147)
  assert.equal(!!entry,expected,street)
  if(entry){
    const {row:r,pivot,axis}=entry
    gates++
    if(r.rise)rising++
    const initial=data.parts.map(m=>[m.p.slice(),m.n.slice()])
    for(let k=0;k<=8;k++){
      moveLeaf(entry,k/8)
      for(const {g,start,end,base} of entry.parts){
        const {position,normal}=g.attributes
        assert(start%3===0&&end%3===0&&end<=position.array.length)
        for(let i=start;i<end;i+=3){
          p.fromBufferAttribute(normal,i/3)
          assert(Math.abs(p.length()-1)<.017,'normal '+street)
          p.fromBufferAttribute(position,i/3)
          assert(Number.isFinite(p.x+p.y+p.z))
          const u=(p.x+b.ox-r.x)*r.tx+(p.z+b.oz-r.z)*r.tz
          if(k===8)clear=Math.min(clear,Math.abs(r.pin)+u*r.hinge)
          if(k>0){
            const delta=axis.x*(base[i-start]-p.x)+axis.y*(base[i-start+1]-p.y)+axis.z*(base[i-start+2]-p.z)
            assert(Math.abs(delta)<.00012,'rotation axis '+street)
            const d=Math.hypot(base[i-start]-pivot.x,base[i-start+1]-pivot.y,base[i-start+2]-pivot.z)
            assert(Math.abs(d-p.distanceTo(pivot))<.00012,'hinge '+street)
          }
          if(p.y<r.y-.316)gap=Math.min(gap,p.y-groundAt(b,p.x+b.ox,p.z+b.oz)-.132)
          vertices++
        }
      }
    }
    moveLeaf(entry,0)
    function step(u,v){
      const [X,Z]=toVilla(r.x+r.tx*u-r.tz*v,r.z+r.tz*u+r.tx*v)
      eye.set(X,r.y-home.alt+.651,Z)
      gateFrame(region,1/36)
    }
    for(let i=-40;i<=40;i++)step(i*.05,1.072)
    assert.equal(entry.f,0,'pedestrian passing '+street)
    for(let i=34;i>=-67;i--){
      step(0,i*.056)
      if(i<6&&i> -25)assert.equal(entry.f,1,'entering '+street)
    }
    for(let i=0;i<81;i++)step(0,-3.75)
    assert.equal(entry.f,0,street)
    for(let i=-58;i<=42;i++){
      step(0,i*.067)
      if(i<6&&i> -22)assert.equal(entry.f,1,'leaving '+street)
    }
    for(let i=0;i<81;i++)step(0,3.75)
    assert.equal(entry.f,0,street)
    data.parts.forEach(({p,n},i)=>{
      assert.deepEqual(p,initial[i][0])
      assert.deepEqual(n,initial[i][1])
    })
  }else skipped++
  group.removeFromParent()
  assert.equal(all.size,0)
}
assert(gates&&rising&&skipped)
assert(gap>.012)
assert(clear>.77)
// At a registered stem both the collision box and the outermost
// pier vertices must clear the base. The dry line stays in place for
// approach planning and for deciding when a tree should bend its roots.
const stems=[
  [-785.5,263.5,1.11],   // plane, basalt wall
  [798.5,-8904.5,.71],   // lime, pickets
  [-121.5,-29.5,.32]     // smaller verge tree
]
for(const [x,z,r] of stems){
  area(x,z,516)
  let wall=Infinity,mesh=Infinity,hit=Infinity
  for(let i=Math.floor((x-18)/60);i<=Math.floor((x+18)/60);i++){
    for(let j=Math.floor((z-18)/60);j<=Math.floor((z+18)/60);j++){
      const b=new District(world,60*i,60*j,60,0,1)
      boundaries(b,survey(b,31))
      for(const s of frontageFences(b)){
        wall=Math.min(wall,Math.sqrt(nearSegment(x,z,s.ax,s.az,s.bx,s.bz)))
      }
      for(const [a,c,w,h,angle] of b.obstacles){
        const k=Math.cos(angle),s=Math.sin(angle)
        const u=(x-a)*k-(z-c)*s,v=(x-a)*s+(z-c)*k
        hit=Math.min(hit,Math.hypot(Math.max(0,Math.abs(u)-w),Math.max(0,Math.abs(v)-h)))
      }
      const y=groundAt(b,x,z)
      for(const {p} of b.finish().parts)for(let k=0;k<p.length;k+=3){
        if(p[k+1]-y>1.5||p[k+1]-y<-.155)continue
        mesh=Math.min(mesh,Math.hypot(p[k]+b.ox-x,p[k+2]+b.oz-z))
      }
    }
  }
  assert(wall<.23&&mesh>r&&hit>r&&hit<2.3)
}
console.log({gates,rising,skipped,vertices,gap,clear})
