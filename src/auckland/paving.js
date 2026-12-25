import {loadingApron} from './architecture-loading-plan.js'
import {hockeyApron} from './architecture-hockey-apron.js'
import {hockeyPaths} from './streetscape-hockey-paths.js'
import {teamPaving} from './streetscape-team-areas.js'
import {domainPaint} from './streetscape-domain-apron.js'
import {villagePaint,villageRules} from './architecture-village-drive.js'
import {bankPaint} from './architecture-landing-office.js'
import {riverGround} from './architecture-riverhead-ground.js'
import {rewaGround} from './architecture-rewa-ground.js'
import {millPaint} from './architecture-mahunga-mill-yard.js'
import {oxideApproach} from './architecture-pergola.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {savagePaving,savagePath} from './savage-plan.js'
import {shoulderPaint} from './streetscape-shoulder.js'
import {surveyedDivider} from './streetscape-centre-gaps.js'
import {shoreCuts} from './shore-subdivide.js'
import {outcrops} from './coastal-mesh.js'
import {summitWay} from './maungakiekie-plan.js'
import {gardenPaving} from './architecture-park-shelter-plan.js'
import {shelterApron} from './architecture-tram-plan.js'
import {summitRoad} from './maungakiekie-road.js'
import {summitPaving,summitMarkings} from './maungakiekie-paint.js'
import {tihiGround,tihiDrive} from './maungawhau-paint.js'
import {puhiGatePaint} from './maungawhau-puhi-paint.js'
import {waddonPaint} from './streetscape-waddon-paint.js'
import {nearPuhiGate,puhiRings,puhiLot,zebra} from './maungawhau-court-plan.js'
import {courtWalks,courtMarkings} from './maungawhau-court-paint.js'
import {tihiWay} from './maungawhau-survey.js'
import {hasHeadDeck} from './coastal-head-level.js'
import {beachStairs as hamiltonFlights} from './coastal-hamilton-level.js'
import {boardwalkPaint,tamakiShoulder} from './coastal-boardwalk-paint.js'
import {strand} from './strand.js'
import {joinWeight,sealJunctions,shoulderEdges} from './terrain-joins.js'
import {pakurangaSeal} from './terrain-pakuranga.js'
import {atPort,apronVertex,paintApron,openChannel,sealedAsphalt} from './quay-profile.js'
import {yardAisle,yardBays} from './quay-yard-paint.js'
import {sealedCircuit,cementCircuit} from './quay-terminal-paint.js'
import {workshopPaint} from './quay-workshop-paint.js'
import {meshVertex,groundStep,groundAt} from './streetscape-height.js'
import {retain,cutSampler} from './streetscape-cut.js'
import {naturalCover} from './vegetation-floor.js'
import {gardenCourts} from './vegetation-courts.js'
import {clamp,pathBounds} from './world.js'
import {cutPaving} from './terrain-wellesley-cut.js'
import {silverdaleNear} from './terrain-silverdale.js'
import {depotNear} from './terrain-depot-plan.js'
import {depotMesh} from './terrain-depot.js'
import {campbellStairs} from './architecture-campbell-entry.js'
import {displayFloors,openDisplays} from './architecture-showroom-floors.js'
import {campbellSteps,campbellCut,openCampbell} from './architecture-campbell-plan.js'
import {completedCampbell} from './architecture-campbell-mass.js'
import {silverdalePaint,silverdaleMesh} from './terrain-silverdale-mesh.js'
import {createKerbs,streetPanel} from './streetscape-curbs.js'
import {ngaohoPaint,ngaohoBays} from './streetscape-ngaoho.js'
import {edgeSeal} from './streetscape-margins.js'
import {padPaving} from './streetscape-pads.js'
import {sportPaving} from './streetscape-court-paint.js'
import {campusPaving} from './streetscape-campus-paving.js'
import {glennPaving} from './university-glenn-plan.js'
import {hallApron} from './university-hall-forecourt.js'
import {whitakerApron} from './architecture-whitaker-plan.js'
import {pembridgePaving} from './architecture-pembridge-plan.js'
import {flatsPaving} from './architecture-waikohanga-plan.js'
import {officePaving} from './architecture-link-office-plan.js'
import {ficklingPaving} from './architecture-link-fickling-plan.js'
import {atkinPaving} from './architecture-atkin-plan.js'
import {dividerDash,dividerWidth,laneSeam,offsetPath} from './streetscape-lane-seams.js'
import {princeLane,princesPaint} from './streetscape-princes.js'
import {driveFinish} from './streetscape-drive-finish.js'
import {kawanaCrossing} from './architecture-kawana-plan.js'
import {pocketSurface} from './streetscape-pockets.js'
import {pathMargins,accessFinish,mappedAccess,trackInfill,terraceLinks} from './access-surface.js'
import {ngaohoAisle} from './streetscape-lanes.js'
import {berms} from './streetscape-berms.js'
import {oxideFinish,terraceDetails} from './streetscape-terrace.js'
import {parkingBeds,parkingOutline} from './vegetation-parking-beds.js'
import {loadingPaint} from './streetscape-loading.js'
import {ridgePaving} from './architecture-ridge-gardens.js'
import {courtPaint,courtNear} from './architecture-party-court.js'
import {deckPaving} from './architecture-lower-deck-plan.js'
import {siloYards} from './architecture-silo-yards.js'
import {tankYards} from './architecture-tank-yards.js'
import {parkingSurface,bayDividers} from './parking-surface.js'
import {druryMarkings} from './station-drury-markings.js'
import {terracePaint} from './terrain-parking-paint.js'
import {deck} from './airport-finish.js'
import {hardstandTypes,apronFinish,courtFinish,thresholdFinish} from './streetscape-hardstand.js'
import {gravelBeds} from './streetscape-side-beds.js'
import {turnPaint} from './streetscape-turn-paint.js'
import {footwaySides,footwayOffset,footwayWidth} from './streetscape-verge.js'
import {accessPaths,forecourts,forecourtBays} from './streetscape-access.js'
import {edenPaint,lanesAcross,markings,medianLine,roadLetters} from './streetscape-markings.js'
import {edenRoad} from './streetscape-eden.js'
import {westPaths} from './streetscape-west-road.js'
import {plazaPaint,courtSurface} from './streetscape-plaza-layout.js'
import {lynnPaving} from './streetscape-lynn.js'
import {cutStations,stationPaving} from './station-terrain.js'
import {stationBed} from './station-earthworks.js'
import {trackMask,trackIndex} from './streetscape-track-grade.js'
import {formationPaint} from './terrain-formation.js'
import {nearJunctionCut,junctionPaving} from './terrain-trench.js'
import {atFreightPortal,freightPaving} from './terrain-tamaki.js'
import {atLambie,lambiePaving} from './terrain-lambie.js'
import {campusCut,openCampus} from './university-levels.js'
import {portRails} from './streetscape-port-rails.js'
import {crossingSurface,crossingEdges} from './streetscape-level.js'
import {airportPaint,airportPath} from './airport-paint.js'
import {hamerPaint,hamerLanes} from './architecture-yard-paint.js'
import {stairSurface} from './school-levels.js'
import {schoolCourts,schoolStairs} from './school-grounds.js'
import {paintPublic} from './architecture-public-paving.js'
import {anzacApron} from './architecture-anzac.js'
import {lornePaint,lorneCut,openLorne} from './architecture-public-lorne.js'
import {sealedPath,bitumenPath} from './streetscape-path-finish.js'
import {surfaceDetails} from './streetscape-surface.js'
import {raisedTables} from './streetscape-tables.js'
import {reservedPaint} from './streetscape-bay-paint.js'
import {recessMarks} from './parking-recesses.js'
import {centrePaint} from './streetscape-centre.js'
import {priorityLanes} from './priority.js'
import {weatherLayer} from './streetscape-weather.js'
import {nearAlbert,across,bx,bz,ux,uz,nx,nz} from './streetscape-albert-levels.js'
import {strokeWalk} from './streetscape-sections.js'
import {curvedFootway} from './streetscape-turns.js'

