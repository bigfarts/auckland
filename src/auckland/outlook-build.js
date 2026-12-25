import {extraLoading} from './architecture-loading-plan.js'
import {byronHouse} from './architecture-byron.js'
import {spencerTower} from './architecture-spencer.js'
import {sentinelTower} from './architecture-sentinel.js'
import {parkingBay,bayWall} from './architecture-open-bays.js'
import {bayRoof} from './architecture-parking-cover.js'
import {supportedEnvelope,packedSupports} from './architecture-support.js'
import {packedPlantChecks} from './architecture-plant-check.js'
import {plateEnvelope,plateRows} from './architecture-plate-plan.js'
import {grandstand,missingStand,packedStand} from './architecture-grandstand.js'
import {extraMaintenance} from './architecture-maintenance-plan.js'
import {landmark} from './architecture-landmarks.js'
import {airlinkShell} from './architecture-airlink.js'
import {identityShell} from './architecture-identity-shell.js'
import {domainCourt,summitBase} from './memorial-outlook.js'
import {savageMemorial,oldSavage} from './savage-memorial.js'
// Triangulation and height intervals use the same NZTM rings as the
// walking model. Vertex colours are packed sRGB. The two signed integers
// identify the 60 m street block that takes ownership when it is ready.
import {corners,edges,fascia,houseWall,housePeak,edgeLevel,eaveCorners} from './roofs.js'
import {setbackRecord} from './architecture-setback-plan.js'
import {setbackRoof,setbackWall} from './architecture-setback-roof.js'
import {measuredRow} from './architecture-row-pitch.js'
import {glazedWalk} from './architecture-glazed-plan.js'
import {glazedCourt} from './architecture-glazed-court.js'
import {drawFold} from './architecture-folds.js'
import {bandSurvey,surveyedProjection} from './architecture-band-plan.js'
import {bandRoof,closeBands} from './architecture-band-roof.js'
import {tierRecord} from './architecture-tier-plan.js'
import {tierRoof,closeTier} from './architecture-tier-roof.js'
import {adjustPackedEaves,adjustPackedSheds} from './architecture-eaves.js'
import {correctSheds,oldOutbuilding} from './architecture-shed-far.js'
import {serviceOutlook} from './architecture-service-far.js'
import {recoverRoof} from './architecture-recovery.js'
import {oldEnvelopes,correctedBlocks} from './architecture-recovery-far.js'
import {obsoleteShapes,shapeHash} from './architecture-clearance.js'
import {courts} from './architecture-court-roof-data.js'
import {courtRoofs,packedCourtRoofs} from './architecture-court-roofs.js'
import {oldFolds} from './architecture-fold-plan.js'
import {surveyBuildings,registeredBuildings} from './architecture-registration.js'
import {pakurangaRanges} from './terrain-pakuranga-survey.js'
import {pakurangaOutlook} from './outlook-pakuranga.js'
import {inletOutlook} from './outlook-taurarua.js'
import {monumentSheet,northcoteID} from './monument-sites.js'
import {distantMonuments} from './streetscape-monuments.js'
import {stationOutlook,stationSheet} from './outlook-stations.js'
import {stationRanges} from './outlook-station-ranges.js'
import {oldTerraces,attachedOutlook} from './architecture-attached-far.js'
import {oldRoofLevels} from './roof-levels.js'
import {retailLevels} from './architecture-hall-mass.js'
import {oldHalls} from './architecture-hall-far.js'
import {completedCampbell,replaceExcavation} from './architecture-campbell-mass.js'
import {campbellOutlook} from './architecture-campbell-tower.js'
import {skyWorld,bledisloeHouse,splitBledisloe,bledisloePlant} from './architecture-bledisloe-plan.js'
import {hallRoof} from './architecture-podium.js'
import {surveyShell} from './architecture-survey-shell.js'
import {finishNativeRoof,finishPackedRoofs} from './architecture-native.js'
import {appearanceFor} from './architecture-appearance.js'
import {surveyTone,finishPackedTones} from './architecture-colour.js'
import {drawCrowns} from './architecture-roof-crowns.js'
import {rooftop} from './architecture-rooftop.js'
import {portStructure} from './architecture-port.js'
import {railFronts} from './architecture-porters.js'
import {distantGarden} from './vegetation-glasshouse-distance.js'
import {dugout} from './architecture-dugout.js'
import {ostendClub} from './architecture-ostend.js'
import {oldStages,oldTram,stageShell} from './architecture-bandstands-shell.js'
import {bandSite} from './architecture-bandstands-plan.js'
import {bandShell} from './vegetation-rotunda-plan.js'
import {missingStems,appendStems} from './vegetation-pit-fill.js'
import {amendedCanopy} from './canopy-changes.js'
import {filterReturns} from './vegetation-returns.js'
import {missingCanopies,appendCanopies} from './vegetation-recovery.js'
import {airportBuilding,airportOutlook} from './airport-build.js'
import {ferryBuilding} from './ferry-architecture.js'
import {universityBuilding} from './university.js'
import {glenfield} from './architecture-glenfield.js'
import {stationRoof,civicWing} from './station-plans.js'
import {memorialWing} from './architecture-memorial-fountains.js'
import {signature} from './architecture-signature.js'
import {profile,bays} from './architecture-elevation.js'
import {apartmentProfile} from './architecture-apartment-plan.js'
import {apartmentOutlook} from './architecture-apartment-far.js'
import {upperFloors,towerSide,separated,podiumHeight,towerSoffit} from './architecture-towerlines.js'
import {highBayPitch} from './architecture-high-bay-plan.js'
import {highBayCover} from './architecture-high-bay-roof.js'
import {clamp,pathBounds} from './world.js'
import {streetPaint} from './architecture-home-colour.js'
import {boatshed} from './coastal-boatsheds.js'
import {cityHeights} from './architecture-canyon.js'
import {bridgeClearances} from './archive.js'
import {graftonBridge} from './architecture-grafton.js'
import {graftonGlass} from './architecture-grafton-plan.js'
import {pembridgeHouse} from './architecture-pembridge.js'
import {waikohanga} from './architecture-waikohanga.js'
import {achillesHouse} from './architecture-achilles.js'
import {daldyOffice} from './architecture-daldy.js'
import {partyFront} from './architecture-party.js'
import {nathanResidences} from './architecture-nathan.js'
import {domusApartments} from './architecture-domus.js'
import {loxleyApartments} from './architecture-loxley.js'
import {northbridgeApartments} from './architecture-northbridge.js'
import {gardenBuildings} from './architecture-kowhai.js'
import {ridgeHouse} from './architecture-ridge-sections.js'
import {koAwatea} from './architecture-awatea.js'
import {landingWarehouse} from './architecture-te-tiki.js'
import {mahungaMill} from './architecture-mahunga-mill.js'
import {mahungaWarehouse} from './architecture-mahunga.js'
import {riverheadClassrooms} from './architecture-riverhead.js'
import {rewaClassrooms} from './architecture-rewa.js'
import {kawanaSheds} from './architecture-kawana.js'
import {wellesleyPlan} from './architecture-lower-wings.js'
import {wellesleyCentre} from './architecture-wellesley.js'
import {wingFront} from './architecture-wing-front.js'
import {stMatthew} from './architecture-matthew.js'
import {atkinCorner} from './architecture-atkin.js'
import {fickling,oldFickling} from './architecture-link-fickling.js'

