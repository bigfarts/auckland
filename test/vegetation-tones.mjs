// node test/vegetation-tones.mjs
// The survey's four-bit crown sample may modulate walking leaf colour.
// Neither wood, orientation, cutover distances nor the botanical calendar
// should depend on the measured light.
import assert from 'node:assert/strict'
import {treePacket,stride} from '../src/auckland/vegetation-packet.js'
import {tallTreeHeight} from '../src/auckland/vegetation-habits.js'
import {conifer} from '../src/auckland/vegetation-conifers.js'

const pad={x:8,y:37,z:18,h:10.6,rx:5.7,rz:4.9,dx:-.24,dz:.13,light:9}
const near=(x,y)=>assert(Math.abs(x-y)<1e-6)
function sample(row,key){
  const trees=Array.from({length:16},(_,light)=>({...pad,...row,key,light}))
  const [{data}]=treePacket(trees,1)
  assert.equal(data.length,stride*trees.length)
  const heat=[],cool=[],value=[]
  for(let k=0;k<data.length;k+=stride){
    for(let i=0;i<stride;i++)if(i<19||i>21)assert.equal(data[k+i],data[i])
    const r=data[k+19],g=data[k+20],b=data[k+21]
    assert(Math.min(r,g,b)>0)
    heat.push(r/g);cool.push(b/g);value.push(.24*r+.67*g+.09*b)
  }
  return {heat,cool,value}
}
for(let key=0;key<19;key++){
  for(const form of ['broad','coast','lime','plane','pine','pineGrove','norfolk','norfolkTall']){
    const {heat,cool,value}=sample({form},key)
    // Predominantly shaded and overexposed cells are unreliable.
    // Keep the same limits in the far crown vertex stage.
    for(let i=0;i<16;i++){
      const code=Math.min(4,Math.max(-5,i-9))
      near(heat[i]/heat[9],1+.022*code)
      near(cool[i]/cool[9],1-.013*code)
      if(i>0)assert(value[i]>=value[i-1])
    }
  }
  for(const exempt of [
    {form:'broad',h:tallTreeHeight-.01},{form:'pine',hue:[.8,.91,1.21]},
    {form:'palm'},{form:'manawa',wet:true},{form:'hedge'}
  ]){
    const {heat,cool}=sample(exempt,key)
    for(let i=0;i<16;i++){near(heat[i],heat[9]);near(cool[i],cool[9])}
  }
}

// The tapering Norfolk is distinct from the broad double crown.
// Compare terminal shoots to the classified survey's middle and upper
// spread, in fractions of a measured tree's radius and height.
const {shoots}=conifer('norfolk')
const fans=shoots.map(({o,v,r})=>{
  const p=o.clone().addScaledVector(v,.72*r)
  return {y:.097*p.y,d:.259*Math.hypot(p.x,p.z)}
})
function rim(y){
  const band=fans.filter(p=>Math.abs(p.y-y)<.025).map(p=>p.d).sort((a,b)=>a-b)
  assert(band.length>20)
  return band[Math.floor(band.length*.9)]
}
assert(fans.every(p=>p.y>.159&&p.y<1.06))
assert(rim(.50)>.74&&rim(.50)<.96)
assert(rim(.70)>.49&&rim(.70)<.71)
assert(rim(.90)>.17&&rim(.90)<.43)
console.log('16 survey values, 19 colour phases, 8 tall forms, 5 exemptions and',fans.length,'Norfolk sprays')
