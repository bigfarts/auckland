// Measure real intersections of the packed street meshes. Position
// samples alone miss the long, low-poly segments of the remote models.
import assert from 'node:assert/strict'
import {crown} from '../src/auckland/vegetation-growth.js'
import {profiles} from '../src/auckland/vegetation-profiles.js'
import {fittedGirth,trunkSize} from '../src/auckland/vegetation-species.js'

function width(g,y){
  const p=g.attributes.position.array,ix=g.index.array
  const hits=[]
  for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){
    const a=ix[i+j]*3,b=ix[i+(j+1)%3]*3
    if(p[a+1]>y||p[b+1]<=y)continue
    const f=(y-p[a+1])/(p[b+1]-p[a+1])
    hits.push([p[a]+f*(p[b]-p[a]),p[a+2]+f*(p[b+2]-p[a+2])])
  }
  assert.ok(hits.length>4)
  let total=0
  for(let i=0;i<16;i++){
    const angle=i*Math.PI/16
    const q=hits.map(([x,z])=>x*Math.cos(angle)+z*Math.sin(angle))
    total+=(Math.max(...q)-Math.min(...q))/16
  }
  return total
}

const models=new Map()
for(const form of ['plane','lime']){
  const tree={form,h:9,raised:true}
  assert.equal(fittedGirth(tree),trunkSize(tree)*.8)
  for(const t of [{...tree,raised:false},{...tree,avenue:true},{...tree,bank:true},{...tree,form:'verge'}]){
    assert.equal(fittedGirth(t),trunkSize(t))
  }
  const road='road-'+form
  for(const level of [0,1,2]){
    const [[wood],[foliage]]=crown(road,level,models,profiles[road])
    const position=wood.attributes.position.array
    assert.ok(position.every(Number.isFinite))
    const normal=wood.attributes.normal.array
    for(let i=0;i<position.length;i+=3){
      if(position[i+1]<3.72)assert.ok(Math.abs(Math.hypot(normal[i],normal[i+1],normal[i+2])-127)<2)
    }
    const diameter=width(wood,1.6)
    const target=form==='plane'?.372:.349
    assert.ok(Math.abs(diameter-target)<(level===2?.044:.013),road+' '+level+' width '+diameter)
    const q=foliage.attributes.position.array
    for(let i=1;i<q.length;i+=3)assert.ok(q[i]>=3.72,'taper reaches a leaf')
  }
}
console.log('Street stem cross-sections, normals, lower leaf clearance and collision widths agree.')
