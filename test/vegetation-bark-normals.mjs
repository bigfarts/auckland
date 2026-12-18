// node test/vegetation-bark-normals.mjs
// Three turns a back-facing triangle's normal over for two-sided bark.
// Compare winding with the actual packed normal field, including the
// seams of old frond bases, stipe scars, exposed cores and stem flutes.
import assert from 'node:assert/strict'
import {Vector3} from '../vendor/three/three.module.js'
import {plant} from '../src/auckland/vegetation-flora.js'

const forms=['fan','fanTall','fanCompact','fern','mamaku','palm','plume',
  'nikau','nikauYoung','ti','tiYoung','tiTall','tiRosette']
const a=new Vector3(),b=a.clone(),c=a.clone(),m=a.clone(),n=a.clone()
let faces=0,grazing=0
for(const form of forms){
  const cache=new Map()
  for(let level=0;level<3;level++){
    const name=form+' LOD '+level
    const parts=plant(form,level,cache)
    const [g]=parts.find(([,id])=>id.startsWith('treeWood'))
    const {position,normal}=g.attributes,ix=g.index.array
    let area=0,edge=0
    for(let j=0;j<ix.length;j+=3){
      a.fromBufferAttribute(position,ix[j])
      b.fromBufferAttribute(position,ix[j+1]).sub(a)
      c.fromBufferAttribute(position,ix[j+2]).sub(a)
      const face=b.cross(c),weight=face.length()
      assert(weight>0,name+' collapsed face '+j/3)
      n.set(0,0,0)
      for(let k=0;k<3;k++)n.add(m.fromBufferAttribute(normal,ix[j+k]))
      const agreement=face.dot(n.normalize())/weight
      // A rounded rim can interpolate just past the tangent at a
      // sharp return. A whole strip must never turn inward.
      assert(agreement>-.15,name+' inward face '+j/3)
      if(agreement<0){edge+=weight;grazing++}
      area+=weight
      faces++
    }
    assert(area>0&&edge<area*.002,name+' inverted bark strip')
  }
}
console.log({forms:forms.length,faces,grazing})
