// The four central forecourts straddle retaining walls. Check the
// archived heights transferred to the worker, the walking surface,
// detailed ground triangles, and the actual rendered stair batches.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet,surfaceAt} from '../src/auckland/archive.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {parkingSurface} from '../src/auckland/parking-surface.js'
import {depotMesh} from '../src/auckland/terrain-depot.js'
import {depotBlocked,depotFloor,tower,south} from '../src/auckland/terrain-depot-plan.js'
import {parkingLip,aoteaParcel,cook,elliott,aotea} from '../src/auckland/terrain-parking.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'

const {area,get,world}=district()
area(1451,-689,942)
const tiles=[get('0_-1'),get('1_-1')]
const chunks=new Map()
function grid(x,z,lod=0){
  const i=Math.floor(x/120),j=Math.floor(z/120),id=i+'_'+j+'_'+lod
  if(!chunks.has(id))chunks.set(id,new District(world,i*120,j*120,120,lod,1))
  return chunks.get(id)
}
const ground=(x,z)=>groundAt(grid(x,z),x,z)
const close=(a,c,limit,data)=>assert.ok(Math.abs(a-c)<limit,'Level mismatch '+[a,c,...data])
const point=(u,v)=>cook.point(u,v)

// Archive reads and integrated worker copies must be byte-identical.
// Check both full grids because the local correction is not idempotent.
for(const sheet of tiles){
  const raw=readFileSync(new URL('../Auckland-data/sheets/'+sheet.i+'_-1.js',import.meta.url),'utf8')
  const input=sheet.mesh.slice()
  const sent=unpackSheet(gunzipSync(Buffer.from(raw.split('"')[3],'base64')),true,null,input)
  assert.deepEqual(sent.mesh,sheet.mesh)
}
for(const p of lotLines(world,1050,-484,33,1))
  assert.ok(p.k!==2||!aoteaParcel(p.x,p.z),'Parcel fence across Mayoral Drive service court')

// Decimal vertices can lie on either side of an x+z grid diagonal
// after shifting them to a block origin. A missing split at the
// diagonal used to fall back to the unsplit slope, up to 2 m below.
for(const [x,z] of [[707.6,-1200+4824*.1],[1273.273,-837.273]]){
  const y=world.terrain(x,z)
  for(const delta of [-.000002,0,.000002])close(ground(x+delta,z),y,.0001,[x,z])
}

// Independent heights on each side of four walls and the canopy.
for(const [frame,u,v,y] of [
  [cook,-8,-2.52,18.735],[cook,-8,.95,12.836],
  [cook,8,89.8,12.825],[cook,10.6,89.8,17.806],
  [cook,5.16,41,12.837],[cook,12.115,156.81,17.818],
  [aotea,6,1.72,25.18],[aotea,6,-.7,19.70],
  [elliott,150,48.5,14.706],[elliott,150,51.3,18.207],
  [elliott,150,72.71,19.205],[elliott,150,74.65,20.59]
]){
  const p=frame.point(u,v)
  close(ground(...p),y,.082,p)
  close(world.terrain(...p),y,.082,p)
}

// Inspect every active stripe at 25 cm or less. A car can sit on a
// graded bay, but a stall must never extend over a vertical lip.
let bays=0,probes=0
for(const [x,z,r] of [[667,-675,99],[1254,-819,72],[1046,-469,49],[2298,-860,38]]){
  const t=world.at(x,z),{areas}=parkingSurface(t)
  for(let i=0;i<areas.length;i++){
    if(areas[i]!==2)continue
    const p=t.a[i][2]
    if(Math.hypot(t.x+p[0]*.1-x,t.z+p[1]*.1-z)>r)continue
    bays++
    for(let k=0;k<8;k+=2){
      const du=p[k+2]-p[k],dv=p[k+3]-p[k+1]
      const pieces=Math.ceil(Math.hypot(du,dv)*.4)
      let last
      for(let j=0;j<=pieces;j++){
        const u=t.x+(p[k]+j*du/pieces)*.1,v=t.z+(p[k+1]+j*dv/pieces)*.1
        const h=ground(u,v),lip=parkingLip(u,v,surfaceAt(t,u,v))
        if(last!=null)close(last,h,.19,[u,v,i])
        close(lip,h,.24,[u,v,i])
        probes++
        last=h
      }
    }
  }
}
assert.ok(bays>=475)
for(const i of [742,743])assert.equal(parkingSurface(tiles[0]).areas[i],1,'Spiral stair approach')