const PASTURE='#002000',DRIVE='#00db00',PATH='#00ff00',GRIT='#005600',
      SAND='#009c00',ASPHALT='#ff0000',WHITE='#ff00ff',YELLOW='#ffffff'
const STONE='#00c400'
// Blue encodes the extra survey classification inside the beach band.
// Rock, mud, shingle, shoal and dune stay distinct from open sand.
const shorePaint=[SAND,'#009cff','#009c80','#009cbe','#009c60','#009c32']
const polygon=(g,p,s,x,z)=>{
  g.moveTo(x+p[0]*s,z+p[1]*s)
  for(let j=2;j<p.length;j+=2)g.lineTo(x+p[j]*s,z+p[j+1]*s)
}
const isRoad=r=>r[1]<=9||r[1]===16
function stroke(g,item,size,col,dash=[],offset=0,to){
  const {x,z,p}=item
  g.beginPath()
  const returnPath=offset&&col===PATH&&
    (curvedFootway(g,item,offset)||strokeWalk(g,item.id,p,x,z,offset))
  if(offset&&!returnPath)offsetPath(g,item,offset,to)
  else if(!offset)polygon(g,p,.05,x,z)
  g.lineWidth=size
  g.strokeStyle=col
  g.setLineDash(dash)
  g.stroke()
}
// In shopping strips connect the public path all the way to the doors.
// Only project edges facing the street, never the back of a large lot.
function hardstands(g,b,radius,detail,plant){
  for(const e of forecourts(b.region,b.cx,b.cz,radius)){
    if(e.points){
      g.beginPath()
      for(const [x,z] of e.points)g.lineTo(x,z)
      g.fillStyle=e.sealed?sealedAsphalt:e.oxide?'#00e81c':STONE
      g.fill()
      if(detail&&e.oxide)oxideFinish(g)
      else if(detail&&e.entrance&&!e.sealed)thresholdFinish(g,b,e)
      continue
    }
    const {cx,cz,nx,nz,w,depth}=e
    g.save()
    g.translate(cx,cz)
    g.transform(nz,-nx,nx,nz,0,0)
    // Continue the paved shopfront around the corner up to the public
    // footway. Carriageway outlines and measured paths are stamped later.
    if(e.shop&&depth<10.82){
      const band=Math.min(3.89,1.47+.48*depth)
      g.beginPath()
      g.moveTo(-w*.5-.415,depth-1.44)
      g.lineTo(w*.5+.415,depth-1.44)
      g.lineWidth=band*2
      g.strokeStyle=STONE
      g.stroke()
    }
    const sealed=depth>8.1&&!e.loading
    g.fillStyle=sealed?sealedAsphalt:STONE
    g.fillRect(-w*.5-.53,0,w+1.06,depth)
    if(detail&&!sealed)apronFinish(g,b,e)
    if(depth>4.12&&!e.loading){
      g.fillStyle=PATH
      g.fillRect(-w*.5-.53,0,w+1.06,2.28)
    }
    g.restore()
    if(e.loading)plant?.(e)
  }
}

