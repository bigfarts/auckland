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
import {connections,tread} from '../src/auckland/station-routes.js'
import {entranceInlay} from '../src/auckland/station-footing.js'
import {drurySite} from '../src/auckland/station-drury-site.js'
import {druryGreat,druryPark,gatePosition,southReaders,parkReaders,southPosts,parkPosts}
  from '../src/auckland/station-drury-plan.js'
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

// Both Drury fares are accessible, with the wide opening at opposite
// ends. Protect every reader and support, including at the edge of a
// neighbouring packet, while keeping the standing line wide enough.
const strip=stations.get('Drury')[0]
area(strip.x,strip.z,320)
let aisle=0
for(const [row,lanes,posts] of [[druryGreat,southReaders,southPosts],[druryPark,parkReaders,parkPosts]]){
  const here=(x,z)=>[...groundPoint(strip,...gatePosition(row,x,z)),row[2]]
  for(const x of lanes)assert(stationBlocked(...here(x,0)),'unprotected reader')
  for(const x of posts)assert(stationBlocked(...here(x,row===druryGreat?4.987:4.673)),'unprotected bollard')
  for(let i=1;i<lanes.length;i++){
    const x=(lanes[i]+lanes[i-1])*.5
    const shoulder=(lanes[i]-lanes[i-1])*.5-.335
    for(const p of [-shoulder,0,shoulder])for(let j=-20;j<=20;j++){
      const a=here(x+p,.094*j)
      assert(!stationBlocked(...a),'fare lane '+i+' is blocked')
      assert(Math.abs(stationFloor(...a)-row[2])<.008)
      aisle++
    }
  }
}

// Match every gate-side corner to the sill, including the skew
// joint on Great South Road. A 0.2 m step used to cut off the path
// beside Stop D with a visible gap at the opposite edge.
const cells=new Map()
let entrySamples=0,skin=0,join=0,edge=0,buried=Infinity
function support(x,z){
  const a=60*Math.floor(x/60),b=60*Math.floor(z/60),key=a*65536+b
  if(!cells.has(key))cells.set(key,new District(world,a,b,60,0,1))
  return groundAt(cells.get(key),x,z)+.132
}
for(const q of connections)if(q.s===strip&&q.inlay){
  const [a,b]=q.miter
  const point=(d,v)=>[q.x+d*q.tx-v*q.tz,q.z+d*q.tz+v*q.tx]
  for(let i=-100;i<=100;i++){
    const side=q.half*i*.01
    if(Math.abs(side)<5.18){
      const y=stationFloor(...point(a*side-.104,side),q.y)
      join=Math.max(join,Math.abs(y-q.y))
    }
    const t=tread(q,q.span,side)
    const [x,z]=point(q.span+b*side+.121,side)
    edge=Math.max(edge,Math.abs(t-(stationFloor(x,z,t)??world.terrain(x,z)+.132)))
  }
  const block={face(id,col,...ps){
    if(id!=='stationCast'&&id!=='stationBrick')return
    for(const [l,m,n] of [[0,1,2],[0,2,3]]){
      const [d,h,v]=ps[l].map((x,j)=>(x+ps[m][j]+ps[n][j])/3)
      const [x,z]=point(d,v)
      const t=tread(q,(d-a*v)*q.span/(q.span+(b-a)*v),v)
      skin=Math.max(skin,Math.abs(h-.005-t))
      buried=Math.min(buried,h-support(x,z))
      assert(Math.abs(stationFloor(x,z,h)-h)<.039)
      entrySamples++
    }
  }}
  entranceInlay(block,q,0,q.span)
}
console.log(entrySamples,'apron triangles, maximum surface residual',(skin*1000).toFixed(1),
  'mm, largest footway transition',(edge*1000).toFixed(1),'mm')
assert(entrySamples>80)
assert(join<.001&&skin<.004&&edge<.045&&buried>0)

const sheet=world.tiles.get('14_23')
assert(!sheet.b.some(a=>a[0]===4239587))
assert.equal(sheet.b.find(a=>a[0]===4239815)[6],6)
assert(!sheet.p.some(([k,x,z])=>k===15&&x===6700&&z===2871))
const sample=[7296,2378,7318,2346,7350,2368,7328,2400]
const future=[...sample.slice(0,7),2404]
const ghost={b:[[4239587,sample],[4239587,future],[999,sample]],p:[],l:[]}
drurySite(ghost)
assert.deepEqual(ghost.b,[[4239587,future],[999,sample]],'a replacement survey must win')

// Sample the new bus loop in half-metre steps, including the exact
// road nodes. Previously this ran down the face of the old paddock.
const loop=new Set([1049460279,1049460280,1049460281,1049460284,1049460285,1049460286,1546506156])
let sections=0,grade=0
for(const [id,,,,,,,path] of sheet.r){
  if(!loop.has(id))continue
  loop.delete(id)
  for(let j=2;j<path.length;j+=2){
    const x=sheet.x+path[j-2]*.05,z=sheet.z+path[j-1]*.05
    const dx=(path[j]-path[j-2])*.05,dz=(path[j+1]-path[j-1])*.05
    const d=Math.hypot(dx,dz),n=Math.ceil(d/.5)
    let prior=world.terrain(x,z)
    for(let k=1;k<=n;k++){
      const y=world.terrain(x+k*dx/n,z+k*dz/n)
      grade=Math.max(grade,Math.abs(y-prior)*n/d)
      prior=y;sections++
    }
  }
}
console.log(aisle,'gate checks,',sections,'Flanagan Road samples, maximum grade',(grade*100).toFixed(2)+'%')
assert.equal(loop.size,0)
assert(grade<.085)
