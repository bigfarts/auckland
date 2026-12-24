// node test/vegetation-buds.mjs
// Check the silhouette carried through winter by the close deciduous
// forms. Read the final three sections of the actual twig mesh, since
// the model's carrier itself does not include the new leader or bud.
import assert from 'node:assert/strict'
import {Triangle,Vector3} from '../vendor/three/three.module.js'
import {crown} from '../src/auckland/vegetation-growth.js'

const at=(p,i)=>new Vector3().fromBufferAttribute(p,i)
function section(p,i){
  const a=at(p,i),b=at(p,i+1),c=at(p,i+2)
  const centre=a.clone().add(b).add(c).multiplyScalar(1/3)
  return {centre,radius:centre.distanceTo(a)}
}

// Check the summer shoots against indexed triangles, independently of
// the curve implementation. Grid the roots so large forks need no
// storage, and test triangles within one nominal twig radius.
function rootDistances({attributes:{position:p},index},{shoots}){
  const grid=new Map(),cell=x=>Math.floor(x*8),key=(x,y,z)=>x+256*y+65536*z
  const d=new Float64Array(shoots.length).fill(Infinity)
  for(const [i,{o}] of shoots.entries()){
    const k=key(cell(o.x),cell(o.y),cell(o.z))
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push(i)
  }
  const triangle=new Triangle(),q=new Vector3(),{a,b,c}=triangle
  const lo=k=>cell(Math.min(a[k],b[k],c[k])-.004)
  const hi=k=>cell(Math.max(a[k],b[k],c[k])+.004)
  for(let i=0;i<index.count;i+=3){
    a.fromBufferAttribute(p,index.getX(i))
    b.fromBufferAttribute(p,index.getX(i+1))
    c.fromBufferAttribute(p,index.getX(i+2))
    const x0=lo('x'),x1=hi('x'),y0=lo('y'),y1=hi('y'),z0=lo('z'),z1=hi('z')
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){
      const group=grid.get(key(x,y,z))
      if(group)for(const j of group){
        const o=shoots[j].o
        d[j]=Math.min(d[j],triangle.closestPointToPoint(o,q).distanceTo(o))
      }
    }
  }
  return d
}

let buds=0,roots=0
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
  const distances=rootDistances(wood,cache.get(form))
  assert.ok(distances.every(d=>d<.004),form+' detached shoot')
  roots+=distances.length
}
console.log({buds,roots})
