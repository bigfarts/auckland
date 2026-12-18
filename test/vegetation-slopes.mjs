// node test/vegetation-slopes.mjs
// Exercise the triangulated planting surface, including inferred footways,
// sharp changes of grade and raised planters on sloping forecourts.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {bx,bz,ux,uz,nx,nz} from '../src/auckland/streetscape-albert-levels.js'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {plantContacts} from '../src/auckland/vegetation-contact.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {civicBeds} from '../src/auckland/vegetation-civic.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'

const {world,area}=district()
function lot(x,z){
  area(x,z,247)
  return new District(world,60*Math.floor(x/60),60*Math.floor(z/60),60,0,1)
}

// A steep face of the Albert Street wall has 4.4 m of vertical relief.
// Neither side can be approximated by a ramp across the wall.
{
  const b=lot(bx+ux*47,bz+uz*47),site=new PlantingSite(b)
  for(const offset of [-1.33,-.38,-.16,.16,.38,1.33]){
    const x=bx+ux*47+nx*offset,z=bz+uz*47+nz*offset
    assert.ok(Math.abs(site.elevation(x,z)-groundAt(b,x,z))<.001)
  }
}

const low=new Set(['kiokio','sedge','astelia','creeper','fescue'])
const forms=new Map()
let supports=0,roots=0
for(const [name,cx,cz,radius,expected] of [
  ['Ronaki Road',7345,-606,7,'creeper'],['Third Avenue',-652,1508,6,'fescue'],
  ['Titirangi',-8342,8828,6,'creeper'],['Grey Lynn',-1182,338,22,'fescue'],
  ['Remuera',3475,2658,22,'creeper']
]){
  const b=lot(cx,cz),site=new PlantingSite(b)
  treesIn(b)
  plantContacts(site,b.crowns)
  let planted=0
  for(const t of b.crowns){
    const x=t.x+b.ox,z=t.z+b.oz
    if(!low.has(t.form)||t.deck||Math.hypot(x-cx,z-cz)>radius)continue
    if(t.form===expected)planted++
    const stem=.67*Math.min(t.rx,t.rz)
    assert.ok(site.clearOfWalls(x,z,stem)&&site.clearOfPaths(x,z,stem),name+' '+t.key)
    assert.ok(Math.abs(groundAt(b,x,z)-t.y)<.006,'Root above ground at '+name)
    roots++
    const [{form,data:m}]=treePacket([t],b.quality)
    assert.ok(m.every(Number.isFinite))
    // Reconstruct low vertices at the collar, including the packet's
    // local slope terms. The normal turf surface sits 132 mm above grade.
    let contact=Infinity
    for(const [g] of plant(form,0,forms)){
      const p=g.attributes.position.array
      for(let i=0;i<p.length;i+=3){
        const a=p[i],h=p[i+1],d=p[i+2]
        if(h>.81||a*a+d*d>.85**2)continue
        const u=x+m[0]*a+m[8]*d,v=z+m[2]*a+m[10]*d
        const y=m[13]+m[1]*a+m[5]*h+m[9]*d
        contact=Math.min(contact,y-groundAt(b,u,v)-.132)
      }
    }
    if(Number.isFinite(contact)){
      supports++
      assert.ok(contact<.023,'Unsupported '+form+' at '+name)
    }
  }
  assert.ok(planted>0,name+' lost all '+expected)
}
assert.ok(roots>42&&supports>24)

// The painted front walk reaches further than the OSM path at both
// these houses, even though the garden fence has an opening there.
for(const [x,z] of [[-653.168,1506.596],[-604.953,-1719.556]]){
  const b=lot(x,z)
  assert.equal(new PlantingSite(b).clearOfPaths(x,z,.20),false)
  treesIn(b)
  assert.ok(!b.crowns.some(t=>Math.hypot(b.ox+t.x-x,b.oz+t.z-z)<.138))
}

// A detected trunk inside a former building returns no live stem.
// Keep the legacy raw-data query available for survey work.
{
  const x=-6654.43,z=-9236.05
  area(x,z,245)
  const path=[x-2,z-2,x+2,z+2,.217]
  assert.ok(trunkInPath(...path))
  assert.equal(trunkInPath(...path,world),false)
}

let hedges=0,raised=0
for(const [x,z] of [[4417,2791],[4443,2794],[-1998,-4888]]){
  const b=lot(x,z),site=new PlantingSite(b)
  civicBeds(site)
  assert.ok(b.crowns.length>0)
  for(const t of b.crowns){
    const u=t.x+b.ox,v=t.z+b.oz
    assert.ok(b.covers(u,v))
    if(t.form==='hedge')hedges++
    if(t.deck){
      raised++
      const top=x<0?76.292:u>4430?82.226:82.281
      assert.ok(Math.abs(t.y+.132-top)<.001)
      assert.ok(groundAt(b,u,v)+.132<top)
    }else assert.ok(Math.abs(groundAt(b,u,v)-t.y)<.006)
  }
}
assert.ok(hedges>44&&raised>85)
console.log({roots,supports,hedges,raised})
