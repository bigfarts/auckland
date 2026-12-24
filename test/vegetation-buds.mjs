// node test/vegetation-buds.mjs
// Check the silhouette carried through winter by the close deciduous
// forms. Read the final three sections of the actual twig mesh, since
// the model's carrier itself does not include the new leader or bud.
import assert from 'node:assert/strict'
import {Vector3} from '../vendor/three/three.module.js'
import {crown} from '../src/auckland/vegetation-growth.js'

const at=(p,i)=>new Vector3().fromBufferAttribute(p,i)
function section(p,i){
  const a=at(p,i),b=at(p,i+1),c=at(p,i+2)
  const centre=a.clone().add(b).add(c).multiplyScalar(1/3)
  return {centre,radius:centre.distanceTo(a)}
}

let buds=0
for(const form of ['plane','road-verge','road-plane','road-lime','road-trailing','poplar','road-standard','road-young']){
  const cache=new Map(),[[wood]]=crown(form,0,cache)
  const {limbs,tips}=cache.get(form)
  const stems=new Map(limbs.filter(t=>t.terminal).map(t=>[t.path.at(-1),t.r.at(-1)]))
  const {position:p,uv}=wood.attributes
  let count=0
  for(let i=6;i<p.count;i++){
    if(uv.getY(i)>=-10||uv.getY(i-1)<-10)continue
    const a=section(p,i-6),joint=section(p,i-3),b=section(p,i)
    const tip=tips[count++]
    assert(a.centre.distanceTo(tip.p)<.00001,form+' disconnected carrier')
    assert(joint.centre.distanceTo(tip.reach)<.00001,form+' disconnected leaf node')
    assert(a.radius<=1.25*stems.get(tip.p),form+' oversize collar')
    assert(a.radius>joint.radius&&joint.radius>b.radius,form+' inverted taper')
    const start=joint.centre.clone().sub(a.centre).normalize()
    const end=b.centre.clone().sub(joint.centre).normalize()
    assert(start.dot(end)>.77,form+' leader turns back')
    assert(end.dot(at(p,i+3).sub(b.centre).normalize())>.999,form+' bent bud')
  }
  assert.equal(count,tips.length)
  buds+=count
}
console.log({buds})
