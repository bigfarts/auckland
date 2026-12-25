// Vertical seams remain opaque across all three walking mesh resolutions.
import assert from 'node:assert/strict'
import {District} from '../src/auckland/batch.js'
import {apartmentSpan} from '../src/auckland/architecture-apartment-plan.js'
import {apartmentFront} from '../src/auckland/architecture-apartments.js'

const suite={wall:0xdddada,surround:0xd2c8b3,clad:0x746c5b,metal:0x3b3737,
  accent:0x777777,warm:0xb89563,deep:0x68859e,rail:0xb3b0a5,rails:0x747774,
  step:3.83,root:32,span:30}
const styles=[{courtyard:true},{industrial:true},{brick:true},{framed:true},
  {system:'blades'},{system:'panel'},{system:'ribbon'},{curve:{has:()=>true}}]
const stats={}
for(const style of styles)for(const w of [2.6,4.74,25.73,39.19]){
  const e={w,cx:671.48,cz:-540.39,nx:.8,nz:-.6}
  const p={seed:77019,salt:83,suite:{...suite,...style}}
  const {parts}=apartmentSpan(e,p,0,15,5)
  for(const q of parts)stats[q.type]=(stats[q.type]||0)+1
  for(let level=0;level<3;level++){
    const b=new District({},0,0,60,level,2)
    const seams=[]
    const face=b.face
    b.face=function(id,col,a,b,c,d,...rest){
      if(id==='paint'&&a[0]===b[0]&&a[1]===0&&b[1]===0&&c[1]===15&&d[1]===15)
        seams.push([a[0],a[2],b[2]])
      return face.call(this,id,col,a,b,c,d,...rest)
    }
    assert(apartmentFront(b,e,p,0,15,5,false))
    const depth=c=>c.type==='ribbon'?.003:c.type==='window'&&style.system==='panel'?0:c.offset
    for(let j=1;j<parts.length;j++){
      const a=parts[j-1],b=parts[j],z=depth(a),d=depth(b)
      if(z===d)continue
      const returns=seams.filter(([x])=>Math.abs(x-b.l)<1e-6)
      assert.equal(returns.length,1,`level ${level} ${a.type} / ${b.type}`)
      const [[,left,right]]=returns
      // The order of the edges controls which side of the join is drawn.
      assert(z>d?left>=z&&right<=d:left<=z&&right>=d)
    }
  }
}
for(const k of ['landing','balcony','picture','sweep','window','blade','ribbon'])assert(stats[k])
console.log(stats)
