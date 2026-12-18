// Drive through real crossings against a timed train approach. Test
// timing and geometry independently of frame rate or an active renderer.
import * as T from 'three'
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {StreetTraffic} from '../src/auckland/street-traffic.js'
import {crossings} from '../src/auckland/streetscape-level.js'
import {levelCrossings} from '../src/auckland/streetscape-crossing.js'
import {gateState,onRailway} from '../src/auckland/streetscape-gate-clock.js'
import {mountGates,gateFrame} from '../src/auckland/streetscape-gates.js'

const motor={},simulate=(eta,id=1)=>gateState(motor,{eta,clear:eta+5.68,id},.121)
simulate(31)
assert(!motor.warning)
simulate(27.11)
assert(motor.warning&&motor.down===0)
const first=motor.flash
for(let i=0;i<4;i++)simulate(26.99-.121*i)
assert.notEqual(motor.flash,first)
simulate(22.51)
assert.equal(motor.down,0)
simulate(19.12)
assert(motor.down>.44&&motor.down<.56)
for(const eta of [14.91,2,-2,-5.5]){
  simulate(eta)
  assert.equal(motor.down,1)
}
for(const eta of [31.02,28.89,21,12,0]){
  simulate(eta,2)
  assert.equal(motor.down,1,'second service must hold both arms down')
}
simulate(-9.23,2)
assert(motor.warning&&motor.down>0&&motor.down<1)
simulate(-12.77,2)
simulate(-13.18,2)
assert(!motor.warning&&motor.down===0&&motor.flash===-1)

const {world,area}=district()
const plate=new T.MeshLambertMaterial({vertexColors:true})
let sites=0,arms=0,vehicles=0,waited=0,released=0
function check(x,z){
  area(x,z,590)
  const group=new T.Group(),region={mat:{paint:plate,compact:true}}
  const scene=new T.Scene(),seen=new Set()
  scene.add(group)
  for(const p of crossings(world,x,z,35)){
    const ox=Math.floor(p.x/60)*60,oz=Math.floor(p.z/60)*60,key=ox+','+oz
    if(seen.has(key))continue
    seen.add(key)
    const b=new District(world,ox,oz,60,0,1)
    levelCrossings(b)
    mountGates(region,group,b.finish())
  }
  const gates=[...region.crossings.values()]
  assert(gates.length)
  sites+=gates.length
  for(const gate of gates){
    for(const unit of gate.units){
      assert.equal(unit.lights.length,2)
      if(unit.arm)arms++
    }
  }
  const gate=gates[0],traffic=new StreetTraffic(world,0)
  traffic.plan(gate.x,gate.z,0)
  vehicles+=traffic.cars.length
  const waiting=new Set(),after=new Set()
  for(let i=0;i<930;i++){
    const time=i*.087,eta=39.8-time
    region.trains={approach:()=>eta>37||eta< -11?null:{eta,clear:eta+5.697,speed:15,id:398}}
    traffic.gates=gateFrame(region,.087)
    traffic.frame(x+18,gate.y,z+5,time,.087,()=>{})
    for(const gate of gates)for(const {arm,lights} of gate.units){
      assert.equal(lights.filter(a=>a.visible).length,+gate.warning)
      if(arm)assert(arm.rotation.z>=-1.556&&arm.rotation.z<=-.153)
    }
    for(const c of traffic.cars){
      if(onRailway(gates,c.at,1.899)){
        assert(eta>8||eta< -6.89,'car '+c.id+' obstructed track at '+x+','+z)
        if(eta< -13)after.add(c.id)
      }
      if(gate.warning&&c.speed<.59&&onRailway(gates,c.at,25))waiting.add(c.id)
    }
  }
  waited+=waiting.size
  released+=after.size
  group.removeFromParent()
  assert.equal(region.crossings.size,0)
}
check(-5389,5549)
check(-4611,4562)
if(process.argv.includes('--all')){
  check(-1234,1939)
  check(36,1438)
  check(-2418,2215)
}
assert(waited>0&&released>0&&arms>=sites)
console.log({sites,arms,vehicles,waited,released})