const solid=18,top=19
class Triangles{
  constructor(n){
    this.length=0
    this.values=new Uint32Array(3*n)
  }
  push(a,b,c,d,e,f){
    const i=this.length
    this.length+=d===undefined?3:6
    if(this.length>this.values.length){
      const v=new Uint32Array(2*this.values.length)
      v.set(this.values)
      this.values=v
    }
    const p=this.values
    p[i]=a;p[i+1]=b;p[i+2]=c
    if(d!==undefined){p[i+3]=d;p[i+4]=e;p[i+5]=f}
  }
}
class Envelope{
  constructor(capacity=512){
    this.vertices=0
    this.reserve(capacity)
    this.tri=new Triangles(Math.ceil(capacity/2))
    this.mode=solid
    this.level=3
  }
  // Expose only populated positions to shared apartment wall builders.
  get p(){return this.positions.subarray(0,this.vertices*3)}
  reserve(n){
    const grow=(Type,previous,width)=>{
      const data=new Type(n*width)
      if(previous)data.set(previous)
      return data
    }
    this.positions=grow(Float32Array,this.positions,3)
    this.cells=grow(Int16Array,this.cells,2)
    this.colour=grow(Uint8Array,this.colour,4)
    this.uv=grow(Int16Array,this.uv,2)
  }
  cell(x,z){
    this.i=Math.floor(x/60)
    this.j=Math.floor(z/60)
  }
  vertex(q,rgb,form,u=0,v=0){
    const i=this.vertices++
    if(i*3===this.positions.length)this.reserve(i*2)
    const {positions:p,cells:s,colour:c,uv}=this
    p[3*i]=q[0];p[3*i+1]=q[1];p[3*i+2]=q[2]
    s[2*i]=this.i;s[2*i+1]=this.j
    c[4*i]=rgb>>16;c[4*i+1]=rgb>>8;c[4*i+2]=rgb;c[4*i+3]=form
    uv[2*i]=Math.round(u*60);uv[2*i+1]=Math.round(v*60)
  }
  face(_,rgb,a,b,c,d,uv){
    const i=this.vertices
    if(this.mode===top&&uv?.length===2){
      // Bit 7 on a roof denotes a common survey direction. The two
      // repeated small integers compress much better than separate UVs.
      this.vertex(a,rgb,top+128,uv[0],uv[1])
      this.vertex(b,rgb,top+128,uv[0],uv[1])
      this.vertex(c,rgb,top+128,uv[0],uv[1])
      this.tri.push(i,i+1,i+2)
      if(d){
        this.vertex(d,rgb,top+128,uv[0],uv[1])
        this.tri.push(i,i+2,i+3)
      }
      return
    }
    // Carry measured roof directions through to long-run seams. A few
    // very large hangars extend past the signed 16-bit texture range.
    const roofUV=this.mode===top&&uv&&!uv.some(a=>Math.abs(a)>545)?uv:null
    this.vertex(a,rgb,this.mode,roofUV?.[0],roofUV?.[1])
    this.vertex(b,rgb,this.mode,roofUV?.[2],roofUV?.[3])
    this.vertex(c,rgb,this.mode,roofUV?.[4],roofUV?.[5])
    this.tri.push(i,i+1,i+2)
    if(d){
      this.vertex(d,rgb,this.mode,roofUV?.[6],roofUV?.[7])
      this.tri.push(i,i+2,i+3)
    }
  }
  line(x,y,z,u,v,w,width,depth,rgb){
    const dx=u-x,dy=v-y,dz=w-z,r=Math.hypot(dx,dz),len=Math.hypot(r,dy)
    if(len<1e-4)return
    const c=r>1e-5?dx/r:1,s=r>1e-5?dz/r:0
    const corners=(a,b,h)=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([p,k])=>{
      const l=width*.5*p/len,t=depth*.5*k
      return [a-c*dy*l-s*t,b+r*l,h-s*dy*l+c*t]
    })
    const a=corners(x,y,z),b=corners(u,v,w)
    for(let k=0;k<4;k++){
      const m=(k+1)%4
      this.face('paint',rgb,a[k],a[m],b[m],b[k])
    }
  }
  panel(colour,form,cols,rows,a,b,c,d){
    const i=this.vertices
    this.vertex(a,colour,form,0,0)
    this.vertex(b,colour,form,cols,0)
    this.vertex(c,colour,form,cols,rows)
    this.vertex(d,colour,form,0,rows)
    this.tri.push(i,i+1,i+2,i,i+2,i+3)
  }
  wall(e,base,start,h,p,form,rows,foot){
    const i=this.vertices
    const parts=separated(e,p)
    if(parts){
      for(const {edge,material} of parts)this.wall(edge,base,start,h,material,material.form,rows,foot)
      return
    }
    if(p.suite&&apartmentOutlook(this,e,p,base,start,h,rows,foot))return
    const bottom=base+foot
    const w=e.w<1.08?1:bays(e.w,form,p.salt)
    const row=clamp(rows*(foot-start)/Math.max(.01,h-start),-48,0)
    const colour=form<2&&p.tint?p.tint:p.body
    if(e.w<1.08)form=solid
    // The unused high bits of the material byte recover wall edges in
    // the shader. Existing packs without those flags remain compatible.
    const tenant=(1+(p.salt??0)%59)/60
    this.vertex([e.x,bottom,e.z],colour,form+128,tenant,row)
    this.vertex([e.u,bottom,e.v],colour,form+160,w+tenant,row)
    this.vertex([e.u,base+h,e.v],colour,form+224,w+tenant,rows)
    this.vertex([e.x,base+h,e.z],colour,form+192,tenant,rows)
    this.tri.push(i,i+1,i+2,i,i+2,i+3)
  }
  finish(){
    if(!this.tri.length)return null
    const indices=this.tri.values.subarray(0,this.tri.length)
    return {
      position:this.positions.slice(0,3*this.vertices),
      owner:this.cells.slice(0,2*this.vertices),
      colour:this.colour.slice(0,4*this.vertices),
      uv:this.uv.slice(0,2*this.vertices),
      index:this.vertices>65535?indices.slice():new Uint16Array(indices)
    }
  }
}

