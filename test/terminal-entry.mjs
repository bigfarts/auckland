import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {terminalGate} from '../src/auckland/streetscape-terminal-gate.js'
import {terminalAccess} from '../src/auckland/quay-terminal-entry.js'
import {cementCircuit} from '../src/auckland/quay-terminal-paint.js'
import {annexSite} from '../src/auckland/architecture-annex-plan.js'

const {area,get,world}=district(),s=get('1_-2')
const {point}=annexSite
const [x,z]=point(10,-58.8)
area(x,z,320)
const rows=[809867663,1153134764,1153134765,1153134766]
assert(terminalAccess(s))
const without=entries=>({...s,p:entries})
for(const k of [2,21])assert(!terminalAccess(without(s.p.filter(r=>r[0]!==k))))
for(const id of rows)assert(!terminalAccess({...s,r:s.r.filter(r=>r[0]!==id)}))
assert(!terminalAccess({...s,b:s.b.filter(q=>q[0]!==-165253725987)}))
const probes=[]
for(const r of world.segments(x,z,48)){
  if(!rows.includes(r.id))continue
  const {ax,az,len,tx,tz,half}=r
  for(let d=0;d<len;d+=.13)for(const k of [-half+.18,0,half-.18]){
    const u=ax+d*tx-k*tz,v=az+d*tz+k*tx
    if(Math.hypot(x-u,z-v)>17)continue
    assert(!world.blocked(u,v,.22))
    probes.push([u,v])
  }
}
assert(probes.length>1200)
function check(b,build){
  build(b)
  const {parts,canopyLights,solids}=b.finish()
  assert(parts.every(g=>g.p.every(Number.isFinite)&&g.u.every(Number.isFinite)))
  if(build===terminalGate){
    assert.equal(solids.length,3)
    assert(parts.reduce((sum,g)=>sum+g.i.length/3,0)<[650,425,124][b.level])
  }
  for(const [a,c,w,d,yaw] of solids){
    const C=Math.cos(yaw),S=Math.sin(yaw)
    for(const [u,v] of probes){
      const s=(u-a)*C-(v-c)*S,t=(v-c)*C+(u-a)*S
      assert(Math.abs(s)>w+.196||Math.abs(t)>d+.196,'Obstructed aisle')
    }
  }
  if(b.level===2)return
  assert.equal(canopyLights.length,1)
  const [[u,v,h,above,,,kind]]=canopyLights
  assert.equal(kind,9)
  assert.equal(above,9)
  assert(!world.blocked(u,v,.29)&&Math.abs(h-world.terrain(u,v)-9)<.35)
  const lens=parts.find(q=>q.id==='archLantern')
  assert(lens&&lens.p.length>0)
  for(let i=0;i<lens.p.length;i+=3){
    assert(Math.hypot(lens.p[i]+b.ox-u,lens.p[i+2]+b.oz-v)<.31)
    assert(Math.abs(lens.p[i+1]-h)<.02)
  }
}
for(const level of [0,1,2]){
  const tile=()=>new District(world,x-26,z-26,52,level,2)
  check(tile(),terminalGate)
  if(level<2)check(tile(),streetscape)
}
const bars=[]
const g={fillRect(x,z,w,d){if(w===.422||w===.412)bars.push([x,z])}}
for(const method of ['save','restore','transform','beginPath','lineTo','moveTo','stroke',
  'closePath','fill','translate','rotate','arc'])g[method]=()=>{}
for(const level of [0,1,2]){
  const b=new District(world,x-26,z-26,52,level,2)
  cementCircuit(g,b)
  assert.equal(bars.length,level===2?0:21)
  bars.length=0
}
console.log(probes.length,'private route probes, retracted gate and lamp, 21 outer crossing bars')
