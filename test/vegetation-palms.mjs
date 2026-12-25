// node test/vegetation-palms.mjs
// Exercise every surveyed group through the same cell boundaries as the
// near renderer. The sparse skyline patch consumes correctedTrees too.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {localGap} from '../src/auckland/vegetation-parking-strips.js'
import {waddonBeds} from '../src/auckland/streetscape-waddon.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {crowns} from '../src/auckland/outlook-canopy.js'
import {seasonalFamily} from '../src/auckland/canopy-calendar.js'
import {islandPalm,islandPalms,raisedPalmReturn,raisedPalms} from '../src/auckland/vegetation-island-palms.js'
import {registeredPalms,palmPeak} from '../src/auckland/vegetation-palms.js'
import {palmSites,superseded} from '../src/auckland/vegetation-palm-survey.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {candidates} from '../src/auckland/vegetation-species.js'

const {world,area}=district(),blocks=new Set(),seen=new Set(),tall=new Set()
const counts=[0,0,0,0]
const cover=(x,z)=>blocks.add(Math.floor(x/60)+','+Math.floor(z/60))
for(const [x,z,h,r,dx,dz,date,source,light] of palmSites){
  assert([x,z,h,r,dx,dz,date,source,light].every(Number.isInteger))
  assert(source>=1&&source<=3&&light>=0&&light<16&&(date===0||date===1))
  assert(h>=100&&h<=300&&r>=115&&r<=510&&Math.hypot(dx,dz)<404)
  counts[source]++
  cover(x*.01,z*.01)
}
for(const [x,z,h] of superseded){
  const t={x:x+.5,z:z+.5,h:h*.2}
  assert(palmPeak(t)&&!palmPeak({...t,h:t.h+.2})&&!palmPeak({...t,x:t.x+.5}))
  cover(t.x,t.z)
}
let planted=0,owned=0,peaks=0
for(const id of blocks){
  const [i,j]=id.split(',').map(Number)
  const x=i*60,z=j*60
  area(x+30,z+30,132)
  const b=new District(world,x,z,60,2,1)
  const local=new Map([...registeredPalms(b,30)].map(t=>[t.key,t]))
  const rendered=[...correctedTrees(b)]
  const parents=new Set([...candidates(b)].filter(t=>t.palmSource).map(t=>t.key))
  assert.deepEqual(parents,new Set(local.keys()),id+' lost a palm in the candidate stage')
  for(const key of local.keys()){
    assert(!seen.has(key),id+' duplicate palm or key')
    seen.add(key)
  }
  for(const t of world.trees(b.cx,b.cz,30))if(palmPeak(t))peaks++
  for(const t of rendered)if(t.palmSource){
    const q=local.get(t.key)
    assert(q,id+' shifted owner')
    const move=Math.hypot(t.x-q.x,t.z-q.z)
    assert(move<=2.841,id+' large placement shift')
    assert(!world.blocked(t.x,t.z,.27),id+' palm inside footprint')
    const road=world.roadAt(t.x,t.z,4,r=>r.k<8&&!(r.flags&6))
    assert(!road||road.d>=road.road.half-.15,id+' palm inside carriageway')
    assert(t.kind===4&&Number.isFinite(t.y)&&Math.hypot(t.dx,t.dz)<=t.h*.0681)
    tall.add(t.form)
    planted++
    if(move<.04)owned++
    for(const other of rendered)if(other!==t&&other.h>t.h*.69)
      assert(Math.hypot(other.x-t.x,other.z-t.z)>1.36,id+' duplicated high crown')
  }
}
assert.equal(seen.size,palmSites.length)
assert.equal(peaks,superseded.length)
assert(counts.slice(1).every(v=>v>20))
assert.deepEqual(tall,new Set(['palm','fan','fanTall']))
assert(planted>.95*palmSites.length&&owned>.61*planted)
console.log(planted,'palms after clearance,',owned,'at source position,',peaks,'former peaks,',blocks.size,'blocks')

