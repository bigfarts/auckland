// Verify registered spans, the actual worker mesh and its walking surface.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {nearSegment} from '../src/auckland/world.js'
import {clearShutter} from '../scripts/auckland/driveway-shutter.mjs'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {applyGarageRows,garageRow} from '../src/auckland/architecture-garage-rows.js'
import {garageRanges} from '../src/auckland/architecture-garage-row-data.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {openingHeight,corners,edges} from '../src/auckland/roofs.js'
import {outlook} from '../src/auckland/outlook-build.js'
import records from '../scripts/auckland/garage-rows.json' with {type:'json'}

const read=(name,key)=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {world,get,sheet}=district()
let rows=0,shutters=0,surfaces=0,spans=0,controls=0,before=0,after=0
for(const [key,[n,size,...ranges]] of Object.entries(garageRanges)){
  sheet(key)
  const s=get(key)
  const raw=read('sheets',key)
  const old=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  const archive=read('outlook',key)
  const off=16+14*archive.readUInt32LE(8)
  assert.equal(n,archive.readUInt32LE(off))
  assert.equal(size,archive.readUInt32LE(off+4))
  const p=archive.subarray(off+8)
  const lookup=id=>registeredBuildings(s.i,s.j,p,n,size,null)?.find(a=>a.r?.[0]===id)
  const city=outlook(archive).city
  for(const [first,count,,[id]] of ranges){
    const q=records.find(r=>r.key===key&&r.id===id)
    const original=old.find(r=>r[0]===id)
    const m=[...world.houses(s.x+600,s.z+600,865)].find(m=>m.id===id)
    const h=q.crown-q.base
    assert.deepEqual(m.r,[id,original[1],q.base,h,h,q.tone,9,1,0])
    assert.deepEqual(garageRow(m.r),{face:q.face,count:q.bays,way:q.way,body:q.wall,leaf:q.leaf,drive:q.drive})
    rows++
    // Preserve any updated survey and reject a changed or absent road.
    const stale=(r,roads)=>{
      const copy=structuredClone(r)
      applyGarageRows(s.i,s.j,[r],roads)
      assert.deepEqual(r,copy)
      assert(!garageRow(r))
    }
    for(let i=0;i<9;i++){
      const r=structuredClone(original)
      if(i===1)r[i][0]++
      else r[i]++
      stale(r,s.r)
    }
    stale([...original,'change'],s.r)
    stale(original.slice(),[])
    stale(original.slice(),s.r.map(a=>a[0]===q.way?[...a.slice(0,7),[...a[7],0,0]]:a))
    const far=lookup(id)
    assert.equal(far.first,first)
    assert.equal(far.end,first+count)
    assert.deepEqual(far.r.slice(0,5),m.r.slice(0,5))
    assert.deepEqual(far.r.slice(6,9),[9,1,0])
    assert(!city.index.some(v=>v>=first&&v<first+count))
    p[first]^=1
    assert(!lookup(id))
    p[first]^=1
    spans++
    for(const level of [0,1,2]){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
      const f=frontage(b,m)
      const plan=frontagePlan(b,m)
      homes(b)
      const sample=districtHeights([b])
      let top=-Infinity
      sample(m.x,m.z,(_,h)=>top=Math.max(top,h))
      assert(Math.abs(top-.1*q.crown)<.07,[id,level,top])
      if(level===2)continue
      if(level===0){
        // Compare the original model surface (including sloping roof
        // planes) with actual emitted triangles on the five-way holdout.
        const height=openingHeight({...m,r:original},edges(corners(original[1],s)))
        let oldError=0,error=0
        for(const [u,v,y] of q.control){
          const x=u+.5,z=v+.5
          let roof=-Infinity
          sample(x,z,(_,h)=>roof=Math.max(roof,h))
          assert(Math.abs(roof-top)<.01)
          const prev=original[2]*.1+height(x,z)
          oldError+=Math.abs(prev-y)
          error+=Math.abs(roof-y)
          controls++
        }
        assert(error<=oldError+.002,[id,error,oldError])
        before+=oldError
        after+=error
      }
      const packet=b.finish()
      assert.equal(f.shutters.length,q.bays)
      assert.equal(f.near.road.id,q.way)
      assert.equal(f.door,null)
      const road=plan.drive
      assert(road.fullPaving&&!road.joined)
      const steps=new GardenSteps()
      steps.rebuild([packet])
      const slabs=packet.gardenSteps.filter(q=>q.lip)
      assert.equal(slabs.length,1)
      assert(Math.abs(slabs[0].half*2-f.front.w)<.08)
      for(const slab of slabs)assert(slab.lip.every(v=>Math.abs(v)<.15))
      const {points,posts,lines}=survey(b,f.front.w+4)
      const checkApron=(x,z)=>{
        const floor=steps.at(x,z)
        let residual=Infinity
        sample(x,z,(mat,h)=>{
          if(mat==='plaster')residual=Math.min(residual,Math.abs(h-floor))
        })
        assert(residual<.0002,[id,level,x,z,floor,residual])
        surfaces++
      }
      // Probe the centreline of every pier too. Independent apron
      // panels could pass the door checks while leaving gaps between.
      for(let k=1;k<q.bays;k++){
        const {cx,cz,nx,nz}=f.front
        const t=(f.shutters[k-1].t+f.shutters[k].t)*.5
        for(const d of [.1,.49,1]){
          const x=cx+nz*t+nx*d,z=cz-nx*t+nz*d
          checkApron(x,z)
        }
      }
      for(const g of f.shutters){
        assert.equal(g.y,f.garage.y)
        assert(clearShutter(packet,m,g))
        shutters++
        const {x,z,nx,nz}=g
        const dx=x+nx*(plan.depth+.1),dz=z+nz*(plan.depth+.1)
        assert(!trunkInPath(x,z,dx,dz,1.04,world))
        const hit=world.roadAt(dx,dz,2,r=>r.id===q.way)
        assert(hit&&hit.d<=hit.road.half+.62)
        for(const side of [-.94,0,.94]){
          for(let d=.06;d<=plan.depth;d+=.24){
            const a=x+nx*d+nz*side,c=z+nz*d-nx*side
            assert(nearSegment(a,c,road.ax,road.az,road.bx,road.bz)<=road.half**2)
            assert(!world.blocked(a,c,.14,m=>m.id!==q.id))
            assert(![...points,...posts].some(p=>Math.hypot(p.x-a,p.z-c)<.39))
            assert(!lines.some(p=>p.h>.38&&nearSegment(a,c,p.ax,p.az,p.bx,p.bz)<.19**2))
            if(d<=1.05)checkApron(a,c)
          }
        }
      }
    }
  }
}
assert.equal(rows,records.length)
assert.equal(shutters,2*records.reduce((n,q)=>n+q.bays,0))
console.log({rows,shutters,surfaces,spans,controls,oldMAE:before/controls,newMAE:after/controls})
