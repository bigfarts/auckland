// Count sizeable raking ends on pitched homes before local cut-outs.
// node test/architecture-gable-scale.mjs --all
import {district} from './district.mjs'
import {hash,pathBounds} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {dwelling,housePeriod} from '../src/auckland/architecture-front.js'
import {facadeModel} from '../src/auckland/architecture-primary.js'
import {previousCentre} from '../src/auckland/architecture-placement.js'
import {finishes,gableFinish} from '../src/auckland/architecture-residence.js'
import {roofColour} from '../src/auckland/homes.js'
import {datedDetails} from '../src/auckland/architecture-history.js'
import {attachedCandidate} from '../src/auckland/architecture-attached.js'
import {measuredRow} from '../src/auckland/architecture-row-pitch.js'
import {measuredSides} from '../src/auckland/architecture-street-cladding.js'
import {recoverRoof} from '../src/auckland/architecture-recovery.js'
import {surveyedEaves} from '../src/auckland/architecture-eaves.js'
import {tierRecord} from '../src/auckland/architecture-tier-plan.js'
import {setbackRecord} from '../src/auckland/architecture-setback-plan.js'
import {bandSurvey} from '../src/auckland/architecture-band-plan.js'
import {corners,edges,houseWall,edgeLevel,openingHeight,pitchStations,ridge,eaveDrop} from '../src/auckland/roofs.js'

const live=district()
const all=process.argv.includes('--all')
const stats={sheets:0,plans:0,brick:0,batten:0,siding:0,continuous:0,ends:0}
for(const key of all?live.keys:['10_15','-8_-1','-4_-10','-11_2','-3_-8']){
  const s=live.get(key)
  let ink=0
  for(const record of s.b){
    if(!dwelling(record)||attachedCandidate(record)||record[10]?.length||record[11]?.length)continue
    const r=surveyedEaves(s,recoverRoof(record))
    if(!r[8]||r[4]-r[3]<3)continue
    const id=r[0],m={s,r:record,id,...pathBounds(record[1],.1,s.x,s.z)}
    const at=previousCentre(m),period=housePeriod(null,m)
    const initial=withSeed(hash(at.x,at.z,id),()=>finishes(m,period,roofColour(record[5])))
    if(!initial.brick||initial.mappedWall||measuredSides(m))continue
    const p=datedDetails(facadeModel(m),initial)
    const mode=gableFinish(p,0).material
    const outline=corners(r[1],s),lines=edges(outline)
    if(bandSurvey(record)||measuredRow(m)||tierRecord(m,outline)||setbackRecord(m,outline))continue
    const h=openingHeight({...m,r},lines)
    h.style=r[8]
    h.wall=houseWall(r,outline,lines)-eaveDrop(r)
    if(!h.bends)h.planes=ridge(outline,lines,r[8]).planes
    let count=0
    for(const e of lines){
      if(e.w<1.4)continue
      const base=edgeLevel(e,h),cuts=pitchStations(e,h)
      const at=t=>Math.max(0,h(e.x+t*(e.u-e.x),e.z+t*(e.v-e.z))-base)
      let previous=at(0),area=0,rise=previous
      for(let j=1;j<cuts.length;j++){
        const y=at(cuts[j])
        area+=.5*(previous+y)*e.w*(cuts[j]-cuts[j-1])
        rise=Math.max(rise,y)
        previous=y
      }
      if(area>=.65&&rise>=.4)count++
    }
    stats.plans++
    if(!count)continue
    stats.ends+=count
    stats.brick++
    if(mode==='archBrick')stats.continuous++
    else if(mode==='siding')stats.siding++
    else if(mode==='batten')stats.batten++
    ink++
  }
  if(ink)stats.sheets++
}
console.log(stats)
