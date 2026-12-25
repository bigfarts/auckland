// node test/architecture-side-lights.mjs
// Trace from the exterior with back-face culling, including along the
// glass where a front-only rail used to leave an open 44 mm gap.
import assert from 'node:assert/strict'
import {Ray,Triangle,Vector3} from '../vendor/three/three.core.js'
import {withSeed} from '../src/mesh.js'
import {District} from '../src/auckland/batch.js'
import {recessedWindow} from '../src/auckland/architecture-casements.js'

const v=(...a)=>new Vector3(...a)
let probes=0
function near(a,b){
  assert(Math.abs(a-b)<1e-6,`expected ${b}, got ${a}`)
}
function surface({i,p,n}){
  const triangles=[]
  for(let j=0;j<i.length;j+=3){
    const t=new Triangle(...i.slice(j,j+3).map(k=>v().fromArray(p,3*k)))
    assert(t.getNormal(v()).dot(v().fromArray(n,3*i[j]))>.999,'invalid return')
    triangles.push(t)
  }
  return (o,d=v(0,0,-1))=>{
    const ray=new Ray(o,d),point=v()
    let hit=null
    for(const {a,b,c} of triangles){
      if(!ray.intersectTriangle(a,b,c,true,point))continue
      if(!hit||o.distanceToSquared(point)<o.distanceToSquared(hit))hit=point.clone()
    }
    probes++
    return hit
  }
}

const opening={x:0,y:1.6,w:2.4,h:1.4,l:-1.246,r:1.246,a:.859,c:2.343,seed:.36,compact:true}
const frame={body:0xbcac9e,trim:0xe1e2df,frame:0x414141,modern:true,salt:4,aluminium:true}
function windowAt(p,detail={},level=0){
  const b=new District(null,0,0,12,level,1),w={...opening,...detail}
  withSeed(408,()=>recessedWindow(b,p,w))
  assert.deepEqual([...b.batches.keys()],['paint','housePane'])
  const glass=b.batch('housePane')
  assert.equal(glass.i.length,6,'one room per light group')
  return {glass,bars:w.glassBars,paint:b.batch('paint')}
}

const measured={panes:[0,.25,.75,1],postHalf:.023,rails:[1.81,2.08],railPanes:[0,2]}
for(const [p,w,z] of [
  [frame,measured,-.064],
  [{...frame,brick:true},measured,-.102],
  [{...frame,modern:false,aluminium:false,eraStyle:'postwar'},{},-.083],
  [{...frame,modern:false,aluminium:false,period:'villa'},{},-.167]
]){
  const {paint,glass,bars}=windowAt(p,w)
  const hit=surface(paint)
  assert(paint.i.length/3<=84,'compact return cost')
  for(const level of [1,2]){
    const other=windowAt(p,w,level)
    assert.deepEqual(other.glass,glass,'glazing or room coordinates changed with distance')
    assert.equal(other.bars,bars,'pane divisions changed with distance')
    assert(other.paint.i.length<paint.i.length)
  }
  // The 10 mm splay is outside the visible aperture on all four edges.
  // The backing glass runs beneath it at an extra 10 mm on every side.
  for(const s of [-1,1]){
    for(const f of [.07,.45,.93]){
      near(hit(v(s*(1.2+.01*f),1.289,.3)).z,z+.015*f)
      near(hit(v(.231,1.6+s*(.7+.01*f),.3)).z,z+.015*f)
      near(hit(v(s*1.112,1.289,z+.015*f),v(s,0,0)).x,s*(1.2+.01*f))
    }
    assert.equal(hit(v(s*1.199,1.289,.3)),null)
    assert.equal(hit(v(.231,1.6+s*.699,.3)),null)
    near(surface(glass)(v(s*1.209,1.6+s*.709,.3)).z,z)
  }
  if(w!==measured)continue
  assert.equal(bars,0,'no false horizontal shadow across fixed light')
  for(const s of [-1,1]){
    const x=s*.6
    near(hit(v(x-s*.0229,1.276,.3)).z,z+.029)
    near(hit(v(x-s*.027,1.276,.3)).z,z+.0145)
    assert.equal(hit(v(x-s*.0311,1.276,.3)),null)
    near(hit(v(0,1.276,z+.0145),v(s,0,0)).x,x-s*.027)
    for(const y of measured.rails){
      assert.equal(hit(v(0,y,.3)),null)
      near(hit(v(s*.935,y,.3)).z,z+.044)
      near(hit(v(s*.935,y+s*.021,.3)).z,z+.022)
      near(hit(v(s*.935,y+s*.082,z+.022),v(0,-s,0)).y,y+s*.021)
      near(hit(v(0,y,z+.036),v(s,0,0)).x,x)
    }
  }
}
console.log({profiles:4,probes})