// The short 8 m wide access bridge at Cook St carries a different
// surface from the service road beneath it. Check the two approaches,
// middle and crossfall, including both old OSM connector ends.
const bridge=world.bridges
for(const u of [7.638,8.74,10.5,12.78,14.467]){
  for(const sign of [1,-1]){
    let prior=null
    for(let k=0;k<180;k++){
      const v=(sign>0?k:179-k)*.1-6.31
      const [x,z]=point(u,v),g=world.terrain(x,z),p=bridge.at(x,z,g,prior)
      const h=p?p.height+.052:g+.132
      if(v>-.82&&v<6.28){
        assert.equal(p?.route.id,291855485)
        assert.ok(h-g>5.65)
        assert.equal(bridge.at(x,z,g,g+.132),null)
      }
      if(prior!=null)close(h,prior,.189,[x,z])
      prior=h
      probes++
    }
  }
}

function cityWorksPaths(){
  const {u,v,first,last}=tower
  const routes=[]
  for(const x of [6.061,6.451,6.925]){
    routes.push([[1,19.536],[x,19.629],[x,30.306],[13.3,30.306]])
  }
  for(const radius of [.861,1.254,1.603]){
    const start=[[3.09,155.839],[5.115,156.351],[6.029,156.29],[u-radius,156.624]]
    const arc=Array.from({length:101},(_,i)=>{
      const t=first+(last-first)*i/100
      return [u+radius*Math.cos(t),v+radius*Math.sin(t)]
    })
    routes.push([...start,...arc,[10.849,v-radius],[14.267,155.747]])
  }
  return routes
}

let stairs=0,step=0
for(const lod of [0,1,2]){
  const owners=[tower,{u:south.u,v:south.landing}]
  const blocks=owners.map(({u,v})=>grid(...point(u,v),lod))
  for(const b of blocks)depotMesh(b)
  const sample=districtHeights(blocks)
  const routes=cityWorksPaths()
  routes.push([[13,34],[5.283,34],[6.213,33],[6.213,30.36],[12,30.36]])
  for(const path of routes){
    let prior=null
    for(const dir of [path,[...path].reverse()]){
      for(let i=1;i<dir.length;i++){
        const [a,c]=dir[i-1],[l,r]=dir[i]
        const n=Math.ceil(Math.hypot(a-l,c-r)*12)
        for(let j=i===1?0:1;j<=n;j++){
          const u=a+(l-a)*j/n,v=c+(r-c)*j/n,[x,z]=point(u,v)
          const g=world.terrain(x,z)+.132,d=depotFloor(x,z,prior),y=d??g
          assert.ok(!depotBlocked(x,z,prior)&&!world.blocked(x,z,.221),'Blocked '+[x,z])
          if(prior!=null)step=Math.max(step,Math.abs(y-prior))
          assert.ok(y>g-.122,'Ground through stair '+[u,v,g,y])
          let support=d==null||Math.abs(y-g)<.057
          sample(x,z,(mat,h)=>{
            if(h>y-.009&&h<y+.184)support=true
            assert.ok(h<=y+.195||h>=y+2.112,'Headroom '+[lod,u,v,y,h,mat])
          })
          assert.ok(support,'Missing stair '+[u,v,y])
          prior=y
          stairs++
        }
      }
    }
  }
}
assert.ok(step<.11)

// The same Mayoral Drive sheet contains the new pedestrian court.
// Check the glass sill, both sides of the planter and the stair opening.
// One close sample per centimetre across the final edge of each tread
// catches any remaining projection of either retaining shelf.
close(ground(1378.59,-413.57)+.132,26.97,.011,['UniLodge'])
close(ground(1389.7845,-423.571125),26.89955,.012,['Campbell House'])
close(ground(1375.85,-413),26.838,.018,['planter'])
close(ground(1375.34,-413),25.934,.046,['Lorne Street'])
const run=Math.hypot(2.55,1.55)
const crown=[...resolvedTrees(new PlantingSite(grid(1389,-402)))].find(t=>t.key===2146379794)
assert.ok(crown,'Missing tree overlooking the stair')
assert.ok((crown.x-1385.15)*2.55+(crown.z+402.55)*1.55>run*7.24,'Tree on upper landing')
close(crown.x+crown.dx,1391,.012,['canopy'])
close(crown.z+crown.dz,-402.5,.012,['canopy'])
for(let i=-1;i<=9;i++)for(let j=0;j<=492;j++){
  const t=i===9?4.12:(i+1)*run/9-.001,v=j*.01
  const x=1383.872+(2.55*t+1.55*v)/run
  const z=-400.448+(1.55*t-2.55*v)/run
  const y=27.383+Math.min(i+1,9)*1.429/9
  const d=y-ground(x,z)-.132
  assert.ok(d>(i<0?.016:.054)&&d<.208,'Lorne step '+[i,x,z,d])
  probes++
}
for(let i=-6;i<=3;i++){
  let last
  for(let j=4;j<=95;j++){
    const x=1387.5+(4*i+.1*j)/Math.sqrt(17),z=-423+(.4*j-i)/Math.sqrt(17)
    const h=ground(x,z)
    if(last!=null)close(h,last,.012,[i,j])
    last=h
    probes++
  }
}

console.log({bays,probes,stairs,step:+step.toFixed(4)})