function building(b,s,r){
  if(r[0]===northcoteID)return
  if(r[0]===3674386)r=civicWing(r)
  if(Array.isArray(r[9]))r=recoverRoof(r)
  if(r[6]===3)r=retailLevels(r)
  if(r[0]===3972549)r=replaceExcavation(r)
  if(r[0]===3919001){
    const owner=pathBounds(r[1],.1,s.x,s.z)
    b.cell(owner.x,owner.z)
    r=partyFront(b,r)
  }
  const [id,path,low,wallDm,topDm,swatch,k,n,shape,facade,levels=[],holes=[]]=supportedEnvelope(plateEnvelope(r))
  if(graftonGlass(id)){
    if(id===-429541501)graftonBridge(b)
    return
  }
  const tint=appearanceFor(id)?.roof??surveyTone(r,s,true)??swatch
  const m={...pathBounds(path,.1,s.x,s.z),id,r,s}
  b.cell(m.x,m.z)
  if(ostendClub(b,r)||r[6]===11&&dugout(b,r))return
  const platform=bandSite(r)
  if(platform)return stageShell(b,platform)
  if(stMatthew(b,r))return
  if(achillesHouse(b,m))return
  if(daldyOffice(b,r))return
  if(nathanResidences(b,r))return
  if(domusApartments(b,r))return
  if(sentinelTower(b,r)||spencerTower(b,r))return
  if(byronHouse(b,r))return
  if(loxleyApartments(b,r))return
  if(northbridgeApartments(b,r)||gardenBuildings(b,r))return
  if(koAwatea(b,r))return
  if(ridgeHouse(b,r))return
  if(landingWarehouse(b,r))return
  if(mahungaWarehouse(b,r)||mahungaMill(b,r))return
  if(kawanaSheds(b,r))return
  if(riverheadClassrooms(b,r))return
  if(rewaClassrooms(b,r))return
  if(wellesleyPlan(r))return wellesleyCentre(b,m)
  if(k===11&&grandstand(b,m))return
  if(k===11&&airlinkShell(b,r,corners(path,s)))return
  if(k>2&&k!==9&&identityShell(b,m))return
  if(savageMemorial(b,id)||pembridgeHouse(b,id)||waikohanga(b,id)||atkinCorner(b,id)||fickling(b,id))return
  if(completedCampbell(r))return campbellOutlook(b)
  const under=bridgeClearances.get(id)
  const base=Math.max(low,under??-1000)*.1
  if(distantGarden(b,id))return
  if(bandShell(b,id))return
  if(portStructure(b,m,base))return
  if(railFronts(b,m,base))return
  if(airportBuilding(b,m))return
  if(ferryBuilding(b,m))return
  if(universityBuilding(b,m))return
  if(glenfield(b,m))return
  if(stationRoof(id))return
  if(attachedOutlook(b,m))return
  // Some old skyline swatches mark public landmarks as dwellings.
  // The registered architecture takes precedence over a palette hint.
  const domestic=Array.isArray(facade)&&!landmark(m.x,m.z,id)
  const p=domestic?{body:facade[0],salt:facade[1],form:facade[2],podium:facade[2],residential:true}:profile(m)
  // Direct skyline towers share the room plan with the walking mesh.
  // Already packed midrise cells continue to use integrated window bays.
  if(!domestic&&p.height>22)apartmentProfile(m,p)
  if(p.special==='obelisk'){
    signature(b,p,base)
    summitBase(b)
    return
  }
  if(p.special==='patrick'||p.special==='trinity'||p.special==='mary'){signature(b,p,base);return}
  if(p.special==='stadium'){signature(b,p,37.8);return}
  if(id===4014979||id===4014975)return
  const museum=p.special==='museum'
  const outline=corners(path,s),lines=edges(outline)
  if(lines.length<3)return
  if(boatshed(b,m,lines))return
  if(under==null&&surveyShell(b,m,outline,lines,base,p))return
  // As in the walking geometry, a long narrow covered pavement has a
  // roof but no walls. The tall contour at a shop canopy belongs to the
  // adjoining buildings. A footbridge is carried by its own deck.
  if(k===11&&!p.special&&levels.length){
    if(under!=null)return
    let area=0,length=0
    for(const e of lines){
      area+=(e.x-m.x)*(e.v-m.z)-(e.u-m.x)*(e.z-m.z)
      length+=e.w
    }
    if(length>63&&Math.abs(area)<length*4.83){
      const y=base+clamp(wallDm*.1,2.88,13.8)
      b.mode=top
      hallRoof(b,m,outline,[],lines,y,y,0,tint)
      b.mode=solid
      for(const e of lines)b.line(e.x,y-.087,e.z,e.u,y-.087,e.v,.195,.184,0x505453)
      return
    }
  }
  const parking=parkingBay(m)
  if(parking){
    bayRoof(b,parking)
    if(!parking.core)return
  }
  const folded=under==null&&measuredRow(m,true)
  const wall=folded?.inset?wallDm*.1:folded?folded.wall-base:museum?15.1:domestic?houseWall(r,outline,lines):podiumHeight(p,wallDm*.1)
  const pitch=p.storey||(k===6?5.8:p.residential?3.181:3.563)
  const floors=domestic?clamp(n,1,Math.max(1,Math.floor(wall/2.383))):
    plateRows(r,!p.storey&&n>0&&wall/n>2.52&&wall/n<4.7?n:Math.max(1,Math.round(wall/pitch)))
  const voids=holes.map(q=>corners(q,s)).filter(q=>q.length>=3)
  b.mode=top
  const firstRoof=b.vertices
  const summit=domestic?base+housePeak(r,outline,lines):museum?base+wall:base+wall+(topDm-wallDm)*.1
  const tiers=domestic&&tierRecord(m,outline)
  const cap=domestic&&!tiers&&setbackRecord(m,outline)
  const bands=domestic&&bandSurvey(r)
  // Skyline roofs have no separate soffit pass. Extend only the
  // clipping polygon, keeping the measured pitch on the wall basis.
  let cover=parking?.core??outline
  const facing=parking?edges(cover):lines
  const rim=!parking&&domestic&&surveyedProjection(r)
  if(rim){
    eaveCorners(lines)
    cover=lines.map(e=>[e.x+e.left[0]*rim,e.z+e.left[1]*rim])
  }
  const court=folded&&glazedWalk(m)
  const height=folded?drawFold(b,m,court?.ring??outline,court?.lines??lines,folded,tint):
    bands?bandRoof(b,bands,s,outline,lines,tint):cap?setbackRoof(b,cap,outline,lines,base,shape,tint):
    tiers?tierRoof(b,tiers,outline,base,shape,tint):
    hallRoof(b,m,cover,voids,facing,base+wall,summit,museum?0:shape,museum?0x777778:tint,0,outline)
  finishNativeRoof(id,firstRoof,b.vertices,b.colour,b.uv)
  b.mode=solid
  if(court)return glazedCourt(b,m,court,height)
  if(holes.length)courtRoofs(b,m)
  if(bands)closeBands(b,height,p.body)
  if(tiers)closeTier(b,height,base,p)
  if(height.nursery)return rooftop(b,m,lines,outline,voids,height,[],base,p,true)
  const forms=[height.sides??facing,...voids.map(q=>edges(q.reverse()))]
  for(const ring of forms)for(const e of ring){
    if(museum&&memorialWing(b,e))continue
    const surface=e.tier??height
    const eave=domestic?edgeLevel(e,surface)-base:surface.wallAt?surface.wallAt(e)-base:wall
    const grade=bands?.sections?.grade?.[surface.index]
    if(p.frontage&&wingFront(b,e,p,base,base-6.86,base+eave,ring.indexOf(e))){
      if(surface.style)fascia(b,e,base+eave,surface,p.body,p.trim,false)
      continue
    }
    const rows=grade!=null?(bands.sections.storeys?.[surface.index]??n):
      domestic&&(bands||tiers||eave>wallDm*.1+1.37)?Math.max(1,Math.round(eave/3.098)):floors
    if(e.suspended!=null)b.wall(e,base,e.suspended,eave,p,p.podium,
      Math.max(1,Math.round((eave-e.suspended)/3.098)),e.suspended)
    else if(bayWall(parking,e))b.wall(e,base,0,eave,p,solid,1,-6.86)
    else b.wall(e,base,grade??0,eave,p,p.podium,rows,under==null?-6.86:.039)
    if(surface.style)fascia(b,e,base+eave,surface,p.body,p.trim,false)
  }
  if(cap)for(const e of height.setback.walls){
    const {start,h,foot}=setbackWall(height,e,base)
    b.wall(e,base,start,h,p,h-start<1.611?solid:p.form,1,foot)
    const skin=height.setback.upper
    if(skin.style)fascia(b,e,base+h,skin,p.body,p.trim,false)
  }
  const layers=!museum&&levels.length?upperFloors(s,p,wall,levels):[]
  const bayPitch=p.highBay&&highBayPitch(m.r,m.s)
  for(const layer of layers){
    towerSoffit(b,layer,base)
    if(bayPitch&&highBayCover(b,m,p,layer,base,tint,bayPitch))continue
    const {ring,walls,start,h,rows}=layer
    for(const e of walls){
      const q=towerSide(p,e)
      b.wall(e,base,start,h,q,q.form,rows,start-.047)
    }
    b.mode=top
    hallRoof(b,m,ring,[],walls,base+h,base+h,0,tint,h)
    b.mode=solid
  }
  // The measured tiers already include the office's rooftop plant.
  if(!domestic&&!p.special)drawCrowns(b,m,height,p)
  if(!domestic)rooftop(b,m,lines,outline,voids,height,layers,base,p,id===bledisloeHouse)
  if(id===bledisloeHouse)bledisloePlant(b)
  if(p.special)signature(b,p,base,layers)
  if(museum)domainCourt(b)
}

