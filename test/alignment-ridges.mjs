// Compare the generated walking and skyline surfaces to reserved returns.
// node test/alignment-ridges.mjs WORK/checks.json
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {alignmentPage} from '../src/auckland/architecture-infill.js'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {corners,edges,openingHeight,roof,eaveDrop} from '../src/auckland/roofs.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'

const profiles=JSON.parse(readFileSync('scripts/auckland/alignment-ridges.json'))
const returns=process.argv[2]&&JSON.parse(readFileSync(process.argv[2]))

// Intersect a downward ray with all triangles, including seams and fittings.
// Walking meshes use local X,Z, while the remote shell uses world metres.
function hits(parts,points,ox=0,oz=0){
  const top=new Float64Array(points.length).fill(-Infinity)
  for(const {p,i} of parts){
    for(let j=0;j<i.length;j+=3){
      const a=i[j]*3,b=i[j+1]*3,c=i[j+2]*3
      const x=p[a]+ox,z=p[a+2]+oz
      const ux=p[b]-p[a],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vz=p[c+2]-p[a+2]
      const det=ux*vz-uz*vx
      if(Math.abs(det)<1e-8)continue
      for(let k=0;k<points.length;k++){
        const dx=points[k][0]-x,dz=points[k][1]-z
        const u=(dx*vz-dz*vx)/det,v=(dz*ux-dx*uz)/det
        if(u< -1e-6||v< -1e-6||u+v>1.000001)continue
        top[k]=Math.max(top[k],p[a+1]+u*(p[b+1]-p[a+1])+v*(p[c+1]-p[a+1]))
      }
    }
  }
  assert(top.every(Number.isFinite),'Uncovered roof return')
  return top
}

// Check all pitch junctions before rounding to float positions. A
// triangle bridging two wings may have good endpoints but a high centre.
function coverage({r,s},predicted){
  const ring=corners(r[1],s)
  let covered=0
  function triangle(a,b,c){
    const area=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
    assert(area>0)
    covered+=area
    const mid=a.map((x,k)=>(x+b[k]+c[k])/3)
    for(const [x,y,z] of [a,b,c,mid])assert(Math.abs(predicted(x,z)-y)<1e-5)
  }
  const batch={level:3,face(material,colour,a,b,c,d){
    triangle(a,b,c)
    if(d)triangle(a,c,d)
  }}
  const top=roof(batch,ring,[],edges(ring),r[3]*.1,r[4]*.1,r[8],0,false,'roof',r[12],ring,eaveDrop(r))
  const expected=ring.reduce((sum,[x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length]
    return sum+(z-ring[0][1])*(u-ring[0][0])-(x-ring[0][0])*(v-ring[0][1])
  },0)
  console.log('planes',top.planes.length,'area',covered*.5,'expected',expected*.5)
  assert(Math.abs(covered-expected)<1e-4)
}

function surfaces([i,j],record,pts){
  const {area,world}=district()
  const id=record[3][0],[x,z]=pts[0]
  area(x,z,225)
  const m=[...world.houses(x,z,30)].find(q=>q.id===id)
  const lines=edges(corners(m.r[1],m.s))
  const predicted=openingHeight(m,lines)
  if(record[6])coverage(m,predicted)
  const output=[pts.map(([a,b])=>predicted(a,b)+m.r[2]*.1)]
  for(const level of [0,1,2]){
    const batch=new District(world,m.x-.1,m.z-.1,.2,level,1)
    homes(batch)
    const {parts,x,z}=batch.finish()
    output.push(hits(parts,pts,x,z))
  }
  const outline=surveyBuildings(i,j,[structuredClone(record[3])])
  assert.deepEqual(outline[0][12],m.r[12])
  const remote=blocks([[i,j,outline]])
  output.push(hits([{p:remote.position,i:remote.index}],pts))
  return output
}

function scores(values,pts){
  const sorted=Array.from(values,(y,k)=>Math.abs(pts[k][2]-y)).sort((a,b)=>a-b)
  const q=f=>sorted[Math.floor((sorted.length-1)*f)]
  return [sorted.reduce((a,b)=>a+b)/sorted.length,q(.5),q(.8),q(.95),
    sorted.filter(a=>a<=.15).length/sorted.length].map(a=>+a.toFixed(4))
}

for(const {sheet,id,stamp,prior,ridges} of profiles){
  const record=alignmentPage(...sheet).byId.get(id),pts=returns?.[id]
  assert.equal(stamp,structureStamp([id,record[4],record[3][2]]))
  assert.deepEqual(record[3][12],prior)
  assert.deepEqual(record[6],ridges)
  if(!returns){
    const {get}=district()
    const s=get(sheet.join('_')),r=s.b.find(row=>row[0]===id)
    assert.deepEqual(r[12],ridges)
    coverage({r,s},openingHeight({r,s},edges(corners(r[1],s))))
    continue
  }
  assert(pts.length>=140)
  // Restore the old pitches in this test process. Both batches use the
  // same shifted outline, roof colour and eave drop.
  const fit=record.pop()
  let before
  try{before=surfaces(sheet,record,pts)}
  finally{record.push(fit)}
  const after=surfaces(sheet,record,pts)
  console.log(id,pts.length,'points, mean / median / P80 / P95 m and fraction within 15 cm')
  for(const [k,name] of ['height','near','middle','outer','skyline'].entries()){
    const old=scores(before[k],pts),next=scores(after[k],pts)
    console.log(name,old,next)
    assert(next[0]<old[0]*.4&&next[1]<.07&&next[2]<.12&&next[3]<.2&&next[4]>.9)
  }
}
