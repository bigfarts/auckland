// Test the actual transformed stems, branches and fronds in the
// surveyed square. The stairs and hall have different NZVD datums.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {plant,gardenForms} from '../src/auckland/vegetation-flora.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {freyTrees,freyReturn,freyPlanting} from '../src/auckland/vegetation-freyberg.js'
import {freyLocal,freyBeds,freySlab,melvilleVolumes} from '../src/auckland/architecture-public-frey-plan.js'

const {world,area}=district(),forms=new Map(),tiles=new Map()
area(1530,-980,240)
function tile(x,z){
  const i=Math.floor(x/60),j=Math.floor(z/60),key=i+'_'+j
  if(!tiles.has(key)){
    const b=new District(world,i*60,j*60,60,0,1)
    treesIn(b)
    tiles.set(key,b)
  }
  return tiles.get(key)
}

let trees=0,vertices=0,street=0
for(const {x,z,u,v,key,top,soil,bed} of freyTrees){
  const b=tile(x,z)
  const matches=b.crowns.filter(t=>t.key===key)
  assert.equal(matches.length,1,'Missing or doubled stem at '+[u,v])
  const [t]=matches,[{form,data:m}]=treePacket([t],1)
  const site=new PlantingSite(b)
  assert(Math.hypot(t.x+b.ox-x,t.z+b.oz-z)<.005)
  assert(Math.abs(t.y+.132-(soil??(site.elevation(x,z)+.132)))<.012)
  assert(Math.abs(t.h+t.y-top)<.36)
  if(bed){
    assert.equal(freySlab(u,v)?.kind,'bed')
    assert.equal(freyBeds.find(s=>s.name===bed).soil,soil)
  }
  const approach=t.street&&world.roadAt(x,z,4,r=>r.k===8)
  if(t.street){
    assert(approach,'Unregistered palm on O’Connell Street')
    street++
  }
  for(const lod of [0,1,2]){
    const parts=gardenForms.has(form)?plant(form,lod,forms):crown(form,lod,forms)
    for(const [mesh,material] of parts){
      // Disregard the transparent border of the foliage cards.
      const reach=material.startsWith('treeWood')?1:[.97,.94,.84][lod]
      const p=mesh.attributes.position.array
      for(let r=0;r<p.length;r+=3){
        const X=p[r],Y=p[r+1],Z=p[r+2]
        const dx=m[0]*X+m[4]*Y+m[8]*Z,dz=m[2]*X+m[6]*Y+m[10]*Z
        const [a,c]=freyLocal(x+reach*dx,z+reach*dz)
        const y=m[13]+m[1]*X+m[5]*Y+m[9]*Z
        for(const box of melvilleVolumes[0][2])if(a>=box[0]&&a<=box[2]&&c>=box[1]&&c<=box[3]&&y>=box[4]&&y<=box[5])
          assert.fail('Wall intersection at '+[u,v,lod,a,c,y])
        const slab=freySlab(a,c)
        if(slab&&slab.kind!=='bed'&&y<slab.y+1.986&&y>slab.y-.2&&Math.hypot(dx,dz)>.19)
          assert.fail('Low branch over the steps at '+[u,v,lod,a,c,y])
        if(approach&&y<t.y+2.435){
          const offset=approach.d+(approach.road.tz*dx-approach.road.tx*dz)*Math.sign(approach.side)
          assert(offset>=1.51,'Shared street obstructed at '+[u,v,lod,a,c,y])
        }
        vertices++
      }
    }
  }
  trees++
}

const plants=new Set(),counts=new Map()
for(const b of tiles.values()){
  const site=new PlantingSite(b),first=b.crowns.length
  const crowns=new Set(b.crowns.map(t=>t.key))
  for(const t of b.crowns)
    assert(!freyReturn({...t,x:t.x+b.ox,z:t.z+b.oz}),'Unregistered duplicate peak')
  freyPlanting(site)
  for(const t of b.crowns.slice(first)){
    const [u,v]=freyLocal(t.x+b.ox,t.z+b.oz)
    const slab=freySlab(u,v)
    if(!slab)continue // low planting at freestanding trees
    assert.equal(slab.kind,'bed')
    const bed=freyBeds.find(s=>s.ring===slab.ring)
    assert(bed&&Math.abs(t.y+.132-bed.soil)<.001)
    assert(crowns.has(t.key)&&!plants.has(t.key))
    plants.add(t.key)
    counts.set(bed.name,(counts.get(bed.name)||0)+1)
  }
}
assert.equal(counts.size,freyBeds.length)
assert.equal(trees,23)
assert(plants.size>=241&&vertices>650000&&street===7)
// Upper planting stays on the two steep banks either side of the
// staircase. Check the mulch vertices against both terrain grids.
let bankPlants=0,bankVertices=0
for(const level of [0,1]){
  const b=new District(world,1500,-960,60,level,1)
  const site=new PlantingSite(b)
  freyPlanting(site)
  const g=b.batches.get('plantBed')
  for(let k=0;k<g.p.length;k+=3){
    const x=g.p[k]+b.ox,z=g.p[k+2]+b.oz
    const [u,v]=freyLocal(x,z)
    assert(!freySlab(u,v),'Mulch crosses the landing')
    assert(Math.abs(g.p[k+1]-site.elevation(x,z)-.149)<.001)
    assert(g.n[k+1]>.28)
    bankVertices++
  }
  for(const t of b.crowns)if(t.pitch!=null){
    const x=t.x+b.ox,z=t.z+b.oz
    const [u,v]=freyLocal(x,z)
    assert(!freySlab(u,v),'Plant on the stairs')
    assert(Math.abs(site.elevation(x,z)+.017-t.y)<.001)
    if(!level)bankPlants++
  }
}
assert(bankPlants>=195&&bankVertices>1250)
console.log({trees,street,vertices,beds:counts.size,groundCover:plants.size,bankPlants,bankVertices})
