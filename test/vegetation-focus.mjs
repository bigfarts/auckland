// Keep the folded tips in the same local frame as the parent tree and
// ensure the mobile tier never requests an unavailable lamina texture.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {plantBands,ranges} from '../src/auckland/vegetation-materials.js'
import {seasonalShoots} from '../src/auckland/vegetation-phenology.js'
import {deciduousHabit} from '../src/auckland/vegetation-deciduous.js'
import {tipPattern} from '../src/auckland/vegetation-growth.js'
import {treeMeshes} from '../src/auckland/vegetation-lod.js'
import {plant} from '../src/auckland/vegetation-flora.js'

// Lobes, stalks and tips retain their positions and shade as they
// approach. Partial leaf drop must remove the same physical blades.
function leafBlades(form,compact=false,near=false){
  const g=seasonalShoots(tipPattern(0,compact,near,deciduousHabit(form)),form,true)
  const {uv,leafOrder,position,normal}=g.attributes
  const order=[],points=new Set()
  let area=0
  for(let i=0;i<g.index.count;i+=3){
    const a=g.index.getX(i)
    if(uv.getX(a)<0)continue
    const k=leafOrder.getX(a)
    assert.equal(k,leafOrder.getX(g.index.getX(i+1)))
    assert.equal(k,leafOrder.getX(g.index.getX(i+2)))
    if(order.at(-1)!==k)order.push(k)
    const p=j=>new T.Vector3().fromBufferAttribute(position,g.index.getX(i+j))
    const origin=p(0)
    const cross=p(1).sub(origin).cross(p(2).sub(origin))
    const n=new T.Vector3()
    for(let j=0;j<3;j++)n.add(new T.Vector3().fromBufferAttribute(normal,g.index.getX(i+j)))
    assert(cross.dot(n)>0,form+' reversed a blade while folding')
    area+=.5*cross.length()
  }
  for(let i=0;i<uv.count;i++){
    if(uv.getX(i)<0)continue
    const v=uv.getY(i)
    assert(v>.02&&v<=.502||v>.524&&v<1,'leaf crossed a row of the atlas')
    points.add([position.getX(i),position.getY(i),position.getZ(i),
      normal.getX(i),normal.getY(i),normal.getZ(i),uv.getX(i),v,
      leafOrder.getX(i)].join(','))
  }
  assert.ok(order.length>20&&area>.4)
  return {points,order,area}
}
const habits=['plane','lime','poplar','road-verge']
assert.deepEqual(habits.map(deciduousHabit),['','lime','poplar','cherry'])
for(const form of habits){
  const tiers=[leafBlades(form,true),leafBlades(form),leafBlades(form,false,true)]
  for(const [i,coarse] of tiers.slice(0,2).entries()){
    const fine=tiers[i+1]
    assert.deepEqual(coarse.order,fine.order)
    assert.ok(fine.points.size>coarse.points.size)
    for(const p of coarse.points)assert.ok(fine.points.has(p),'leaf corner moved')
    assert.ok(Math.abs(fine.area/coarse.area-1)<.027,'abrupt jump in leaf coverage')
  }
}

