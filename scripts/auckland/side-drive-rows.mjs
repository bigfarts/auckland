// Export synthetic parking strips beside ordinary houses. Exclude
// earlier access corrections and nearby detached vehicle approaches.
import {readFileSync,existsSync} from 'node:fs'
import {approachRecords} from '../../src/auckland/streetscape-observations.js'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {frontagePlan,vehicleAccess} from '../../src/auckland/streetscape-access.js'
import {footStation} from '../../src/auckland/streetscape-foot-gates.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {registeredFront} from '../../src/auckland/architecture-survey-plan.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import sides from '../../src/auckland/architecture-garage-data.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import entries from '../../src/auckland/architecture-entry-bays.js'
import aprons from '../../src/auckland/architecture-lane-apron-data.js'
import corrections from '../../src/auckland/architecture-garden-data.js'
import records from '../../src/auckland/streetscape-vehicle-data.js'
import {crossingObservation,crossingStamp} from '../../src/auckland/streetscape-vehicle-survey.js'
import paving from '../../src/auckland/streetscape-side-paving.js'
import gardens from '../../src/auckland/streetscape-side-gardens.js'

gardens.clear()
paving.clear()
const root=process.argv[2]
const omit=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]] of JSON.parse(readFileSync(root+'/'+name+'.json')))omit.add(id)
}
const stats={},count=k=>stats[k]=(stats[k]||0)+1
const {world,get,keys}=district()

function possible(m,b){
 const {id,r,s,x,z}=m
 if(id<=0||r[6]!==1||![1,2].includes(r[7])||r[9]||r[3]<25||r[3]>86||r[11]?.length||
   !dwelling(r)||omit.has(id)||sides.has(id)||bays.has(id)||entries.has(id)||aprons.has(id)||
   corrections.has(id)||hasEntry(m)||Math.min(x-s.x,z-s.z,s.x+1200-x,s.z+1200-z)<54)return
 count('house')
 const f=frontage(b,m)
 if(!f?.door||f.garage||!f.near||f.cottage||f.pavilion||f.units||f.service||f.shutters||f.wing||f.court)return
 if(registeredFront(r)||surveyFacets[id]||nativeRoofs[id]||measuredSides(m)||appearanceFor(id)||landmark(x,z,id))return
 const q=frontagePlan(b,m)
 if(!q?.drive?.side||q.f!==f||q.shared||q.terraces||q.unit||q.observed||q.lane)return
 count('side')
 const {road,drive:p,foot,depth,rim,lot,tx,tz,nx,nz}=q
 if(road.k<5||road.k>9||!(road.flags&128)||road.speed>60||!road.name||depth-rim<2.64||
   p.joined||p.observed||p.pad||p.landing||p.fullPaving||p.driveTone||!foot||foot.joined||foot.observed||
   lot?.guide?.apron||lot?.guide?.trace||lot?.guide?.frontHint>>>8||crossingObservation(q)||
   footStation(q)!=null||Math.abs(p.t-foot.t)<p.half+.86)return
 count('plain')
 const px=q.x+tx*p.t,pz=q.z+tz*p.t
 if(Math.hypot(p.ax-px-nx*(depth+5.23),p.az-pz-nz*(depth+5.23))>.015)return
 // Keep the whole approach when a garage or shed could depend on
 // it, even if the current door model faces a different direction.
 for(const o of world.houses(p.ax,p.az,21)){
   if(o.id===id||o.r[6]!==9)continue
   const u=(o.x-p.ax)*tx+(o.z-p.az)*tz,v=(o.x-p.ax)*nx+(o.z-p.az)*nz
   if(v< -4||v>23||Math.abs(u)>6)continue
   return
 }
 if(world.roadAt(p.ax,p.az,5,vehicleAccess))return
 count('trial')
 return [id,crossingStamp(q),px,pz,nx,nz,p.half,rim,depth+5.23]
}

for(const key of keys.sort()){
 if(key==='-7_-7'||!existsSync('Auckland-data/detail/'+key+'.js'))continue
 const s=get(key)
 world.tiles.clear()
 world.tiles.set(key,s)
 const b=new District(world,s.x,s.z,1200,0,1)
 const surveyed=new Set()
 for(const {id} of approachRecords(records[key]))surveyed.add(id)
 const rows=[]
 for(const m of world.houses(s.x+600,s.z+600,600)){
   if(surveyed.has(m.id))continue
   const q=possible(m,b)
   if(q)rows.push(q)
 }
 if(rows.length)process.stdout.write(JSON.stringify([key,rows],(k,v)=>typeof v==='number'&&
   !Number.isInteger(v)?Math.round(v*10000)/10000:v)+'\n')
 count('sheet')
 if(stats.sheet%100===0)console.error(stats)
}
console.error(stats)