// Keep a manually reviewed frond form only on the original source
// measurement. It shares the site's key, height and clearance solver.
let islands=0
const mapped=new Set()
for(const [i,j,height,form,rx,rz] of islandPalms){
  const x=i+.5,z=j+.5
  assert.equal(seasonalFamily(form),0)
  assert.equal(islandPalm({x,z,h:(height+1)*.2}),undefined)
  assert.equal(islandPalm({x,z,h:height*.2,grove:true}),undefined)
  area(x,z,134)
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  const original=[...world.trees(x,z,.3)].find(t=>t.x===x&&t.z===z)
  assert(original&&!mapped.has(original.key),'reviewed crown at '+[x,z])
  mapped.add(original.key)
  assert.equal(islandPalm(original),form)
  const parent=[...candidates(b)].find(t=>t.key===original.key)
  assert.equal(parent.form,form)
  assert.equal(parent.kind,4)
  assert.deepEqual([parent.rx,parent.rz],[rx??original.rx,rz??original.rz])
  const plant=[...correctedTrees(b)].find(t=>t.key===parent.key)
  if(!plant)continue
  assert.equal(plant.h,original.h)
  assert.equal(plant.form,form)
  assert(Math.hypot(plant.x-parent.x,plant.z-parent.z)<2.85)
  assert(Math.hypot(plant.dx,plant.dz)<=plant.h*.0681)

  // The horizon rows quantise positions to centimetre pairs and heights
  // to quarter metres. Verify the original stem and the shifted foot both
  // select a palm with the same frond shape after that compression.
  const tree={
    stem:Float32Array.of(Math.round(plant.x*50)/50,plant.y,
      Math.round(plant.z*50)/50,Math.round(plant.h*4)*.25),
    kind:Uint8Array.of(7,0,Math.round(plant.key*.00421*128/Math.PI)&255,0)
  }
  const mesh=crowns({i:Math.floor(x/1200),j:Math.floor(z/1200),trees:tree})
  assert.equal(mesh.geometry.attributes.survey.getY(0),form==='fan'?16:form==='plume'?18:7)
  mesh.geometry.dispose()
  mesh.material.dispose()
  islands++
}
assert(islands>islandPalms.length*.9)
console.log(islands,'reviewed palm crowns after clearance')

// At planted traffic islands the stem can legitimately fall within
// the old road half-width. Compare both the walk and the skyline
// against the individual measured shafts. No old peak should survive.
const roots=new Map()
function kerbClearance(t,level){
  // Use actual boot and root profiles at each level. A nominal shaft
  // width misses part of the basal swelling on clipped fan palms.
  const [{form,data:m}]=treePacket([t],2)
  const tag=form+level
  if(!roots.has(tag))roots.set(tag,plant(form,level)[0][0].attributes.position)
  const p=roots.get(tag)
  const bed=waddonBeds.find(o=>{
    const a=t.x-o.x,b=t.z-o.z
    return localGap(o,a*o.tx+b*o.tz,b*o.tx-a*o.tz)<0
  })
  assert(bed,'missing bed at '+[t.x,t.z])
  let clearance=Infinity
  for(let i=0;i<p.count;i++){
    const a=p.getX(i),h=p.getY(i),b=p.getZ(i)
    if(h*m[5]>.156||h*m[5]<-.217)continue
    const x=m[12]+m[0]*a+m[4]*h+m[8]*b-bed.x
    const z=m[14]+m[2]*a+m[6]*h+m[10]*b-bed.z
    const gap=localGap(bed,x*bed.tx+z*bed.tz,z*bed.tx-x*bed.tz)
    clearance=Math.min(clearance,-gap-.146)
  }
  assert(Number.isFinite(clearance)&&clearance>.011,'kerb at '+[t.x,t.z,level,clearance])
}
for(const [x,z,h,,,,form,i,j,height] of raisedPalms){
  area(x,z,186)
  if(height){
    const original=[...world.trees(i+.5,j+.5,.21)][0]
    assert(original&&raisedPalmReturn(original),[i,j]+' missing original peak')
    assert(!raisedPalmReturn({...original,h:original.h+.2}))
  }
  for(const level of [0,1,2]){
    const size=level===2?120:60
    const b=new District(world,Math.floor(x/size)*size,Math.floor(z/size)*size,size,level,1)
    const list=Array.from(correctedTrees(b))
    const hits=list.filter(t=>Math.hypot(t.x-x,t.z-z)<.16)
    assert.equal(hits.length,1)
    const t=hits[0]
    assert(!list.some(raisedPalmReturn))
    assert.equal(t.h,h)
    assert.equal(t.form,form)
    kerbClearance(t,level)
    assert(Math.abs(t.y+.055-b.ground(x,z)-.138)<1e-6)
    if(!level){
      const tree={
        stem:Float32Array.of(Math.round(x*50)/50,t.y,Math.round(z*50)/50,Math.round(h*4)*.25),
        kind:Uint8Array.of(7,0,Math.round(t.key*.00421*128/Math.PI)&255,0)
      }
      const mesh=crowns({i:Math.floor(x/1200),j:Math.floor(z/1200),trees:tree})
      assert.equal(mesh.geometry.attributes.survey.getY(0),form==='fan'?16:18)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
}
console.log(raisedPalms.length,'surveyed palms on raised kerbs')
