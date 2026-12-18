// Check the physical faces, both vertical layers and the actual
// motorway transfers, using the same surveys as the renderer.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {spanMeshes} from '../src/auckland/terrain-spans.js'
import {joinedSpans} from '../src/auckland/terrain-span-data.js'
import {spanWays,spanPieces} from '../src/auckland/terrain-span-geometry.js'
import {cornerHeight} from '../src/auckland/terrain-corners.js'
import {bridgeMeshes} from '../src/auckland/bridges.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

const {world,area}=district()
const fw=world.motorways,bridges=world.bridges,ways=spanWays(bridges)
let count=0,metres=0,walked=0,approaches=0,mitres=0,rendered=0,error=0
let shared=0,dividers=0,profileError=0
for(const row of joinedSpans){
  const parts=spanPieces(ways,row)
  assert(parts.length,'Missing paired edges '+row)
  assert(![474239542,66405568].includes(row[0])||row[5]===3,
    'Closed a real aerial opening on Hibiscus Coast Highway or Ormiston Road')
}
for(const group of bridges.owners.values())for(const {a,b,tx,tz,d,route} of group){
  if(!a.scale&&!b.scale)continue
  const half=route.half+(route.k<=9?.25:.04)
  for(const v of [-half,half]){
    const x=b.x-a.x+(b.nx-a.nx)*v,z=b.z-a.z+(b.nz-a.nz)*v
    assert(x*tx+z*tz>0,'Folded mitre on '+route.id+' at '+a.x+','+a.z+' over '+d)
  }
  mitres++
}

for(const pieces of bridges.decks.owners.values()){
  const owner=pieces[0]
  const mid=(owner.p.u+owner.q.u)*.5,side=(owner.p.l+owner.p.r+owner.q.l+owner.q.r)*.25
  const x=mid*owner.tx+side*owner.nx,z=mid*owner.tz+side*owner.nz
  const b=new District(world,60*Math.floor(x/60),60*Math.floor(z/60),60,0,1)
  spanMeshes(b)
  const surface=pieces.some(p=>p.kind>=4)?districtHeights([b]):null
  for(const batch of b.batches.values()){
    assert(batch.p.every(Number.isFinite)&&batch.n.every(Number.isFinite)&&batch.u.every(Number.isFinite))
    assert(batch.p.length===batch.n.length&&batch.p.length*2===batch.u.length*3)
    rendered+=batch.i.length/3
  }
  for(const s of pieces){
    const {p,q,tx,tz,nx,nz}=s
    assert(q.u>p.u&&Math.min(p.w,q.w)>-.00001&&Math.max(p.w,q.w)<9.401)
    count++
    metres+=q.u-p.u
    if(s.kind>=4){
      // Cast against the real surface in the middle of the interval.
      // A path should be continuous, a busway separated by concrete.
      const u=(p.u+q.u)*.5,v=(p.l+p.r+q.l+q.r)*.25
      const x=u*tx+v*nx,z=u*tz+v*nz,y=(p.h+p.y+q.h+q.y)*.25
      const hit=bridges.at(x,z,y-8,y,.01)
      let highest=-Infinity
      surface(x,z,(id,h)=>{highest=Math.max(highest,h)})
      profileError=Math.max(profileError,Math.abs(hit.height+.052-highest))
      if(s.kind===4){
        assert.ok(Math.abs(highest-y)<.056,'Path crossfall '+[s.a.route.id,x,z,highest,y])
        if(s.a.route.id===949121697)assert.ok(Math.abs(p.h-p.y)<.03,'Barrowcliffe footway dip')
        shared+=q.u-p.u
      }else{
        assert.ok(highest>y+.77&&highest<y+1.04,'Missing divider '+[s.a.route.id,x,z,highest,y])
        dividers+=q.u-p.u
      }
    }
    for(const t of [.05,.5,.95])for(const f of [.23,.51,.77]){
      const v=(p.l+p.w*f)*(1-t)+(q.l+q.w*f)*t
      const u=p.u*(1-t)+q.u*t
      const x=u*tx+v*nx,z=u*tz+v*nz
      const h=(p.h*(1-f)+p.y*f)*(1-t)+(q.h*(1-f)+q.y*f)*t
      const hit=bridges.at(x,z,h-7,h,.01)
      assert(hit&&Math.abs(hit.height+.052-h)<1.08,'Lost the upper deck at '+x+','+z)
      const underneath=bridges.at(x,z,h-7,h-7,.01)
      assert(!underneath?.span||underneath.height<h-2,'Captured a walk on the lower road at '+x+','+z)
      const arrival=bridges.at(x,z,h-7,null,.01)
      assert(arrival&&arrival.height>h-2,'Missing crossing on arrival at '+x+','+z)
      walked++
    }
  }
}

