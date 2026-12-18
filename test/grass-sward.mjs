// node test/grass-sward.mjs
// Compare the rooted footprint of both grass strata with the geometry
// budget. Terrain, shore, garden and moving camera cases are covered by
// test/groundcover.mjs. These roots sample a uniform mown berm.
import {finishSources} from './wgsl-finish.mjs'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {lawnMesh,lawnMaterial} from '../src/auckland/vegetation-lawn.js'
import {detailSurface} from '../src/auckland/ground.js'
import {cutPigment} from '../src/wgsl/surfaces/ground-functions.wgsl.js'

const size=60,pad=3,n=size+1,width=(size+2*pad)*8
const chunk={x:1380,z:4260,size}
const heights=new Float32Array(n*n).fill(45),mask=new Uint8Array(width*width*4)
for(let m=0;m<mask.length;m+=4){mask[m+1]=32;mask[m+3]=255}
const [x,z]=toVilla(chunk.x+30,chunk.z+30)
const plantEye=new T.Vector3(x,46.82-home.alt,z)
for(const plantQuality of [1,2]){
  const season={value:46}
  const mat={plantQuality,plantEye,weather:{canopyDay:season},lawn:{map:new T.Texture()}}
  lawnMaterial(mat)
  const publish=detailSurface(mat)
  const s={uniforms:{}}
  mat.plantGrass.onBeforeCompile(s)
  assert.equal(s.uniforms.turfDay,season)
  assert.equal(s.uniforms.lawnColour.value,mat.lawn.map)
  // The mask is still empty when the material is first used. A later
  // district upload must move the contact pass without recompiling it.
  assert.equal(s.uniforms.rootMask,mat.roadFootprint.finePaint)
  assert.equal(s.uniforms.focusPatch,mat.roadFootprint.focusPatch)
  assert.equal(s.uniforms.focusPatch.value.z,0)
  publish({...chunk,pad,width,mask})
  assert.equal(s.uniforms.rootMask.value.image.data,mask)
  assert.equal(s.uniforms.focusPatch.value.z,1/(size+2*pad))
  for(const {vertex,fragment} of finishSources('Auckland verge grass')){
    assert(vertex.includes(cutPigment))
    assert.match(fragment,/textureSampleLevel\(rootMaskMap, rootMaskSampler,/)
  }
  const ground=finishSources('Auckland roads').filter(p=>p.fragment.includes('cutPigment('))
  assert(ground.length&&ground.every(p=>p.fragment.includes(cutPigment)))

  const group=new T.Group()
  lawnMesh(group,{mask,heights,n,step:1,width,pad},chunk,mat)
  const cover=group.children[0]
  cover.update(null)
  let triangles=0
  for(const mesh of [cover.grass,cover.thatch]){
    const g=mesh.geometry,p=g.attributes.position
    const feet=[],tips=[]
    let area=0
    for(let i=0;i<p.count;i++){
      const radius=Math.hypot(p.getX(i),p.getZ(i))
      assert(radius<.158,'blade beyond root exclusion radius')
      if(p.getY(i)<=0)feet.push(radius)
      else tips.push(p.getY(i))
    }
    for(let i=0;i<g.index.count;i+=3){
      const points=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,g.index.getX(i+k)))
      const face=new T.Triangle(...points)
      assert(face.getArea()>1e-10)
      area+=face.getArea()
    }
    feet.sort((a,b)=>a-b)
    tips.sort((a,b)=>a-b)
    assert(feet[Math.floor(feet.length/2)]>.07,'roots packed into a visible dot')
    assert(feet[Math.floor(feet.length*.9)]>.1,'missing outer shoots')
    assert(tips[Math.floor(tips.length*.5)]<.05,'uniform tall crowns')
    assert(area<(mesh===cover.grass?.039:.006),'excessive fragment coverage')
    assert(g.index.count/3<=(mesh===cover.grass?44:72))
    triangles+=g.index.count/3*mesh.count
    for(let i=0;i<mesh.count;i++)assert(mesh.instanceColor.getZ(i)<0)
    const fixed=mesh.instanceMatrix.version
    season.value=214
    cover.update(null)
    assert.equal(mesh.instanceMatrix.version,fixed,'calendar regenerated resting blades')
  }
  assert(triangles<(plantQuality===1?696000:1563000))
  console.log({plantQuality,triangles,roots:cover.grass.count,thatch:cover.thatch.count})
}