// Separate the measured geometry from the paint canvas. The same inputs
// can be used to verify terrain contact and normals in a headless worker.
export function roadLayers(b,pad=2){
  const {cx,cz,region}=b,radius=b.size/2
  const items=[],kerbs=[],areas=[],ids=new Map(),pools=[]
  const close=(p,s,x,z,margin)=>{
    const area=pathBounds(p,s,x,z)
    return area.a<cx+margin&&area.b<cz+margin&&area.c>cx-margin&&area.d>cz-margin
  }
  for(const tile of region.near(cx,cz,radius+pad)){
    const {x,z}=tile
    const types=hardstandTypes(tile)
    const {areas:parking,aisles,sites,cuts}=parkingSurface(tile)
    for(const [,finish,p,holes] of tankYards(tile,siloYards(tile,sites))){
      if(close(p,.1,x,z,radius+pad))areas.push({x,z,p,k:7,finish,holes,parking:1})
    }
    for(let index=0;index<tile.a.length;index++){
      const [k,title,p,beach]=tile.a[index]
      if(![7,8,11,12,17].includes(k)||!close(p,.1,x,z,radius+pad))continue
      if(k===12||k===11){
        if(close(p,.1,x,z,radius))pools.push({k,p,x,z})
        continue
      }
      const cut=cuts?.[index]
      const finish=cut?.finish??(k===7?types[index]||0:0)
      areas.push({x,z,p,k,beach,finish,holes:cut?.holes,parking:parking[index]||0})
    }
    for(let j=0;j<tile.r.length;j++){
      const r=tile.r[j]
      const [id,k,w,lanes,flags,speed,name,p]=r
      if(flags&6||!close(p,.05,x,z,radius+pad+20))continue
      // Adjacent survey sheets clip the same way at different vertices.
      // A short collar can arrive before a full path (e.g. Manukau
      // Station). Keep the longest copy of each directed first segment.
      const tag=id+':'+(p[0]+x*20)+':'+(p[1]+z*20)+':'+(p[2]-p[0])+':'+(p[3]-p[1])
      const at=ids.get(tag)
      if(at!==undefined&&items[at].p.length>=p.length)continue
      const index=at??items.length
      ids.set(tag,index)
      items[index]={x,z,p,k,w:w*.01,lanes,flags,speed,name,id,road:isRoad(r),aisle:k===21&&!!aisles[j]}
      if(id===12263863&&laneStamp(r)===880530726)items[index].oxide=true
      if(k===9&&sealedCircuit(tile,r))items[index].serviceTar=true
      if(k===21&&(b.level<2||b.quality>0)){
        const crossing=kawanaCrossing(tile,r)
        if(crossing)items[index].crossing=crossing
      }
    }
    for(const rings of puhiRings(tile)){
      if(close(rings[0],.02,x,z,radius+pad))kerbs.push({x,z,rings})
    }
  }
  if(nearPuhiGate(cx,cz,radius+pad))puhiLot(items)
  return {items,kerbs,areas,pools}
}

// Keep the white stripe off the kerb and mulch, including trees owned
// by a neighbouring block. The fine 48 m stamp shares this same clip.
function parkingStripes(g,b,bays,pad){
  if(!bays.length)return
  let trim=false
  if(b.level<2)for(const p of parkingBeds(b,pad+2.67)){
    if(!trim){
      g.save()
      g.beginPath()
      g.rect(b.ox-pad-1,b.oz-pad-1,b.size+pad*2+2,b.size+pad*2+2)
      trim=true
    }
    g.save()
    g.transform(p.tx,p.tz,-p.tz,p.tx,p.x,p.z)
    parkingOutline(g,p,.144)
    g.restore()
  }
  if(trim)g.clip('evenodd')
  bayDividers(g,bays,deck.roadWhite)
  if(trim)g.restore()
}

function campbellReady(b){
  for(const m of b.region.houses(1381,-411,33))if(completedCampbell(m.r))return true
  return false
}

