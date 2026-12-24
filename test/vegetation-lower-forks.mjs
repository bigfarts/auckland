// node test/vegetation-lower-forks.mjs
import assert from 'node:assert/strict'
import {frames,shells,branchSurface} from '../scripts/auckland/vegetation-lower-forks.mjs'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {stemSurvey} from '../src/auckland/vegetation-stem-survey.js'
import {forkProfile,lowerFork} from '../src/wgsl/surfaces/vegetation-fork.wgsl.js'
import {treeWoodPlane0} from '../src/wgsl/surfaces/vegetation-vert.wgsl.js'
import {treeWoodPlane0Depth} from '../src/wgsl/surfaces/depth-vert.wgsl.js'

for(const [source,shade] of [[treeWoodPlane0,true],[treeWoodPlane0Depth,false]]){
  assert(source.includes(forkProfile))
  assert(source.includes(lowerFork(shade)))
  assert(source.includes('var grade = woodData.xz;'))
}

// All combinations of slope, secondary boundary, shallow and plain wood
// colours retain the original value to better than .13 mm over a metre.
const decode=x=>Math.floor(Math.max(0,x+4)/320)
const stem={x:7,z:18,y:32,dx:-.23,dz:.1,h:14.6,rx:5.7,rz:6.4,yaw:1.04,
  branchAngle:-.523,form:'plane',vault:5,key:35031,light:10}
const packet=t=>treePacket([t],2)[0].data
for(let fork=0;fork<=8;fork++){
  for(const constraint of [{},{shallow:true},{gradeX:-1.08,gradeZ:.5},
    {gradeX:1.08,gradeZ:-1.08,rootForm:8195,walkEdge:3+8191},
    {gradeX:-.8473,gradeZ:.31459,rootForm:5887,walkEdge:3+65}]){
    const t={...stem,...constraint},before=packet(t),after=packet({...t,fork})
    assert.equal(decode(after[16]),fork)
    assert(Math.abs(after[16]-fork*320-before[16])<.00013)
    for(let i=0;i<after.length;i++)if(i!==16)assert.equal(after[i],before[i])
    assert.equal(decode(packet({...t,fork,vault:undefined})[16]),0)
  }
  // The worst derivative occurs halfway down the descending segment.
  // The map must not fold the trunk or flip the orientation of its bark.
  assert(1-1.5*.236*(fork%3)/1.18>.39)
  assert(1-.104*(fork%3)>.79)
}

const measured=Object.values(stemSurvey).flat().filter(t=>t.length===11)
let total=0,fitted=0,probes=0,shifted=0
const models=shells(),profiles=new Set()
for(const frame of frames()){
  total++
  const {form,profile,m,curb:[nx,nz,gap]}=frame
  assert.equal(decode(m[16]),profile)
  if(!profile)continue
  assert(Number.isInteger(profile)&&profile>0&&profile<=8)
  fitted++
  profiles.add(profile)
  const h=profile%3,l=[0,1,-1][Math.floor(profile/3)]
  for(const p of models[form]){
    const q=branchSurface(frame,p)
    for(let j=0,k=0;j<p.length;j+=3,k+=8){
      const x=q[k],y=q[k+1],z=q[k+2]
      const dx=h*q[k+3]+l*q[k+6],dy=h*q[k+4],dz=h*q[k+5]+l*q[k+7]
      if(p[j+1]<=.544||p[j+1]>=2.55)assert(dx===0&&dy===0&&dz===0)
      assert(Number.isFinite(dx+dy+dz)&&dy>=0)
      const reach=x*nx+z*nz-gap,after=reach+dx*nx+dz*nz
      if(y+dy<2.291)assert(after<=Math.max(0,reach)+.00001)
      if(y+dy<4.198)assert(after<=Math.max(1.92,reach)+.00001)
      if(dx||dy||dz)shifted++
      probes++
    }
  }
}
assert.equal(fitted,measured.length)
assert(fitted>=20&&profiles.size>=4&&shifted>20000)
console.log({total,fitted,profiles:profiles.size,probes,shifted})
