// node test/survey-matrices.mjs
// Compare the ordinary matrix update against a forced refresh after
// mounting, reloading and growing a real streamed group.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'

const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1.6,.072,19700)
scene.matrixAutoUpdate=false
const mat=new Proxy({paint:new T.MeshBasicMaterial(),plantLens:camera,plantEye:camera.position,plantQuality:1},
  {get(target,key){
    if(String(key).startsWith('tree'))target[key]??=new T.MeshLambertMaterial({name:key})
    return target[key]
  }})
const key='block-3_49',item={key,level:0,task:'block'}
const stream=Object.assign(Object.create(Stream.prototype),{
  view:{scene},wanted:new Map([[key,item]]),pending:new Map(),groups:new Map(),mat
})
const x=-180,z=2940
const part={id:'paint',p:Float32Array.of(1,2,3,4,5,6,7,8,8),
  n:new Int8Array(9),c:new Uint16Array(9),u:new Float32Array(6),i:Uint16Array.of(0,1,2)}
const data={parts:[part],labels:[],x,z,trees:[
  {x:8,y:55,z:6,h:9,rx:4,rz:3,dx:.2,dz:.3,key:4,light:12,form:'broad'}
],decor:[
  {kind:'railCrossing',x,z,tx:1,tz:0,half:4,slope:0,lo:-2,hi:2,reach:3,a:x+1,c:z+2,
    height:54,yaw:.34,dir:1,length:3}
]}
let checked=0
function verify(){
  scene.updateMatrixWorld()
  const before=new Map()
  scene.traverse(n=>before.set(n,n.matrixWorld.clone()))
  scene.updateMatrixWorld(true)
  scene.traverse(n=>{
    assert(n.matrixWorld.equals(before.get(n)),'Stale transform on '+n.name)
    checked++
  })
}
const load=()=>{
  stream.add(item,data)
  const {group}=stream.groups.get(key)
  verify()
  const wall=group.children.find(n=>n.name==='Auckland paint')
  const [px,pz]=toVilla(x,z)
  assert(wall.matrixWorld.equals(group.matrixWorld))
  assert(new T.Vector3().setFromMatrixPosition(wall.matrixWorld).equals(new T.Vector3(px,-home.alt,pz)))
  const arm=group.getObjectByName('Half barrier'),initial=arm.children[0].matrixWorld.clone()
  arm.rotation.z-=.76
  verify()
  assert(!initial.equals(arm.children[0].matrixWorld))
  const stand=group.children.find(n=>n.isLOD)
  for(const d of [151,66,34,12,0,42]){
    const [u,v]=toVilla(x+8,z+6+d)
    camera.position.set(u,56.67-home.alt,v)
    camera.updateMatrixWorld()
    stand.update(camera)
    verify()
  }
  assert(stand.children.length>2)
  let refresh=0
  for(const node of [group,wall,stand,...stand.children]){
    const old=node.updateMatrix
    node.updateMatrix=function(){refresh++;return old.call(this)}
  }
  scene.updateMatrixWorld()
  assert.equal(refresh,0)
  return group
}
const older=load(),next=load()
assert(!older.parent&&next.parent===scene)
console.log('Survey block, moving gate and growing vegetation matrices checked',checked)
