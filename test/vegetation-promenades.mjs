// Verify real instancing transforms on the shared streets, where a
// planting pit may be inside a street outline but the walk must stay open.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {plant,gardenForms} from '../src/auckland/vegetation-flora.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {within} from '../src/auckland/world.js'
import {sharedPaving} from '../src/auckland/architecture-public-shared.js'
import {sharedTrees,stormBeds} from '../src/auckland/vegetation-promenades.js'

const {world,area}=district(),forms=new Map(),tiles=new Map(),keys=new Set()
area(1432,-871,530)
function tile(x,z){
  const i=Math.floor(x/60),j=Math.floor(z/60),key=i+','+j
  if(!tiles.has(key)){
    const b=new District(world,i*60,j*60,60,0,1)
    treesIn(b)
    tiles.set(key,b)
  }
  return tiles.get(key)
}

let total=0,palms=0
for(const {x,z,street,pit,key} of sharedTrees){
  assert(!keys.has(key))
  keys.add(key)
  const s=sharedPaving.find(a=>{
    const t=a.tx*(x-a.x)+a.tz*(z-a.z)
    // At Fort the two paving axes meet at a mitre beyond the centreline.
    return a.name===street&&t>=-.34&&t<=a.length+.34
  })
  assert(s,street)
  const offset=s.tz*(x-s.x)-s.tx*(z-s.z)
  assert(Math.abs(offset)-pit*.5>1.5)
  assert(offset+pit*.5<s.left&&offset-pit*.5> -s.right)
  const b=tile(x,z)
  const matches=b.crowns.filter(t=>t.key===key)
  assert.equal(matches.length,1,street+' missing or duplicated '+key)
  const [t]=matches
  assert.equal(t.pit,pit)
  assert(Math.hypot(x-b.ox-t.x,z-b.oz-t.z)<.001)
  assert(Math.abs(groundAt(b,x,z)-t.y)<.006)
  if(t.kind===4)palms++
  const check=[...world.houses(x,z,9,true)].filter(a=>a.r[6]!==11&&a.r[6]!==13)
  const [{form,data:m}]=treePacket([t],1)
  for(const level of [0,1,2]){
    const parts=gardenForms.has(form)?plant(form,level,forms):crown(form,level,forms)
    for(const [mesh,material] of parts){
      // Ignore transparent billboard margins at the outer wall.
      const reach=material.startsWith('treeWood')?1:[.984,.941,.836][level]
      const p=mesh.attributes.position.array
      for(let k=0;k<p.length;k+=3){
        const u=p[k],h=p[k+1],v=p[k+2]
        const dx=m[0]*u+m[4]*h+m[8]*v,dz=m[2]*u+m[6]*h+m[10]*v
        const y=m[13]+m[1]*u+m[5]*h+m[9]*v
        if(y>t.y+.14&&y<t.y+2.51&&Math.abs(offset+dx*s.tz-dz*s.tx)<1.49){
          assert.fail(street+' obstructed at '+[x+dx,z+dz,y])
        }
        const X=x+reach*dx,Z=z+reach*dz
        for(const a of check)if(a.a<X&&a.c>X&&a.b<Z&&a.d>Z&&
          (a.r[2]+a.r[3])*.1>y-.03&&within(a.r[1],X-a.s.x,Z-a.s.z,.1)){
          assert.fail(street+' wall intrusion by '+key+' at '+[X,Z,y])
        }
        total++
      }
    }
  }
}
assert.equal(keys.size,59)
assert.equal(sharedTrees.filter(t=>Math.hypot(t.x-1237,t.z+665)<4.84).length,2,
  'Wellesley corner needs separate trees either side of Elliott Street')
assert.equal(palms,4)
const pots=[
  [1474.488,-1036.629,5.947],[1482.189,-1033.899,6.391],[1489.829,-1031.18,6.83],
  [1549.236,-986.281,12.057],[1560.87,-1039.451,8.755],[1562.806,-1048.68,8.679]
]
for(const [x,z,soil] of pots){
  const b=tile(x,z)
  const t=b.crowns.find(t=>Math.hypot(t.x+b.ox-x,t.z+b.oz-z)<.01)
  assert(t?.deck&&Math.abs(t.y+.055-soil)<.012)
}
let sedges=0
for(let i=17;i<=18;i++)for(let j=-12;j<=-11;j++){
  const b=new District(world,i*60,j*60,60,0,1)
  stormBeds(new PlantingSite(b))
  for(const t of b.crowns){
    const x=t.x+b.ox,z=t.z+b.oz
    // The whole bed belongs to the block containing its centre.
    const match=tile(b.cx,b.cz).crowns.find(c=>c.key===t.key)
    assert(match&&Math.abs(match.y-.014-groundAt(b,x,z))<.005)
    sedges++
  }
}
assert(sedges>30)
console.log(keys.size,'shared street trees,',pots.length,'pots,',sedges,
  'garden plants and',total,'clearance checks across three detail levels')
