// node test/paired-fans.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {boundaries,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {nearSegment} from '../src/auckland/world.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {treesIn} from '../src/auckland/forest.js'
import {canopyDay,lightDay,seasonalFamily} from '../src/auckland/canopy-calendar.js'
import {canopyCell} from '../src/auckland/canopy-light.js'

const {world,area}=district()
area(15304,13616,247)
const houses=[...world.houses(15304,13616,200)]
const walk=[...world.segments(15289,13697,32)].filter(r=>[1395882274,1395882275,1363518355].includes(r.id))
const angle=13.65*Math.PI/180,s=Math.sin(angle),c=Math.cos(angle)
const at=(u,v)=>[15320.3+c*u-s*v,13599.8+s*u+c*v]
const gap=(x,z,p)=>Math.sqrt(nearSegment(x,z,p.ax,p.az,p.bx,p.bz))
const near=(x,z,p)=>Math.hypot(p.x-x,p.z-z)
const days=['2026-01-15','2026-07-15'].map(date=>lightDay(canopyDay(date)))
assert.deepEqual(days,[46,193])
const paths=[
  [-710209537275,2],
  [-710209554078,3,-20.22,99.31],
  [-710209572082,2,-8.01,99.49],
  [-710209588885,4,14.91,90.72]
]
const forms=[[-16.29,98.49,51.11],[.24,98.56,50.14]]
const models=new Map()
const meshes=[...plant('camellia',0,models,true),...[0,1,2].flatMap(k=>plant('camellia',k,models))]
let verge=Infinity,privateGap=Infinity,vertices=0
function run(level){
  const b=new District(world,15235,13631,99,level,1)
  const site=new PlantingSite(b)
  const drives=[]
  for(const [id,n,u,v] of paths){
    const q=frontagePlan(b,houses.find(h=>h.id===id))
    assert.equal(q.yard.walls.length,n)
    drives.push(...q.paths)
    if(u==null)continue
    const [x,z]=at(u,v)
    assert(gap(x,z,q.foot)<.09,'Gate away from its walk')
    const edges=q.yard.walls.map(w=>gap(x,z,w))
    assert(Math.min(...edges)>.68,'Fence interferes with opening')
    assert.equal(edges.filter(g=>g<.79).length,2,'Gate missing a pier')
  }
  boundaries(b,survey(b,35))
  if(!level){
    const gates=b.decor.filter(p=>p.kind==='gardenGate')
    for(const [,,u,v] of paths.slice(1)){
      const gate=gates.filter(g=>near(...at(u,v),g)<.04)
      assert.equal(gate.length,1)
      assert(Math.abs(gate[0].pin)>.55)
    }
    assert(frontageFixtures(b).some(p=>p.kind==='letterbox'&&near(...at(15.14,91.93),p)<.04))
  }
  treesIn(b)
  return forms.map(([u,v,h])=>{
    const expected=at(u,v)
    const row=b.crowns.filter(t=>t.form==='camellia'&&
      Math.hypot(t.x+b.ox-expected[0],t.z+b.oz-expected[1])<.04)
    assert.equal(row.length,1)
    const t=row[0],x=t.x+b.ox,z=t.z+b.oz
    assert(Math.abs(site.elevation(x,z)-t.y)<.001&&!site.paved(x,z))
    assert(site.clear(x,z,1.11*t.rz,1.11*t.rz+.073))
    // Both seasonal plateaus retain the entire crown. Use its full
    // extent in every mesh, including the dense close-up leaves.
    assert.equal(seasonalFamily(t.form),0)
    const depth=days.map(d=>canopyCell({...t,x,z},d,.5,t.rx*t.rz*t.h))
    assert.equal(depth[0],depth[1])
    const [{form,data:axes}]=treePacket([t],1)
    assert.equal(form,t.form)
    for(const [g] of meshes){
      const p=g.attributes.position
      let top=0
      for(let i=0;i<p.count;i++){
        const a=p.getX(i),y=p.getY(i),d=p.getZ(i)
        const tx=x+axes[0]*a+axes[4]*y+axes[8]*d
        const tz=z+axes[2]*a+axes[6]*y+axes[10]*d
        top=Math.max(top,axes[13]+axes[1]*a+axes[5]*y+axes[9]*d)
        for(const r of walk)verge=Math.min(verge,gap(tx,tz,r)-r.half)
        for(const r of drives){
          let half=r.half
          if(r.kerbRun){
            const dx=r.bx-r.ax,dz=r.bz-r.az
            const w=((tx-r.ax)*dx+(tz-r.az)*dz)/Math.hypot(dx,dz)
            half+=Math.max(0,Math.min(1,w/r.kerbRun))*(r.kerbHalf-half)
          }
          privateGap=Math.min(privateGap,gap(tx,tz,r)-half)
        }
        vertices++
      }
      assert(Math.abs(top-h)<.153,'Top of shrub '+[h,top])
    }
    return t.key
  })
}
assert.deepEqual(run(0),run(1))
assert(Number.isFinite(verge)&&Number.isFinite(privateGap))
assert(verge>.44&&privateGap>.09,'Crown reaches a path')
console.log({vertices,verge,privateGap})
