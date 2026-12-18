// node test/station-franklin.mjs
// Match the Paerātā side entrance to physical deck triangles and the
// currently available public route. The original strip covered only
// the running platform, leaving turf between its fare gates and stairs.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {groundPoint,platformAt,stations} from '../src/auckland/station-index.js'
import {stationBlocked,stationFloor,stationLabel} from '../src/auckland/station-walk.js'
import {westCourt} from '../src/auckland/station-paerata-court.js'
import {fareUnits,paerataMain,paerataGate,mainFittings} from '../src/auckland/station-paerata-plan.js'

const {area,world}=district()
const s=stations.get('Paerata')[0]
area(s.x,s.z,320)
function at(gate,x,z){
  const [u,v,y,side,yaw]=gate
  const c=Math.cos(yaw)*side,r=Math.sin(yaw)*side
  return [...groundPoint(s,u+c*x+r*z,v+c*z-r*x),y]
}
const blocked=(gate,x,z)=>stationBlocked(...at(gate,x,z))
for(const x of fareUnits)assert(blocked(paerataMain,x,0),'unprotected reader at '+x)
for(const [a,b,c,d] of mainFittings)assert(blocked(paerataMain,(a+b)*.5,(c+d)*.5),'unprotected kiosk or fence')
for(let i=1;i<fareUnits.length;i++){
  const x=(fareUnits[i]+fareUnits[i-1])*.5
  for(const t of [-.118,0,.118])for(let j=-20;j<=20;j++){
    const p=at(paerataMain,x+t,.113*j)
    assert(!stationBlocked(...p),'obstructed paid path '+i+' '+j)
    assert(Math.abs(stationFloor(...p)-p[2])<.008,'disconnected main floor')
  }
}
for(let i=-90;i<=68;i++){
  const x=i*.121
  let shut=false
  for(let j=-33;j<=5;j++)if(blocked(paerataGate,x,.087*j)){shut=true;break}
  assert(shut,'west fence gap at '+x)
}
assert.equal(stationLabel(...at(paerataGate,-1.242,-3.881)),'Paerātā Station · Platform 1')

// A mean residual alone can hide a narrow gap between two packets.
// Verify every polygon centroid, plus three probes close to its edges,
// and the total covered area on all three levels of detail.
const [X,Z]=at(paerataGate,0,0)
let count=0,worst=0,least=Infinity,size
for(const level of [0,1,2]){
  let square=0
  for(let l=Math.floor((X-21)/60);l<=Math.floor((X+21)/60);l++){
    for(let m=Math.floor((Z-21)/60);m<=Math.floor((Z+21)/60);m++){
      const b=new District(world,l*60,m*60,60,level,1)
      b.at(s.x,0,s.z,s.yaw,()=>westCourt(b,s))
      for(const {id,p,i} of b.finish().parts){
        if(id!=='stationCast'&&id!=='stationDeck')continue
        for(let j=0;j<i.length;j+=3){
          const a=i[j]*3,d=i[j+1]*3,e=i[j+2]*3
          const u=p[d]-p[a],v=p[d+2]-p[a+2],r=p[e]-p[a],t=p[e+2]-p[a+2]
          const det=r*v-u*t
          if(det<1e-5)continue
          square+=det*.5
          for(const [f,g] of [[1/3,1/3],[.48,.48],[.48,.04],[.04,.48]]){
            const x=b.ox+p[a]+f*u+g*r,z=b.oz+p[a+2]+f*v+g*t
            const y=p[a+1]+f*(p[d+1]-p[a+1])+g*(p[e+1]-p[a+1])
            const pl=platformAt(x,z,y)
            assert(pl?.strip===s,'missing platform at '+x+','+z)
            worst=Math.max(worst,Math.abs(pl.y-y),Math.abs(stationFloor(x,z,y)-y))
            least=Math.min(least,y-groundAt(b,x,z)-.132)
            count++
          }
        }
      }
    }
  }
  if(!level)size=square
  assert(Math.abs(square-size)<.001,'missing wing on level '+level)
}
console.log(count,'platform probes on',size.toFixed(2),'m², largest deck error',(1000*worst).toFixed(2),'mm, minimum terrain clearance',least.toFixed(3),'m')
assert(size>304&&size<380)
assert(worst<.004)
assert(least>0)
