// node test/vegetation-summits.mjs [--all | --horizon | i_j ...]
// Check the active trees against the resolver and AKV2 on both sides
// of a rebake. No public assets are written.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {treePage,loadChanges} from '../scripts/auckland/canopy-tables.mjs'
import {amendedCanopy} from '../src/auckland/canopy-changes.js'
import {District} from '../src/auckland/batch.js'
import {forest} from '../src/auckland/outlook-build.js'
import {fittedTree} from '../src/auckland/forest.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {touchesFurniture} from '../src/auckland/vegetation-furniture.js'
import {gardenStems,gardenSummits,absentSummits} from '../src/auckland/vegetation-summits.js'
import {profiles} from '../src/auckland/vegetation-profiles.js'
import table from '../src/auckland/vegetation-summit-data.js'

const args=process.argv.slice(2),all=args.includes('--all'),horizon=args.includes('--horizon')
const seeds=new Set(args.length?args:['-2_0','-2_-1','-1_-1','3_-3','13_3','5_1','-6_6','19_-7','-1_2','6_10','10_13','11_31','-12_-10'])
const {world,area}=district(),changes=loadChanges()
const id=(x,z)=>x+','+z
let blocks=0,crowns=0,sheets=0,close=0,ordinary=0
for(const form of ['plane','lime','broad','verge']){
  const reach=Math.max(...Buffer.from(profiles[form],'base64'))*.259/32
  assert(reach>0&&reach<1.23,'Revalidate foliage envelope for '+form)
}

function regional(i,j,rows,view){
  const count=view.getUint32(8,true)
  const values=forest(i,j,count,view)
  const {stem,spread,kind}=values
  const points=new Map(rows.map(t=>[id(t.x,t.z),t])),seen=new Set()
  for(let k=0;k<stem.length;k+=4){
    const key=id(stem[k],stem[k+2]),t=points.get(key)
    if(!t)continue
    assert(!seen.has(key),'Duplicate horizon stem '+key)
    seen.add(key)
    assert.equal(stem[k+1],t.y,key)
    assert.equal(stem[k+3],t.h,key)
    assert.equal(kind[k],t.kind,key)
    assert.equal(kind[k+1],t.light,key)
    assert.equal(spread[k],Math.round(t.rx*10),key)
    assert.equal(spread[k+1],Math.round(t.rz*10),key)
  }
  assert.equal(seen.size,rows.length)
  const missing=absentSummits(i,j,count,view)
  const page=new DataView(new ArrayBuffer(16+(count+missing.length)*14))
  new Uint8Array(page.buffer).set(new Uint8Array(view.buffer,view.byteOffset,16+count*14))
  for(let n=0;n<missing.length;n++){
    const p=16+(count+n)*14,{x,z}=missing[n]
    page.setUint16(p,(x-i*1200+24)*50,true)
    page.setUint16(p+2,(z-j*1200+24)*50,true)
  }
  assert.equal(absentSummits(i,j,count+missing.length,page).length,0)
}

for(const key of Object.keys(table)){
  if(!all&&!horizon&&!seeds.has(key))continue
  const [i,j]=key.split('_').map(Number)
  const {rows,cells}=gardenSummits(i,j)
  assert.equal(rows.length*7,Buffer.from(table[key],'base64').length,key)
  const original=treePage(key)
  regional(i,j,rows,original)
  if(changes.has(key))regional(i,j,rows,amendedCanopy(original,changes))
  crowns+=rows.length
  sheets++
  if(horizon)continue
  area(i*1200+600,j*1200+600,763)
  let index=0
  for(const group of cells.values()){
    const ox=Math.floor(group[0].x/60)*60,oz=Math.floor(group[0].z/60)*60
    if(!all&&index++%Math.max(1,Math.floor(cells.size/7))&&!(ox===-1440&&oz===960))continue
    blocks++
    const b=new District(world,ox,oz,60,0,1)
    const site=new PlantingSite(b,16)
    const existing=[],found=[]
    for(const t of resolvedTrees(site,16)){
      if(!t.summit)existing.push(t.mast?t:fittedTree(site,t))
      else if(b.covers(t.x,t.z))found.push(t)
    }
    assert.deepEqual([...gardenStems(b,0)],group)
    assert.deepEqual(found,group)
    ordinary+=existing.filter(t=>b.covers(t.x,t.z)&&!t.mast).length
    for(const t of group){
      close++
      const {x,z,h,rx,rz}=t,loc=id(x,z)
      const fit=fittedTree(site,t)
      assert(h>=5&&h<=20.75&&fit.h===h&&fit.x===x&&fit.z===z,loc)
      assert.equal(fit.y,site.elevation(x,z))
      assert(Math.abs(t.y-b.ground(x,z))<=.015626,loc)
      assert(site.clearOfWalls(x,z,.196+1.23*Math.max(rx,rz)),'Wall '+loc)
      assert(site.clearOfPaths(x,z,.87)&&!site.paved(x,z),'Paving '+loc)
      assert(!touchesFurniture(site,x,z,.72),'Fixture '+loc)
      assert(sealDistance(world,x,z,2)>.874,'Road '+loc)
      for(const q of existing){
        const u=x-q.x,v=z-q.z
        assert(Math.hypot(u,v)>=3.5,'Duplicate stem '+loc)
        if(q.mast||q.h<h*.73)continue
        const gap=(Math.hypot((u-q.dx)/q.rx,(v-q.dz)/q.rz)-1)*Math.min(q.rx,q.rz)
        assert(gap>=.834,'Duplicate canopy '+loc)
      }
    }
  }
}
assert(sheets&&crowns&&(horizon||close))
console.log({sheets,crowns,blocks,close,ordinary})
