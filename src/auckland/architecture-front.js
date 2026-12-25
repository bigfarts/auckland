// One deterministic entrance layout for the house, drive, letterbox and garden.
// All coordinates returned here are in regional metres, including across sheets.
import {ridgeSite} from './architecture-ridge-plan.js'
import {bandSite} from './architecture-bandstands-plan.js'
import {corners,edges} from './roofs.js'
import {clamp,noise,within} from './world.js'
import {evidence} from './architecture-evidence.js'
import {neighbourhood} from './architecture-epochs.js'
import {localStock} from './architecture-stock.js'
import garageSides from './architecture-garage-data.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {adjoiningShells} from './architecture-opening-clearance.js'
import {countedHome} from './architecture-counted-floors.js'
import {newDevelopment} from './architecture-renewed.js'
import {storeySurvey} from './architecture-stepped-plan.js'
import {garageRow} from './architecture-garage-rows.js'
import {yardOpening} from './architecture-yard-opening.js'
import {gardenEntry} from './architecture-garden-entry.js'
import {padOpening} from './architecture-pad-openings.js'
import {drivewayEntry} from './architecture-driveways.js'
import {laneEntry} from './architecture-lane-entries.js'
import {surveyedYard} from './streetscape-yard-survey.js'
import {courtStair} from './architecture-court-stair.js'
import {courtyardEntry} from './architecture-courts.js'
import {entryPositions} from './architecture-threshold.js'
import {placement,placementEdge} from './architecture-placement.js'
import {entranceModel} from './architecture-entry-facets.js'
import {facadeModel} from './architecture-primary.js'
import {localCharacter,characterPeriod,characterDetails} from './architecture-character.js'
import {commercialUse} from './architecture-retail-use.js'
import {publicShell} from './architecture-public-data.js'
import {storagePlan} from './coastal-storage-plan.js'
import {boatSurvey} from './coastal-boatshed-plan.js'
import {registeredElevation,screenedPanel} from './architecture-band-plan.js'
import {tracedEntries} from './architecture-band-entries.js'
import {addressRow} from './architecture-rowhouses.js'
import {hasEntry} from './architecture-entrances.js'
import {measuredSides,sampledTones,windowBlocksEntry} from './architecture-street-cladding.js'

const indices=new WeakMap()
export function *addresses(region,x,z,r){
  for(const s of region.near(x,z,r)){
    let cells=indices.get(s)
    if(!cells){
      cells=new Map()
      for(const [u,v,number,street,suburb] of s.d||[]){
        const key=Math.floor(u/32)*64+Math.floor(v/32)
        if(!cells.has(key))cells.set(key,[])
        cells.get(key).push({x:s.x+u,z:s.z+v,number,street,suburb})
      }
      indices.set(s,cells)
    }
    for(let i=Math.floor((x-r-s.x)/32);i<=Math.floor((x+r-s.x)/32);i++)
      for(let j=Math.floor((z-r-s.z)/32);j<=Math.floor((z+r-s.z)/32);j++){
        const list=cells.get(i*64+j)
        if(list)yield* list
      }
  }
}
const street=a=>a.k>2&&a.k<=9&&!(a.flags&6)
function address(region,m){
  let best=null,dist=Infinity
  for(const a of addresses(region,m.x,m.z,26)){
    const d=Math.hypot(m.x-a.x,m.z-a.z)
    if(d>25)continue
    const inside=d<23&&within(m.r[1],a.x-m.s.x,a.z-m.s.z,.1)
    const cost=inside?d-23:d
    if(cost<dist){dist=cost;best=a}
  }
  return best
}

