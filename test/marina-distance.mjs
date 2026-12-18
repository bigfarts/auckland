// node test/marina-distance.mjs
// Measure the distant rig from end-on and broadside, using the actual
// indexed models. A mast alone retains height but loses the diagonal
// stays and most of its projected area when seen against distant water.
import assert from 'node:assert/strict'
import {MeshPhongMaterial,Vector3} from '../vendor/three/three.module.js'
import {craft} from '../src/auckland/vessels.js'

const paint=new MeshPhongMaterial()
const budget=[62,62,62,46,64,422]
function measure(type,level){
  const g=craft(type,level,paint),p=g.getAttribute('position'),n=g.getAttribute('normal')
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  assert.ok(min.y<0&&max.y>1.5&&min.x< -5.9&&max.x>5.9)
  const a=new Vector3(),b=a.clone(),c=a.clone()
  let side=0,end=0
  for(let j=0;j<n.count;j++)assert.ok(Math.abs(a.fromBufferAttribute(n,j).length()-1)<.014)
  for(let i=0;i<g.index.count;i+=3){
    a.fromBufferAttribute(p,g.index.getX(i))
    b.fromBufferAttribute(p,g.index.getX(i+1))
    c.fromBufferAttribute(p,g.index.getX(i+2))
    const rig=Math.max(a.y,b.y,c.y)>5
    const cross=b.sub(a).cross(c.sub(a))
    if(level===2)assert.ok(cross.lengthSq()>1e-12,'Empty triangle on hull type '+type)
    if(rig){
      side+=.5*Math.abs(cross.z)
      end+=.5*Math.abs(cross.x)
    }
  }
  return {side,end,top:max.y,faces:g.index.count/3}
}
for(let type=0;type<budget.length;type++){
  const far=measure(type,2),mid=measure(type,1)
  assert.ok(far.faces<=budget[type])
  if(type<3){
    assert.equal(far.top,mid.top)
    for(const axis of ['side','end']){
      const ratio=far[axis]/mid[axis]
      assert.ok(ratio>.78&&ratio<1.18,'Projected '+axis+' rig coverage '+ratio)
    }
  }
  if(type===4)assert.ok(far.top>3.7&&far.top<=mid.top,'Flybridge radar support')
}
console.log('Six distant vessel meshes within triangle budget, sail rig coverage verified')