// Raised paths supply both the walking surface and the rendered deck.
// Preserve the grass or bank below instead of painting a second path.
function coveredPath(id){
  return id===7637900&&hamiltonFlights.length||hasHeadDeck(id)||tihiWay(id)||tihiDrive(id)||summitWay(id)||summitRoad(id)
}
export function raster(b,size,groundHeight=null){
  const {cx,cz,region,ox,oz}=b,radius=b.size/2
  const pad=2,span=b.size+pad*2,ppm=size/span
  const canvas=new OffscreenCanvas(size,size)
  const port=atPort(cx,cz,radius+pad)
  const trench=nearJunctionCut(cx,cz,radius+pad)
  const freight=atFreightPortal(cx,cz,radius+pad)
  const lambie=atLambie(cx,cz,radius+pad)
  const campus=b.level<2&&campusCut(cx,cz,radius+pad)
  const lorne=b.level<2&&lorneCut(cx,cz,radius+pad)
  const foyer=b.level<2&&campbellCut(cx,cz,radius+pad)&&campbellReady(b)
  const floors=b.level<2&&displayFloors(b,pad)
  const cuts=foyer||!!floors||lorne||campus||trench||freight||lambie||cutStations(cx,cz,radius+pad)
  const g=canvas.getContext('2d',{alpha:port||cuts,willReadFrequently:true})
  g.fillStyle=PASTURE;g.fillRect(0,0,size,size)
  g.setTransform(ppm,0,0,ppm,(pad-ox)*ppm,(pad-oz)*ppm)
  for(const tile of region.near(cx,cz,radius+pad))loadingPaint(g,tile,sealedAsphalt,STONE,b,pad)
  naturalCover(g,b,pad)
  deckPaving(g,b,pad)
  if(b.level<2)padPaving(g,b,pad)
  if(port)paintApron(g)
  g.lineCap='round';g.lineJoin='round'
  schoolCourts(g,b,pad,STONE)
  const {items,kerbs,areas,pools}=roadLayers(b,pad)
  // The moving 48 m mask has level 1 and the highest pixel density.
  // It must retain the close finish of the underlying entrance slab.
  const detail=!b.level||b.size<120
  const {plant,wide}=berms(g,b,radius+pad)
  const bays=[]
  for(const entry of areas){
    const {x,z,p,k,beach,finish,parking}=entry
    if(parking===2)bays.push(entry)
    g.beginPath();polygon(g,p,.1,x,z)
    g.fillStyle=k===8?(shorePaint[beach]||SAND):k===17||finish<0?STONE:finish>0||parking?sealedAsphalt:DRIVE
    if(entry.holes?.length){
      for(const ring of entry.holes)polygon(g,ring,.1,x,z)
      g.fill('evenodd')
      if(detail&&finish<0&&!parking){
        g.save()
        g.clip('evenodd')
        courtFinish(g,b,x,z,p)
        g.restore()
      }
    }else{
      g.fill()
      if(detail&&finish<0)courtFinish(g,b,x,z,p)
    }
  }
  const restoreWalks=b.level<2&&kerbs.length?edgeSeal(g,b,kerbs):null
  if(b.level<2||b.quality>0)hardstands(g,b,radius+pad,detail,plant)
  // Paint before the surveyed walkways, roads and specialty surfaces
  // so their entrances and dropped kerbs always take precedence.
  terracePaint(g,b,sealedAsphalt,PASTURE)
  parkingStripes(g,b,bays,pad)
  const court=courtNear(b,pad)
  if(court)courtPaint(g,court)
  gravelBeds(g,b,pad,GRIT)
  ridgePaving(g,b)
  riverGround(g,b,pad)
  rewaGround(g,b,pad)
  domainPaint(g,deck,b,pad)
  teamPaving(g,deck,b,pad)
  hockeyPaths(g,deck.concrete,b,pad)
  hockeyApron(g,deck.concrete,b,pad)
  loadingApron(g,deck.concrete,b,pad)
  sportPaving(g,b,pad)
  if(b.level<2)stationBed(g,b,PATH)
  trackMask(g,b)
  hamerPaint(g,b)
  paintPublic(g,b)
  anzacApron(g,b)
  airportPaint(g,b)
  if(nearAlbert(cx,cz,radius+pad)){
    // The rebuilt wall has footpaths on both levels of Albert Street.
    g.save()
    g.transform(ux,uz,nx,nz,bx,bz)
    g.fillStyle=PATH
    g.fillRect(-3.32,-2.07,108.08,4.954)
    g.restore()
  }
  westPaths(g,b)
  plazaPaint(g,b)
  lynnPaving(g,b)
  const paths=b.level<2?accessPaths(b,pad+1.76):[]
  if(paths.length)terraceLinks(g,b,paths)
  for(const path of paths)accessFinish(g,path,detail)
  for(const road of items)if(road.k===21){
    const item=road.crossing?{...road,p:road.crossing}:road
    const gravel=(item.flags>>10&3)===2
    const finish=driveFinish(item.id,item.k,item.flags,item.aisle)
    if(gravel)stroke(g,item,item.w,finish?.grass?PASTURE:GRIT)
    else if(item.aisle)stroke(g,item,item.w,sealedAsphalt)
    else if(detail)mappedAccess(g,item,false,finish)
    else stroke(g,item,item.w,finish?.mask??DRIVE)
    if(finish?.centre)trackInfill(g,item,finish.centre,b.region)
  }
  if(b.level<2){
    pathMargins(g,b,pad)
    pocketSurface(g,b,pad,detail,groundHeight,accessFinish)
  }
  restoreWalks?.()
  const pavedPaths=[]
  for(const item of items){
    if(item.id===945992104)continue
    if(coveredPath(item.id)||savagePath(item.id))continue
    const {k,w,flags,road}=item
    if(road){
      if(edenRoad(item.id))stroke(g,item,w+5.412,PATH)
      const side=footwaySides(flags)
      if(side&&k>=3&&k<=8){
        if(side&1)stroke(g,item,footwayWidth(item,1),PATH,[],w*.5+footwayOffset(item,1))
        if(side&2)stroke(g,item,footwayWidth(item,-1),PATH,[],-w*.5-footwayOffset(item,-1))
      }
      if(k===9&&(!item.name||flags&8)){
        if(ngaohoAisle(item.id))mappedAccess(g,item,true)
        else stroke(g,item,w,item.serviceTar?sealedAsphalt:(port&&yardAisle(item.id))||STONE)
      }
    }else if(item.oxide){
      // Oxide aggregate from the crossing walk to the Belvedere.
      stroke(g,item,w,STONE)
      stroke(g,item,w-.45,'#00e81c')
    }else if(k!==17&&k!==21&&item.id!==971777364){
      const gravel=(flags>>10&3)===2
      if(sealedPath(item.id,k,flags))pavedPaths.push(item)
      else stroke(g,item,w,gravel?GRIT:k===11?STONE:PATH)
    }
  }
  // Inferred concrete along a road can coincide with an explicitly
  // surveyed shared path. Resolve that overlap before painting the
  // carriageway, crossings and stop furniture, regardless of way order.
  for(const item of pavedPaths)stroke(g,item,item.w,bitumenPath)
  courtWalks(g,b,STONE)
  tihiGround(g,b,STONE)
  summitPaving(g,b)
  savagePaving(g,b)
  if(Math.abs(cx-1239)<radius+12&&Math.abs(cz-206)<radius+12)shelterApron(g,b,bitumenPath)
  gardenPaving(g,b,pad,PATH)
  gardenCourts(g,b,pad)
  ngaohoPaint(g,b)
  druryMarkings(g,b,pad,deck)
  bankPaint(g,deck,b,pad)
  villagePaint(g,deck,b,pad)
  millPaint(g,deck,b,pad)
  campusPaving(g,b,pad)
  glennPaving(g,b,pad)
  hallApron(g,b)
  whitakerApron(g,b)
  pembridgePaving(g,b)
  flatsPaving(g,b)
  officePaving(g,b)
  ficklingPaving(g,b,deck)
  atkinPaving(g,b)
  tamakiShoulder(g,b)
  // The last ring of street tiles is still visible through a long
  // downhill view. Keep the lane, stop line and median coverage here
  // until the distant orthophoto takes over.
  const signed=items.some(a=>a.k<=5||a.k===6&&a.speed>60||a.k===16)
  const paint=kerbs.length&&(b.level<2||signed)?markings(b):null
  if(paint){
    paint.islands(g)
    g.strokeStyle=PATH
    g.setLineDash([])
    for(const p of paint.stops){
      g.save()
      g.transform(p.tx,p.tz,p.nx,p.nz,p.kerbX,p.kerbZ)
      g.fillStyle=STONE
      // Continuous boarding and alighting apron. The shelter can step
      // back from the front door to avoid a crossing or a driveway.
      if(p.board?.pad){
        const [head,tail,depth]=p.board.pad
        g.fillRect(-tail,-.2,tail-head,depth+.2)
      }else{
        g.fillRect(-9.15,-.2,10.316,2.245)
        g.fillRect(-1.718,-.2,2.884,Math.max(2.83,p.offset+1.012))
      }
      if(p.shelter)g.fillRect(-p.along-2.03,-.2,4.06,p.depth+(p.compact?.804:1.189))
      g.restore()
    }
    for(const p of paint.cuts){
      g.lineWidth=p.width
      g.beginPath()
      g.moveTo(p.x-p.nx*.267,p.z-p.nz*.267)
      g.lineTo(p.x+p.nx*1.871,p.z+p.nz*1.871)
      g.stroke()
    }
  }
  // Clip the paint to the actual sealed surface. A split lane or an
  // approach arrow must never spill onto a garden on the far side.
  const sections=new Map()
  const shoulders=sealJunctions(g,b)
  if(region.bridges?.pakuranga?.size)pakurangaSeal(g,cx,cz,radius+pad,ASPHALT)
  crossingSurface(g,b)
  const weather=paint&&b.level<2&&weatherLayer(b,items,kerbs)
  for(const {x,z,rings} of kerbs){
    const key=x+':'+z
    if(!sections.has(key))sections.set(key,{x,z,paths:[]})
    sections.get(key).paths.push(...rings)
  }
  for(const {x,z,paths} of sections.values()){
    g.save()
    const owner=region.at(x+600,z+600)
    // Keep the walking-surface mask under the brick course, including
    // its boundary. Plain terra firma here would sprout grass roots.
    if(owner?.pavedCentres)for(const [u,v,r] of owner.pavedCentres){
      g.beginPath()
      g.arc(u,v,r,0,2*Math.PI)
      g.fillStyle=PATH
      g.fill()
    }
    // A collar around each surface keeps the filter footprint continuous
    // at a section boundary. Each mapped carriageway still has one owner.
    g.beginPath();g.rect(x-.012,z-.012,1200.024,1200.024);g.clip()
    g.beginPath()
    for(const p of paths){polygon(g,p,.02,x,z);g.closePath()}
    if(!weather){g.fillStyle=ASPHALT;g.fill('evenodd')}
    g.clip('evenodd')
    if(weather)weather(g)
    if(paint)lanes()
    centrePaint(g,x,z,b)
    turnPaint(g,owner,b)
    if(paint)recessMarks(g,owner,WHITE,b)
    reservedPaint(g,b)
    if(paint){
      paint.paint(g)
      princesPaint(g,b)
      crossingSurface(g,b,true)
    }
    g.restore()
  }
  function lanes(){
    const drawn=new Set(),sidePaint=new Set()
    g.lineCap='butt'
    for(const a of items){
      const {k,w,lanes,flags}=a
      if(k===1||region.motorways?.ids.has(a.id))continue
      if(k>6&&k!==16||k===6&&a.speed<61||flags&64)continue
      if(princeLane(a.id)||edenPaint(g,a))continue
      if(k===4||k===5){
        if(priorityLanes(g,a,roadLetters))continue
        shoulderPaint(g,a,sidePaint)
      }
      const urban=flags&128
      const {pitch,count,median,single}=lanesAcross(w,lanes,flags,a.name)
      if(median>0){
        for(const side of [-1,1])stroke(g,a,.1,WHITE,[],side*median)
        medianLine(g,a,median)
      }
      const seam=laneSeam(b,a,count,pitch)
      for(let j=1;j<count;j++){
        const mid=!single&&j===count*.5
        if(mid&&median>0)continue
        if(mid&&(k===4||k===5)&&surveyedDivider(g,a,dividerWidth,WHITE,false,drawn))continue
        stroke(g,a,dividerWidth,WHITE,dividerDash,(j-count*.5)*pitch,mid?null:seam)
      }
      if(a.speed>65||k<=2){
        for(const side of [-1,1])stroke(g,a,.118,WHITE,[],side*(w*.5-.42))
      }
      if(urban&&k<=5&&!(flags&16)&&flags&4096)for(const side of [-1,1]){
        stroke(g,a,.116,YELLOW,[1,1],side*(w*.5-.327))
      }
    }
  }
  lynnPaving(g,b,true)
  lornePaint(g,b)
  boardwalkPaint(g,b)
  puhiGatePaint(g,b)
  waddonPaint(g,b)
  courtMarkings(g,b)
  summitMarkings(g,b)
  formationPaint(g,b)
  airportPath(g,b)
  if(cuts)stationPaving(g,b)
  if(trench)junctionPaving(g,trackIndex(region.at(cx,cz)))
  if(freight)freightPaving(g)
  if(lambie)lambiePaving(g)
  if(campus)openCampus(g)
  if(lorne)openLorne(g)
  if(foyer)openCampbell(g)
  if(floors)openDisplays(g,floors)
  cutPaving(g,b)
  if(silverdaleNear(cx,cz,radius+pad))silverdalePaint(g)
  if(port){
    cementCircuit(g,b)
    yardBays(g,b)
    workshopPaint(g,b)
    openChannel(g)
  }
  const pixels=g.getImageData(0,0,size,size).data
  const mask=new Uint8Array(pixels.buffer)
  if(nearPuhiGate(cx,cz,radius+pad))paths.push(zebra)
  const strip=groundHeight||b.size<120?
    createKerbs(b,kerbs,mask,size,items,paths,paint?.cuts||[],groundHeight):0
  if(groundHeight)shoulderEdges(b,mask,size,groundHeight,shoulders)
  if(detail)surfaceDetails(b,items,mask,size,paint||{cuts:[],stops:[]},groundHeight,wide)
  return {mask,width:size,pad,strip}
}

