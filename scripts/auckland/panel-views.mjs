// Export all nearby footprints, including blockers. A photometric
// sample can be assigned only to an otherwise unregistered elevation.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'
import {frontage,dwelling,housePeriod} from '../../src/auckland/architecture-front.js'
import {finishes} from '../../src/auckland/architecture-residence.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {roofColour} from '../../src/auckland/homes.js'
import {hash,noise} from '../../src/auckland/world.js'
import {withSeed} from '../../src/mesh.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {mappedWall} from '../../src/auckland/architecture-house-wall.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {fittedTints,bandSurvey} from '../../src/auckland/architecture-band-plan.js'

const {world,area}=district()
const homes={},frames={},seen=new Set(fittedTints.map(t=>t[0]))
const poses=JSON.parse(readFileSync(process.argv[2]))
for(const [seq,data] of Object.entries(poses)){
  for(const [frame,[,x,z]] of Object.entries(data)){
    area(x,z,212)
    const ids=[]
    for(const m of world.houses(x,z,97)){
      const {id,r,s}=m
      if(!homes[id]){
        const lines=edges(corners(r[1],s))
        if(!lines.length)continue
        const h=openingHeight(m,lines)
        const eligible=dwelling(r)&&!mappedWall(m)&&
          !seen.has(id)&&!bandSurvey(r)&&appearanceFor(id)?.wall==null
        const existing=measuredSides(m)
        const known={}
        if(existing)for(const [j,e] of lines.entries()){
          const face=existing.find(q=>Math.abs(e.x-q.x)+Math.abs(e.z-q.z)+
            Math.abs(e.u-q.u)+Math.abs(e.v-q.v)<.002)
          if(face)known[j]=face.tone
        }
        const layout=eligible?frontage({region:world},m,lines):null
        const skin=eligible?withSeed(hash(m.x,m.z,id),
          ()=>finishes(m,layout?.period??housePeriod(world,m),roofColour(r[5]))):null
        const sample=skin&&skin.period!=='shed'?[id,structureStamp(r),Math.floor(m.x/60),
          Math.floor(m.z/60),skin.salt%59,r[6],r[3]]:null
        // Reconstruct the prior primary or secondary finish before the
        // directed surface pass. The mesh regression verifies this input.
        const prior=sample&&lines.map(e=>skin.modern&&e!==layout?.front&&e.w>=1.14&&
          noise(e.cx,e.cz,skin.id+403)<.413?skin.accent:skin.body)
        homes[id]={id,known,sample,prior,y:r[2]*.1,wall:r[3]*.1,
          lines:lines.map(e=>[e.x,e.z,e.u,e.v,h(e.cx,e.cz)])}
      }
      ids.push(id)
    }
    frames[seq+':'+frame]=ids
  }
}
writeFileSync(process.argv[3],JSON.stringify({frames,homes}))
