// Validate every parcel reference, then fit the geometry through the same
// gate, driveway, foliage and walking passes as the browser worker.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {stride,treePacket} from '../src/auckland/vegetation-packet.js'
import {treesIn} from '../src/auckland/forest.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {boundaries,boundaryRuns,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {gardenEdges} from '../src/auckland/streetscape-edges.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {nearSegment} from '../src/auckland/world.js'
import pages from '../src/auckland/streetscape-edge-data.js'

let guides=0,open=0,panels=0,hedges=0
for(const key of Object.keys(pages)){
  const [i,j]=key.split('_').map(Number)
  const src=readFileSync('Auckland-data/parcels/'+key+'.js','utf8')
  const parcels=gunzipSync(Buffer.from(src.split('"')[3],'base64'))
  const tile={i,j,x:i*1200,z:j*1200,parcels}
  const data=gardenEdges(tile)
  assert(data?.guides.size,key)
  assert.equal(gardenEdges(tile),data)
  for(const [k,p] of data.guides){
    assert.equal(parcels[k+8],1)
    assert.equal(parcels[k+9],0)
    if(p.hint)panels+=p.runs.length
    if(p.open)open++
  }
  if(guides%5===0){
    const [k]=data.guides.keys(),changed=Buffer.from(parcels)
    changed[k]^=1
    assert.equal(gardenEdges({...tile,parcels:changed}),undefined,'stale page '+key)
  }
  guides+=data.guides.size
  hedges+=data.hedges.length
}
assert.deepEqual({guides,open,panels,hedges},{guides:57510,open:2412,panels:4002,hedges:8142})

// The fourth column distinguishes a panel height, open ground, partial
// openings and planted strips. Exercise the two parcel directions.
const sites=[
  [3802133,4724.67,-3159.37,1.68],
  [3802092,4590.07,-2820.96,'plants',2.51],
  [3802076,4592.54,-2785.75,0],
  [3977543,-277.55,402.94,'gap'],
  [3977551,-290.38,385.83,1.2],
  [3962536,-370.67,-1178.33,'plants',2.61],
  [3947593,70.10,3807.09,.96],
  [3947595,52.46,3801.90,'gap'],
  [3690543,-11343.99,3351.12,0],
  [3690236,-11331.43,3366.82,'gap'],
  [4134470,9934.08,11862.37,'plants'],
  [4182124,15096.76,16908.92,'plants'],
  [1193949,12988.2,40162.14,0],
  [4243006,13027.27,39526.26,1.04],
  [3855998,-2807.98,-15099.03,'gap'],
  [4161002,22884.68,4828.82,'plants']
]
const {world,area}=district()
let paths=0,aprons=0,plants=0
for(const [id,x,z,expect,median] of sites){
  area(x,z,350)
  const m=[...world.houses(x,z,70)].find(m=>m.id===id)
  for(const level of [0,1]){
    const b=new District(world,x-30,z-30,60,level,1)
    const q=frontagePlan(b,m),p=q.lot.guide
    const {ax,az,bx,bz,tx,tz,profile}=p
    const on=(x,z)=>nearSegment(x,z,ax,az,bx,bz)<.005**2
    const spans=boundaryRuns(b).filter(f=>on(f.ax,f.az)&&on(f.bx,f.bz))
    const clear=(x,z)=>assert(!spans.some(f=>nearSegment(x,z,f.ax,f.az,f.bx,f.bz)<.25**2),id+' obstructed')
    if(expect===0)assert(profile.open&&!spans.length,id+' open')
    else if(expect==='plants'){
      treesIn(b)
      const row=b.crowns.filter(t=>t.edgeReturn&&nearSegment(t.x+b.ox,t.z+b.oz,ax,az,bx,bz)<2.4)
      assert(row.length>=2,id+' planting')
      // The 7.5 cm photographs on the two audited streets show clipped
      // rows. Keep foliage on each usable side and a freestanding post clear of
      // the walking route, even when there are no fence panels left.
      if(median){
        assert(row.every(t=>t.form==='hedge'&&Math.abs(.995*t.h-.077-median)<.29),id+' hedge height')
        const post=frontageFixtures(b).filter(f=>f.kind==='letterbox'&&nearSegment(f.x,f.z,ax,az,bx,bz)<.01)
        assert.equal(post.length,1,id+' letterbox')
        const u=post[0],foot=q.foot
        const d=Math.sqrt(nearSegment(u.x,u.z,foot.ax,foot.az,foot.bx,foot.bz))
        assert(d>.94&&d<1.68,id+' gate clearance')
        const sides=new Set()
        for(const t of row){
          const X=t.x+b.ox,Z=t.z+b.oz
          assert(Math.hypot(X-u.x,Z-u.z)>1.107*Math.hypot(t.rx,t.rz)+u.r,id+' hedge clearance')
          const [{data:m}]=treePacket([t],1)
          const [{data:control}]=treePacket([{...t,twoTiers:false}],1)
          assert.equal(control.length,stride)
          assert.equal(m.length,2*stride)
          assert(m.every(Number.isFinite))
          // Check the leaf tip, overlap, unchanged root and opposite
          // horizontal axes through the actual packed worker transforms.
          assert(Math.abs(m[stride+13]+10.255*m[stride+5]-control[13]-10.255*control[5])<.001)
          assert(m[13]+9.98*m[5]-m[stride+13]>.22)
          assert.equal(m[13],control[13])
          for(const i of [0,2,8,10]){
            assert.equal(m[i],control[i])
            assert.equal(m[i],-m[stride+i])
          }
          for(const i of [12,14,22,23,24,25])assert.equal(m[i],m[stride+i])
          sides.add(Math.sign((X-u.x)*tx+(Z-u.z)*tz))
        }
        const gate=q.foot.gateStation
        // A surveyed opening can leave just a narrow end by the drive.
        const shortEnd=gate!==undefined&&Math.min(gate,p.length-gate)<1.53
        assert.equal(sides.size,shortEnd?1:2,id+' continuous frontage')
        if(shortEnd)assert(row.length>=4,id+' long side')
      }
      plants+=row.length
    }else if(expect==='gap'){
      for(const [a,c] of profile.runs)for(let t=a+.79;t<c-.79;t+=.18)clear(ax+tx*t,az+tz*t)
    }else{
      assert(spans.length&&spans.every(f=>Math.abs(f.height-expect)<.001),id+' height')
      const at=(x,z)=>(x-ax)*tx+(z-az)*tz
      for(const f of spans)for(const u of [at(f.ax,f.az),at(f.bx,f.bz)]){
        assert(profile.runs.some(([l,r])=>u>=l-.001&&u<=r+.001),id+' overrun')
      }
    }
    for(const p of q.paths){
      paths++
      for(let t=0;t<1;t+=.01)clear(p.ax+t*(p.bx-p.ax),p.az+t*(p.bz-p.az))
    }
    if(p.apron){
      aprons++
      const centre=(p.apron&127)*.25
      for(let t=centre-1;t<centre+1;t+=.1)clear(ax+tx*t,az+tz*t)
    }
    boundaries(b,survey(b,31))
    for(const part of b.finish().parts){
      assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite))
      assert(part.i.every(k=>k<part.p.length/3))
    }
  }
}
assert(paths>=32&&aprons>=4)
console.log({guides,open,panels,hedges,paths,aprons,plants})
