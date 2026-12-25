// node test/vegetation-roofs.mjs
// Intersect the instanced walking geometry with the roofs actually
// emitted for these houses. A high branch bridging a hip is legal.
import assert from 'node:assert/strict'
import {height} from './terrace-rays.mjs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {within,nearSegment} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {fittedTree} from '../src/auckland/forest.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {floweringForm,bloomGeometry} from '../src/auckland/vegetation-bloom.js'
import {rootShadows} from '../src/auckland/vegetation-root-atlas.js'

// Root, adjacent plan, fitted apex offset (after the normal lean cap)
// and a minimum number of vertices over roofs with a clear overhang.
const cases=[
  [-810.5,-171.5,3979004,-.8732,-.4366,10],
  [-723.5,-137.5,3978984,.4311,1.7242],
  [-1173.5,-549.5,4020227,-.4926,.9851],
  [-1312.5,489.5,4000958,0,0,650],
  [-634.5,-4909.5,3861263,.3521,-1.4085],
  [-655.5,-4945.5,3861902,0,-1.0514],
  [65.5,4259.5,3946605,0,-.801],
  // Broad coastal trees at their existing width limit. Include the
  // summer blossoms and guard the measured ellipses.
  [2428.5,-9235.5,3775340,.9737,.9734,25],
  [2118.5,-9466.5,3810317,-.5076,-.6983,15],
  [-548.5,-15555.5,3849082,1.4147,-.7517,10],
  // On this steep crossfall the original terrain meshes yield
  // different lean caps. Preserve both already fitted offsets.
  [11746.5,5721.5,4076916,-.6005,.8707,0,[-.9522,1.3807]],
  // Controls away from the tight gables, including a young tree.
  [4677.5,-55877.5,3852876,.531,.531,50],
  [16862.5,4509.5,4075749,-1,1,1600]
]
const {world,area}=district(),cache=new Map()
let vertices=0,wood=0,inside=0,above=0
for(const [x,z,id,dx,dz,min=0,far] of cases){
  area(x,z,170)
  const m=[...world.houses(x,z,16,true)].find(q=>q.id===id)
  assert(m,'Missing adjacent building '+id)
  const b=new District(world,m.x-.05,m.z-.05,.1,0,2)
  homes(b)
  const roof=b.finish().parts.filter(p=>['archIron','roof','panTiles'].includes(p.id))
  assert(roof.length,'Missing roof '+id)
  let matrix,kind
  for(const level of [0,2]){
    const block=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,level,2)
    const site=new PlantingSite(block)
    const source=[...resolvedTrees(site)].find(t=>t.x===x&&t.z===z)
    assert(source,'Missing tree next to '+id)
    const t=fittedTree(site,source),[{data:a,form}]=treePacket([t],2)
    const [u,v]=level&&far?far:[dx,dz]
    assert(t.x===x&&t.z===z&&t.h===source.h&&Math.hypot(t.dx-u,t.dz-v)<.001,'Moved peak '+id)
    const spread=(a[0]*a[10]-a[2]*a[8])/(.259*.259*t.rx*t.rz)
    assert(spread>.698&&spread<1.001,'Crown spread '+id)
    if(source.kind===2){
      assert.equal(floweringForm(form),1)
      assert(rootShadows[form])
      assert.equal(t.rx,source.rx)
      assert.equal(t.rz,source.rz)
    }
    if(level){
      assert.equal(form,kind)
      if(!far)for(const k of [0,2,4,5,6,8,10])assert(Math.abs(a[k]-matrix[k])<.001,'Tier mismatch '+id)
    }else{matrix=a;kind=form}
  }
  let deep=0,over=0,limbs=0
  const r=m.r[1],a=matrix
  const parts=crown(kind,0,cache)
  if(floweringForm(kind)===1)parts.push([bloomGeometry(cache.get(kind),1,0),'treeBloom'])
  for(const [mesh,mat] of parts){
    const p=mesh.attributes.position.array
    for(let k=0;k<p.length;k+=3){
      vertices++
      const u=p[k],v=p[k+1],w=p[k+2]
      const X=x+a[0]*u+a[4]*v+a[8]*w,Z=z+a[2]*u+a[6]*v+a[10]*w
      if(X<m.a||X>m.c||Z<m.b||Z>m.d)continue
      const q=(X-m.s.x)*10,t=(Z-m.s.z)*10
      if(!within(r,q,t))continue
      const h=a[13]+a[5]*v,top=height(roof,X-b.ox,Z-b.oz)
      if(!Number.isFinite(top))continue
      if(h>=top){over++;continue}
      let depth=top-h
      for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
        depth=Math.min(depth,.1*Math.sqrt(nearSegment(q,t,r[i],r[i+1],r[j],r[j+1])))
      }
      if(depth<.024)continue
      deep=Math.max(deep,depth)
      if(mat.startsWith('treeWood'))limbs++
      inside++
    }
  }
  if(process.argv.includes('--details'))console.log(id,kind,deep,over,limbs)
  assert(over>=min,'Lost natural overhang '+id)
  assert(limbs===0&&deep<.16,'Branch penetrates building '+id)
  above+=over
  wood+=limbs
}
console.log({houses:cases.length,vertices,above,inside,wood})
