// node test/vegetation-close.mjs
// A planted row straddles the switch between a curved leaf and the
// simpler outline. No plant is allowed to disappear or cast twice.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {hedgeBands,ranges} from '../src/auckland/vegetation-materials.js'
import {treeMeshes} from '../src/auckland/vegetation-lod.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {treePacket,stride} from '../src/auckland/vegetation-packet.js'

const [far,near]=hedgeBands
assert.equal(near.z,far.x)
assert.equal(near.w,far.y)
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const form='griselinia'
const ordinary=plant(form,0)[0][0],curved=plant(form,0,null,true)[0][0]
const size=g=>g.attributes.position.count
assert(size(curved)>size(ordinary))
assert(curved.index.count<ordinary.index.count*4)
function anchors(g){
  const {position:p,uv,color}=g.attributes
  const points=[]
  for(let i=0;i<p.count;i++){
    const v=uv.getY(i)
    if(uv.getX(i)!==.5||v!==0&&v!==1)continue
    points.push([p.getX(i),p.getY(i),p.getZ(i),v,color.getX(i),color.getY(i),color.getZ(i)])
  }
  return points
}
const points=anchors(ordinary)
assert(points.length>2600)
assert.deepEqual(anchors(curved),points)

const x=1280,z=320,trees=Array.from({length:9},(_,i)=>({
  form,x:i-4,y:12,z:0,key:i*71+3937,light:8,h:2.6,rx:.83,rz:.812,dx:.08,dz:.11
}))
let checks=0
for(const plantQuality of [0,1,2]){
  const lens=new T.PerspectiveCamera(53,1.6,.05,410)
  const mat={plantQuality,plantLens:lens,plantEye:lens.position,treeFlax0:new T.MeshLambertMaterial(),
    treeGriselinia:new T.MeshLambertMaterial(),treeGriseliniaClose:new T.MeshLambertMaterial()}
  const bands=new Map(plantQuality?[[mat.treeGriselinia,far],[mat.treeGriseliniaClose,near]]:
    [[mat.treeFlax0,new T.Vector4(...ranges[0])]])
  const group=new T.Group(),packet=treePacket(trees,plantQuality),{data}=packet[0]
  treeMeshes(group,mat,{x,z,trees:packet})
  const bed=group.children[0]
  const [u,v]=toVilla(x,z)
  group.position.set(u,-home.alt,v)
  group.rotation.y=-home.angle
  group.updateMatrixWorld(true)
  function move(dx,dz,yaw=0){
    const [a,b]=toVilla(x+dx,z+dz)
    lens.position.set(a,13.45-home.alt,b)
    lens.rotation.y=yaw
    lens.updateMatrixWorld(true)
    bed.update(lens)
    const active=trees.map(()=>[]),detail=[]
    for(const mesh of bed.children)if(mesh.visible&&bands.has(mesh.material)){
      const band=bands.get(mesh.material)
      assert.equal(size(mesh.geometry),size(band===near?curved:ordinary))
      const n=mesh.count
      assert(mesh.castShadow)
      mesh.onBeforeRender(null,null,lens)
      assert(mesh.count<=n)
      mesh.onAfterRender()
      assert.equal(mesh.count,n)
      for(let j=0;j<n;j++){
        const m=mesh.instanceMatrix.array.subarray(j*16,j*16+16)
        const i=m[12]+4
        assert(!active[i].includes(band))
        assert.deepEqual(m,data.subarray(i*stride,i*stride+16))
        assert.deepEqual(mesh.instanceColor.array.subarray(j*3,j*3+3),data.subarray(i*stride+19,i*stride+22))
        active[i].push(band)
        checks++
      }
    }
    for(let i=0;i<trees.length;i++){
      const at=i*stride
      const d=Math.hypot(dx-data[at+12],13.45-data[at+22],dz-data[at+14])/data[at+24]
      if(active[i].includes(near)&&d<near.w)detail.push(i)
      // The two levels use disjoint portions of the same screen rank
      // and identical instance matrices in both lighting and depth.
      for(let j=0;j<16;j++){
        const rank=(j+.5)/16
        const layers=active[i].filter(b=>rank>=ease(d,b.z,b.w)&&rank<ease(d,b.x,b.y))
        assert.equal(layers.length,1,'coverage at quality '+plantQuality+' plant '+i)
      }
    }
    return detail.sort()
  }
  assert.equal(move(0,7).length,0)
  const nearby=move(0,2.8)
  if(plantQuality)assert(nearby.includes(4)&&nearby.length<trees.length)
  else assert.deepEqual(nearby,[])
  assert.deepEqual(move(0,2.8,Math.PI),nearby)
  for(let i=-5;i<=5;i++)move(i,2,i*.41)
  assert.equal(move(0,7).length,0)
}
console.log(checks,'hedge instance and shadow checks,',points.length,'blade endpoints')
