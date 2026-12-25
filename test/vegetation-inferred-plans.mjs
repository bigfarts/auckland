// node test/vegetation-inferred-plans.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {forest} from '../src/auckland/outlook-build.js'
import {pathBounds,within,nearSegment} from '../src/auckland/world.js'
import {treeAxes} from '../src/auckland/vegetation-packet.js'
import {PlantingSite,correctedTrees} from '../src/auckland/vegetation-sites.js'
import {treesIn} from '../src/auckland/forest.js'
import {tallTreeHeight} from '../src/auckland/vegetation-habits.js'
import {retireInference} from '../src/auckland/architecture-inferred-review.js'
import {inferenceRanges,retiredInferences} from '../src/auckland/architecture-inferred-data.js'
import {missingCanopies,recoverStems} from '../src/auckland/vegetation-recovery.js'
import {returnedRows,returnedSpan} from '../src/auckland/vegetation-inferred-plans.js'
import {amendedCanopy} from '../src/auckland/canopy-changes.js'
import {loadChanges} from '../scripts/auckland/canopy-tables.mjs'

const {world,get,area}=district()
const edits=loadChanges(process.env.CANOPY_DIR)
const read=(name,key)=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const data=b=>new DataView(b.buffer,b.byteOffset,b.byteLength)
const controls={'0_-14':9,'0_-48':6,'14_25':13,'21_-6':1,'2_30':13}
// Strict interior of each self-touching ring in the original 1 m grid.
function covered(sheet,p,b){
  const {a,b:top,c,d}=pathBounds(p,.1)
  const trees=[...correctedTrees(b)].filter(t=>!t.inferredPlan)
  // Local clearance pulls the leaning tips back from the Sharon footway.
  for(const t of b.crowns)if(t.inferredPlan)trees.push({...t,x:b.ox+t.x,z:b.oz+t.z})
  let cells=0,previous=0,current=0
  for(let x=Math.floor(a)+.5;x<c;x++)for(let z=Math.floor(top)+.5;z<d;z++){
    const u=x*10,v=z*10
    if(!within(p,u,v))continue
    let edge=false
    for(let k=0,t=p.length-2;k<p.length;t=k,k+=2)
      if(nearSegment(u,v,p[k],p[k+1],p[t],p[t+1])<1e-8)edge=true
    if(edge)continue
    const contains=t=>{
      const dx=x+sheet.x-t.x-t.dx,dz=z+sheet.z-t.z-t.dz
      const c=Math.cos(t.yaw??0),s=Math.sin(t.yaw??0)
      return ((dx*c-dz*s)/t.rx)**2+((dx*s+dz*c)/t.rz)**2<=1
    }
    cells++
    if(trees.some(t=>!t.inferredPlan&&contains(t)))previous++
    if(trees.some(contains))current++
  }
  return [cells,previous,current]
}
let checked=0,cells=0,previous=0,current=0
for(const [id,yaw,rows] of returnedRows){
  const [cx,cz]=rows[Math.floor(rows.length/2)]
  const i=Math.floor(cx/1200),j=Math.floor(cz/1200),key=i+'_'+j
  assert.equal(rows.length,controls[key])
  delete controls[key]
  assert.equal(retiredInferences[key][0],id)
  area(cx,cz,185)
  const sheet=get(key)
  const source=read('sheets',key)
  const bare=unpackSheet(source,false,null)
  assert.equal(sheet.retiredInference,id)
  assert.equal(bare.retiredInference,id)

  // A new building record cannot release a historic planting position.
  const probe=JSON.parse(source.subarray(-source.readUInt32LE(16)))
  const original=probe.b.find(r=>r[0]===id)
  original[9]='Later building'
  retireInference(i,j,probe,false)
  const stems=tile=>{
    const b={cx,cz,size:80,region:{near:()=>[tile]}},trees=[]
    recoverStems(b,0,trees)
    return trees.filter(t=>t.inferredPlan===id)
  }
  assert.equal(stems({...probe,x:sheet.x,z:sheet.z}).length,0)
  const plants=stems(sheet)
  assert.equal(plants.length,rows.length)
  // Change scaffold orientation without tilting the measured oval.
  for(const t of plants){
    const axes=angle=>{
      const data=new Float32Array(12)
      treeAxes(data,0,{...t,branchAngle:angle},t.form)
      return data
    }
    const a=axes(t.branchAngle),b=axes(0)
    assert.notEqual(a[0],b[0])
    for(const k of [0,2])assert(Math.abs(Math.hypot(a[k],a[k+8])-Math.hypot(b[k],b[k+8]))<1e-6)
  }

  // Do not apply the fallback to a different roof mesh or a trees-only page.
  const archive=read('outlook',key),view=data(archive)
  const count=view.getUint32(8,true),offset=16+14*count
  const missing=(source,original)=>missingCanopies(i,j,source.getUint32(8,true),source,original)
    .filter(t=>t.inferredPlan===id).length
  assert.equal(missing(view,view),rows.length)
  assert(!returnedSpan(i,j,id,data(archive.subarray(0,offset))))
  assert(!returnedSpan(i,j,id+1,view))
  const first=offset+8+inferenceRanges[key][2][0]
  archive[first]^=1
  assert.equal(missing(view,view),0)
  archive[first]^=1
  const page=amendedCanopy(view,edits)
  assert.equal(missing(page,view),0,'Refresh canopy for '+key)
  const fallback=forest(i,j,count,view)
  const baked=forest(i,j,page.getUint32(8,true),page,view)
  const blocks=[0,1,2].map(level=>{
    const b=new District(world,cx-40,cz-40,80,level,1)
    treesIn(b,false)
    return b
  })
  const [n,old,restored]=covered(sheet,original[1],blocks[0])
  assert(restored>old&&restored>=n*.6)
  cells+=n
  previous+=old
  current+=restored
  const site=new PlantingSite(blocks[0])
  for(const [x,z,y,h,rx,rz,light,dx=0,dz=0] of rows){
    assert(!site.paved(x,z)&&site.clear(x,z,1.9,4.8),'Crowded root '+[x,z])
    for(const b of blocks){
      const here=b.crowns.filter(t=>Math.hypot(t.x+b.ox-x,t.z+b.oz-z)<.04)
      if(b.level===2&&h<tallTreeHeight){assert.equal(here.length,0);continue}
      assert.equal(here.length,1)
      const [t]=here
      assert.equal(t.inferredPlan,id)
      assert.equal(t.h,h)
      assert.equal(t.yaw,yaw)
      assert(t.form==='bush'||t.form==='thicket')
    }
    for(const {stem,spread,kind} of [fallback,baked]){
      let n=0
      for(let k=0;k<stem.length;k+=4){
        if(Math.hypot(stem[k]-x,stem[k+2]-z)>.015)continue
        n++
        assert.equal(stem[k+1],y)
        assert.equal(stem[k+3],Math.round(h*4)*.25)
        assert.deepEqual([...spread.subarray(k,k+4)],
          [Math.round(rx*10),Math.round(rz*10),128+Math.round(dx*12),128+Math.round(dz*12)])
        assert.deepEqual([...kind.subarray(k,k+3)],[2,light|16,Math.round(yaw*128/Math.PI)&255])
      }
      assert.equal(n,1,'Missing or duplicate canopy '+[x,z])
    }
    checked++
  }
}
assert.deepEqual(controls,{})
assert.deepEqual([cells,previous,current],[420,71,391])
console.log({checked,cells,previous,current})
