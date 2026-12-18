// Keep the folded tips in the same local frame as the parent tree and
// ensure the mobile tier never requests an unavailable lamina texture.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {plantBands,ranges} from '../src/auckland/vegetation-materials.js'
import {tipPattern} from '../src/auckland/vegetation-growth.js'
import {treeMeshes} from '../src/auckland/vegetation-lod.js'

const seed={x:1.37,y:8.1,z:2.16,h:4.5,rx:1.52,rz:1.69,dx:.24,dz:-.26,key:27,light:9}
const forms=['broad','shrub','manawa','plane','pine']
for(const quality of [0,1,2]){
  const materials={plantQuality:quality,plantLens:{fov:52},plantEye:new T.Vector3(),weather:{canopyDay:{value:136}}}
  const mat=new Proxy(materials,{get(target,key){
    if(String(key).startsWith('tree'))target[key]??=new T.MeshLambertMaterial({name:key})
    return target[key]
  }})
  const group=new T.Group()
  const x=5040,z=4140
  treeMeshes(group,mat,{x,z,trees:forms.map(form=>({...seed,form,h:form==='broad'?5.41:seed.h}))})
  const trees=group.children[0]
  const observe=(dx,dz)=>{
    const [u,v]=toVilla(x+seed.x+dx,z+seed.z+dz)
    mat.plantEye.set(u,seed.y+2.5-home.alt,v)
    trees.update()
    return trees.children.filter(m=>m.visible&&m.count&&/^Auckland (tips|leaflets)$/.test(m.name))
  }
  assert.equal(observe(48,-19).length,0)
  // A narrow lens should promote a coarse tree to the middle model
  // even when the camera has not moved. Both overlap bands must line up.
  const bands=plantBands(mat)
  assert.deepEqual(bands.map(v=>v.toArray()),ranges)
  const scale=trees.cohorts[0].data[24]
  const crowns=()=>trees.children.filter(m=>m.visible&&m.count&&/^Auckland treeCrown/.test(m.name))
  const position=109*scale
  observe(position,0)
  assert.deepEqual(crowns().map(m=>m.material.name),['treeCrown2'])
  mat.plantLens.fov=20
  observe(position,0)
  assert(crowns().some(m=>m.material.name==='treeCrown1'))
  assert.equal(bands[1].z,bands[2].x)
  assert.equal(bands[1].w,bands[2].y)
  assert(bands[2].x>ranges[2][0])
  const geometry=trees.children.length
  for(let i=0;i<5;i++){
    mat.plantLens.fov=52
    observe(position,0)
    assert.deepEqual(crowns().map(m=>m.material.name),['treeCrown2'])
    mat.plantLens.fov=20
    observe(position,0)
    assert.equal(trees.children.length,geometry)
  }
  mat.plantLens.fov=52
  const near=observe(0,0)
  const names=new Set()
  for(const m of near){
    assert(m.geometry.index.count>0)
    assert(m.count<=m.instanceMatrix.count)
    assert(m.instanceMatrix.array.every(Number.isFinite))
    assert(m.boundingSphere.radius>0)
    assert(m.matrix.elements.every(Number.isFinite))
    if(!quality&&m.name==='Auckland leaflets')
      assert(['treeBlade','treeBushBlade'].includes(m.material.name))
    names.add(m.material.name)
  }
  assert.deepEqual(names,new Set(quality?
    ['treeBlade','treeBushBlade','treeLamina','treeSpines']:['treeBlade','treeBushBlade']))
  assert.equal(observe(-49,16).length,0)
  assert.deepEqual(observe(0,0).map(m=>m.uuid),near.map(m=>m.uuid))
  // Put the lens on the first shrub shoot. The higher segment count
  // has to disappear again on exit, even in the mobile tier.
  const shrub=trees.cohorts.find(c=>c.form==='shrub').shoots[0]
  const first=new T.Vector3().fromArray(mat.vegetation.tips.get('shrub').matrices,12).applyMatrix4(shrub.m)
  const [u,v]=toVilla(x+first.x,z+first.z)
  observe(-49,16)
  mat.plantEye.set(u,first.y-home.alt,v)
  trees.update()
  assert(shrub.near.visible&&shrub.near.count)
  assert(shrub.near.geometry.index.count>tipPattern(4).index.count)
  observe(-49,16)
  assert(!shrub.near.visible)
}
console.log('Lens transitions, folded leaf tips, culling and buffer reuse passed at all three quality levels.')
