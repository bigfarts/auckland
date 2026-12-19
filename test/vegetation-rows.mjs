// node test/vegetation-rows.mjs
// Check the real fitted axes, planted terrace pockets and clear routes
// to each measured doorway across mixed residential developments.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {attachedPlan,attachedSides} from '../src/auckland/architecture-attached.js'
import {terracePattern} from '../src/auckland/architecture-terrace-pattern.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {terraceBeds} from '../src/auckland/vegetation-row-gardens.js'
import {treeAxes} from '../src/auckland/vegetation-packet.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {gardenTip} from '../src/auckland/vegetation-shrub.js'

const orientations=new Set()
for(let i=0;i<4;i++){
  const m=new Float32Array(12),yaw=1.176
  const t={key:i,rx:.693,rz:.327,dx:0,dz:0,h:1.74,yaw}
  const c=Math.cos(yaw),s=Math.sin(yaw)
  treeAxes(m,0,t,'hedge')
  assert.ok(m.every(Number.isFinite))
  const width=Math.abs(c*m[0]-s*m[2])+Math.abs(c*m[8]-s*m[10])
  const depth=Math.abs(s*m[0]+c*m[2])+Math.abs(s*m[8]+c*m[10])
  assert.ok(Math.abs(width/.259-t.rx)<1e-6&&Math.abs(depth/.259-t.rz)<1e-6)
  assert.ok(m[0]*m[10]-m[8]*m[2]>0)
  orientations.add(Math.round(100*m[0]))
}
assert.equal(orientations.size,4)

// Reducing the shoot cost outside arm's reach must retain all blades
// and the same terminal positions on each one, including the midrib.
const tips=[gardenTip(false,true),gardenTip(false),gardenTip(true)]
function blades(g){
  const {position:p,normal,uv,color}=g.attributes
  const ends=[],corners=new Set()
  for(let k=0;k<p.count;k++){
    const u=uv.getX(k),v=uv.getY(k)
    if(u<0)continue
    const point=[p.getX(k),p.getY(k),p.getZ(k)]
    if(u===.5&&v===1)ends.push(point)
    corners.add([...point,u,v,normal.getX(k),normal.getY(k),normal.getZ(k),
      color.getX(k),color.getY(k),color.getZ(k)].join(','))
  }
  return {ends,corners}
}
const [close,ordinary,compact]=tips.map(blades)
assert.equal(close.ends.length,32)
assert.deepEqual(ordinary.ends,close.ends)
assert.deepEqual(compact.ends,close.ends)
for(const corner of ordinary.corners)assert(close.corners.has(corner),'garden blade moved during refinement')
const costs=tips.map(g=>g.index.count/3)
assert.ok(costs[1]<=512&&costs[2]<=172)

const {world,area}=district()
const models=new Map()
function reach(form){
  if(models.has(form))return models.get(form)
  let radius=0
  for(let level=0;level<3;level++)for(const [g] of plant(form,level)){
    const a=g.attributes.position.array
    for(let i=0;i<a.length;i+=3)radius=Math.max(radius,.259*Math.hypot(a[i],a[i+2]))
  }
  models.set(form,radius)
  return radius
}
let rows=0,sites=0,pots=0
const roots=new Set()
for(const [cx,cz] of [[2351,-786],[2380,-722],[14322,14736],[-11061,-3419],[-7738,-6727]]){
  area(cx,cz,591)
  const b=new District(world,60*Math.floor(cx/60),60*Math.floor(cz/60),60,0,1)
  const site=new PlantingSite(b)
  treesIn(b)
  const entries=[]
  for(const m of site.houses){
    const front=attachedPlan(world,m)
    if(!front)continue
    rows++
    for(const q of front.concat(attachedSides(world,m))){
      for(const f of terracePattern(m,q).openings){
        if(f.storey||f.kind==='light'&&!f.slide)continue
        entries.push({edge:q.e,lo:f.l,hi:f.r,name:f.kind,house:m.id})
      }
    }
  }
  // Reproduce each candidate and verify the ones actually accepted by
  // the planting pass. The callback never appends plants to the scene.
  terraceBeds(site,(_,form,x,z)=>{
    const t=b.crowns.find(t=>t.form===form&&Math.hypot(t.x+b.ox-x,t.z+b.oz-z)<.001)
    if(!t)return
    const margin=Math.max(reach(form)*t.rx,t.vessel?.r||0)
    assert.ok(!roots.has(t.key),'duplicate root at '+[x,z])
    roots.add(t.key)
    const message=form+' at '+[x,z]
    assert.ok(site.clearOfPaths(x,z,margin),message+' on path')
    assert.ok(site.clearOfWalls(x,z,margin),message+' through wall')
    assert.ok(Math.abs(groundAt(b,x,z)-(t.vessel?.floor??t.y))<.012,message+' ungrounded')
    for(const {edge:e,lo,hi,name,house} of entries){
      const a=x-e.cx,c=z-e.cz
      const u=a*e.nz-c*e.nx,v=a*e.nx+c*e.nz
      if(v<0||v>1.405+margin)continue
      assert.ok(u<lo-margin||u>hi+margin,message+' intrudes on '+name+' of '+house)
    }
    sites++
    if(t.vessel)pots++
  })
}
assert.ok(rows>=4&&sites>=32&&pots>0)
console.log({orientations:orientations.size,costs,rows,sites,pots})
