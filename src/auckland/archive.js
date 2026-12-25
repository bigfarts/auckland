import {loadingID,registerLoading} from './architecture-loading-plan.js'
import {openLloydGate} from './architecture-lloyd-gate.js'
import {registerLloyd} from './architecture-lloyd-plan.js'
import {registerHockeyCentre} from './architecture-hockey-centre-plan.js'
import {spencer} from './architecture-spencer-plan.js'
import {sentinel} from './architecture-takapuna-plan.js'
import {gardens} from './architecture-kowhai-plan.js'
import {readLocal} from './local-survey.js'
import {hosted,published} from './published.js'
import {northcoteID} from './monument-sites.js'
import {laneRail} from './terrain-service-ridges.js'
// Local, seekable sheets. A script envelope also works from a double-clicked
// file where fetch() of a sibling binary is ordinarily blocked. All payloads
// are inert compressed data. Only the sheet IDs come from the visitor.
import {fitSurveyLandings} from './vegetation-landings-fit.js'
import {fitMeasuredPaths,fitMeasuredGuide} from './streetscape-measured-paths.js'
import {applyLibrary} from './architecture-albany-plan.js'
import {pergolaApproach} from './architecture-pergola-plan.js'
import {bandstandApproach} from './architecture-bandstands-plan.js'
import {terraceWalks} from './streetscape-terrace-walks.js'
import {fitPointLoop} from './streetscape-point-loop.js'
import {fitReservePaths} from './stokes-levels.js'
import {taggedSides} from './streetscape-tags.js'
import {registerRoadNames,registerGuideNames} from './streetscape-road-register.js'
import {measuredWalks} from './streetscape-measured-walks.js'
import {privateSlips} from './coastal-boatshed-plan.js'
import {medianWalks} from './streetscape-medians.js'
import {parcelSheets} from './streetscape-lot-index.js'
import {addPoles,fitCrossarms} from './streetscape-supply.js'
import distribution from './streetscape-distribution.js'
import {pastureSheets} from './vegetation-maunga-sites.js'
import {ledgeSheets} from './shore-ledge-index.js'
import {decodeLedges} from './shore-ledges.js'
import {reefSheets} from './shore-relation-index.js'
import {footwayGroup,footwayPacket,gradeFootways} from './terrain-footways.js'
import {schoolGrade} from './school-levels.js'
import {nativeGrid,onSlope,elevations} from './contours.js'
import {fitLocalRoads,fitTurnKerbs,fitLaneKerbs,fitShoulderSections,fitCornerKerbs,fitSharedKerbs} from './streetscape-road-fit.js'
import {fitShoulders} from './streetscape-shoulder-archive.js'
import {fitRecesses} from './parking-recesses.js'
import {restoreWestTerrace} from './streetscape-west-road.js'
import {ngaohoKerb} from './streetscape-ngaoho.js'
import {libraryLane,ngaohoLanes} from './streetscape-lanes.js'
import {restoreAlbertMedian} from './streetscape-albert-levels.js'
import {campusKerbs} from './streetscape-princes.js'
import {edgerWall} from './university-grade.js'
import {junctionBanks} from './terrain-trench.js'
import {parkingGrades} from './terrain-parking.js'
import {outdoorWalls} from './architecture-retail-partitions.js'
import {replaceExcavation} from './architecture-campbell-mass.js'
import {atkinFootprint} from './architecture-atkin-plan.js'
import {civicWing,stationRoof} from './station-plans.js'
import {drurySite} from './station-drury-site.js'
import structures from './structures.json' with {type:'json'}
import {applyFacets} from './architecture-facet-plan.js'
import {extraFacetPage,extendedFacetPage} from './architecture-extra-facets.js'
import {cellFacetPage,garageFacetPage,pairedFacetPage} from './architecture-cell-facets.js'
import {applySilos} from './architecture-silo-plan.js'
import {retireInference} from './architecture-inferred-review.js'
import {resolveInferred} from './architecture-inferred-groups.js'
import {applyTanks,serviceTanks} from './architecture-tank-plan.js'
import {reviewed} from './architecture-clearance-data.js'
import {applyGarageRows} from './architecture-garage-rows.js'
import {applyReconciliation} from './architecture-reconcile.js'
import {applyBands,applyPerimeters} from './architecture-band-plan.js'
import {applyPavilions} from './architecture-pavilion-plan.js'
import {applyAirlinks} from './architecture-airlink-plan.js'
import {applyAchilles} from './architecture-achilles-plan.js'
import {applyMaintenance} from './architecture-maintenance-plan.js'
import {applyCargoOffice} from './architecture-port-office-plan.js'
import {applyStation} from './architecture-straddle-plan.js'
import {applyForklifts} from './architecture-forklifts-plan.js'
import {correctLoader} from './architecture-loader-plan.js'
import {correctAnnex} from './architecture-annex-plan.js'
import {applyIdentities} from './architecture-identity.js'
import {lowerWings} from './architecture-lower-wings.js'
import {compactTerraces} from './architecture-compact-terraces.js'
import {deckApron} from './architecture-lower-deck-plan.js'
import {grahamFront} from './architecture-party-plan.js'
import {replaceNathan} from './architecture-nathan-plan.js'
import {registerRidges} from './architecture-ridge-plan.js'
import {addSlabs} from './architecture-slab-additions.js'
import {replaceDepot} from './architecture-depot-plan.js'
import {registerMill} from './architecture-mahunga-mill-plan.js'
import {mahunga} from './architecture-mahunga-plan.js'
import {registerRiverhead} from './architecture-riverhead-plan.js'
import {registerRewa} from './architecture-rewa-plan.js'
import {registerDomus} from './architecture-domus-plan.js'
import {loxley} from './architecture-loxley-plan.js'
import {northbridge} from './architecture-northbridge-plan.js'
import {kawana} from './architecture-kawana-plan.js'
import {customsGrade,customsHeight} from './terrain-customs.js'
import {installSites,installPassages,installRebuilt} from './architecture-renewed.js'
import {openPaving,openGround,openFields} from './architecture-paving.js'
import {applyPrimaryRoofs} from './architecture-primary.js'
import {applyHipEnds} from './architecture-hips.js'
import {addReturns} from './architecture-returns.js'
import {activePakuranga,formerPakuranga,reevesLinks} from './terrain-pakuranga-survey.js'
import {applyRoofLevels} from './roof-levels.js'
import {applyOutbuilding} from './architecture-service-use.js'
import {applyInstitution} from './architecture-institution-use.js'
import {applyPublicRoofs} from './architecture-public-roofs.js'
import {skyWorld,splitBledisloe} from './architecture-bledisloe-plan.js'
import {gunzipSync} from '../../vendor/three/fflate.module.js'

