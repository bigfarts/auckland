// Export exterior and inner rings exactly as supplied to the walking
// builders, after archive updates, untangling and terrain registration.
// Units in the output are decimetres relative to the 1,200 m sheet.
import {loadingPlan} from '../../src/auckland/architecture-loading-plan.js'
import {isHockeyShed} from '../../src/auckland/architecture-hockey-shed-plan.js'
import {isHockeyCentre} from '../../src/auckland/architecture-hockey-centre-plan.js'
import {isLloyd} from '../../src/auckland/architecture-lloyd-plan.js'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {byron,byronOffice} from '../../src/auckland/architecture-byron-plan.js'
import {unpackSheet} from '../../src/auckland/archive.js'
import {corners} from '../../src/auckland/roofs.js'
import {measuredRow} from '../../src/auckland/architecture-row-pitch.js'
import {pathBounds} from '../../src/auckland/world.js'
import {rowSections} from '../../src/auckland/architecture-row-pitch-data.js'
import {baySurvey} from '../../src/auckland/architecture-bay-roof.js'
import {storagePlan} from '../../src/auckland/coastal-storage-plan.js'
import {boatSurvey} from '../../src/auckland/coastal-boatshed-plan.js'
import {airlink} from '../../src/auckland/architecture-airlink-plan.js'
import {standPlan,standPeak} from '../../src/auckland/architecture-grandstand-plan.js'
import {identitySite} from '../../src/auckland/architecture-identity.js'
import {pavilionSurvey} from '../../src/auckland/architecture-pavilion-plan.js'
import {shopSection} from '../../src/auckland/architecture-shop-sections.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {lowerDeck} from '../../src/auckland/architecture-lower-deck-plan.js'
import {spanSite} from '../../src/auckland/architecture-span-plan.js'
import {bandSite} from '../../src/auckland/architecture-bandstands-plan.js'
import {ridgeSite} from '../../src/auckland/architecture-ridge-plan.js'
import {siloSurvey} from '../../src/auckland/architecture-silo-plan.js'
import {loaderSite} from '../../src/auckland/architecture-loader-plan.js'
import {annexSite} from '../../src/auckland/architecture-annex-plan.js'
import {workshop,workshopHost} from '../../src/auckland/architecture-port-workshop-plan.js'
import {maintenancePlan} from '../../src/auckland/architecture-maintenance-plan.js'
import {cargoOffice} from '../../src/auckland/architecture-port-office-plan.js'
import {straddleStation} from '../../src/auckland/architecture-straddle-plan.js'
import {forkHost} from '../../src/auckland/architecture-forklifts-plan.js'
import {tankSurvey} from '../../src/auckland/architecture-tank-plan.js'
import {landingPlan} from '../../src/auckland/architecture-te-tiki-plan.js'
import {riverheadBlock,riverShade} from '../../src/auckland/architecture-riverhead-plan.js'
import {rewaBlock} from '../../src/auckland/architecture-rewa-plan.js'
import {kawana} from '../../src/auckland/architecture-kawana-plan.js'
import {mill} from '../../src/auckland/architecture-mahunga-mill-plan.js'
import {mahunga} from '../../src/auckland/architecture-mahunga-plan.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'

const source=new URL('../../Auckland-data/',import.meta.url)
function read(layer,sheet){
  const file=new URL(layer+'/'+sheet+'.js',source)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
const counts={pages:0,outlines:0,named:0,planes:0,stepped:0}
for(const file of readdirSync(new URL('sheets/',source)).sort()){
  if(!file.endsWith('.js'))continue
  const key=file.slice(0,-3)
  const s=unpackSheet(read('sheets',key),false,read('roofs',key))
  const ring=path=>path.flatMap(([x,z])=>[Math.round((x-s.x)*10),Math.round((z-s.z)*10)])
  const page=[]
  for(const raw of s.b){
    const r=recoverRoof(raw),id=r[0]
    const path=corners(r[1],s)
    const holes=r[11]?.map(q=>ring(corners(q,s)))
    const bays=baySurvey(s,raw)
    const cover=r[6]===11&&identitySite(raw)
    const stand=r[6]===11&&standPlan(raw,s)
    const cargo=landingPlan(raw)
    const office=key==='1_-7'&&byronOffice(raw)
    const shed=key==='1_-2'&&workshopHost(raw)
    const wall=shed?Math.round(10*workshop.eave)-raw[2]:r[3]
    const peak=shed?Math.round(10*workshop.peak)-raw[2]:office?Math.round(10*byron.peak)-raw[2]:stand?Math.round(10*standPeak(stand)):cargo?Math.round(10*(cargo.h+.069))-raw[2]:r[4]
    const bin=siloSurvey(raw)
    const loader=key==='1_-2'&&(loaderSite.unit(raw)||annexSite.unit(raw))
    const span=spanSite(raw)
    const centre=isHockeyCentre(raw)||isLloyd(raw)
    const stepped=!!(centre||loadingPlan(raw)||key==='2_-2'&&cargoOffice(raw)||span?.courts||span?.garden||span?.village||loader?.open||loader?.through||bin?.mate||bin?.neck||stand||lowerDeck(raw)||cover?.step||bays?.step||bandSurvey(r)||shopSection(raw)||r[10]?.length||tierRecord({r,s},path)||setbackRecord({r,s},path))
    const named=!!(centre||office||landmark(path[0]?.[0],path[0]?.[1],id)||stand&&raw[9])
    const folded=rowSections[key]&&measuredRow({id,r,s,...pathBounds(r[1],.1,s.x,s.z)})
    const link=r[6]===11&&airlink(raw)
    const fitted=isHockeyShed(raw)||cargo||ridgeSite(raw)||bandSite(raw)||span||loader||id===-329287762&&mahunga.unit(raw)||id===4076293&&mill.unit(raw)||
      key==='-12_-10'&&(riverheadBlock(raw)||riverShade(raw))||key==='10_15'&&rewaBlock(raw)||key==='-1_-5'&&kawana.unit(raw)||bin||tankSurvey(raw)||r[12]?.length||bays||folded||pavilionSurvey(raw)?.awning||boatSurvey(raw)||storagePlan(raw)||link&&!link.partial||
      cover?.slope||cover?.vault||id===-1050249811&&maintenancePlan(raw)||id===3920703&&straddleStation(raw)||id===3920707&&forkHost(raw)
    const shape=stepped?2:fitted?1:0
    page.push([id,structureStamp(raw),r[6],r[2],wall,peak,shape,+named,ring(path),holes])
    counts.outlines++
    if(named)counts.named++
    if(shape===1)counts.planes++
    if(stepped)counts.stepped++
  }
  counts.pages++
  process.stdout.write(JSON.stringify([key,page])+'\n')
}
console.error(counts)