export function gridSampler(b,heights,n,step,retention){
  const split=nearAlbert(b.cx,b.cz,b.size*.5+2)
  const sample=cutSampler(retention,heights,n)
  return (x,z)=>{
    if(split&&nearAlbert(x,z)&&Math.abs(across(x,z))<step*1.52)return b.ground(x,z)
    const u=(x-b.ox)/step,v=(z-b.oz)/step
    if(u<0||v<0||u>n-1||v>n-1)return groundAt(b,x,z)
    const i=Math.min(n-2,Math.floor(u)),j=Math.min(n-2,Math.floor(v))
    const k=i+j*n,s=u-i,t=v-j
    if(sample){
      const y=sample((j*(n-1)+i)*2+(s+t>1?1:0),u,v)
      if(y!==undefined)return y
    }
    return s+t<=1?heights[k]*(1-s-t)+heights[k+1]*s+heights[k+n]*t:
      heights[k+n+1]*(s+t-1)+heights[k+1]*(1-t)+heights[k+n]*(1-s)
  }
}

function parkingRows(b,height){
  const seen=new Set()
  for(const {x,z,tx,tz,width,depth,painted} of forecourtBays(b.region,b.cx,b.cz,b.size*.5)){
    if(painted)continue
    const pos=(u,v,h=.141)=>{
      const a=x+tz*u+tx*v,c=z-tx*u+tz*v
      return [a,height(a,c)+h,c]
    }
    const half=width*.5,d=depth*.5
    for(const u of [-half,half]){
      const [a,,c]=pos(u,0)
      const key=Math.round(a*100)*33554432+Math.round(c*100)
      if(seen.has(key))continue
      seen.add(key)
      const n=b.level?2:6
      for(let i=0;i<n;i++){
        const l=-d+i*depth/n,r=l+depth/n
        b.face('stripe',0xe3dfce,pos(u-.046,l),pos(u-.046,r),pos(u+.046,r),pos(u+.046,l))
      }
    }
    if(b.level)continue
    const v=d-.48
    const [a,y,c]=pos(0,v,.132)
    const tilt=Math.atan((pos(.764,v)[1]-pos(-.764,v)[1])/1.528)
    b.at(a,y,c,Math.atan2(tx,tz),()=>{
      b.box(0,.047,0,1.534,.142,.18,0xbcb9a8,'kerb',.72)
      b.box(0,.114,0,1.504,.039,.137,0xd1cebf,'kerb')
      for(const s of [-1,1])b.box(s*.513,.133,0,.035,.009,.043,0x696969,'metal')
    },0,tilt)
  }
}