const openStructures=new Set(structures.shelters),removed=new Set(structures.omit)
// Retain the survey outline. The loggia has three open portals.
openStructures.add(northcoteID)
for(const ids of Object.values(reviewed))for(const id of ids)removed.add(id)
export const bridgeClearances=new Map(structures.lift)
export const SPAN=1200,E=1756000,N=5919600
export const keyOf=(i,j)=>i+'_'+j
export const cellOf=(x,z)=>[Math.floor(x/SPAN),Math.floor(z/SPAN)]
const pending=new Map()
const section=(path,ext='.js')=>new URL((import.meta.env?.BASE_URL||'./')+'Auckland-data/'+path+ext,document.baseURI).href
const remote=hosted()
globalThis.loadAuckland=(id,data)=>{
  const key=globalThis.document?.currentScript?.dataset?.aucklandData||id
  const p=pending.get(key)
  if(p&&key.split('/').at(-1)===id){p.cleanup();p.resolve(data)}
}
function request(path){
  if(!/^(guide|names|skyline|texture|distant|vegetation-ridge|iron|docks|reefs|bridges|freeways|journeys|transport|rail|rail-light|ferries|services|numbers\/\d+|sheets\/-?\d+_-?\d+|(?:footways|landform|hills|ortho|detail|outlook|roofs|grades|earth|pasture|parcels|ledges)\/-?\d+_-?\d+)$/.test(path))
    return Promise.reject(new Error('Invalid local sheet '+path))
  const id=path
  if(import.meta.env?.DEV)return readLocal(pending,path,section(path,'.bin'))
  if(pending.has(id))return pending.get(id).promise
  if(remote){
    const promise=published(path).finally(()=>pending.delete(id))
    pending.set(id,{promise})
    return promise
  }
  let resolve,reject
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no})
  const el=document.createElement('script')
  el.async=true
  el.dataset.aucklandData=path
  el.src=section(path)
  const cleanup=()=>{
    clearTimeout(timer)
    el.onerror=el.onload=null
    pending.delete(id)
    el.remove()
  }
  function fail(){
    cleanup()
    reject(new Error('Could not load the Auckland survey '+path))
  }
  const timer=setTimeout(fail,45000)
  el.onerror=fail
  el.onload=()=>{if(pending.has(id))fail()}
  pending.set(id,{promise,resolve,cleanup})
  document.head.appendChild(el)
  return promise
}
function bytes(s){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s)
  const b=atob(s),a=new Uint8Array(b.length)
  for(let k=0;k<a.length;k++)a[k]=b.charCodeAt(k)
  return a
}
const text=new TextDecoder()
export async function decompress(encoded){
  const data=bytes(encoded)
  if(globalThis.DecompressionStream){
    const ds=new DecompressionStream('gzip')
    const body=new Blob([data]).stream().pipeThrough(ds)
    return new Uint8Array(await new Response(body).arrayBuffer())
  }
  return gunzipSync(data)
}
export async function payload(id){
  const source=await request(id)
  if(import.meta.env?.DEV)return source
  // Each consumer needs its own transferable array, even when an in-flight
  // request was shared with another worker.
  return typeof source==='string'?decompress(source):new Uint8Array(await source.arrayBuffer())
}
export async function orthoPage(i,j,fine=false){
  const source=await request((fine?'detail/':'ortho/')+keyOf(i,j))
  const blob=source instanceof Blob?source:new Blob([typeof source==='string'?bytes(source):source],{type:'image/webp'})
  return createImageBitmap(blob)
}
export async function readIndex(id){
  const data=JSON.parse(text.decode(await payload(id)))
  if(id==='guide'){
    registerGuideNames(data)
    fitMeasuredGuide(data)
  }
  return data
}
// Supplemental roof planes stay compressed on disk and binary in worker
// messages. Parse locally to avoid cloning tens of thousands of objects.
const roofSurvey=true
const gradeSurvey=true
const metreSurvey=true
export function unpackSheet(raw,integrated=false,roofData=null,gradeData=null,footways=null){
  return readSheet(raw,integrated,roofData,gradeData,footways,true)
}
// Only the main thread forwards survey packets. Workers consume both
// JSON payloads once, then retain just the binary grids and plant records.
export function workerSheet({raw,roofData=null,gradeData=null}){
  return readSheet(raw,true,roofData,gradeData,null,false)
}
function readSheet(raw,integrated,roofData,gradeData,footways,keepSource){
  const hd=new DataView(raw.buffer,raw.byteOffset,20)
  if(hd.getUint32(0)!==0x414b4c32)throw Error('Unknown Auckland sheet format')
  const i=hd.getInt32(4,true),j=hd.getInt32(8,true)
  const trees=hd.getUint32(12,true),count=hd.getUint32(16,true)
  const samples=301*301,pos=20+2*samples,end=pos+225000+trees
  if(end+count!==raw.length||trees%9)throw Error('Incomplete survey sheet')
  const objects=JSON.parse(text.decode(raw.subarray(end)))
  if(!keepSource)raw=new Uint8Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+end))
  const heights=new Int16Array(raw.buffer,raw.byteOffset+20,samples)
  // Invert both finite differences. In-place Int16 arithmetic intentionally
  // wraps as it did when the neighbouring elevation differences were stored.
  if(!integrated)for(let y=0;y<=300;y++){
    const row=301*y
    for(let x=1;x<=300;x++)heights[row+x]+=heights[row+x-1]
    if(y)for(let x=0;x<=300;x++)heights[row+x]+=heights[row-301+x]
  }
  const zone=raw.subarray(pos,pos+90000),cover=raw.subarray(pos+90000,pos+180000)
  const colour=new Uint16Array(raw.buffer,raw.byteOffset+pos+180000,22500)
  const plants=raw.subarray(pos+225000,end)
  registerRoadNames(objects,keyOf(i,j))
  objects.l=outdoorWalls(i,j,objects.l)
  laneRail(i,j,objects)
  addPoles(objects,distribution[keyOf(i,j)])
  fitCrossarms(objects,keyOf(i,j))
  if(i===-7&&(j===-6||j===-7))fitPointLoop(objects.r,j)
  fitReservePaths(objects,i,j)
  fitSurveyLandings(objects.r,i,j)
  measuredWalks(objects.r)
  medianWalks(objects.r)
  taggedSides(objects.r)
  terraceWalks(objects.r,i,j)
  if(i===1&&j===0)bandstandApproach(objects)
  if(i===2&&j===3)pergolaApproach(objects)
  if(i===-4&&j===-13)applyLibrary(objects)
  if(i===-9&&j===1)libraryLane(objects)
  if(i===14&&j===23)drurySite(objects)
  if((i===1||i===2)&&j===-1){
    ngaohoLanes(objects.r,i)
    ngaohoKerb(objects.c,i)
  }
  if(i===0&&j===1)junctionBanks(objects.l)
  if(i===1&&j===-1){
    restoreAlbertMedian(objects.c)
    campusKerbs(objects)
    objects.l=objects.l.filter(line=>!edgerWall(line))
  }
  if(!i&&!j)restoreWestTerrace(objects.c)
  fitRecesses(objects,i,j)
  fitShoulders(objects,i,j)
  fitLocalRoads(objects,i,j)
  fitTurnKerbs(objects,i,j)
  fitLaneKerbs(objects,i,j)
  fitShoulderSections(objects,i,j)
  fitCornerKerbs(objects,i,j)
  fitSharedKerbs(objects,i,j)
  // Includes several high, flat survey returns which came from road
  // structures. The assembled road deck takes precedence over the infill.
  const pakuranga=activePakuranga(i,j,objects.r)
  // Continuation of the two single lanes either side of the raised
  // refuge below Rā Hihi. Include the island in the sealed width.
  if(pakuranga){
    reevesLinks(i,objects.r)
    for(const r of objects.r)if(r[0]===1270345791&&r[2]===930)r[2]=1142
  }
  objects.b=objects.b.filter(r=>{
    // The earlier road mesh crossed the loading canopy. Reconsider
    // only the signed outline beside the corrected merge.
    if(i===4&&j===4&&r[0]===loadingID)return registerLoading(r,objects.r)
    if(removed.has(r[0])||pakuranga&&formerPakuranga(r[0]))return false
    // Several long, low canopies registered as houses in the survey.
    // Keep domestic gates, garden edging and plantings off the stairs.
    if(openStructures.has(r[0])||((r[6]===1||r[6]===2)&&stationRoof(r[0])))r[6]=13
    return true
  })
  if(i===-9&&j===2)objects.b=objects.b.map(r=>r[0]===3674386?civicWing(r):r)
  if(i===1&&j===-1)objects.b=objects.b.map(replaceExcavation)
  if(i===5&&j===-1)objects.b=objects.b.map(atkinFootprint)
  if(roofData){
    const roof=JSON.parse(text.decode(roofData))
    for(const r of objects.b){
      const plant=roof.plant?.[r[0]]
      if(!roof[r[0]]&&!plant)continue
      r[9]??='';r[10]??=[];r[11]??=[]
      r[12]=roof[r[0]]
      if(plant)r[13]=plant
    }
  }
  addReturns(i,j,objects.b)
  applyRoofLevels(i,j,objects.b)
  for(const r of objects.b)applyOutbuilding(r)
  applyInstitution(i,j,objects.b)
  applyPublicRoofs(i,j,objects.b)
  applyReconciliation(i,j,objects.b,false,objects.r)
  applyGarageRows(i,j,objects.b,objects.r)
  applyHipEnds(i,j,objects.b)
  applyPrimaryRoofs(i,j,objects.b)
  openPaving(i,j,objects)
  installSites(i,j,objects.b)
  openGround(i,j,objects)
  applyBands(i,j,objects.b)
  applyPerimeters(i,j,objects.b)
  applyPavilions(i,j,objects)
  applyAirlinks(i,j,objects.b)
  applyIdentities(i,j,objects.b)
  lowerWings(i,j,objects.b,false,objects.r)
  compactTerraces(i,j,objects.b,!roofData)
  privateSlips(i,j,objects)
  installPassages(i,j,objects)
  openFields(i,j,objects)
  applyFacets(i,j,objects.b)
  const cells=cellFacetPage(i,j)
  if(cells)applyFacets(i,j,objects.b,cells)
  const extra=extraFacetPage(i,j)
  if(extra)applyFacets(i,j,objects.b,extra)
  const low=garageFacetPage(i,j,!!roofData)
  if(low)applyFacets(i,j,objects.b,low)
  const paired=pairedFacetPage(i,j)
  if(paired)applyFacets(i,j,objects.b,paired)
  const extended=extendedFacetPage(i,j)
  if(extended)applyFacets(i,j,objects.b,extended)
  applySilos(i,j,objects.b,objects)
  applyTanks(i,j,objects.b)
  if(i===-4&&j===-11)serviceTanks(objects)
  if(i===0&&j===-1)grahamFront(objects)
  if(i===2&&j===0)replaceNathan(objects)
  addSlabs(i,j,objects)
  if(i===1&&j===-2)applyAchilles(objects.b)
  if(i===2&&j===-1)applyMaintenance(objects.b)
  if(i===2&&j===-2){
    applyCargoOffice(objects.b)
    applyStation(objects.b)
    applyForklifts(objects.b)
  }
  if(i===1&&j===-1)objects.b=objects.b.flatMap(r=>r[0]===skyWorld?splitBledisloe(r):[r])
  // Verify the original school inventory before independent housing
  // replacements on the same sheet.
  if(i===10&&j===15)registerRewa(objects)
  installRebuilt(i,j,objects,!!roofData)
  resolveInferred(i,j,objects,!!roofData)
  retireInference(i,j,objects,!!roofData)
  // Retain the original mapped paths when validating the neighbouring
  // house plans. The separately checked walk then fits between them.
  fitMeasuredPaths(objects.r,i,j,objects)
  if(i===1&&j===-2){
    correctLoader(objects)
    correctAnnex(objects)
  }
  if(i===-2&&j===0)registerRidges(objects.b,!!roofData)
  if(i===3&&j===8){
    replaceDepot(mahunga,objects)
    registerMill(objects)
  }
  if(i===-1&&j===-5)replaceDepot(kawana,objects)
  if(i===-12&&j===-10)registerRiverhead(objects)
  if(i===11&&j===4){
    registerLloyd(objects,!!roofData)
    openLloydGate(objects)
  }
  if(i===-4&&j===-11)registerHockeyCentre(objects,!!roofData)
  if(i===-1&&j===0)registerDomus(objects)
  if(i===1&&j===-7){
    sentinel.replace(objects)
    spencer.replace(objects)
    // The adjacent pedestrian roofs need the full corrected host.
    applyPavilions(i,j,objects)
  }
  if(i===1&&j===-6)loxley.replace(objects)
  if(i===0&&j===-6){
    northbridge.replace(objects)
    gardens.replace(objects)
  }
  let mesh=null
  if(gradeData?.length){
    if(gradeData instanceof Int16Array)mesh=gradeData
    else if(gradeData[0]===65&&gradeData[1]===75&&gradeData[2]===72)mesh=elevations(heights,gradeData)
    else mesh=roadGrid(heights,gradeData)
    if(j===-1&&(i===0||i===1)&&!(gradeData instanceof Int16Array))parkingGrades(i,mesh)
    if(footways&&!(gradeData instanceof Int16Array))gradeFootways(mesh,i,j,footways)
    if(!(gradeData instanceof Int16Array))schoolGrade(i,j,mesh)
  }
  if(i===1&&j===-1&&!(gradeData instanceof Int16Array))deckApron(objects,mesh,i,j)
  if(i===1&&j===-2&&!(gradeData instanceof Int16Array))customsGrade(objects,mesh)
  if(nativeGrid(mesh))gradeData=mesh
  if(!keepSource)roofData=null
  return {i,j,x:i*SPAN,z:j*SPAN,mesh,gradeData,roofData,heights,zone,cover,colour,plants,...objects}
}
export class Archive{
  constructor(){
    this.native=metreSurvey
    this.tiles=new Map()
    this.loads=new Map()
    this.indices=new Map()
    this.known=null
    this.listeners=new Set()
    this.stats={decodes:0,maxDecode:0}
  }
  index(name){
    if(!this.indices.has(name)){
      this.indices.set(name,readIndex(name).then(index=>{
        if(name==='guide')this.known=new Set(index.cells.map(([i,j])=>keyOf(i,j)))
        return index
      }).catch(error=>{this.indices.delete(name);throw error}))
    }
    return this.indices.get(name)
  }
  tile(x,z){
    return this.tiles.get(keyOf(...cellOf(x,z)))
  }
  // Optional, grouped corrections. Share both successes and failures so
  // adjacent pages always use the same revision. A missing optional file
  // must not hold up an otherwise available street.
  footways(i,j){
    if(!this.native)return
    const path=footwayGroup(i,j)
    if(!path)return
    if(!this.indices.has(path)){
      const pending=payload(path).then(bytes=>footwayPacket(path,bytes)).catch(()=>undefined)
      this.indices.set(path,new Promise(resolve=>{
        const timer=setTimeout(resolve,3000)
        pending.then(packet=>{clearTimeout(timer);resolve(packet)})
      }))
    }
    return this.indices.get(path)
  }
  load(i,j){
    const id=keyOf(i,j)
    if(this.tiles.has(id))return Promise.resolve(this.tiles.get(id))
    if(this.known&&!this.known.has(id))return Promise.resolve()
    if(!this.loads.has(id)){
      // One optional index for all coastlines assembled from relations.
      // Older standalone survey folders still have their original ways.
      const shoreline=reefSheets.has(id)
      if(shoreline&&!this.reefs)this.reefs=this.index('reefs').catch(()=>({}))
      const job=Promise.all([
        payload('sheets/'+id),
        roofSurvey?payload('roofs/'+id):null,
        this.native?payload('earth/'+id):gradeSurvey?payload('grades/'+id):null,
        pastureSheets.has(id)?payload('pasture/'+id):null,
        parcelSheets.has(id)?payload('parcels/'+id):null,
        shoreline?this.reefs:null,
        this.native&&ledgeSheets.has(id)?payload('ledges/'+id).then(decodeLedges).catch(()=>null):null,
        this.footways(i,j)
      ]).then(([raw,roofData,gradeData,pasture,parcels,reefs,ledges,footways])=>{
        const t=performance.now()
        const sheet=unpackSheet(raw,false,roofData,gradeData,footways)
        if(pasture)sheet.pasture=pasture
        if(parcels)sheet.parcels=parcels
        if(reefs?.[id])sheet.reefs=reefs[id]
        if(ledges&&nativeGrid(sheet.mesh))sheet.ledges=ledges
        if(sheet.i!==i||sheet.j!==j)throw Error('Misplaced survey sheet')
        this.tiles.set(id,sheet)
        this.stats.decodes++
        this.stats.maxDecode=Math.max(this.stats.maxDecode,performance.now()-t)
        for(const callback of this.listeners)callback(sheet)
        return sheet
      }).finally(()=>this.loads.delete(id))
      this.loads.set(id,job)
    }
    return this.loads.get(id)
  }
  async around(x,z,range=310){
    const queue=[]
    const [i,j]=cellOf(x,z)
    for(let row=Math.floor((z-range)/SPAN);row<=Math.floor((z+range)/SPAN);row++){
      for(let col=Math.floor((x-range)/SPAN);col<=Math.floor((x+range)/SPAN);col++){
        if(row!==j||col!==i)queue.push([col,row])
      }
    }
    // Dispatch the eye position first, and overlap the network round
    // trip for neighbouring tiles. All calls share the same in-flight jobs.
    const [first]=await Promise.all([this.load(i,j),...queue.map(pair=>this.load(...pair))])
    return first
  }
  retain(x,z,radius=2450){
    for(const [id,s] of this.tiles)if(
      Math.abs(x-s.x-SPAN/2)>radius+SPAN*.5||
      Math.abs(z-s.z-SPAN/2)>radius+SPAN*.5
    )this.tiles.delete(id)
  }
}

