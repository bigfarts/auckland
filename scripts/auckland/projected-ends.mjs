// Candidates for a garage where the street planner has no drive.
import {readFileSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {frontagePlan,vehicleAccess} from '../../src/auckland/streetscape-access.js'
import {crossingObservation} from '../../src/auckland/streetscape-vehicle-survey.js'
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
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import doors from '../../src/auckland/architecture-yard-doors.js'
import storage from '../../src/auckland/architecture-storage-data.js'
import {garageLinks} from '../../src/auckland/architecture-turnout-data.js'
import {laneLinks} from '../../src/auckland/architecture-lane-aprons.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {bridgeClearances} from '../../src/auckland/archive.js'
import {corners,edges} from '../../src/auckland/roofs.js'
import unserved from '../../src/auckland/architecture-unserved-data.js'
import widths from '../../src/auckland/architecture-width-data.js'
import {dripRecord} from '../../src/auckland/architecture-dripline.js'
import projections from '../../src/auckland/architecture-projected-data.js'

const [root,pages]=process.argv.slice(2)
if(!root)throw Error('Pass the outline audit directory with bad.json and empty.json')
const subset=pages&&new Set(Object.keys(JSON.parse(readFileSync(pages))))
projections.clear()
const omit=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]] of JSON.parse(readFileSync(root+'/'+name+'.json')))omit.add(id)
}
const stats={},count=k=>stats[k]=(stats[k]||0)+1

const {world,get,keys}=district()

// Collect unassigned frontage walls and projected returns. A reserved
// drive or an independent walk registration owns its current layout.
function possible(m,b,rows){
  const {id,r,s,x,z}=m
  if(id<=0||r[6]!==1||r[9]||r[10]?.length||r[11]?.length||
     omit.has(id)||bridgeClearances.has(id)||!dwelling(r)||![1,2].includes(r[7])||
     r[3]<25||r[3]>76||Math.min(m.a-s.x,m.b-s.z,s.x+1200-m.c,s.z+1200-m.d)<53)return
  const reference=entries.has(id)||bays.has(id)
  if(doors.has(id)||storage.has(id)||serviceRole(id)||publicShell(r)||
     garageLinks.has(id)||corrections.has(id)||widths.has(id)||unserved.has(id)||
     registeredFront(r)||hasEntry(m)||measuredSides(m)||appearanceFor(id)||landmark(x,z,id)||
     schoolBuilding(m,world)||sides.has(id)||aprons.has(id)||surveyFacets[id]||nativeRoofs[id]||
     bandSurvey(r)||![0,14,16].includes(world.zone(x,z)))return
  count('domestic')
  const outline=corners(r[1],s),lines=edges(outline)
  if(!reference&&(tierRecord(m,outline)||setbackRecord(m,outline)||dripRecord(m)))return
  const f=frontage(b,m,lines)
  if(!f?.near||!f.door||f.units||f.shutters||f.court||f.slab||f.cottage||f.pavilion||
     f.service||f.gardenFront||f.door.observed||!reference&&(f.garage||f.wing||f.approach))return
  count('plain')
  const main=f.front,faces=[]
  const door=f.door
  if(main.w>=5.68&&main.w<20){
    for(const sign of [-1,1]){
      const available=main.w*.5-sign*door.t-1.21
      if(available>=3.012)faces.push({e:main,index:lines.indexOf(main),sign,d:0,available})
    }
  }
  for(const [index,e] of lines.entries()){
    if(e.w<3.2||e.w>7.89||e.nx*main.nx+e.nz*main.nz<.945||e===main)continue
    const d=(e.cx-main.cx)*e.nx+(e.cz-main.cz)*e.nz
    if(d<.56||d>6.87)continue
    const a=lines[(index+lines.length-1)%lines.length],c=lines[(index+1)%lines.length]
    if(e.nx*a.nz-e.nz*a.nx<.915||e.nz*c.nx-e.nx*c.nz<.915)continue
    if(Math.max(a.w,c.w)<2.71||Math.min(a.w,c.w)<.55)continue
    faces.push({index,e,d,sign:0,available:e.w})
  }
  if(!faces.length)return
  count('wall')
  const q=frontagePlan(b,m)
  if(!q||q.terraces||q.shared||q.unit||q.observed||q.lane)return
  const {drive:p,foot:v,lot,road}=q
  if(road.k<5||road.k>9||road.flags&6||!(road.flags&128)||road.speed>60||!road.name||
     Math.abs(main.nx*q.tx+main.nz*q.tz)>.369||q.depth>25||q.depth-q.rim<3.24)return
  count('named')
  if(!reference&&(p||!v||v.joined||v.lawnStart!=null||v.entranceWalk!=null||v.gateStation!=null||
     v.observed||crossingObservation(q)||footStation(q)!=null||laneLinks(b,m)))return
  const marked=lot?.guide?.apron||lot?.guide?.trace||lot?.guide?.frontHint>>>8
  for(const {index,e,d,sign,available}of faces){
    const {cx,cz,nx,nz,w}=e
    if(Math.abs(nx*q.tx+nz*q.tz)>.272)continue
    const t0=sign*(w*.5-Math.min(available*.5,2.43))
    const ax=cx+nz*t0,az=cz-nx*t0
    const reach=(ax-q.x)*q.nx+(az-q.z)*q.nz
    const cross=(ax-q.x)*q.tx+(az-q.z)*q.tz
    if(reach<5.36||reach>20.3||Math.abs(cross)>14.2||reach-q.rim<1.37)continue
    const dx=nx*q.tx+nz*q.tz
    const t=cross+Math.max(-1.1,Math.min(1.1,dx*reach))
    const u=q.x+t*q.tx-.68*q.nx,h=q.z+t*q.tz-.68*q.nz
    if(!reference){
      if(world.roadAt(ax+nx*3,az+nz*3,5.4,vehicleAccess,true))continue
      if(Math.abs(t-v.t)<1.83||Math.hypot(v.ax-ax,v.az-az)<1.96||
         Math.abs(world.terrain(u,h)-world.terrain(ax,az))>.189*reach)continue
      let blocked=false
      for(let i=0;i<6;i++){
        const s=.11+.145*i
        if(world.blocked(ax+s*(u-ax),az+s*(h-az),.87,n=>n!==m)){blocked=true;break}
      }
      if(blocked)continue
    }
    count(reference?'reference':sign?'wallEnds':'wings')
    const g=reference&&(f.garage||f.wing?.garage)
    rows.push({id,index,wall:lines.indexOf(main),levels:r[7],top:r[4],height:r[3],shape:r[8],period:f.period,
      ring:r[1],project:d,road:road.id,face:[cx-s.x,cz-s.z,nx,nz,w,reach,q.rim],end:[u-s.x,h-s.z],t0,
      sign,available,marked:marked?1:0,reference:g?[g.x-s.x,g.z-s.z,g.w]:reference||undefined})
  }
}
for(const key of keys.sort()){
  if(subset&&!subset.has(key))continue
  if(key==='-7_-7'||!existsSync('Auckland-data/detail/'+key+'.js'))continue
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const b=new District(world,s.x,s.z,1200,0,1),rows=[]
  for(const m of world.houses(s.x+600,s.z+600,600))possible(m,b,rows)
  if(rows.length){
    const text=JSON.stringify([key,rows],(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v)
    process.stdout.write(gzipSync(text+'\n',{level:2}))
  }
  count('pages')
  if(stats.pages%240===0)console.error(stats)
}
console.error(stats)
