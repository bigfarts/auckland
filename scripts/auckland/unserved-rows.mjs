// Compare unserved synthetic vehicle openings with actual approach surfaces.
import {readFileSync,existsSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {frontagePlan,vehicleAccess} from '../../src/auckland/streetscape-access.js'
import {crossingObservation} from '../../src/auckland/streetscape-vehicle-survey.js'
import {footStation} from '../../src/auckland/streetscape-foot-gates.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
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

import {gardenStamp} from '../../src/auckland/architecture-garden-entry.js'
import {directApron} from '../../src/auckland/architecture-garage-grade.js'
import {laneLinks} from '../../src/auckland/architecture-lane-aprons.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {bridgeClearances} from '../../src/auckland/archive.js'
import {corners} from '../../src/auckland/roofs.js'
import {within} from '../../src/auckland/world.js'
import unserved from '../../src/auckland/architecture-unserved-data.js'

unserved.clear()
const [root,stride]=process.argv.slice(2)
const omit=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]] of JSON.parse(readFileSync(root+'/'+name+'.json')))omit.add(id)
}
const stats={},count=k=>stats[k]=(stats[k]||0)+1

const {world,get,keys}=district()
function neighbours(m,g){
 const {x,z,nx,nz,w}=g
 const list=[]
 for(const h of world.houses(x+2.4*nx,z+2.4*nz,4.5,true)){
   const {id,s,r}=h
   if(id===m.id||id<=0||omit.has(id)||bridgeClearances.has(id)||
     r[6]!==1||!dwelling(r)||r[11]?.length||r[10]?.length||r[3]<25||r[9])continue
   let hit=0
   for(let u=-.5*w;u<=.5*w;u+=.32)for(let d=.68;d<4.85;d+=.4)
     if(within(r[1],x+d*nx+u*nz-s.x,z+d*nz-u*nx-s.z,.1))hit++
   if(hit>=4)list.push([id,structureStamp(r),r[1]])
 }
 return list
}
function possible(m,b){
 const {id,r,s,x,z}=m
 const validation=r[6]===9&&id%3===1
 if(id<=0||r[6]!==1&&!validation||![1,2].includes(r[7])||r[9]||r[3]<25||r[3]>86||r[11]?.length||
   !validation&&!dwelling(r)||omit.has(id)||r[10]?.length||bridgeClearances.has(id)||
   Math.min(m.a-s.x,m.b-s.z,s.x+1200-m.c,s.z+1200-m.d)<54)return
 if(!validation)count('home')
 const f=frontage(b,m)
 if(!f?.garage||!validation&&!f.door||f.units||f.service||f.shutters||f.wing||f.court||f.slab)return
 if(!validation)count('garage')
 const e=f.front,g=f.garage,d=f.door
 const control=bays.has(id)||entries.has(id)||sides.has(id)||aprons.has(id)||measuredSides(m)||
   [1.35,3.41].every(h=>world.roadAt(g.x+g.nx*h,g.z+g.nz*h,.82,
     a=>a.k===21&&Math.abs(a.tx*g.nx+a.tz*g.nz)>.68,true))
 // Independent validation sample from mapped detached bays. These
 // other buildings have no role in the house fit or calibration.
 if(validation&&(!control||g.w<2.44||g.w>4.93))return
 const out={id,base:r[2],wall:r[3],levels:r[7],control:validation?'validation':!!control,ring:r[1],
   shutter:[g.x-s.x,g.z-s.z,g.nx,g.nz,g.w,g.t],door:d&&[d.x-s.x,d.z-s.z,d.t,d.w]}
 if(control){count(validation?'validation':'controls');return {...out,obstacle:neighbours(m,g)}}
 if(hasEntry(m)||registeredFront(r)||surveyFacets[id]||nativeRoofs[id]||corrections.has(id)||
    appearanceFor(id)||landmark(x,z,id)||bandSurvey(r)||![0,14,16].includes(world.zone(x,z)))return
 const outline=corners(r[1],s)
 if(tierRecord(m,outline)||setbackRecord(m,outline))return
 if(f.cottage||f.pavilion||!g.inferred||f.approach||f.gardenFront)return
 count('inferred')
 const q=frontagePlan(b,m)
 if(q&&(q.drive||q.f!==f||q.shared||q.terraces||q.unit||q.observed||q.lane||q.foot?.observed||
   q.lot?.guide?.apron||q.lot?.guide?.trace||crossingObservation(q)||footStation(q)!=null))return
 count('unserved')
 const road=f.near?.road
 if(!road){
   // The nearest through road may be beyond the 52 m frontage search.
   // Limit these cases to closely spaced suburban residences.
   if(world.zone(x,z)!==16||![...world.houses(x,z,23)].some(h=>h.id!==m.id&&
     h.r[6]===1&&dwelling(h.r)&&Math.hypot(h.x-x,h.z-z)<23))return
   count('remote')
 }else if(road.k<4||road.k>9||road.flags&6||road.speed>70||directApron(world,m,g,road))return
 if(laneLinks(b,m))return
 count('noApron')
 if(world.roadAt(e.cx+2.4*e.nx,e.cz+2.4*e.nz,6,a=>a.k===21))return
 if(world.roadAt(g.x+g.nx*2.72,g.z+g.nz*2.72,5.31,a=>vehicleAccess(a)))return
 if(world.roadAt(g.x+g.nx*2.15,g.z+g.nz*2.15,2.37,a=>a.k>=3&&a.k<=9&&!(a.flags&6)))return
 count('independent')
 const obstacle=neighbours(m,g)
 if(q)count('fronted')
 if(obstacle.length)count('obstacle')
 return {...out,obstacle,stamp:gardenStamp(m,f),frontage:!!q,remote:!road}
}
for(const key of keys.sort().filter((k,i)=>!(i%(Number(stride)||1)))){
 if(key==='-7_-7'||!existsSync('Auckland-data/detail/'+key+'.js'))continue
 const s=get(key)
 world.tiles.clear()
 world.tiles.set(key,s)
 const b=new District(world,s.x,s.z,1200,0,1),rows=[]
 for(const m of world.houses(s.x+600,s.z+600,600)){
   const r=possible(m,b)
   if(r)rows.push(r)
 }
 if(rows.length)console.log(JSON.stringify([key,rows],(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v))
 count('pages')
 if(stats.pages%240===0)console.error(stats)
}
console.error(stats)
