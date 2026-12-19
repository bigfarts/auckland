// A date change at an unchanged viewpoint must rebuild both light grids.
// Match the same bare crowns seen in the colour and direct shadow passes.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {canopyCell} from '../src/auckland/canopy-light.js'
import {lightDay,treePhase} from '../src/auckland/canopy-calendar.js'
import {treeOffset} from '../src/auckland/vegetation-autumn.js'
import {toVilla} from '../src/auckland/archive.js'
import {parameters} from '../src/auckland/sky-samples.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {Radiance} from '../src/auckland/radiance.js'

const tree={x:123.5,z:-306.44,key:334,rx:6,rz:5,h:16,form:'plane'}
const cell=(day,entry=tree,step=.68)=>canopyCell(entry,lightDay(day),step,6*5*5.6)
const opacity=word=>word>>>24
const green=cell(46)
assert.equal(green&0xffffff,0x081f11)
assert.equal(opacity(green),Math.round(250*(1-Math.exp(-.68*.401))))
assert.equal(treeOffset(tree.x,tree.z),26*(treePhase(...toVilla(tree.x,tree.z))-.5))
for(const d of [1,90,343,366,undefined,NaN])assert.equal(cell(d),green)
for(const form of ['coast','rock','cedar','broad','pine','nikau']){
  for(let d=1;d<=366;d++)assert.equal(cell(d,{...tree,form}),green)
}
for(const form of ['plane','avenue','lime','poplar','verge']){
  const entry={...tree,form}
  const winter=cell(184,entry)
  assert(opacity(winter)>0&&opacity(winter)<opacity(green)*.22)
  assert.equal(winter&0xffffff,0x0c1013)
  for(const d of [182,200,239])assert.equal(cell(d,entry),winter)
  assert((cell(132,entry)&255)>(green&255))
  let last=green
  for(let d=100;d<=342;d++){
    const actual=cell(d,entry)
    assert(d<210?opacity(actual)<=opacity(last):opacity(actual)>=opacity(last))
    last=actual
  }
}
const late=Array.from({length:140},(_,i)=>({...tree,x:i,form:'verge'})).find(t=>{
  const [u,v]=toVilla(t.x,t.z)
  return treePhase(v+.5,u+1.5)>.62&&Math.abs(treeOffset(t.x,t.z))<3
})
assert.equal(opacity(cell(265,late)),opacity(cell(193,late)))
assert(opacity(cell(265,{...late,form:'plane'}))>opacity(cell(265,late)))

const value={value:{x:1,y:1,z:1}}
const worker=Object.assign(Object.create(Radiance.prototype),{
  id:0,options:parameters[1],uniforms:{solarFlux:value,diffuseFlux:value,
    nightLevel:{value:0},weatherMode:{value:0},canopyDay:{value:46}},worker:{
    postMessage(packet){
      const {day,source,centre}=worker.active
      assert.equal(day,packet.day)
      Object.assign(worker,{day,source,centre,active:null})
    }
  }
})
for(const day of [46,53,1,90,151,151,182,200,239,255,298,355,366]){
  worker.uniforms.canopyDay.value=day
  worker.update(0,0,0)
}
assert.equal(worker.id,6)

const {world,area}=district()
const options={...parameters[1],quality:1}
const count=options.n**2*options.h
let changed=0
for(const [x,z] of [[-105,-3563],[-231,-55]]){
  area(x,z,370)
  const centre={x,z,y:world.terrain(x,z)+1.7}
  for(const wide of [false,true]){
    const grid=day=>{
      const result=new Uint32Array(count)
      lightGrid(world,result,options,wide,centre,day)
      return result
    }
    const summer=grid(),winter=grid(193)
    assert.deepEqual(summer,grid(46))
    let opened=0
    for(let i=0;i<count;i++)if(summer[i]!==winter[i]){
      assert(opacity(summer[i])>opacity(winter[i])&&opacity(winter[i])>0&&opacity(summer[i])<250)
      opened++
    }
    assert(opened>30)
    changed+=opened
  }
}
console.log({openedCells:changed,refreshes:worker.id})
