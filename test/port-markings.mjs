// Optionally export the transformed strokes for the orthophoto check.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {deck} from '../src/auckland/airport-finish.js'
import {workshopYard,workshopPaint,workshopBarrier} from '../src/auckland/quay-workshop-paint.js'
import {forklifts} from '../src/auckland/architecture-forklifts-plan.js'

const {area,get,world}=district(),s=get('2_-2')
area(2465,-1250,225)
assert(workshopYard(s))
for(const id of [3920703,3920707,3920709])assert(!workshopYard({...s,b:s.b.filter(q=>q[0]!==id)}))
for(const id of [809867661,1153134760,1153134861,1153134859,1153134862,806396613])
  assert(!workshopYard({...s,r:s.r.filter(q=>q[0]!==id)}))
assert(!workshopYard({...s,p:s.p.filter(r=>r[0]!==2)}))
for(let i=29;i<48;i++){
  const a=structuredClone(s.a)
  a[i][2][1]++
  assert(!workshopYard({...s,a}))
}

function capture(level,owner=s,cx=2465){
  let frame=[1,0,0,1,0,0],path=[]
  const stack=[],out=[]
  const point=(x,z)=>{
    const [a,b,c,d,u,v]=frame
    return [x*a+z*c+u,x*b+z*d+v]
  }
  const g={
    save(){stack.push([frame,this.fillStyle,this.strokeStyle,this.lineWidth])},
    restore(){[frame,this.fillStyle,this.strokeStyle,this.lineWidth]=stack.pop()},
    transform(A,B,C,D,U,V){
      const [a,b,c,d]=frame
      frame=[a*A+c*B,b*A+d*B,a*C+c*D,b*C+d*D,...point(U,V)]
    },
    beginPath(){path=[]},
    moveTo(x,z){path.push([point(x,z)])},
    lineTo(x,z){path.at(-1).push(point(x,z))},
    arc(x,z){path.push([point(x,z)])},
    fill(){for(const p of path)out.push(['fill',this.fillStyle,0,p])},
    fillRect(x,z,w,d){
      out.push(['rect',this.fillStyle,0,[point(x,z),point(x+w,z),point(x+w,z+d),point(x,z+d)]])
    },
    stroke(){
      const w=this.lineWidth*Math.hypot(frame[0],frame[1])
      for(const p of path)out.push(['line',this.strokeStyle,w,p])
    }
  }
  if(level===3){
    g.transform(1,0,0,1,owner.x,owner.z)
    workshopPaint(g,null,owner)
  }else{
    const b=new District(world,cx-72,-1250-72,144,level,2)
    if(owner!==s)b.region={at:()=>owner}
    workshopPaint(g,b)
  }
  assert.equal(stack.length,0)
  return out
}
for(const k of [0,1,2,3])assert.deepEqual(capture(k,{...s,r:[]}),[])
assert.deepEqual(capture(0,s,2300),[])
const main=capture(0),coarse=capture(2),far=capture(3)
assert.deepEqual(capture(1),main)
assert.equal(coarse.length,3)
assert.deepEqual(coarse,main.slice(0,3))
assert.deepEqual(far.map(q=>q[1]),['#d70000','#00ba00','#00ba00'])
for(const [i,q] of far.entries())for(const [j,[x,z]] of q[3].entries()){
  const [u,v]=coarse[i][3][j]
  assert(Math.hypot(x-u,z-v)<1e-8)
}
for(const [shape,paint,w,path] of main){
  if(shape==='line')assert(w>=.08&&w<.38)
  for(const [x,z] of path){
    assert(x>2401&&x<2534&&z> -1310&&z< -1201)
  }
}
const rectangles=main.filter(q=>q[0]==='rect')
const crossings=rectangles.filter(q=>q[1]===deck.roadWhite)
const widths=crossings.map(([,,,[[x,z],[u,v]]])=>Math.hypot(x-u,z-v))
assert.equal(crossings.length,16)
assert.equal(widths.filter(w=>w>3.17&&w<3.23).length,8)
assert.equal(widths.filter(w=>w>1.51&&w<1.55).length,8)
assert.equal(rectangles.filter(q=>q[1]==='#0eedff').length,13)
const green=rectangles.filter(q=>[deck.green,'#25e9ff'].includes(q[1]))
assert.equal(green.length,14)
const ground=new District(world,2383,-1332,164,0,2)
homes(ground)
workshopBarrier(ground)
const solids=ground.finish().solids
assert(solids.length>=20)
// Capture the barrier from its owning block. A new road, shifted
// service volume or adjacent chunk must not retain a stale obstacle.
const [bx,bz]=forklifts.point(187.953,-39.353)
function barrier(level,owner=s,left=bx-12){
  const b=new District({at:()=>owner},left,bz-12,24,level,2)
  workshopBarrier(b)
  return b.finish()
}
assert(!barrier(0,{...s,r:[]}).solids.length)
assert(!barrier(0,{...s,b:s.b.filter(r=>r[0]!==3920707)}).parts.length)
assert(!barrier(0,s,bx-24).solids.length)
for(const level of [0,1,2]){
  const {solids,parts}=barrier(level)
  assert.equal(solids.length,1)
  assert.equal(parts.length,1)
  const [[x,z,w,h,yaw]]=solids
  assert(Math.hypot(x-bx,z-bz)<1e-6)
  assert(w===5.96&&h===.286)
  const [{p,i}]=parts
  assert.equal(i.length/3,level?10:102)
  let highest=-Infinity,lowest=Infinity
  for(let k=0;k<p.length;k+=3){
    const dx=p[k]-12,dz=p[k+2]-12
    assert(Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<w+.0001)
    assert(Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw))<h+.0001)
    highest=Math.max(highest,p[k+1])
    lowest=Math.min(lowest,p[k+1])
  }
  assert(highest>3.139&&highest<3.142&&lowest<2.08)
}
let probes=0
for(const [,,,points] of [...green,...crossings]){
  const centre=axis=>points.reduce((a,b)=>a+b[axis]*.25,0)
  const x=centre(0),z=centre(1)
  for(const [u,v] of points)for(let d=0;d<.71;d+=.1){
    const a=x+d*(u-x),b=z+d*(v-z)
    assert(!world.blocked(a,b,.206),'Painted over a wall '+[a,b])
    for(const [u,v,w,h,yaw] of solids){
      const c=Math.cos(yaw),s=Math.sin(yaw)
      const i=Math.abs((a-u)*c-(b-v)*s)-w,j=Math.abs((b-v)*c+(a-u)*s)-h
      assert(Math.hypot(Math.max(0,i),Math.max(0,j))>.201,'Painting below a stair or cabinet')
    }
    probes++
  }
}
console.log(main.length,'marks and surfaces,',probes,'clear probes')
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(main)+'\n')
