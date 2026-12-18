// node test/groundcover.mjs
// Compare the instanced foot-level vegetation to the exact rendered
// triangles, including coastal substrates and cut retaining walls.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {meshFrom} from '../src/auckland/materials.js'
import {treesIn} from '../src/auckland/forest.js'
import {vergeCover} from '../src/auckland/vegetation-floor.js'
import {woodlandCover} from '../src/auckland/vegetation-woodland.js'
import {mulchCover,bindBeds,bedsAt,inBed} from '../src/auckland/vegetation-mulch.js'
import * as T from '../vendor/three/three.module.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {lawnMesh} from '../src/auckland/vegetation-lawn.js'
const chunk={x:1380,z:4260,size:60}
const height=(x,z)=>45+.083*x-.127*z
const ppm=8
function sward(q,mode='urban',step=1){
 const {size}=chunk,pad=3,n=size/step+1,width=(size+2*pad)*ppm
 const heights=Float32Array.from({length:n*n},(_,i)=>height((i%n)*step,Math.floor(i/n)*step))
 const mask=new Uint8Array(width*width*4)
 for(let i=0;i<width*width;i++){
   const x=((i%width)+.5)/ppm-pad,z=(Math.floor(i/width)+.5)/ppm-pad
   const trail=mode==='mixed'&&Math.abs(x-.2*z-24)<1
   mask[i*4+1]=trail?237:mode==='pasture'?47:32
   mask[i*4+2]=mode==='pasture'?11:mode==='forest'?68:0
   mask[i*4+3]=255
 }
 const strand=new Uint8Array((size+1)**2*3)
 if(mode==='coast')for(let j=0;j<=size;j++)for(let i=0;i<=size;i++){
   if(i<31)strand[(j*(size+1)+i)*3+j%3]=127
   else if(i>41)strand[(j*(size+1)+i)*3]=70
 }
 const cuts=[]
 if(mode==='mixed')for(let j=14/step;j<44/step;j++)for(let i=32/step;i<36/step;i++)
   cuts.push([2*(i+(n-1)*j)+(j&1)])
 const mesh=new T.Group(),mat=new T.MeshBasicMaterial()
 const camera=new T.PerspectiveCamera(56,16/9,.05,1000),eye=camera.position
 camera.rotation.set(-.109,.549,0,'YXZ')
 lawnMesh(mesh,{mask,heights,n,step,width,pad,strand,retention:{cuts}},chunk,
    {plantEye:eye,plantQuality:q,plantGrass:mat,plantDuff:mat,plantChip:mat})
 const s=mesh.children[0]
 const view=(x,z,clip=true)=>{
   const [u,v]=toVilla(chunk.x+x,chunk.z+z)
   eye.set(u,height(x,z)+1.74-home.alt,v)
   camera.updateMatrixWorld(true)
   s.update(clip?camera:null)
 }
 return {s,view,camera}
}
let samples=0,visible=0,triangles=0,drawn=0
function roots(s){
 const list=new Map()
 for(const m of s.children){
   if(!m.visible)continue
   const a=m.instanceMatrix.array
   const locations=new Set()
   list.set(m.name,locations)
   for(let i=0;i<m.count*16;i+=16)locations.add(a[i+12]+','+a[i+14])
 }
 return list
}