// Read the regional evidence directly. The address is used to face the
// correct road and label the front door, never to select an architecture.
const ramp=(value,a,b)=>clamp((value-a)/(b-a),0,1)
function period(m){
  const [, , ,wall,peak,,kind,n,style]=m.r
  if(kind===9)return 'shed'
  const surveyed=registeredElevation(m.r)
  if(surveyed)return surveyed.period
  const home=countedHome(m.r)
  if(home)return home.period
  if(newDevelopment(m.r))return kind===2?'terrace':'modern'
  if(n>3||wall>92||style===0&&wall>51)return 'modern'
  const r=noise(m.x,m.z,m.id+261),tile=noise(m.x,m.z,m.id+629)
  const q=evidence(m)
  const family=localCharacter(m.x,m.z)
  if(family){
    const prior=characterPeriod(m,family,q.pitch,q.red,r,tile)
    if(prior)return prior
  }
  const stock=localStock(m.x,m.z)
  const epoch=neighbourhood(m.x,m.z)
  const age=epoch?(epoch-1)%5+1:0
  const pitched=style===1||style===2
  // Broad development period, repeated multi-unit plans and the
  // neighbouring mix of modern forms support infill and terrace forms.
  const growth=age===5?1:age===4?.84:age===3?.384:0
  const development=growth*(epoch>5&&kind===1?.414+.578*ramp(q.infill,.142,.531):.927)
  const compact=kind===2||Math.min(m.c-m.a,m.d-m.b)<9.4
  const renewal=ramp(stock.recent,.282,.553)*ramp(q.infill,.26,.558)
  const recent=Math.max(development,renewal*.774)
  if(n>=2&&compact&&r<recent*.622)return 'terrace'
  if(r<recent*(.649+.213*q.infill))return 'modern'
  if(!pitched)return r<.524+recent*.286?'modern':'bevel'
  // Distinguish groups of tall narrow timber houses from later, lower
  // roofs. An isolated chimney or ridge can indicate an older survivor
  // within recent development, but neither attribute fixes its date.
  const cluster=ramp(stock.old,.508,.659)
  const stockWeight=family&&family!==5?.956:cluster
  const context=age===1?1:age===2?.394:age===0?.337:.154
  const survivor=ramp(q.heritage,.733,.922)*(.279+(q.chimney?.349:0))
  const probability=clamp(.019+Math.max(stockWeight*context*.919,survivor)+
    .065*stockWeight*(q.heritage-.438)-.144*renewal,0,.963)
  if(wall>=24&&peak-wall>=9&&r<probability){
    const p=clamp((q.pitch-.279)*1.944+.048+.152*stockWeight+
      (peak>68&&n<=2?.107:0)-(q.red?.17:0),.113,.97)
    return tile<p?'villa':'bungalow'
  }
  if(kind===2&&r<.66&&(n>=2||Math.max(m.c-m.a,m.d-m.b)>24))return 'terrace'
  if(recent<.461&&wall>29&&peak-wall>17&&r<.118)return 'bungalow'
  const modest=n<=2&&age===1&&stock.recent<.346&&q.infill<.347&&q.area<197
  if(modest&&r<.637)return tile<(q.red?.512:.263)?'brick':tile<.902?'bevel':'modern'
  if(tile<(q.red?.574:.384))return 'brick'
  return tile<.789?'bevel':'modern'
}

// A residential footprint may include an upper return or a stepped
// extension on a steep section. Keep it in the domestic model unless
// the additional survey levels describe a large or named civic building.
export function dwelling(r){
  if(r[6]!==1&&r[6]!==2)return false
  if(ridgeSite(r)||bandSite(r)||publicShell(r)||commercialUse(r)||boatSurvey(r))return false
  if(!r[10]?.length)return true
  if(typeof r[9]==='string'&&/school|hall|offices?|church|temple|hotel|lodge|gallery|centre|apartments|college|club|museum|health|hospital/i.test(r[9]))return false
  return r[3]<=110&&r[10].every(level=>level[0]<=165)
}

export function housePeriod(region,m){
  return period(facadeModel(m))
}