const streets={
  8096643:'Newton Road',
  88776951:'Wellesley Street East',
  119880451:'The Strand',
  147615031:'Onewa Road',
  294460034:'The Strand',
  615003938:'Market Road',
  615643586:'Lincoln Road',
  624129115:'Newton Road',
  635037677:'Wellesley Street East',
  668594363:'Te Irirangi Drive',
  788720786:'Newton Road',
  814647873:'Market Road',
  881802680:'Onewa Road',
  1022254848:'Te Irirangi Drive'
}
for(const [id,name] of Object.entries(streets)){
  const r=fw.routes.get(Number(id))
  for(let i=0;i<r.count;i++){
    if(i>(r.deckStart??-1)&&i<(r.deckEnd??r.count))continue
    const p=fw.station(r.first+i)
    for(let j=-10;j<=10;j++){
      const v=j*.1*(j<0?p.right:p.left),x=p.x+v*p.nx,z=p.z+v*p.nz,h=p.y+.052+v*p.bank
      const surface=bridges.at(x,z,h-6,h,.01,{name,id:0})
      assert(surface&&!surface.freeway,name+' is missing its own deck at '+x+','+z)
      if(i===r.deckStart&&r.startAt<r.endAt||i===r.deckEnd&&r.startAt<r.endAt){
        error=Math.max(error,h-surface.height-.052)
      }
      approaches++
    }
  }
}
assert(count>5500&&metres>13000&&mitres>5500&&walked>49000&&rendered>30000)
assert.ok(shared>410&&dividers>628)
assert.ok(profileError<.056,'Walking surface differs from the actual bridge by '+profileError)
assert.ok(!joinedSpans.some(([a,b])=>a===763522261&&b===964808200||a===837306542),
  'Double Northcote infill or an obstructed pontoon at Westhaven')
assert(error<.042,'An elevated transfer is higher than the receiving road')

// The south Newton Road junction has two curved arms over SH16.
// Measure the interior of each sector and walk the entire width of
// the crossing, including the ramps onto both adjoining footpaths.
assert.equal(bridges.decks.corners.length,4)
for(const s of bridges.decks.corners)for(const {p,q,area} of s.faces){
  assert(area>.1,'Folded corner at '+s.route.name)
  const x=(p[0]+q[0]+s.x)/3,z=(p[1]+q[1]+s.z)/3,y=(p[2]+q[2]+s.y)/3
  assert(Math.abs(cornerHeight(s,x,z)-y)<.0001)
  const h=bridges.at(x,z,y-8,y,.01,{id:0,name:s.route.name})
  assert(h&&Math.abs(h.height+.052-y)<.09,'Open corner at '+s.route.name)
}
let crossingStep=0
for(let lane=-4;lane<=4;lane++){
  let y=53.875
  for(let i=0;i<=160;i++){
    const f=lane*.25,t=i*.09
    const x=395.2+.507*t+.862*f,z=652.2+.862*t-.507*f
    const hit=bridges.at(x,z,43,y,.02)
    assert(hit&&hit.height>53.72&&hit.height<54.43,'Missing pedestrian crossing at Newton Road')
    if(i)crossingStep=Math.max(crossingStep,Math.abs(hit.height-y))
    y=hit.height
  }
}
assert(crossingStep<.095,'A step across the pedestrian landing at Newton Road')
area(397,650,130)
const tile=new District(world,360,600,60,0,1)
bridgeMeshes(tile)
const supports=tile.batches.get('plaster').p
let head=-Infinity
for(let i=0;i<supports.length;i+=3){
  if(Math.hypot(supports[i]+tile.ox-394.7,supports[i+2]+tile.oz-648.8)>.33)continue
  head=Math.max(head,supports[i+1])
}
assert(head>53.77&&head<53.92,'Unseated pier or exposed post at Newton Road')

// Sample the upper road and both rails beneath it independently.
// The southbound rail climbs under the skewed western edge: its
// envelope sets the lower limit on the St Marks wearing course.
area(2613,2030,130)
const marks=new District(world,2520,1920,120,0,1)
for(const [x,z,base,deck] of [[2601.53,2034.658,64.251,69.93],[2604.638,2033.395,64.125,69.93]]){
  const hit=bridges.at(x,z,base,deck,.02,{name:'Saint Marks Road',id:0})
  assert(hit&&Math.abs(hit.height-deck)<.11)
  // The upper approach no longer paints asphalt below this deck.
  // Under both tracks the visible ground is the 132 mm verge layer,
  // slightly below the ballast, never covering a sleeper or rail.
  for(const d of [-.534,0,.534]){
    const gap=base-groundAt(marks,x+.94*d,z-.34*d)-.132
    assert(gap>0&&gap<.062,'Lost ballast contact at St Marks '+[x,z,d,gap])
  }
  assert(!bridges.at(x,z,base,base,.02),'Rail level captured by the road overpass')
}
// The asphalt lane coordinates must cover exactly the vertices of the
// driving surface. Verify the structured-clone layout on different road
// widths and both the standard and individually surveyed decks.
let laneVertices=0
for(const [x,z] of [[494,-405],[525,190],[7350,11203],[1113,-6338],[7864,6687],[80,-4930]]){
  area(x,z,180)
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  bridgeMeshes(b)
  const road=b.finish().parts.find(a=>a.id==='bridgeRoad')
  assert(road&&road.lining,'No sealed deck at '+[x,z])
  assert.equal(road.lining.length*3,road.p.length*4)
  assert.equal(road.chain,null)
  assert.equal(road.kerbs,null)
  for(let j=0;j<road.lining.length;j+=4){
    const [offset,width,n,weight]=road.lining.subarray(j,j+4)
    assert(Number.isFinite(offset)&&Math.abs(offset)<n+2)
    assert(width>2.2&&width<5.5&&n>=1&&weight===1)
    laneVertices++
  }
}
assert(laneVertices>50)
console.log({count,laneVertices,metres,mitres,rendered,walked,approaches,error,crossingStep,shared,dividers,profileError})