for(const quality of [1,2])for(const mode of ['urban','mixed','forest','pasture','coast']){
  const step=quality===1?2:1
  const full=sward(quality,mode,step),test=sward(quality,mode,step)
  const {camera}=test
  full.view(30,30,false)
  const points=[],sphere=new T.Sphere(new T.Vector3(),.126)
  let all=0
  for(const m of full.s.children){
    const a=m.instanceMatrix.array,col=m.instanceColor.array
    assert(m.count>0)
    assert(a.every(Number.isFinite))
    assert(col.every(Number.isFinite))
    all+=m.geometry.index.count/3*m.count
    for(let i=0;i<m.count;i++){
      const k=i*16,x=a[k+12],y=a[k+13],z=a[k+14]
      assert(Math.abs(y-height(x,z)-.132)<.006,'floating '+m.name)
      const dx=a[k]*.083-a[k+2]*.127,dz=a[k+8]*.083-a[k+10]*.127
      assert(Math.abs(dx-a[k+1])+Math.abs(dz-a[k+9])<.00001)
      if(mode==='mixed'){
        const j=Math.floor(z/step)
        const tri=x%step+z%step<=step?0:1
        assert(x<32||x>=36||z<14||z>=44||(j&1)!==tri,'retained slope')
        assert(Math.abs(x-.2*z-24)>=.92,'path')
      }
      if(mode==='coast')assert(x>=30.49999,'beach')
      if(mode==='urban')assert(!m.name.includes('fern')&&!m.name.includes('litter'))
      const [u,v]=toVilla(chunk.x+x,chunk.z+z)
      points.push([m.name,x+','+z,u,y+.056-home.alt,v])
      samples++
    }
  }
  for(const [yaw,pitch] of [[0,-.11],[1.14,-.76],[-2.49,.003],[2.31,-1.28]]){
    camera.rotation.set(pitch,yaw,0,'YXZ')
    test.view(30,30)
    const loaded=roots(test.s)
    for(const m of test.s.children)if(m.visible)drawn+=m.geometry.index.count/3*m.count
    triangles+=all
    // Check between updates at the edge of the rotation/motion guard.
    camera.rotation.set(pitch,yaw+.112,0,'YXZ')
    test.view(30.37,29.71)
    const frustum=new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const [name,pos,x,y,z] of points){
      sphere.center.set(x,y,z)
      if(!frustum.intersectsSphere(sphere))continue
      assert(loaded.get(name)?.has(pos),name+' popped into view at '+pos)
      visible++
    }
  }
}
assert(drawn<triangles*.721,'camera bounds rejected too little grass')
console.log(samples+' terrain roots and '+visible+' visible samples, '+Math.round((1-drawn/triangles)*100)+'% fewer triangles sent')


const {world,area}=district()
const x=-212,z=-68
area(x,z)
const tile=world.at(x,z)
const i=Math.floor((x-tile.x)*.25)+300*Math.floor((z-tile.z)*.25)
const full=woodlandCover(tile),copy=full.slice(),verge=vergeCover(tile)
assert(verge[i]*68/255<19&&full[i]>177,'park tree inferred as forest')
assert(verge.every((v,k)=>v<=full[k]&&(tile.zone[k]!==5||v===full[k])),'forest cleared')
assert.deepEqual(full,copy,'tree placement mask modified')
assert.equal(vergeCover(tile),verge,'repeated cover work')

// Exercise a real stream boundary. A chunk's origin in the foliage
// group is independent of the ground origin. Overlap two incoming LODs
// briefly to match the scene transfer and release each.
const b=new District(world,-240,-120,60,0,1)
treesIn(b)
const packet=b.finish(),bed=packet.parts.find(p=>p.id==='plantBed')
assert(bed,'no tree beds loaded')
const patch=sward(1),mat=patch.s.mat
mat.plantBed={userData:{}}
const field=mulchCover(mat)
const meshes=[meshFrom(bed,mat,packet),meshFrom(bed,mat,packet)]
const ax=chunk.x+30,az=chunk.z+30
const offset={x:chunk.x+2,z:chunk.z-19,level:0}
const hasBed=()=>inBed(bedsAt(field,ax,az)||[],ax+.16,az+.04)
patch.view(30,30,false)
const before=patch.s.grass.count
for(const mesh of meshes)bindBeds(mesh,offset,mat)
assert(hasBed(),'visible trunk without mulch')
patch.view(30,30,false)
const after=patch.s.grass.count
assert(before>after,'late mulch did not clear current grass')
for(const m of patch.s.children){
  if(!m.visible)continue
  for(let k=0;k<m.count;k++){
    const a=m.instanceMatrix.array
    const x=chunk.x+a[k*16+12],z=chunk.z+a[k*16+14]
    const list=bedsAt(field,Math.floor(x),Math.floor(z))
    assert(!list||!inBed(list,x,z),m.name+' through tree bed')
  }
}
meshes[0].geometry.dispose()
assert(hasBed(),'replacing a detail block removed the new plant cover')
const spans=field.cells.size
meshes[1].geometry.dispose()
assert.equal(field.cells.size,0,'retained a discarded bed')
patch.view(30,30,false)
assert.equal(patch.s.grass.count,before,'unloaded mulch left holes in turf')
console.log(spans+' live ground cells, '+(before-after)+' buried tufts excluded')
