import {sentinel} from '../../src/auckland/architecture-takapuna-plan.js'
// Explain absences in the same archived data used for outline-rows.mjs.
// A table hit alone does not prove a removal. Check pre- and post-state
// for each candidate. Leave unrelated or unrecorded IDs unexplained.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../../src/auckland/archive.js'
import {drurySite} from '../../src/auckland/station-drury-site.js'
import {reviewed} from '../../src/auckland/architecture-clearance-data.js'
import {retiredPlans} from '../../src/auckland/architecture-overlap-data.js'
import {lanePlans} from '../../src/auckland/architecture-lane-data.js'
import {pavingPlans} from '../../src/auckland/architecture-paving-data.js'
import {bandPages} from '../../src/auckland/architecture-band-index.js'
import {groundPlans} from '../../src/auckland/architecture-ground-data.js'
import {plazaPlans} from '../../src/auckland/architecture-plaza-data.js'
import {estatePlans} from '../../src/auckland/architecture-estate-data.js'
import {infieldPlans} from '../../src/auckland/architecture-infield-data.js'
import {victoriaPlans} from '../../src/auckland/architecture-victoria.js'
import {pitchPlans} from '../../src/auckland/architecture-pitch-data.js'
import {venuePlans} from '../../src/auckland/architecture-venue-data.js'
import {pathCrownPlans} from '../../src/auckland/architecture-path-crown-data.js'
import {commonsPlans} from '../../src/auckland/architecture-commons-data.js'
import {fieldPlans} from '../../src/auckland/architecture-field-data.js'
import {streetPlans} from '../../src/auckland/architecture-street-openings.js'
import {outlinePages} from '../../src/auckland/architecture-reconcile-data.js'
import {accessPlans} from '../../src/auckland/architecture-access-data.js'
import {formerSites} from '../../src/auckland/architecture-renewed.js'
import {daldyID,daldyFormer,daldyLinks} from '../../src/auckland/architecture-daldy-plan.js'
import {nathanID,formerNathan} from '../../src/auckland/architecture-nathan-plan.js'
import {domusID,domusFormer} from '../../src/auckland/architecture-domus-plan.js'
import {loxley} from '../../src/auckland/architecture-loxley-plan.js'
import {northbridge} from '../../src/auckland/architecture-northbridge-plan.js'
import {gardens} from '../../src/auckland/architecture-kowhai-plan.js'
import {formerPakuranga,activePakuranga} from '../../src/auckland/terrain-pakuranga-survey.js'
import structures from '../../src/auckland/structures.json' with {type:'json'}

function bytes(layer,key){
  const file=new URL('../../Auckland-data/'+layer+'/'+key+'.js',import.meta.url)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}

const causes={overlap:retiredPlans,lane:lanePlans,paved:pavingPlans,ground:groundPlans,plaza:plazaPlans,
  estate:estatePlans,street:streetPlans,station:victoriaPlans,field:fieldPlans,infield:infieldPlans,commons:commonsPlans,venue:venuePlans,pitch:pitchPlans,
  canopy:pathCrownPlans,plan:outlinePages,access:accessPlans}
const result={}
for(const [key,ids] of Object.entries(JSON.parse(readFileSync(0,'utf8')))){
  const data=bytes('sheets',key)
  if(!data)continue
  const {b}=JSON.parse(data.subarray(-data.readUInt32LE(16)))
  const existing=new Map(b.map(r=>[r[0],r]))
  const s=unpackSheet(data,false,bytes('roofs',key))
  const active=new Set(s.b.map(r=>r[0]))
  const renewed=formerSites(s.i,s.j)
  for(const id of ids){
    const original=existing.get(id)
    if(!original)continue
    if(active.has(id))throw Error('Input plans out of date or duplicate ID '+id)
    const why=result[id]=[]
    if(bandPages[key]?.drop.some(q=>q[0]===id))why.push('terrace')
    if(reviewed[key]?.includes(id))why.push('clearance')
    if(structures.omit.includes(id))why.push('omitted')
    if(formerPakuranga(id)&&activePakuranga(s.i,s.j,s.r))why.push('motorway')
    if(renewed.some(r=>r[0]===id)||active.has(daldyID)&&daldyFormer(id))why.push('redevelopment')
    if(active.has(daldyID)&&daldyLinks.some(r=>r[0]===id))why.push('lane')
    if(active.has(nathanID)&&formerNathan.some(r=>r[0]===id))why.push('redevelopment')
    if(active.has(domusID)&&domusFormer.some(r=>r[0]===id))why.push('redevelopment')
    if(loxley.units.every(u=>active.has(u.id))&&loxley.former.some(r=>r[0]===id))why.push('redevelopment')
    for(const site of [northbridge,gardens,sentinel])if(site.units.every(u=>active.has(u.id))&&site.former.some(r=>r[0]===id))why.push('redevelopment')
    for(const [name,table] of Object.entries(causes)){
      if(table[key]?.some(r=>r[0]===id))why.push(name)
    }
    const probe={b:[original],l:[]}
    drurySite(probe)
    if(!probe.b.length)why.push('Drury')
  }
}
process.stdout.write(JSON.stringify(result))