export function blocks(items){
  const b=new Envelope(items.length>1?items.reduce((n,a)=>n+512*a[2].length,512):512)
  for(const [i,j,buildings] of items){
    const s={x:i*1200,z:j*1200}
    for(const shape of buildings){
      if(shape[0]===skyWorld){
        for(const part of splitBledisloe(shape,s.x,s.z))building(b,s,part)
      }else building(b,s,shape)
    }
    airportOutlook(b,i,j,buildings)
  }
  return b.finish()
}

// Compact canopy measurements are decoded in a worker so a flight across
// a city boundary only uploads the visible instance buffers.
export function forest(i,j,count,view,original=view){
  const extra=missingStems(i,j,count,view)
  const recovered=missingCanopies(i,j,count,view,original)
  const size=(count+(extra?.length??0)+(recovered?.length??0))*4
  if(!size)return null
  const stem=new Float32Array(size)
  const spread=new Uint8Array(size),kind=new Uint8Array(size)
  for(let k=0;k<count;k++){
    const t=k*4,o=16+k*14
    const x=view.getUint16(o,true)*.02-24+i*1200,z=view.getUint16(o+2,true)*.02-24+j*1200
    stem[t]=x
    stem[t+1]=view.getInt16(o+4,true)/32
    stem[t+2]=z
    stem[t+3]=view.getUint8(o+6)*.25
    spread[t]=view.getUint8(o+7)
    spread[t+1]=view.getUint8(o+8)
    spread[t+2]=view.getUint8(o+9)
    spread[t+3]=view.getUint8(o+10)
    kind[t]=view.getUint8(o+11)
    kind[t+1]=view.getUint8(o+12)
    kind[t+2]=view.getUint8(o+13)
    kind[t+3]=(Math.floor(x*9.371)*37+Math.floor(z*7.373)*11)&255
  }
  const trees={stem,spread,kind}
  if(extra?.length)appendStems(trees,count,extra)
  if(recovered?.length)appendCanopies(trees,count+(extra?.length??0),recovered)
  return filterReturns(i,j,trees)
}
function unpack(i,j,b){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength)
  const n=v.getUint32(0,true),len=v.getUint32(4,true)
  if(b.byteLength!==8+n*16+len)throw Error('Invalid roof data')
  const stations=stationSheet(i,j)
  const sites=monumentSheet(i,j)
  const covers=courts[i+'_'+j]
  if(!n&&!stations&&!sites)return null
  const p=b.subarray(8)
  const s=new Int8Array(p.buffer,p.byteOffset,p.length)
  const prior=oldTerraces(i,j,p,n,len,oldEnvelopes(i,j,p,n))
  const halls=oldHalls(i,j,p,n,len,oldRoofLevels(i,j,p,n,len,prior))
  const sheds=serviceOutlook(i,j,p,n,len,oldOutbuilding(i,j,p,n,len,halls))
  const priorRoofs=oldFolds(i,j,p,n,len,oldFickling(i,j,p,n,len,sheds))
  const registered=registeredBuildings(i,j,p,n,len,oldSavage(i,j,p,n,len,priorRoofs))
  const roofs=oldTram(i,j,p,n,len,oldStages(i,j,p,n,len,registered))
  const priorShapes=pakurangaRanges(i,j,p,n,len,obsoleteShapes(i,j,p,n,len,roofs),shapeHash)
  let rows=stationRanges(i,j,p,n,len,priorShapes)
  // Original Northcote shelter box. Verify the full position stream
  // before replacing its triangles with the open monument below.
  if(i===-1&&j===-5&&n===191940&&len===252366&&shapeHash(p,n,189340,30)===2231323160){
    const first=189340,end=first+30
    if(!rows?.some(q=>q.first<end&&q.end>first))rows=[...(rows??[]),{first,end}].sort((a,b)=>a.first-b.first)
  }
  const flyover=j===5&&(i===8||i===9)
  const taurarua=i===3&&j===-1
  let extra
  const stand=missingStand(i,j,p,n,len)
  const loading=extraLoading(i,j,p,n,len,shapeHash)
  const maintenance=extraMaintenance(i,j,p,n,len,shapeHash)
  if(roofs||flyover||taurarua||stations||sites||covers||stand||maintenance||loading){
    const delta=new Envelope()
    const sheet={x:1200*i,z:1200*j}
    if(roofs)for(const q of roofs){
      if(q.platform)stageShell(delta,q.platform,true)
      if(q.r)building(delta,sheet,q.r)
      if(q.parts)for(const part of q.parts)building(delta,sheet,part)
    }
    if(taurarua){
      delta.mode=solid
      inletOutlook(delta,i,j)
    }
    if(stations){
      delta.mode=solid
      stationOutlook(delta,i,j,stations)
    }
    if(flyover){
      delta.mode=solid
      pakurangaOutlook(delta,i,j)
    }
    if(sites){
      delta.mode=solid
      distantMonuments(delta,sites)
    }
    if(covers){
      delta.mode=solid
      packedCourtRoofs(delta,covers,sheet,p,n,len,rows)
    }
    if(stand)packedStand(delta,stand)
    if(loading)building(delta,sheet,loading)
    if(maintenance)building(delta,sheet,maintenance)
    extra=delta.finish()
  }
  if(!n&&!extra)return null
  const count=n+(extra?extra.position.length/3:0),size=len+(extra?extra.index.length:0)
  const position=new Int16Array(count*3),owner=new Int16Array(count*2),colour=new Uint8Array(count*4)
  const uv=new Int16Array(count*2),index=count<=65535?new Uint16Array(size):new Uint32Array(size)
  for(let k=0;k<n;k++){
    position[k*3]=p[k]|p[n+k]<<8
    position[k*3+1]=p[2*n+k]|p[3*n+k]<<8
    position[k*3+2]=p[4*n+k]|p[5*n+k]<<8
    owner[k*2]=i*20+s[6*n+k]
    owner[k*2+1]=j*20+s[7*n+k]
    colour[k*4]=p[8*n+k]
    colour[k*4+1]=p[9*n+k]
    colour[k*4+2]=p[10*n+k]
    colour[k*4+3]=p[11*n+k]
    uv[k*2]=p[12*n+k]|p[13*n+k]<<8
    uv[k*2+1]=p[14*n+k]|p[15*n+k]<<8
  }
  // Fit measured flat sheds before the steep-gable fallback.
  adjustPackedSheds(i,j,p,n,position,uv,rows)
  correctSheds(position,p,n)
  adjustPackedEaves(i,j,p,n,position,uv,rows)
  finishPackedRoofs(i,j,p,n,len,colour,uv,rows)
  finishPackedTones(i,j,p,n,len,colour,rows)
  packedSupports(i,j,p,n,len,rows,position,uv)
  rows=packedPlantChecks(i,j,p,n,len,rows,colour)
  if(rows||extra){
    const kept=correctedBlocks(i,j,n,rows||[],extra,position,owner,colour,uv,index,s,len)
    return {position,owner,colour,uv,index:kept}
  }
  let prev=0
  for(let k=0;k<len;k++)index[k]=prev+=s[16*n+k]
  return {position,owner,colour,uv,index}
}
const decoder=new TextDecoder()
export function outlook(raw,all,changes){
  if(all){
    const {cells,skyline}=JSON.parse(decoder.decode(raw))
    for(const [i,j,rows] of skyline)surveyBuildings(i,j,rows)
    const city=blocks(skyline)
    streetPaint(city)
    if(city)city.heights=cityHeights(city)
    return {cells,city}
  }
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  const version=view.getUint32(0)
  if(version!==0x414b5631&&version!==0x414b5632)throw Error('Invalid panorama')
  const i=view.getInt16(4,true),j=view.getInt16(6,true)
  const count=view.getUint32(8,true),start=16+14*count
  const size=view.getUint32(12,true)
  const rawCity=raw.subarray(start,start+size)
  const city=version===0x414b5632?unpack(i,j,rawCity):blocks([[i,j,surveyBuildings(i,j,JSON.parse(decoder.decode(rawCity)))]])
  streetPaint(city)
  // AKV2 building offsets always refer to the native record count.
  // The worker uses a separate tree view only for a matching revision.
  const page=amendedCanopy(view,changes)
  return {i,j,city,trees:forest(i,j,page.getUint32(8,true),page,view)}
}