function bestWall(lines,near){
  if(!near)return lines.reduce((a,c)=>a&&a.w>c.w?a:c,null)
  let best=null,score=-Infinity
  const {tx,tz}=near.road
  for(const e of lines){
    const dx=near.x-e.cx,dz=near.z-e.cz
    const d=Math.max(.1,Math.hypot(dx,dz))
    const facing=(dx*e.nx+dz*e.nz)/d
    const alignment=Math.abs(e.nx*tz-e.nz*tx)
    const weight=facing*6.2+alignment*2.4+Math.min(8,e.w)*.53-d*.091
    if(weight>score){score=weight;best=e}
  }
  return best
}
function opening(e,t,w){
  const {nx,nz}=e
  return {x:e.cx+nz*t,z:e.cz-nx*t,nx,nz,t,w}
}
// The full bank shares one vehicle approach. Fit each roller separately
// against the grade. Reject the whole arrangement if an opening would
// slide along the wall or lose its original lane or headroom.
function parkingRow(region,m,lines,record){
  const {face,count,way,drive,leaf}=record
  const front=lines[face]
  const {cx,cz,w}=front
  const near=region.roadAt(cx,cz,20,a=>a.id===way&&street(a),true)
  if(!near)return
  const step=(w-.31)/count,width=Math.min(2.73,step-.363)
  const shutters=[]
  for(let k=0;k<count;k++){
    const t=(k+.5-count*.5)*step
    const preferred=opening(front,t,width)
    const fit=entryPositions(region,m,lines,front,null,preferred,'shed',null)
    const g=fit.garage
    if(fit.front!==front||!g||g.w!==width||Math.abs(g.t-t)>.001||m.r[3]*.1-g.y<1.97)return
    shutters.push({...g,leaf})
  }
  // A shared slab needs a single level sill. Allow a gentle fall to
  // the footpath but reject banks that would need a step between bays.
  const y=Math.max(...shutters.map(g=>g.y))
  if(shutters.some(g=>y-g.y>.08))return
  for(const g of shutters)g.y=y
  const garage={...opening(front,0,w-.44),y}
  return {front,garage,shutters,drive,near,door:null,period:'shed',street:near.road.name,number:'',suburb:''}
}

// A rear row alongside the same access can be closer to a different
// named street. These inferred entrances face the open, surveyed side
// of the court. They are not surveyed door locations. Check the earlier
// choice too, so a new entrance or garage observation takes precedence.
// ID, plan, previous wall, court wall, speculative shutter, free cm,
// optional count of homes under one roof, optional shared lane.
const courtDoors=[
  // Bent access. Vehicle wall, offset, clear width and the signed
  // address position in sheet decimetres. The yard owns the crossing.
  [-698191194445,4261241756,13,7,0,0,0,0,[5,0,4.71,5776,8446]],
  [-709215321840,3612174853,8,0,1,0,0,1567833441],
  [-709215330238,2645895807,0,0,0,0,0,1567833441],
  [-709215339834,1988264825,6,2,0,0,0,1567833441],
  [-709215348232,1022662025,5,0,0,0,0,1567833441],
  [-709215357829,3570316437,3,0,1,0,0,1567833441],
  [-708699813603,4008747844,11,0,1,0,4],
  [-708699806428,3572204712,10,0,0,0,4],
  [-1452998574,1833436300,1,0,0,79],
  [-1424760521,2504596633,1,3,0,0],
  [-1424760520,258471204,1,3,0,0],
  [-1424760519,3218154695,1,3,0,0],
  [-1424760517,1045724650,1,3,0,0],
  [-1424760516,3130195910,1,3,0,0],
  [-1424760515,3249528806,0,1,1,0],
  [-1424760514,1216317240,3,1,0,0],
  [-1424760513,3263256898,0,1,0,0]
]
function courtSide(region,m,lines,kind,neighbours,prior,address){
  const q=courtDoors.find(row=>row[0]===m.id)
  if(!q||q[1]!==structureStamp(m.r)||lines[q[2]]!==prior.front||
    !prior.door||prior.door.observed||!!prior.garage!==!!q[4]||
    prior.garage&&!prior.garage.inferred||hasEntry(m)||measuredSides(m)||sampledTones(m))return
  const front=lines[q[3]]
  if(!front||front.w<2.87)return
  const door={...opening(front,0,1.075),inferred:true}
  const fit=entryPositions(region,m,lines,front,door,null,kind,neighbours)
  if(fit.front!==front||!fit.door||fit.door.t!==0||fit.door.head-fit.door.y<2.21)return
  if(q[5])fit.courtDepth=q[5]*.01
  if(q[6])fit.courtCount=q[6]
  if(q[7]){
    const d=fit.door,lane=region.roadAt(d.x,d.z,6,r=>r.k===21&&r.id===q[7],true)
    if(!lane||(lane.x-d.x)*d.nx+(lane.z-d.z)*d.nz<.98*lane.d)return
    fit.courtLane=lane
  }
  if(q[8]){
    // A service court may turn twice on the way to the actual named
    // street. Require both ends of the drive before changing either
    // opening. Do not increase the normal road search radius.
    const [j,t,w,x,z]=q[8],e=lines[j]
    if(!e||e===front||!address||Math.round((address.x-m.s.x)*10)!==x||
      Math.round((address.z-m.s.z)*10)!==z||Math.abs(t)+w*.5+.25>e.w*.5)return
    const wing=entryPositions(region,m,lines,e,null,opening(e,t,w),kind,neighbours)
    if(wing.front!==e||!wing.garage||wing.garage.w!==w||Math.abs(wing.garage.t-t)>.005)return
    const court=surveyedYard(region,m,{...fit,wing})
    if(!court?.drive||court.road.name!==address.street)return
    const near=region.roadAt(court.x,court.z,9,r=>r.r===court.road.r,true)
    if(!near)return
    wing.driveway=near.road.id
    fit.wing=wing
    fit.courtDrive={near,kerb:{x:court.x,z:court.z}}
  }
  return fit
}

