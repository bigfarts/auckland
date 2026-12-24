// Check actual indexed terminal geometry with no renderer or asset load.
import assert from 'node:assert/strict'
import {Vector3,Triangle} from '../vendor/three/three.module.js'
import {deciduousHabit} from '../src/auckland/vegetation-deciduous.js'
import {crown,tipMatrices,tipPattern} from '../src/auckland/vegetation-growth.js'
import {evergreenTip} from '../src/auckland/vegetation-shoots.js'

// Per-shoot mesh budgets including all woody supports. Each island is
// also an individual unit of seasonal loss on deciduous crowns.
const limits={
  plane:[28,[302,476,924],[158,392,1064]],
  lime:[35,[435,602,1057],[263,539,1169]],
  poplar:[35,[365,497,847],[193,399,889]],
  cherry:[42,[428,574,994],[228,462,1050]],
  broad:[39,[290,697,1282],[198,669,1449]],
  fig:[35,[294,641,1166],[203,651,1351]],
  coast:[49,[378,851,1586],[259,861,1841]],
  rock:[49,[378,851,1586],[259,861,1841]]
}
let total=0,worst=0,change=0
for(const [habit,[count,vertices,triangles]] of Object.entries(limits)){
  let prior=0,previous
  for(const tier of [0,1,2]){
    const compact=tier===0,near=tier===2
    const shoot=habit==='fig'||habit==='coast'||habit==='rock'
    const g=shoot?evergreenTip(habit,compact,near):
      tipPattern(habit==='broad'?1:0,compact,near,habit==='plane'||habit==='broad'?'':habit)
    const {position,uv,normal}=g.attributes,ix=g.index.array
    assert.ok(position.count<=vertices[tier]&&ix.length<=triangles[tier]*3,habit+' shoot budget')
    const positions=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i))
    const parents=positions.map((_,i)=>i),wood=[],face=new Vector3(),avg=new Vector3()
    function root(i){
      while(parents[i]!==i)i=parents[i]
      return i
    }
    let area=0
    for(let k=0;k<ix.length;k+=3){
      const a=ix[k],b=ix[k+1],c=ix[k+2]
      const leaf=uv.getX(a)>=0
      assert.ok(leaf===(uv.getX(b)>=0)&&leaf===(uv.getX(c)>=0))
      const t=new Triangle(positions[a],positions[b],positions[c])
      if(!leaf){wood.push(t);continue}
      parents[root(b)]=root(c)
      parents[root(a)]=root(c)
      avg.set(0,0,0)
      for(const n of [a,b,c])avg.add(new Vector3().fromBufferAttribute(normal,n))
      assert.ok(t.getNormal(face).dot(avg)>0,habit+' inverted blade')
      if(habit==='lime'||habit==='cherry'||habit==='poplar'){
        // The edge of the photographed leaf should only meet the
        // outline. A UV fold carries the cutout into the blade.
        const u=uv.getX(a),v=uv.getY(a)
        const det=(uv.getX(b)-u)*(uv.getY(c)-v)-(uv.getX(c)-u)*(uv.getY(b)-v)
        assert.ok(det>1e-7,habit+' folded leaf texture')
      }
      area+=t.getArea()
    }
    const roots=new Map(),tips=new Map()
    for(let i=0;i<positions.length;i++){
      if(uv.getX(i)<0)continue
      const id=root(i)
      if(!roots.has(id)||uv.getY(i)<uv.getY(roots.get(id)))roots.set(id,i)
      if(!tips.has(id)||uv.getY(i)>uv.getY(tips.get(id)))tips.set(id,i)
    }
    assert.equal(roots.size,count)
    // Each blade starts in the woody stalk or its supporting branch,
    // even on the compact mesh that absorbs a very short petiole.
    const nearest=new Vector3()
    for(const i of roots.values()){
      let distance=Infinity
      const p=positions[i]
      for(const t of wood)distance=Math.min(distance,t.closestPointToPoint(p,nearest).distanceTo(p))
      assert.ok(distance<.004,habit+' detached leaf '+distance)
      worst=Math.max(worst,distance)
      total++
    }
    const ends=Array.from(tips.values(),i=>positions[i])
    if(previous){
      assert.ok(ends.every((p,i)=>p.distanceTo(previous[i])<1e-6),habit+' tips moved')
      const ratio=Math.abs(area/prior-1)
      assert.ok(ratio<.027,habit+' coverage changed by '+ratio)
      change=Math.max(change,ratio)
    }
    previous=ends;prior=area
  }
}
console.log({leafAttachments:total,maxRootSurfaceDistance:worst,maxAreaChange:change})

// The shortest surveyed pavement standard is 3.3 m. Its folded canopy
// is checked in vegetation-pits. Check its actual leaf and petiole
// vertices over the footway too, with exactly the same pavement offset.
{
  const form='road-young',cache=new Map()
  crown(form,0,cache)
  const tree=cache.get(form)
  const foliage=[0,1,2].map(tier=>tipPattern(0,!tier,tier===2,deciduousHabit(form)))
  let min=Infinity,count=0
  for(const inner of [false,true]){
    const {matrices:m}=tipMatrices(form,cache,inner)
    const shoots=tree.shoots.filter(s=>(s.detail===false)===inner)
    for(let i=0;i<shoots.length;i++){
      const k=16*i,a=shoots[i]
      assert.ok(new Vector3().fromArray(m,k+12).distanceTo(a.o)<1e-6)
      for(let j=k;j<k+12;j+=4)assert.ok(Math.abs(Math.hypot(m[j],m[j+1],m[j+2])-a.r)<1e-6)
      for(const g of foliage){
        const p=g.attributes.position.array
        for(let j=0;j<p.length;j+=3){
          const y=m[k+13]+p[j]*m[k+1]+p[j+1]*m[k+5]+p[j+2]*m[k+9]
          min=Math.min(min,y)
          count++
        }
      }
    }
  }
  assert(count&&min*.097*3.3-.077>=2.09,'leaf below the clear pavement height')
}