// The trunk and its petiole bases share one batch, so each triangle
// must carry exactly one surface code. The procedural growth rings
// depend on the same stem coordinate through all three meshes.
const palmTypes={nikau:1,nikauYoung:1,plume:1,fan:2,fanTall:3,fanCompact:4,palm:5}
const palmLeaves={fan:1,fanTall:1,fanCompact:2,nikau:3,nikauYoung:3,palm:4,plume:4}
for(const [form,habit] of Object.entries(palmTypes)){
  const cache=new Map()
  for(let level=0;level<3;level++){
    const parts=plant(form,level,cache)
    const shaft=parts.find(([,m])=>m==='treeWoodPalm'+level)
    assert(shaft,form)
    const [{index,attributes:{uv}}]=shaft
    const type=i=>Math.floor(uv.getX(index.getX(i))/16)
    const tags=new Set()
    for(let i=0;i<index.count;i+=3){
      const tag=type(i)
      assert.equal(type(i+1),tag)
      assert.equal(type(i+2),tag)
      tags.add(tag)
    }
    assert(tags.has(habit),form)
    assert([...tags].every(id=>!id||id===habit))

    // Interpolating between dry and green in a single triangle would
    // cross a surface boundary and introduce false veins.
    const [fronds]=parts.find(([,m])=>m==='treeFlaxPalm'+level)
    const st=fronds.attributes.uv
    const bands=new Set()
    for(let i=0;i<fronds.index.count;i+=3){
      let first,age
      for(let j=i;j<i+3;j++){
        const v=fronds.index.getX(j),x=st.getX(v),y=st.getY(v)
        const kind=Math.floor((x+1)/4),slot=Math.floor((y+1)/4)
        if(j===i){first=kind;age=slot}
        assert.equal(kind,first)
        if(!kind)continue
        assert.equal(age,slot)
        assert.ok(x>=4*kind&&x<=4*kind+1)
        assert.ok(y>=4*slot&&y<=4*slot+1)
        bands.add(kind)
      }
    }
    assert(bands.has(palmLeaves[form]))
    assert.equal(bands.has(5),!form.startsWith('nikau'))
    assert.equal(bands.has(6),form.startsWith('nikau'))
    assert.equal(bands.has(7),form==='nikau'&&level===0)
  }
}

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
  // A shaded shoot used to retain its flat branch even against the
  // lens. Both cohorts now grow from the same positions as their folds.
  for(const form of ['broad','plane']){
    const tree=trees.cohorts.find(c=>c.form===form).shoots[0]
    if(!quality){
      assert.equal(tree?.core,undefined)
      continue
    }
    const formData=mat.vegetation.forms.get(form)
    const fold=mat.vegetation.models.get(form+'0').find(([,name])=>/^tree(Crown|Plane)/.test(name))[0]
    const root=fold.attributes.shootRoot
    assert.equal(root.itemSize,4)
    assert.equal(root.count,fold.attributes.position.count)
    if(form==='plane'){
      const {leafOrder}=fold.attributes
      // Every lateral from a shared support must turn at the same time.
      for(let i=1;i<root.count;i++){
        if(root.getX(i)!==root.getX(i-1)||root.getY(i)!==root.getY(i-1)||
            root.getZ(i)!==root.getZ(i-1))continue
        assert.equal(leafOrder.getX(i),leafOrder.getX(i-1))
      }
    }
    const tag=i=>root.getW(fold.index.getX(i))
    for(let i=0;i<fold.index.count;i+=3){
      assert.equal(tag(i+1),tag(i))
      assert.equal(tag(i+2),tag(i))
    }
    let sampled=0
    for(const interior of [false,true]){
      const {count,matrices}=mat.vegetation.tips.get(form+(interior?'/in':''))
      const batch=interior?tree.core:tree
      const mesh=[batch.tips,batch.near,batch.detail].find(m=>m?.visible)
      assert.ok(count>0&&mesh?.count>0)
      assert.ok(mesh.geometry.attributes.exterior.array.every(n=>n===(interior?0:1)))
      const locations=new Set()
      for(let i=0;i<root.count;i++)if(root.getW(i)===(interior?0:1))
        locations.add([root.getX(i),root.getY(i),root.getZ(i)].join(','))
      for(let j=12;j<matrices.length;j+=16)
        assert.ok(locations.has(matrices.subarray(j,j+3).join(',')))
      sampled+=count
    }
    assert.equal(sampled,formData.shoots.length)
  }
  if(quality){
    const plane=trees.cohorts.find(c=>c.form==='plane').shoots[0]
    const centre=new T.Vector3().fromArray(mat.vegetation.tips.get('plane').matrices,12).applyMatrix4(plane.m)
    const [u,v]=toVilla(x+centre.x,z+centre.z)
    mat.plantEye.set(u,centre.y-home.alt,v)
    trees.update()
    assert(plane.near.visible&&plane.near.count)
    assert(plane.near.geometry.index.count>tipPattern(0).index.count)
    observe(-49,16)
    assert(!plane.near.visible)
  }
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
  // The same stem is close along its forward axis and farther away on
  // the opposite side. Measure the transformed segment, including lean.
  const sample=mat.vegetation.tips.get('shrub').matrices.subarray(0,16)
  const line=new T.Matrix4().fromArray(sample).premultiply(shrub.m)
  const stem=new T.Vector3().setFromMatrixColumn(line,1)
  const reach=.88+Math.min(.24,stem.length()*.5)
  stem.normalize()
  for(const side of [1,-1]){
    const eye=first.clone().addScaledVector(stem,reach*side)
    const [a,b]=toVilla(x+eye.x,z+eye.z)
    mat.plantEye.set(a,eye.y-home.alt,b)
    trees.update()
    const included=mesh=>{
      if(!mesh?.visible)return false
      for(let j=0;j<mesh.count;j++){
        if(sample.every((v,k)=>mesh.instanceMatrix.array[16*j+k]===v))return true
      }
      return false
    }
    assert.equal(included(shrub.near),quality>0&&side>0)
    assert.equal([shrub.tips,shrub.detail,shrub.near].filter(included).length,1)
  }
}
console.log('Lens transitions, folded leaf tips, culling and buffer reuse passed at all three quality levels.')
