// Dump the actual emitted upper skin, in the sheet's horizontal frame.
// Heights remain absolute NZVD metres. One line per sheet.
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {terracePages} from '../../src/auckland/architecture-attached-data.js'
import {attachedPlan} from '../../src/auckland/architecture-attached.js'
import {attachedRoof} from '../../src/auckland/architecture-attached-roofs.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {corners,edges} from '../../src/auckland/roofs.js'

const current=process.argv.includes('--current')
const {world,sheet}=district()
const unit=x=>Math.round(x*10000)/10000
for(const [key,entries] of Object.entries(terracePages)){
  const d=sheet(key)
  const buildings=new Map([...world.houses(d.cx,d.cz,600)].map(m=>[m.id,m]))
  const page=[]
  for(const item of entries.slice(2)){
    const id=item[3],m=buildings.get(id)
    const {s,r}=m
    const outline=corners(r[1],s),walls=edges(outline)
    const parts=attachedPlan(world,m)
    const b=new District(world,s.x,s.z,1200,0,1)
    // null bypasses the fitted default for an empty archive entry.
    attachedRoof(b,m,outline,walls,parts,item[8],current?undefined:r[12]??null)
    const {p,i}=b.batches.get('archIron')
    const path=outline.flatMap(([x,z])=>[unit(x-s.x),unit(z-s.z)])
    const record=[id,structureStamp(r),r[2],r[3],r[4],r[6],r[7],r[8],r[12]||[],item[1]]
    page.push([record,path,Array.from(p,unit),Array.from(i)])
  }
  console.log(JSON.stringify([key,page]))
}