// A shared roof can have road-facing paths at the ends of each unit,
// even where the closest named road runs past an adjacent gable. The
// path estimates a door station. Keep tagged entrances authoritative.
function sharedApproach(region,m,lines,near,kind,neighbours){
  if(m.r[6]!==2||!near||!newDevelopment(m.r))return
  const target=storeySurvey(m.r)?.sections.sharedWalk
  if(!target||hasEntry(m)||measuredSides(m))return
  const [index,offset]=target,e=lines[index]
  if(!e||e.w*.5<Math.abs(offset)*.01+.748)return
  const door={...opening(e,offset*.01,1.075),inferred:true}
  const fit=entryPositions(region,m,lines,e,door,null,kind,neighbours)
  if(fit.front===e&&fit.door&&Math.abs(fit.door.t-door.t)<.01)return fit
}

const layouts=new WeakMap()
export function frontage(b,m,lines=undefined){
  if(ridgeSite(m.r)||bandSite(m.r)||boatSurvey(m.r)||storagePlan(m.r))return null
  let cache=layouts.get(b)
  if(!cache)layouts.set(b,cache=new Map())
  if(cache.has(m.id))return cache.get(m.id)
  m=entranceModel(m)
  lines??=edges(corners(m.r[1],m.s))
  if(!lines.length)return null
  const region=b.region
  const row=m.r[6]===9&&garageRow(m.r)
  if(row){
    const layout=parkingRow(region,m,lines,row)
    if(layout){cache.set(m.id,layout);return layout}
  }
  const a=address(region,m)
  let near=region.roadAt(m.x,m.z,52,street)
  if(near&&a?.street&&a.street!==near.road.name&&Math.hypot(m.x-a.x,m.z-a.z)<16){
    const byName=region.roadAt(m.x,m.z,Math.min(36,near.d+13),r=>street(r)&&r.name===a.street)
    if(byName)near=byName
  }
  const origin=placement(m.r)
  if(origin)for(const e of lines)e.seedEdge=placementEdge(origin,e)
  const front=bestWall(lines,near)
  const {cx,cz,nx,nz,w}=front
  const road=near?.road
  const kerb=near?{x:near.x+Math.sign(near.side)*road.tz*road.half,z:near.z-Math.sign(near.side)*road.tx*road.half}:null
  const source=facadeModel(m)
  const kind=period(source)
  const treatment=characterDetails(source,kind)
  const shed=kind==='shed',villa=kind==='villa',bungalow=kind==='bungalow'
  const modern=kind==='modern'||kind==='terrace'
  let door=null,garage=null
  if(shed){
    if(w>2.76&&m.r[3]>20)garage=opening(front,0,Math.min(w-.45,4.9))
  }else if(w>1.79){
    const seed=front.seedEdge??front
    const size=villa?1.24:1.075
    const drive=w>5.75&&!villa&&!bungalow?region.roadAt(cx+nx*2.4,cz+nz*2.4,6,r=>r.k===21):null
    let side=drive?Math.sign((drive.x-cx)*nz-(drive.z-cz)*nx)||1:noise(seed.cx,seed.cz,m.id+6)<.5?-1:1
    const hasGarage=!villa&&!bungalow&&w>5.75&&m.r[3]>=25&&!countedHome(m.r)&&
      noise(seed.cx,seed.cz,m.id+3)<(drive?.87:modern?.53:kind==='brick'?.23:.08)
    let t=0
    if(hasGarage){
      // A single surveyed crossing can identify the side of an inferred
      // bay. Never override an explicit driveway, another footprint or a
      // house type that would not have a garage in the first place.
      const zone=!drive&&m.r[6]===1&&garageSides.get(m.id)
      if(zone&&Math.abs(zone)===structureStamp(m.r))side=Math.sign(zone)
      const span=w>=9.7&&noise(seed.cx,seed.cz,m.id+86)<.61?4.92:2.65
      garage=opening(front,side*(w*.5-span*.5-.42),span)
      if(!drive&&!zone)garage.inferred=true
      t=-side*clamp(span*.5-w*.11+.59,0,(w-size)*.5-.35)
    }else if(!treatment.cottage&&w>5.56&&(!villa||noise(seed.cx,seed.cz,m.id+29)<.47)){
      t=side*Math.min(w*(bungalow?.26:.18),2.8)
    }
    door=opening(front,t,size)
    door.inferred=true
  }
  const no=a&&(a.street===road?.name||!road)&&Math.hypot(a.x-m.x,a.z-m.z)<Math.hypot(m.c-m.a,m.d-m.b)*.5+11
  const neighbours=shed?null:adjoiningShells(region,m,m.r[2]*.1)
  const court=m.r[6]===1&&(m.id>0||m.id< -1e11)&&courtyardEntry(region,m,lines,front,near,door,kind,neighbours)
  let fitted=court||sharedApproach(region,m,lines,near,kind,neighbours)||
    entryPositions(region,m,lines,front,door,garage,kind,neighbours)
  if(!court&&newDevelopment(m.r))fitted=courtSide(region,m,lines,kind,neighbours,fitted,a)||fitted
  const result={...fitted,...treatment,neighbours,near,kerb,period:kind,
    number:no?a.number:'',street:road?.name||a?.street||'',suburb:a?.suburb||''}
  // A shared access can run behind homes numbered from another
  // road. Use only the civic point enclosed by this exact plan.
  if(fitted.courtLane&&a?.street&&within(m.r[1],a.x-m.s.x,a.z-m.s.z,.1)){
    result.number=a.number
    result.street=a.street
  }
  if(fitted.courtDrive)Object.assign(result,fitted.courtDrive,{number:a.number,street:a.street})
  if(a)addressRow(region,m,result,lines,addresses)
  drivewayEntry(region,m,lines,result)
  tracedEntries(region,m,result,lines)
  if(result.garage&&m.r[6]===9)yardOpening(region,m,result,lines)
  else if(result.garage)gardenEntry(region,m,result,lines)
  if(result.garage||m.r[6]===1)padOpening(region,m,result,lines)
  if(result.garage?.inferred&&!result.court&&!result.slab){
    // A stamped ground-floor light rules out an inferred door and
    // apron at the same opening. Preserve every measured access.
    const {front,garage}=result
    const sides=measuredSides(m)
    if(sides&&windowBlocksEntry(sides,front,garage.t,garage.w)){
      result.garage=null
      result.gardenFront=true
    }else if(screenedPanel(m,front))result.garage=null
  }
  if(m.r[6]===1)courtStair(region,m,result,lines)
  laneEntry(region,m,result,lines,a)
  cache.set(m.id,result)
  return result
}
