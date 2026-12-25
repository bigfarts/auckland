// node test/setback-glazing.mjs
// Rectified measurements are in the ground-wall frame, but the glass,
// sash bars and cladding belong to the setback floor.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {edges,corners} from '../src/auckland/roofs.js'
import {setbackRecord,setbackRing} from '../src/auckland/architecture-setback-plan.js'
import {measuredSides,setbackFinish,sideFinish,measuredShell} from '../src/auckland/architecture-street-cladding.js'
import {outlook} from '../src/auckland/outlook-build.js'

const {world,get,area}=district(),s=get('14_3')
const r=s.b.find(r=>r[0]===4075709),m={r,s,id:r[0],...pathBounds(r[1],.1,s.x,s.z)}
area(m.x,m.z)
const ring=corners(r[1],s),lower=edges(ring)[2],cap=setbackRecord(m,ring)
const sides=measuredSides(m),upper=edges(setbackRing(cap,ring))
const records=upper.map(e=>setbackFinish(sides,e,{}))
assert.equal(records.filter(Boolean).length,1)
assert(!sideFinish(sides,lower,{}))
const e=upper[3],q=records[3].observedWindows
assert.equal(q.windows.length,3)
assert(!setbackFinish(sides,lower,{}))
assert(!setbackFinish(sides,{...e,x:e.x+.04},{}))
assert(!setbackFinish([{...sides[0],inset:.68}],e,{}))
for(const level of [0,1]){
  const batch=new District(world,m.x-.01,m.z-.01,.02,level,1)
  homes(batch)
  const spans=mat=>{
    const {p,i}=batch.batches.get(mat),out=[]
    for(let k=0;k<i.length;k+=3){
      const loc=[]
      for(let j=k;j<k+3;j++){
        const t=3*i[j],x=batch.ox+p[t]-e.x,z=batch.oz+p[t+2]-e.z
        const d=x*e.nx+z*e.nz
        if(d<-.21||d>.13)break
        loc.push([x*e.nz-z*e.nx,p[t+1]-r[2]*.1])
      }
      if(loc.length!==3)continue
      const x=loc.map(v=>v[0]),y=loc.map(v=>v[1])
      out.push([Math.min(...x),Math.max(...x),Math.min(...y),Math.max(...y)])
    }
    return out
  }
  const glass=spans('housePane'),bars=spans('paint')
  for(const [l,r,sill,head,,rails] of q.windows){
    assert(glass.some(([x,u,y,h])=>Math.abs(x-l*.01+.01)<.001&&Math.abs(u-r*.01-.01)<.001&&
      Math.abs(y-sill*.01)<.06&&Math.abs(h-head*.01)<.06))
    for(const rail of rails)assert(bars.some(([x,u,y,h])=>Math.abs(x-l*.01+.046)<.001&&
      Math.abs(u-r*.01-.046)<.001&&Math.abs((h+y)*.5-rail*.01)<.001&&h-y>.044))
  }
}
const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/14_3.js','utf8').split('"')[3],'base64'))
const {city}=outlook(raw)
let matches=0
for(const j of new Set(city.index)){
  const a=j*3,k=j*4
  if(Math.abs(s.x+600+city.position[a]/32-e.x)>.018||Math.abs(s.z+600+city.position[a+2]/32-e.z)>.018)continue
  const salt=city.uv[k/2]-1
  if(measuredShell(city,k,salt)===q.tone)matches++
}
assert.equal(matches,1)
console.log('Three upper sashes and bars at two walking levels, one setback skyline face')
