// node test/architecture-spouting.mjs
// Trace the actual worker triangles. A shaft, a neck and a trough must
// meet on the same side of the house at both walking detail levels.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {fascia} from '../src/auckland/roofs.js'
import {spoutPlan,catchment,outlet,finishSpouting} from '../src/auckland/architecture-spouting.js'
import {district} from './district.mjs'

const {world,area}=district()
const A=new Vector3(),B=new Vector3(),C=new Vector3(),point=new Vector3()
function hit(b,m,origin,dir,from,to,note){
  const ray=new Ray(new Vector3(...origin),new Vector3(...dir).normalize())
  ray.origin.x-=b.ox
  ray.origin.z-=b.oz
  const {i,p}=m
  for(let j=0;j<i.length;j+=3){
    A.fromArray(p,3*i[j]);B.fromArray(p,3*i[j+1]);C.fromArray(p,3*i[j+2])
    if(!ray.intersectTriangle(A,B,C,false,point))continue
    const t=ray.origin.distanceTo(point)
    if(t>from&&t<to)return
  }
  assert.fail(note+' '+b.level+' '+origin)
}

// A short rake, a long low pitch, a valley and an uphill overhang.
const end={x:0,z:0,y:4,u:0,v:.4,outer:3.9}
const fall=(x,rise,h=3.9)=>catchment(end,{x,z:0,y:4+rise,u:x,v:.4,outer:h+rise})
assert(!fall(.408,.072))
assert(fall(9.82,.209))
assert(!fall(2.08,.029,4.28))
assert(!fall(1.272,.018,4.16))
assert(!spoutPlan({shed:true},0))
assert(!spoutPlan({},2))
const p={frame:0x62423a,trim:0xdad8c7,salt:2}
const e={x:0,z:0,u:10,v:0,w:10,cx:5,cz:0,nx:0,nz:1,yaw:0,
  left:[-1,1],right:[1,1],pitchBreaks:[0,.354,.827,1]}
const skin=Object.assign((x,z)=>4+.007*x-.295*z,{colour:0x776655})
for(const level of [0,1])for(const type of [{},{old:true},{modern:true}]){
  const b=new District({blocked:()=>false},0,0,10,level,1)
  const style={...p,...type}
  const plan=spoutPlan(style,level)
  fascia(b,e,4,skin,p.frame,p.trim,true,false,'plaster',.4,null,null,null,plan)
  b.flush()
  assert.equal(plan.runs.length,1,'One trough along a continuous pitch')
  const add=windows=>outlet(b,e,p,()=>0,0,plan,0,{windows,decks:[]},true)
  const doors=[{l:-5,r:-3},{l:3,r:5}]
  add(doors)
  assert.equal(plan.sockets.length,0,'No clear outlet')
  add([])
  assert.equal(plan.sockets.length,1)
  assert.equal(plan.sockets[0].best.t,-4.85,'The lower end of the eave drains')
  add(doors.slice(0,1))
  assert.equal(plan.sockets[1].best.t,4.85,'Use the clear side')
  finishSpouting(b,plan)
  const m=b.finish().parts.at(-1)
  assert.equal(m.id,'paint')
  assert(m.p.every(Number.isFinite)&&m.i.every(i=>i<m.p.length/3))
  for(let i=0;i<m.n.length;i+=3)assert(Math.abs(Math.hypot(m.n[i],m.n[i+1],m.n[i+2])-127)<2)
  for(let j=0;j<m.i.length;j+=3){
    A.fromArray(m.p,3*m.i[j])
    B.fromArray(m.p,3*m.i[j+1])
    C.fromArray(m.p,3*m.i[j+2])
    B.sub(A).cross(C.sub(A)).normalize()
    point.set(0,0,0)
    for(let k=0;k<3;k++)point.add(A.fromArray(m.n,3*m.i[j+k]))
    assert(B.dot(point.normalize())>.52,'Surface turns against its normals at '+j)
  }
  for(const {best} of plan.sockets){
    const {u,h,d,x,z}=best
    hit(b,m,[5+u,h-.058,d],[0,1,0],.055,.061,'bottom of trough')
    hit(b,m,[x,1.53,z+.15],[0,0,-1],.081,.115,'clear shaft')
    hit(b,m,[x,h-.143-(d-.121)*.421,(z+d)*.5+.16],[0,0,-1],.05,.14,'elbow')
  }
}

// Actual measured edges including a long eave at ~2.1% fall, stepped
// walls and both old and new housing. The expected shaft axes and
// receivers are in regional metres. Heights are NZVD2016 at the
// socket axis on the underside of each channel profile.
const samples=[
  [-170277441360,8150.3138,12675.4503,10.5634,8150.1765,12675.1415,18.5468,-.4061,-.9138],
  [3978808,-217.5889,-78.329,55.7238,-217.4637,-78.0432,60.3661,.4012,.916],
  [3676594,-3812.8569,6775.8291,38.308,-3812.6709,6776.0121,41.2113,.9876,-.1571],
  [4224600,13488.7686,37853.941,66.0539,13488.8164,37854.2756,68.0791,.1414,.9899,68.1799],
  [4261592,22966.6591,-8051.1834,50.803,22966.41,-8051.5631,52.9412,-.5485,-.8361]
]
const triangles=[0,0]
for(const [id,x,z,y,u,v,height,nx,nz,prior] of samples){
  area(x,z,216)
  const m=[...world.houses(x,z,35,true)].find(m=>m.id===id)
  assert(m)
  function render(h,level){
    const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
    homes(b)
    const {parts}=b.finish()
    const paint=parts.find(s=>s.id==='paint')
    triangles[level]+=parts.reduce((s,p)=>s+p.i.length/3,0)
    for(const at of [y+.34,h-.932])
      hit(b,paint,[x+nx*.16,at,z+nz*.16],[-nx,0,-nz],.083,.13,'downpipe '+id)
    hit(b,paint,[u,h-.063,v],[0,1,0],.062,.064,'gutter joint '+id)
    // The neck has to pass up through the underside, even where the
    // simplified block profile replaces an eight-sided collar.
    for(const at of [h-.004,h+.003])
      hit(b,paint,[u+nx*.16,at,v+nz*.16],[-nx,0,-nz],.1,.109,'socket neck '+id)
  }
  for(const level of [0,1]){
    render(height,level)
    if(prior==null)continue
    // Replay the implicit envelope on the same unmodified walls. The
    // recovered compound pitch lowers this outlet by 101 mm.
    const r=m.r
    assert(r[12]?.length>6)
    m.r=r.slice(0,9)
    try{render(prior,level)}finally{m.r=r}
  }
}
console.log({sites:samples.length,triangles})