export function paving(b){
  const {level,size,quality}=b
  const res=level===0?[768,1536,2048][quality]:level===1?[288,576,768][quality]:[128,192,256][quality]
  // A shared grid for asphalt and verge, with true raised cut kerbs.
  // All levels agree exactly at the DEM grid points.
  const step=groundStep(b)
  const count=size/step,side=count+1
  const vertices=side*side
  const heights=new Float32Array(vertices)
  const tint=new Uint16Array(vertices)
  const n=side
  let min=Infinity,max=-Infinity
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=b.ox+i*step,z=b.oz+j*step,k=j*n+i
    const tile=b.region.at(x,z)??b.region.at(x-.001,z-.001)
    const h=apronVertex(x,z,meshVertex(b,x,z,step),step)
    heights[k]=h
    min=Math.min(min,h);max=Math.max(max,h)
    if(tile){
      const a=Math.min(149,Math.max(0,Math.floor((x-tile.x)/8)))
      const c=Math.min(149,Math.max(0,Math.floor((z-tile.z)/8)))
      tint[k]=tile.colour[a+c*150]
    }
  }
  if(level===1)stairSurface(b,heights,n,step)
  // Central derivatives at the perimeter read beyond the block. Relying
  // on face normals here leaves a bright grid across sunlit banks.
  const slopes=new Int16Array(vertices*2)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*n+i
    const x=b.ox+i*step,z=b.oz+j*step
    const get=(a,c,d)=>d>=0?heights[d]:apronVertex(x+a*step,z+c*step,meshVertex(b,x+a*step,z+c*step,step),step)
    const dx=(get(-1,0,!i?-1:k-1)-get(1,0,i+1===n?-1:k+1))/(2*step)
    const dz=(get(0,-1,!j?-1:k-n)-get(0,1,j+1===n?-1:k+n))/(2*step)
    slopes[k*2]=clamp(Math.round(dx*1024),-32767,32767)
    slopes[k*2+1]=clamp(Math.round(dz*1024),-32767,32767)
  }
  const retention=retain(b,heights,slopes,n,step)
  courtSurface(b,heights,n,step)
  const height=gridSampler(b,heights,n,step,retention)
  if(level<2)portRails(b,height,step)
  const {mask,pad,width}=raster(b,res,level===0&&height)
  if(level===0)crossingEdges(b,height)
  if(level===0)raisedTables(b,height)
  if(level===0)terraceDetails(b,height)
  if(level<2&&b.ox<=3492&&b.ox+size>3360&&b.oz<=4438&&b.oz+size>4415)oxideApproach(b,height)
  if(level<2)ngaohoBays(b,(q,col,h)=>streetPanel(b,height,step,q,col,h))
  if(level<2)parkingRows(b,height)
  villageRules(b,(q,col,h)=>streetPanel(b,height,step,q,col,h))
  if(level<2)schoolStairs(b)
  if(silverdaleNear(b.cx,b.cz,b.size*.5))silverdaleMesh(b)
  if(depotNear(b.cx,b.cz,b.size*.5))depotMesh(b)
  if(level<2&&b.covers(campbellSteps.x,campbellSteps.z))campbellStairs(b)
  if(level<2)hamerLanes(b,height)
  const cleared=b.region.motorways?excavate(b,b.region.motorways,mask,width,heights,n,step,retention&&height):0
  const fringe=strand(b)
  outcrops(b,height,mask,width,pad,fringe)
  const ledges=shoreCuts(b,n,step,height,retention)
  return {mask,width,pad,heights,slopes,n,step,tint,min,max,cleared,retention,strand:fringe,ledges}
}

