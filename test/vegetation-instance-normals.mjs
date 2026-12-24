// node test/vegetation-instance-normals.mjs
// A fitted crown can lean and have a non-orthogonal footprint. Compare
// transported normals with the actual triangles and verify that the
// high-detail terminal shoots can use their simpler rotation.
import assert from 'node:assert/strict'
import {Matrix3,Matrix4,Vector3} from '../vendor/three/three.module.js'
import {treeAxes} from '../src/auckland/vegetation-packet.js'
import {crown,tipMatrices} from '../src/auckland/vegetation-growth.js'
import * as parts from '../src/wgsl/surfaces/vegetation-vert.wgsl.js'
import * as growth from '../src/wgsl/surfaces/vegetation-functions.wgsl.js'

for(const stage of [parts.canopy,parts.treeWoodPlane0,parts.treeWoodPalm0,parts.treeFlaxPalm0,
  parts.treeNeedles0,growth.writeVertex,growth.writeVertexTreeCrown0,growth.writeVertexTreeCrown1,
  growth.writeVertexTreePlane0,growth.writeVertexTreePlane1])assert(stage.includes(growth.treeNormal))

const cross=(a,b)=>new Vector3().crossVectors(a,b)
let triangles=0,nonorthogonal=0,shoots=0
for(const fit of [{},{branchAngle:.942},{yaw:1.213},{trim:{nx:.6,nz:-.8,scale:.58}},
  {branchAngle:1.86,trim:{nx:-.8,nz:.6,scale:.43}}]){
  const data=new Float32Array(16)
  treeAxes(data,0,{key:32241,h:12.6,rx:6.18,rz:3.02,dx:.57,dz:-1.844,...fit},'vault2')
  const basis=new Matrix3().setFromMatrix4(new Matrix4().fromArray(data))
  const [x,y,z]=[0,4,8].map(k=>new Vector3().fromArray(data,k))
  if(Math.abs(x.dot(z))>.03)nonorthogonal++
  const cofactor=new Matrix3().setFromMatrix4(new Matrix4().makeBasis(cross(y,z),cross(z,x),cross(x,y)))
  for(let j=0;j<96;j++){
    const a=new Vector3().setFromSphericalCoords(1,.021+j*.517,j*.314)
    const b=new Vector3().setFromSphericalCoords(1,.779+j*.137,.92+j*.173)
    const n=cross(a,b).applyNormalMatrix(cofactor)
    const face=cross(a.applyMatrix3(basis),b.applyMatrix3(basis)).normalize()
    assert(n.distanceTo(face)<1e-9,'crown normal drifted from its surface')
    triangles++
  }
}
assert(nonorthogonal>=3)
const cache=new Map()
for(const form of ['plane','road-standard','vault4','lime','road-young','podocarp','coast','broad']){
  crown(form,2,cache)
  for(const inside of [false,true]){
    const {matrices,count}=tipMatrices(form,cache,inside)
    for(let j=0;j<count;j++){
      const [x,y,z]=[0,4,8].map(k=>new Vector3().fromArray(matrices,16*j+k))
      assert(Math.abs(x.length()/y.length()-1)<1e-6)
      assert(Math.abs(z.length()/y.length()-1)<1e-6)
      assert(cross(x.normalize(),y.normalize()).distanceTo(z.normalize())<1e-6)
      shoots++
    }
  }
}
assert(shoots>5000)
console.log({triangles,nonorthogonal,shoots})
