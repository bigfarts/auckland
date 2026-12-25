// Reconstruct the court and make sure the same clipped corners survive
// street rendering, skyline packing, pavement and first-person collision.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {within} from '../src/auckland/world.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {bayRanges} from '../src/auckland/architecture-bay-data.js'
import {glazedWalk} from '../src/auckland/architecture-glazed-plan.js'
import {measuredRow} from '../src/auckland/architecture-row-pitch.js'
import {insideArcade,retailWalk} from '../src/auckland/architecture-walk.js'
import {forecourts} from '../src/auckland/streetscape-access.js'
import {owner,street,distant} from '../scripts/auckland/roof-halls-mesh.mjs'

const {world,get,area}=district()
const s=get('2_6'),id=3957460,r=s.b.find(q=>q[0]===id)
const m=owner(s,r),roof=measuredRow(m)
area(m.x,m.z,180)
const walk=retailWalk(m,world)
assert(roof&&walk.gallery&&!walk.cover)
assert.equal(walk.lines.length,9)
assert.equal(walk.path.length,18)
for(const [index,value] of [
  [0,id+1],[1,r[1].map((v,i)=>v+Number(i===0))],[2,r[2]+1],[3,r[3]+1],[4,r[4]+1],
  [6,4],[7,2],[8,1],[9,'changed'],[10,[[1]]],[11,[[1]]],[12,[1]],[13,[1]],[14,[1]]
]){
  const revised=r.slice()
  revised[index]=value
  assert.equal(glazedWalk({...m,r:revised}),undefined)
}
assert.equal(glazedWalk({...m,id:id+1}),undefined)
assert.equal(glazedWalk({...m,s:{x:1200,z:7200}}),undefined)

const pads=Array.from(forecourts(world,m.x,m.z,1),q=>q.points?.flat()).filter(Boolean)
const blocked=(x,z)=>world.blocked(x,z,.22,q=>!insideArcade(q,x,z,.22,world))
const rim=edges(walk.rim)
let clear=0,doors=0
for(const [i,e] of walk.lines.entries()){
  const face=walk.gallery.faces[i]
  if(!face)continue
  const j=(i+1)%rim.length,f=rim[i]
  for(let k=0;k<12;k++){
    const t=(k+.5)/12
    const x=e.x+(e.u-e.x)*t,z=e.z+(e.v-e.z)*t
    const u=(x+f.x+(f.u-f.x)*t)*.5,v=(z+f.z+(f.v-f.z)*t)*.5
    const lip=walk.gallery.lip[i]*(1-t)+walk.gallery.lip[j]*t
    assert(lip-.366-world.terrain(u,v)>2.1)
    assert(!blocked(u,v))
    assert(blocked(x-.12*e.nx,z-.12*e.nz))
    assert(pads.some(p=>within(p,u,v)))
    clear++
  }
  let prev=0
  for(const [a,d,n,kind,sill] of face.lights??[]){
    assert(a>prev&&a<d&&d<e.w&&n>0)
    prev=d
    if(kind!=='door'&&kind!=='pair')continue
    const t=(a+d)*.5,x=e.x+e.nz*t,z=e.z-e.nx*t
    assert(!blocked(x+e.nx*.7,z+e.nz*.7)&&blocked(x,z))
    assert(Math.abs(sill-world.terrain(x,z)-.14)<.15)
    doors++
  }
}
assert.equal(clear,84)
assert.equal(doors,5)

const p=corners(r[1],s),b=new District(world,m.x,m.z,2,0,1)
commercial(b,m,p,edges(p),r[2]*.1,null,r[5])
const {parts,solids,labels}=b.finish()
const count=id=>parts.filter(a=>a.id===id).reduce((n,q)=>n+q.p.length/12,0)
assert.equal(count('growPane'),8)
assert.equal(count('urbanGlass'),13)
const film=parts.find(a=>a.id==='housePane')
assert.equal(count('housePane'),29)
for(let k=0;k<film.u.length;k+=8)assert(film.u[k]>=16386)
assert(!solids.length)
const names=new Set(s.n.map(q=>q[2]))
assert(labels.every(q=>names.has(q[0])))
assert.equal(new Set(labels.map(q=>q[0])).size,6)

// BA32_10000_0501. All 18 cells from the earlier roof test inside the
// projected canopy. Because the later trace used this same survey, these
// are regression measurements, not independent evidence of the fit.
const cells=[
  [472.5,234.5,13.594],[477.5,234.5,14.198],[469.5,235.5,13.984],
  [474.5,235.5,14.64],[466.5,241.5,14.837],[466.5,246.5,14.135],
  [465.5,248.5,13.858],[464.5,250.5,15.528],[453.5,252.5,13.082],
  [458.5,252.5,13.353],[440.5,253.5,12.965],[445.5,253.5,13.267],
  [450.5,253.5,13.62],[455.5,253.5,13.998],[460.5,253.5,14.925],
  [442.5,254.5,13.787],[447.5,254.5,14.809],[437.5,254.5,13.421]
]
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
const before=mean(cells.map(([x,z,y])=>Math.abs(roof(s.x+x,s.z+z)-y)))
const row=bayRanges['2_6'].slice(2).find(q=>q[3][0]===id)
const meshes=[...[0,1,2].map(level=>street(world,m,level)),distant(s,row[3])]
const after=meshes.map(mesh=>mean(mesh.error(cells)))
assert(after.every(q=>q<before*.68)&&after[0]<.19)
assert(meshes.every((m,i)=>m.count<[7200,2500,940,360][i]))
console.log({doors,clear,before,after})
