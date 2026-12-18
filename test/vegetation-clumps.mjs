// node test/vegetation-clumps.mjs [--all | i_j ...]
// Exercise the streamed survey, including split runs across tile edges.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {gardenGap} from '../src/auckland/vegetation-shrubs.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {touchesFurniture} from '../src/auckland/vegetation-furniture.js'
import {hash} from '../src/auckland/world.js'
import {plantingClumps} from '../src/auckland/vegetation-clumps.js'
import pages from '../src/auckland/vegetation-clump-data.js'

const args=process.argv.slice(2)
const seeds=new Set(args.length?args:['-2_-1','3_-3','13_3','-6_-9','-1_-4','19_-7',
  '-1_2','7_10','-3_-4','6_10','11_31','12_14','-2_0','-6_4','-12_-9','10_13'])
const byKey=new Map(),cells=new Set()
for(const [key,text] of Object.entries(pages)){
  const [i,j]=key.split('_').map(Number)
  const tile={i,j,x:i*1200,z:j*1200}
  const rows=plantingClumps(tile)
  assert.equal(plantingClumps(tile),rows)
  assert.equal(rows.length*5,atob(text).length)
  for(const g of rows){
    const {x,z,tx,tz,height,width,length}=g
    assert(x>=tile.x&&x<tile.x+1200&&z>=tile.z&&z<tile.z+1200)
    assert(Math.abs(tx*tx+tz*tz-1)<1e-8)
    assert(height>=.78&&height<3.49&&width>=1.4&&width<3.12&&length>=1.73&&length<7.74)
    const id=hash(x,z,773223)
    if(!byKey.has(id))byKey.set(id,[])
    byKey.get(id).push(g)
    if(!args.includes('--all')&&(!seeds.has(key)||!args.length&&id%31!==0))continue
    const r=.5*Math.hypot(length,width)+.2
    for(let a=Math.floor((x-r)/60);a<=Math.floor((x+r)/60);a++)
      for(let b=Math.floor((z-r)/60);b<=Math.floor((z+r)/60);b++)cells.add(a+'_'+b)
  }
}
assert(byKey.size>80000&&Object.keys(pages).length>700)
const models=new Map(),limits=new Map()
function radius(form){
  if(!limits.has(form)){
    let reach=0
    for(let level=0;level<3;level++)for(const [g] of plant(form,level,models)){
      const p=g.attributes.position
      for(let i=0;i<p.count;i++)reach=Math.max(reach,.259*Math.hypot(p.getX(i),p.getZ(i)))
    }
    assert(reach>0&&reach<1.167,form+' exceeds the clearance margin')
    limits.set(form,reach)
  }
  return limits.get(form)
}
const {area,world}=district()
let page,blocks=0,stems=0,groups=new Set(),seen=new Set(),streets=new Set()
for(const key of cells){
  const [x,z]=key.split('_').map(v=>v*60)
  const i=Math.floor(x/1200),j=Math.floor(z/1200)
  if(page!==i+'_'+j){
    area(1200*i+600,1200*j+600,810)
    page=i+'_'+j
  }
  if(!world.at(x+30,z+30))continue
  const b=new District(world,x,z,60,0,1)
  treesIn(b)
  const active=b.crowns.filter(t=>t.clump!==undefined)
  if(!active.length)continue
  const site=new PlantingSite(b)
  const original=new Set(b.crowns.filter(t=>t.clump===undefined).map(t=>t.key))
  for(const t of resolvedTrees(site))if(!t.mast){
    assert(original.has(t.key),'Lost a surveyed tree')
    stems++
  }
  blocks++
  for(const t of active){
    const X=x+t.x,Z=z+t.z,id=[X.toFixed(3),Z.toFixed(3)].join(',')
    assert(b.covers(X,Z)&&!seen.has(id),'Duplicate plant '+id)
    seen.add(id)
    const r=radius(t.form)*Math.max(t.rx,t.rz)
    const row=byKey.get(t.clump).find(g=>{
      const a=X-g.x,c=Z-g.z
      return Math.abs(a*g.tx+c*g.tz)<=g.length*.5&&Math.abs(a*g.tz-c*g.tx)<=g.width*.5
    })
    assert(row,'Outside survey patch '+id)
    groups.add(row)
    streets.add(world.roadAt(X,Z,22,r=>r.k>=3&&r.k<=8)?.road.name)
    assert(t.h<1.069*row.height&&Math.abs(t.y-site.elevation(X,Z))<.001)
    assert(gardenGap(site,X,Z,r),'Drive, stall, fence or stem '+id)
    assert(site.clearOfPaths(X,Z,r+.2),'Insufficient paving clearance '+id)
    assert(!touchesFurniture(site,X,Z,r),'Street fixture '+id)
  }
}
if(!args.length)assert(blocks>35&&seen.size>90&&stems>100)
console.log(byKey.size,'survey IDs,',cells.size,'blocks sampled,',blocks,'active,',
  groups.size,'groups,',seen.size,'plants,',streets.size,'streets,',stems,'stems retained')
