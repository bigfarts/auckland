// node test/vegetation-berm.mjs [--all]
// Compare the same surveyed roots during normal block streaming and
// when a second requester asks for an apron (contact, light, horizon).
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {PlantingSite,correctedTrees} from '../src/auckland/vegetation-sites.js'
import {pulseCrowns} from '../src/auckland/vegetation-verge-pulses.js'
import {pulseCandidate} from '../src/auckland/vegetation-berm.js'
import {smallCrowns} from '../src/auckland/vegetation-berm-data.js'
import {treeForm} from '../src/auckland/vegetation-packet.js'
import {fittedTree} from '../src/auckland/forest.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {touchesFurniture} from '../src/auckland/vegetation-furniture.js'
import {hash} from '../src/auckland/world.js'

const {world,sheet}=district()
const all=process.argv.includes('--all')
const sample=new Set(['-4_-1','-4_0','6_2','12_11','10_17','14_10'])
let sheets=0,points=0,accepted=0,avenue=0
const types=new Set()

for(const id of new Set([...Object.keys(smallCrowns),...Object.keys(pulseCrowns)])){
  const data=Buffer.from(smallCrowns[id]??'','base64')
  assert.equal(data.length%6,0)
  points+=data.length/6+(pulseCrowns[id]?.length??0)
  if(!all&&!sample.has(id))continue
  const s=sheet(id)
  const cells=new Map()
  sheets++
  function record(x,z,h){
    assert(x>=s.ox&&x<s.ox+1200&&z>=s.oz&&z<s.oz+1200)
    const u=Math.floor(x/60),v=Math.floor(z/60),key=u*8192+v
    if(!cells.has(key))cells.set(key,{x:60*u,z:60*v,records:new Map()})
    cells.get(key).records.set(hash(x,z,73671),[x,z,h])
  }
  for(let i=0;i<data.length;i+=6){
    record(s.ox+data.readUInt16LE(i)*.1,s.oz+data.readUInt16LE(i+2)*.1,data[i+4]*.05)
  }
  for(const row of pulseCrowns[id]??[]){
    const {x,z,h}=pulseCandidate({x:s.ox,z:s.oz},row)
    record(x,z,h)
  }
  const used=new Set()
  for(const {x,z,records} of cells.values()){
    const b=new District(world,x,z,60,0,1)
    const site=new PlantingSite(b)
    const rows=Array.from(correctedTrees(b)).filter(t=>t.berm)
    const adjacent=new District(world,x,z,60,2,1)
    const pad=new Map()
    for(const t of correctedTrees(adjacent,7))if(t.berm&&records.has(t.key))pad.set(t.key,t)
    assert.equal(pad.size,rows.length,'changing coverage at '+id+' '+x+','+z)
    for(const t of rows){
      const label=id+' '+t.x+','+t.z
      assert(!used.has(t.key),label)
      used.add(t.key)
      assert(pad.has(t.key),label)
      const q=pad.get(t.key),[u,v,h]=records.get(t.key)
      assert(t.x===q.x&&t.z===q.z&&t.h===h&&t.form===q.form,label)
      assert(Math.hypot(t.x-u,t.z-v)<1.411,label)
      assert(h>=2.09&&h<=5.11,label)
      assert(sealDistance(world,t.x,t.z,1)>.521,label)
      assert(!touchesFurniture(site,t.x,t.z,.68),label)
      assert(site.clear(t.x,t.z,.46,.837)&&!site.paved(t.x,t.z),label)
      const tree=fittedTree(site,t)
      assert(tree.rx>0&&tree.rz>0&&Number.isFinite(tree.y),label)
      if(tree.fittedAxes)assert(tree.fittedAxes.every(Number.isFinite),label)
      types.add(treeForm(tree))
      const near=world.roadAt(t.x,t.z,3.52,a=>a.k>=4&&a.k<=8&&!(a.flags&6))
      if(near?.road.id===7638460)avenue++
      accepted++
    }
  }
}
// Bungalow Avenue. 2024 returns distinguish 19 crowns of at least
// 2 m in the berms. One was present before this low-crown pass.
// Keep room for stricter clearance around future sidewalk surveys.
assert(avenue>=15&&avenue<=20)
assert(types.has('road-broad')&&types.has('road-verge'))
console.log({points,sheets,accepted,avenue})
