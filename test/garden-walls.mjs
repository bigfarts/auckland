// Inspect worker output on both inclines. The damp edge follows grade,
// but the masonry beds, including those on the pier returns, stay level.
import assert from 'node:assert/strict'
import {District} from '../src/auckland/batch.js'
import {gardenWall} from '../src/auckland/streetscape-masonry.js'

const lo=-6.1,hi=8.9
let walls=0,panels=0,piers=0
for(const slope of [-.173,0,.164]){
  const ground=x=>13.7+(x-1.4)*slope+.046*Math.sin(x*.74)
  for(const key of [5,47,208]){
    const s={kind:'brick',h:1.163,col:0x995f51,key,legacy:key===47,rail:key===208?.421:0}
    let close
    for(const level of [0,1]){
      const b=new District({},0,0,60,level,1)
      gardenWall(b,{ground},lo,hi,s,false)
      const {parts,solids}=b.finish()
      const {p,n,u,c}=parts.find(q=>q.id==='homeBrick')
      const origin=ground((lo+hi)*.5)+s.h-(key%4===1?.053:.075)-s.rail
      const tops=[]
      assert.equal(p.length%12,0)
      const batch=(key&15)+(s.legacy?0:16)
      for(let j=0;j<p.length;j+=12){
        const k=j/3*2
        for(let i=0;i<4;i++){
          const v=u[k+2*i+1]
          assert.equal(Math.floor(v/128),batch)
          assert(Math.abs(v-batch*128-32+origin-p[j+3*i+1])<.00026)
        }
        const w=Math.hypot(p[j+3]-p[j],p[j+5]-p[j+2])
        assert(Math.abs(Math.abs(u[k]-u[k+2])-w)<.00001)
        assert(p[j+7]>p[j+4]&&p[j+10]>p[j+1])
        assert(c[j+6]>c[j])
        if(w<.3){
          const offset=Math.abs(u[k]/.24-Math.round(u[k]/.24))
          assert(Math.abs(w-.23)<.00001)
          assert(Math.abs(offset-(Math.abs(n[j])>.5?.5:0))<.00001)
          piers++
          continue
        }
        assert(n[j+2]*p[j+2]>0,'One-sided clay must face the street and garden')
        if(!level&&j%24===0){
          assert.equal(p[j+7],p[j+16])
          assert.equal(p[j+10],p[j+13])
          assert.equal(u[k+5],u[k+11])
          assert.equal(u[k+7],u[k+9])
          assert.equal(c[j+6],c[j+15])
          continue
        }
        assert.equal(p[j+7],p[j+10])
        const course=(p[j+7]-origin)/.086
        assert(Math.abs(course-Math.round(course))<.00002)
        tops.push([p[j],p[j+3],p[j+7]])
        panels++
      }
      if(!level)close={tops,solids}
      else assert.deepEqual({tops,solids},close)
      walls++
    }
  }
}
assert(panels>100&&piers>400)
console.log({walls,panels,piers})