// The bare-earth source still contains tunnel roofs and portal headwalls.
// Carve a clearance volume, not a hole through every layer above the route.
// Use exactly the two elevation triangles seen by the renderer. An intact
// lawn 8 m above the carriageway remains intact when viewed from overhead.
export function excavate(b,m,mask,res,heights,n,step,splitHeight=null){
  const scale=res/(b.size+4)
  const ox=b.ox-2,oz=b.oz-2
  const value=(x,z)=>{
    const u=clamp((x-b.ox)/step,0,n-1.0000001),v=clamp((z-b.oz)/step,0,n-1.0000001)
    const l=Math.floor(u),r=Math.floor(v),k=r*n+l,s=u-l,t=v-r
    return s+t<=1?heights[k]*(1-s-t)+heights[k+1]*s+heights[k+n]*t:
      heights[k+n+1]*(s+t-1)+heights[k+1]*(1-t)+heights[k+n]*(1-s)
  }
  const opened=new Set()
  const fog=1/scale
  let count=0
  const triangle=(p,q,r,entry,exit,clearance,portal)=>{
    const x0=p[0],z0=p[2],dx=q[0]-x0,dz=q[2]-z0,ex=r[0]-x0,ez=r[2]-z0
    const det=dx*ez-ex*dz
    if(Math.abs(det)<.001)return
    const s0=Math.max(0,Math.floor((Math.min(x0,q[0],r[0])-ox)*scale))
    const t0=Math.max(0,Math.floor((Math.min(z0,q[2],r[2])-oz)*scale))
    const s1=Math.min(res-1,Math.ceil((Math.max(x0,q[0],r[0])-ox)*scale))
    const t1=Math.min(res-1,Math.ceil((Math.max(z0,q[2],r[2])-oz)*scale))
    for(let j=t0;j<=t1;j++){
      const z=oz+(j+.5)*fog
      for(let i=s0;i<=s1;i++){
        const x=ox+(i+.5)*fog
        const u=((x-x0)*ez-(z-z0)*ex)/det
        const v=((z-z0)*dx-(x-x0)*dz)/det
        if(u<-.002||v<-.002||u+v>1.002)continue
        const sample=(j*res+i)*4
        const y=p[1]+u*(q[1]-p[1])+v*(r[1]-p[1])
        const h=(splitHeight||value)(x,z)-y
        if(h>clearance)continue
        // The terrain at a headwall can rise several metres inside a
        // single triangle. Hide the entire transition under the physical
        // strip to avoid an intermittent row of spikes across the road.
        if(portal&&h>-.65){
          mask[sample+3]=0
          count++
          continue
        }
        if(h<-.195)continue
        // Keep a continuous roadbed beneath shallow margins and caps.
        // Painting only the lower asphalt band there prevents a raised
        // footpath cutting through the lane and a slit beside its edge.
        if(h<-.012||h<.167&&(entry&&joinWeight(entry,x,z)>0||exit&&joinWeight(exit,x,z)>0)){
          if(mask[sample]<144){
            mask[sample]=255
            mask[sample+1]=mask[sample+2]=0
          }
          continue
        }
        mask[sample+3]=0
        count++
      }
    }
  }
  const side=(a,l)=>[a.x+a.nx*l,a.y+.052+a.bank*l,a.z+a.nz*l]
  for(let x=b.ox-15;x<=b.ox+b.size+15;x+=30)for(let z=b.oz-15;z<=b.oz+b.size+15;z+=30){
    for(const seg of m.near(x,z)||[]){
      if(seg.street||opened.has(seg))continue
      opened.add(seg)
      const {a,b:c}=seg
      if(Math.min(a.lift,c.lift)>3.92)continue
      if(Math.max(a.lift,c.lift)< -11.6)continue
      const l=side(a,-a.right-.023),r=side(c,c.left+.023)
      const {entry,exit,openAtStart,openAtEnd,length}=seg.route
      // The unroofed cut beyond a portal can still have near-vertical
      // banks high enough to be confused with a tunnel roof. Only the
      // surveyed covered section needs to preserve the soil above it.
      const open=openAtStart&&a.len<17||openAtEnd&&length-c.len<17
      // The grilles themselves form the roof inside an open daylight
      // well. A second draped lid would block its openings from above.
      const daylight=a.gallery&&c.gallery
      const clearance=daylight?9.24:open?8.36:5.612
      const portal=daylight||open||a.roof&&c.roof
      triangle(l,side(c,-c.right-.023),r,entry,exit,clearance,portal)
      triangle(l,r,side(a,a.left+.023),entry,exit,clearance,portal)
    }
  }
  return count
}
