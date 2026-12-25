// Small surveyed roofs where an attached low link and photographed wall
// share an outline. Retain the archive wall and verify each original mesh.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {sectionPeak} from '../../src/auckland/architecture-wing-math.js'

const pages={}
for(const q of JSON.parse(readFileSync(process.argv[2]))){
  const {base,levels,roofs,joints,cover,binding,roofTints,brickFlue,screenDeck}=q
  const [x,z]=base,i=Math.floor(x/1200),j=Math.floor(z/1200)
  assert.equal(binding.id,q.id)
  assert.equal(binding.base,Math.round(10*q.datum))
  assert.equal(cover.length,roofs.length)
  assert(cover.every(value=>value==='panTiles'||value==='archIron'))
  const peakHeight=+sectionPeak(roofs).toFixed(3)
  const sections={base,levels,roofs,joints,cover,peakHeight,roofTints,brickFlue,screenDeck}
  for(const k of Object.keys(roofTints??{}))assert(cover[k]&&Number.isInteger(roofTints[k]))
  if(brickFlue){
    const [u,w,d,l,head,cowl]=brickFlue
    assert(roofs.some(([[a,b,c,e]])=>a<u&&b>u&&c<w&&e>w))
    assert(d>0&&l>0&&cowl>head+.11&&cowl<head+.5)
  }
  if(screenDeck){
    const {trace,bays,low,floor,top}=screenDeck
    assert(trace.length===5&&bays.length===4&&bays.every(k=>k>0&&Number.isInteger(k)))
    assert(low<floor&&floor<top&&top-low<2.7)
  }
  const key=i+'_'+j
  const rows=pages[key]??=[]
  assert(!rows.some(v=>v.id===q.id))
  rows.push({...binding,sections})
}
writeFileSync(process.argv[3],
  '// Generated from 2024 Auckland LiDAR. See scripts/auckland/linked-steps.md.\n'+
  'export const linkedSteps='+JSON.stringify(pages)+'\n')