// Reconstruct the 2 m vertices from four neighbouring measured heights
// and a sparse signed adjustment. Keep straight edges against adjacent
// 4 m meshes at every 120 m block boundary, regardless of stream order.
function roadGrid(h,raw){
  const width=601,n=width*width,bytes=(n+7)>>3
  const count=(raw.length-bytes)>>1
  if(count<0||count>n||count*2+bytes!==raw.length)throw Error('Invalid grade patch')
  const field=new Float32Array(n)
  let changed=0
  for(let j=0,k=0;j<width;j++){
    const row=(j>>1)*301,other=row+(j&1)*301
    for(let i=0;i<width;i++,k++){
      const l=i>>1,r=l+(i&1)
      let d=0
      if(raw[k>>3]&(1<<(k&7))){
        d=(raw[bytes+changed]<<16|raw[bytes+count+changed]<<24)>>16
        changed++
      }
      field[k]=(h[row+l]+h[row+r]+h[other+l]+h[other+r]+d)/128
    }
  }
  if(changed!==count)throw Error('Incomplete grade patch')
  for(let i=0;i<width;i+=60){
    for(let j=1;j<width;j+=2){
      const x=i*width+j,z=j*width+i
      field[x]=(field[x-1]+field[x+1])*.5
      field[z]=(field[z-width]+field[z+width])*.5
    }
  }
  return field
}

