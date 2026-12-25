// Compare the centre and full footprint in a walking block with
// two neighbouring cells whose join passes through the same row.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {nearFixture} from '../src/auckland/vegetation-hedgerows.js'
import {roadsideHedges} from '../src/auckland/vegetation-frontage.js'

// Centre of the measured strip, minimum retained stations, measured top.
const sites=[
  [-99.960,-3859.877,9,2.1],
  [-1221.732,-1357.735,5,2.05],
  [-13888.137,-11744.513,15,1.6],
  [9895.752,3509.733,8,1.6],
  [-4141.489,-124.687,6,2.9],
  [14561.118,24995.205,5,2.05],
  // On these short runs the old setback put the root on the
  // opposite side of the boundary. Guard the signed survey offset.
  [-13678.883,-11831.459,8,2.1,.9],
  [14265.930,13617.864,7,1.85,-.45],
  [3164.748,-5201.060,6,2.1,-.75],
  [16532.237,4781.547,7,2,.45],
  [8178.705,10934.717,6,2.1,.6],
  [14347.017,13386.080,8,2.05,.45]
]
const {world,area}=district()
let count=0
for(const [x,z,minimum,height,axis] of sites){
  area(x,z,150)
  const row=roadsideHedges(world.at(x,z)).find(t=>Math.hypot(x-t.x,z-t.z)<.002)
  assert(row&&Math.abs(row.height-height)<.01,'Survey changed '+x)
  const {tx,tz,depth,shift,length}=row
  let baseline
  for(let level=0;level<3;level++){
    const east=(Math.abs(tx)>Math.abs(tz))!==(axis!==undefined&&level===1)
    const sample=new Map()
    for(const offset of level?[-30,30]:[0]){
      const b=new District(world,x-30+(east?offset:0),z-30+(east?0:offset),60,level,1)
      treesIn(b)
      const site=new PlantingSite(b)
      Array.from(resolvedTrees(site))
      for(const t of b.crowns){
        if(!t.frontage)continue
        const X=t.x+b.ox,Z=t.z+b.oz
        const u=(X-row.x)*tx+(Z-row.z)*tz
        const v=(Z-row.z)*tx-(X-row.x)*tz
        if(Math.abs(u)>length*.5||Math.abs(v)>2.3)continue
        assert.equal(!!t.screenReturn,!!row.laser)
        assert.equal(t.form,row.natural&&depth<1.68?'karamu':row.natural?'griselinia':'hedge')
        assert(Math.abs(t.h-height+(row.clipped?.127:0))<height*(row.natural?.27:.055))
        assert(Math.abs(v-shift)<depth*.5,'Centre outside measured shelf '+x)
        if(axis!==undefined)assert(Math.abs(v-axis)<.001,'Setback across boundary '+x)
        const scale=t.form==='karamu'?.947:1.163
        const margin=row.natural?scale*Math.max(t.rx,t.rz):1.107*Math.hypot(t.rx,t.rz)
        assert(site.clear(X,Z,margin,margin+.07)&&!site.paved(X,Z),'Over an approach '+x)
        assert(site.vacant(X,Z,Math.max(t.rx,t.rz))&&!nearFixture(site,X,Z,margin),'Trunk or post '+x)
        assert(!sample.has(t.key),'Repeated across cells '+x)
        sample.set(t.key,[X,Z,t.h,t.rx,t.rz,t.face??-1])
      }
    }
    assert(sample.size>=minimum,'Truncated row '+x)
    if(!level){count+=sample.size;baseline=sample;continue}
    assert.equal(sample.size,baseline.size,'Changed row at a cell edge '+x)
    for(const [key,p] of sample){
      const q=baseline.get(key)
      assert(q&&p.every((v,i)=>Math.abs(v-q[i])<1e-6),'Shifted a station '+x)
    }
  }
}
console.log('Garden strips',sites.length,'stations',count)
