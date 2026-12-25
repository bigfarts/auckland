// Check the fitted shapes in the same orientation and packet used by
// streamed sections, for the wood and leaves of each detail level.
import assert from 'node:assert/strict'
import {frames} from '../scripts/auckland/vegetation-lower-forks.mjs'
import {inspect,meshes,planting,unpack} from '../scripts/auckland/vegetation-lobes.mjs'
import {measuredLobes} from '../src/auckland/vegetation-lobe-survey.js'
import {home} from '../src/auckland/archive.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {pollardPose} from '../src/wgsl/surfaces/vegetation-pollard.wgsl.js'
import * as V from '../src/wgsl/surfaces/vert.js'

const stages=['treeWoodPlane0','treeWoodPlane0Depth','treePlane0','treePlane0Depth',
  'treePlane1','treePlane1Depth','treeLamina','treeLaminaDepth','treeLaminaDepthLow','treeLaminaNoRelief']
for(const key of stages)assert.equal(V[key].join('\n').split(pollardPose).length,2,key)
assert(Math.abs(home.cos-.9240774)<.00000004&&Math.abs(home.sin-.38220546)<.00000004)

const stem={x:1,y:2,z:3,h:16,rx:6,rz:5,dx:.32,dz:-.19,yaw:.8,form:'plane',vault:2,
  key:1378,light:10,fork:2,gradeX:.013,gradeZ:-.2,rootForm:8132,walkEdge:172}
const packet=t=>treePacket([t],2)[0].data
for(const lobes of [[0,0],[16777215,16777215],[6431467,7031441]]){
  for(const extra of [{},{vault:undefined},{pitch:.1,roll:-.24}]){
    const before=packet({...stem,...extra}),after=packet({...stem,...extra,lobes})
    if(!Object.keys(extra).length){
      for(const [i,k] of [1,9].entries()){
        assert(after[k]<0&&after[k]>=-(2**-20))
        assert.equal(-after[k]*2**44-1,lobes[i])
        after[k]=before[k]
      }
    }
    assert.deepEqual(after,before)
  }
}

const list=Array.from(frames()),site=planting(),left=new Set(Object.keys(measuredLobes))
let trees=0,probes=0,peak=0,spread=0
const templates=new Set(),profiles=new Set()
for(const row of list){
  const {x,z,m,form}=row
  const key=Math.round(x*100)+','+Math.round(z*100)
  if(!left.has(key)){
    assert.equal(m[1],0)
    assert.equal(m[9],0)
    if(row.profile){
      const check=inspect(row,meshes(row),site(row),new Array(8).fill(0))
      assert.equal(check.lower,0,'lower-only profile reached a walk or wall '+key)
    }
    continue
  }
  const words=measuredLobes[key]
  assert.deepEqual(words,[-m[1]*2**44-1,-m[9]*2**44-1])
  left.delete(key)
  profiles.add(words.join())
  templates.add(form)
  const codes=unpack(m)
  assert(codes.some(Boolean))
  const check=inspect(row,meshes(row),site(row),codes)
  assert.equal(check.lower,0,'low limb in a walk or wall '+key)
  assert.equal(check.upper,0,'crown clipping at '+key)
  assert(check.raised<=2.593&&Math.abs(check.peak)<.16,key)
  peak=Math.max(peak,Math.abs(check.peak))
  spread=Math.max(spread,check.spread)
  probes+=check.count
  trees++
}
assert.equal(left.size,0)
assert.equal(templates.size,6)
assert(trees>60&&profiles.size>60&&probes>6e6)
console.log({trees,profiles:profiles.size,probes,peak,spread})