export function surfaceAt(s,x,z){
  if(!s)return -2.2
  if(s.mesh){
    if(nativeGrid(s.mesh))return onSlope(s.mesh,x-s.x,z-s.z)
    const a=Math.max(0,Math.min(600,(x-s.x)*.5))
    const b=Math.max(0,Math.min(600,(z-s.z)*.5))
    const i=Math.min(599,a|0),j=Math.min(599,b|0),k=j*601+i
    const u=a-i,v=b-j,h=s.mesh
    return u+v<=1?h[k]*(1-u-v)+h[k+1]*u+h[k+601]*v:
      h[k+602]*(u+v-1)+h[k+1]*(1-v)+h[k+601]*(1-u)
  }
  return rawGrade(s,x,z)
}
export function rawGrade(s,x,z){
  if(!s)return -2.2
  const u=(x-s.x)*.25,w=(z-s.z)*.25
  const i=Math.max(0,Math.min(299,Math.floor(u)))
  const j=Math.max(0,Math.min(299,Math.floor(w)))
  const k=i+j*301,h=s.heights
  const fx=Math.max(0,Math.min(1,u-i)),fz=Math.max(0,Math.min(1,w-j))
  const grade=((1-fz)*(h[k]+fx*(h[k+1]-h[k]))+fz*(h[k+301]+fx*(h[k+302]-h[k+301])))/32
  return s.customs?customsHeight(x-s.x,z-s.z,grade):grade
}
// Keep these double-precision source literals stable when specialising
// shaders. Trigonometric results can vary by one ULP across browsers.
// The grid bearing is atan2(.38220545,.92407737) radians.
export const home={x:-199.74371,z:-67.51509,alt:55.54,angle:.39218177442028024,
  cos:.9240773738091304,sin:.3822054515754854}
const c=home.cos,s=home.sin
export function toRegion(x,z,yaw=0,pitch=0){
  return [home.x+c*x+s*z,home.z-s*x+c*z,yaw+home.angle,pitch]
}
export function toVilla(x,z,yaw=0,pitch=0){
  x-=home.x;z-=home.z
  return [c*x-s*z,s*x+c*z,yaw-home.angle,pitch]
}
