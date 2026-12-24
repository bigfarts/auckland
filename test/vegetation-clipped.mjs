// node test/vegetation-clipped.mjs
// Inspect the shared clipped plant in its own frame. Frontage and
// school tests exercise these same axes after the row is installed.
import assert from 'node:assert/strict'
import {plant} from '../src/auckland/vegetation-flora.js'
import {tipMatrices,tipPattern} from '../src/auckland/vegetation-growth.js'

const cache=new Map(),triangles=[]
let vertices=0
function envelope(visit){
  const ends=[0,0,0,0]
  let crest=0
  visit((x,y,z)=>{
    const axes=[x,-x,z,-z]
    for(let i=0;i<4;i++)ends[i]=Math.max(ends[i],axes[i]*.259)
    assert.ok(Math.hypot(x,z)*.259<1.38,'sharp rectangular corner')
    assert.ok(y*.097>-.1,'low spray below bed')
    crest=Math.max(crest,y*.097)
    vertices++
  })
  assert.ok(ends.every(e=>e>.978&&e<1.078),'plant lost coverage or grew into a gate')
  assert.ok(crest>.971&&crest<1.02,'shifted trim height')
}
for(let level=0;level<3;level++){
  const parts=plant('hedge',level,cache)
  assert.equal(parts.length,level?1:2)
  const cost=parts.reduce((n,[g])=>n+g.index.count/3,0)
  assert.ok(cost<=[2430,280,48][level])
  triangles.push(cost)
  envelope(point=>{
    for(const [g] of parts){
      const p=g.attributes.position
      for(let i=0;i<p.count;i++)point(p.getX(i),p.getY(i),p.getZ(i))
    }
  })
}

// Check actual leaves as they emerge from the photographic fans. The
// longest tips can reach past the projected width of their parent.
const {matrices:m,count,atlas}=tipMatrices('hedge',cache)
assert.ok(count<=145)
for(const [compact,near] of [[true,false],[false,false],[false,true]])envelope(point=>{
  const p=tipPattern(atlas,compact,near).attributes.position
  for(let k=0;k<count*16;k+=16)for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
    point(x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12],
      x*m[k+1]+y*m[k+5]+z*m[k+9]+m[k+13],
      x*m[k+2]+y*m[k+6]+z*m[k+10]+m[k+14])
  }
})

// Unwrap the four faces and look for diagonal bands of shoots. In
// the old spiral layout the strongest normalised component was 0.80.
const sides=[]
for(const s of cache.get('hedge').shoots){
  const {x,y,z}=s.o.clone().addScaledVector(s.v,.959*s.r)
  if(y>=9)continue
  const a=Math.atan2(z,x)*2/Math.PI,face=Math.round(a)
  const t=face+.5*Math.tan((a-face)*Math.PI/2)
  sides.push([t/4,y/8])
}
let peak=0
for(let i=1;i<=24;i++)for(let j=-8;j<=8;j++){
  let x=0,z=0
  for(const [u,v] of sides){
    const a=2*Math.PI*(i*u+j*v)
    x+=Math.cos(a)
    z+=Math.sin(a)
  }
  peak=Math.max(peak,Math.hypot(x,z)/sides.length)
}
assert.ok(peak<.38,'repeated diagonal lattice')
console.log({triangles,shoots:count,vertices,peak:peak.toFixed(3)})
