import {gateSpans} from './architecture-lloyd-gate.js'
import {lloydSpans} from './architecture-lloyd-plan.js'
import {hockeySpans} from './architecture-hockey-centre-plan.js'
import {spencer} from './architecture-spencer-plan.js'
import {sentinel} from './architecture-takapuna-plan.js'
import {gardens} from './architecture-kowhai-plan.js'
// A historical page can contain the old mass even when the current
// walking sheet has a different outline, building class or fitted roof.
// Register one exact span per building, regardless of how many of those
// sources changed. Never discover a building from its new centre.
import {baySpans} from './architecture-open-bays-data.js'
import {renewOutlook,passageOutlook,rebuiltOutlook} from './architecture-renewed.js'
import {siloDirect,siloRanges} from './architecture-silo-plan.js'
import {loaderSite} from './architecture-loader-plan.js'
import {workshopSpans} from './architecture-port-workshop-plan.js'
import {cargoSpans} from './architecture-port-office-plan.js'
import {stationSpans} from './architecture-straddle-plan.js'
import {forkSpans} from './architecture-forklifts-plan.js'
import {annexSite} from './architecture-annex-plan.js'
import {eastportSky} from './architecture-eastport-plan.js'
import {inferenceRanges} from './architecture-inferred-data.js'
import {ridgeSpans} from './architecture-ridge-plan.js'
import {inferredGroups} from './architecture-inferred-groups-data.js'
import {tankRanges} from './architecture-tank-plan.js'
import {facetPages} from './architecture-facet-data.js'
import {extraFacetPage,extendedFacetPage} from './architecture-extra-facets.js'
import {cellFacetPage,garageFacetPage,pairedFacetPage} from './architecture-cell-facets.js'
import {refitRanges} from './architecture-refit-data.js'
import {fallRanges} from './architecture-fall-data.js'
import {bayRanges} from './architecture-bay-data.js'
import {warehouseRanges} from './architecture-warehouse-data.js'
import {shopSpans} from './architecture-shop-sections.js'
import {rowRanges} from './architecture-row-pitch-data.js'
import {fittedSpans} from './architecture-tint-volumes-data.js'
import {ringSpans} from './architecture-ring-data.js'
import {bandSpans} from './architecture-band-index.js'
import {pavilionRanges} from './architecture-pavilion-plan.js'
import {airlinkRanges} from './architecture-airlink-plan.js'
import {applyIdentities,identityRanges,coveredOutlook} from './architecture-identity.js'
import {lowerWings} from './architecture-lower-wings.js'
import {daldySpan,replaceDaldy} from './architecture-daldy-plan.js'
import {grahamSpan} from './architecture-party-plan.js'
import {nathanSpans} from './architecture-nathan-plan.js'
import {domusSpans} from './architecture-domus-plan.js'
import {loxley} from './architecture-loxley-plan.js'
import {northbridge} from './architecture-northbridge-plan.js'
import {slabOutlook} from './architecture-slab-additions.js'
import {mill} from './architecture-mahunga-mill-plan.js'
import {mahunga} from './architecture-mahunga-plan.js'
import {riverheadSpans,playgroundSpans} from './architecture-riverhead-plan.js'
import {schoolSpans} from './architecture-rewa-plan.js'
import {kawana} from './architecture-kawana-plan.js'
import {storageRanges} from './coastal-storage-data.js'
import {shedSpans} from './coastal-boatshed-plan.js'
import {groundRanges} from './architecture-ground-data.js'
import {plazaRanges} from './architecture-plaza-data.js'
import {estateRanges} from './architecture-estate-data.js'
import {infieldRanges} from './architecture-infield-data.js'
import {victoriaRanges} from './architecture-victoria.js'
import {pitchRanges} from './architecture-pitch-data.js'
import {routeRanges} from './architecture-route-data.js'
import {venueRanges} from './architecture-venue-data.js'
import {commonsRanges} from './architecture-commons-data.js'
import {fieldRanges} from './architecture-field-data.js'
import {terraceRanges} from './architecture-compact-terraces.js'
import {streetRanges} from './architecture-street-openings.js'
import {pavingRanges} from './architecture-paving-data.js'
import {garageReturnRanges} from './architecture-garage-returns.js'
import {garageRanges} from './architecture-garage-row-data.js'
import {laneRanges} from './architecture-lane-data.js'
import {pathCrownRanges} from './architecture-path-crown-data.js'
import {restorePathCrowns} from './architecture-path-crowns.js'
import {crownRanges} from './architecture-crown-data.js'
import {overheadRanges} from './architecture-overhead-data.js'
import {accessRanges} from './architecture-access-data.js'
import {retiredRanges} from './architecture-overlap-data.js'
import {registeredPages} from './architecture-registration-data.js'
import {shapeHash} from './architecture-clearance.js'
import {applyInstitution} from './architecture-institution-use.js'
import {applyPublicRoofs,publicRoofSpans} from './architecture-public-roofs.js'
import {applyReconciliation} from './architecture-reconcile.js'
import {infillPage,alignmentPage,offsetPage,readRegistration} from './architecture-infill.js'

export function surveyBuildings(i,j,rows){
  // Sparse array slots acquire nulls in JSON, notably before slot 14
  // (a recovered ridge). The builder expects lists for tiers and holes.
  for(const r of rows)if(r.length>10){
    r[9]??=''
    r[10]??=[]
    r[11]??=[]
  }
  restorePathCrowns(i+'_'+j,rows)
  applyInstitution(i,j,rows)
  applyPublicRoofs(i,j,rows)
  applyReconciliation(i,j,rows,true)
  applyIdentities(i,j,rows,true)
  lowerWings(i,j,rows,true)
  siloDirect(i,j,rows)
  if(i===1&&j===-2)eastportSky(rows)
  if(i===1&&j===-7){
    sentinel.replaceSky(rows)
    spencer.replaceSky(rows)
  }
  if(i===0&&j===-2)replaceDaldy(rows)
  return rows
}

export function registeredBuildings(i,j,p,n,size,prior){
  const page=readRegistration(registeredPages[i+'_'+j])
  const current=applyRanges(page,i,j,p,n,size,prior)
  const filled=applyRanges(infillPage(i,j),i,j,p,n,size,current)
  const aligned=applyRanges(alignmentPage(i,j),i,j,p,n,size,filled)
  const shifted=applyRanges(offsetPage(i,j),i,j,p,n,size,aligned,true)
  const active=applyRanges(retiredRanges[i+'_'+j],i,j,p,n,size,shifted)
  const clear=applyRanges(accessRanges[i+'_'+j],i,j,p,n,size,active)
  const overhead=applyRanges(overheadRanges[i+'_'+j],i,j,p,n,size,clear)
  const crowns=applyRanges(crownRanges[i+'_'+j],i,j,p,n,size,overhead)
  const paths=applyRanges(pathCrownRanges[i+'_'+j],i,j,p,n,size,crowns,true)
  const lanes=applyRanges(laneRanges[i+'_'+j],i,j,p,n,size,paths)
  const garages=applyRanges(garageRanges[i+'_'+j],i,j,p,n,size,lanes)
  const returns=applyRanges(garageReturnRanges[i+'_'+j],i,j,p,n,size,garages)
  const paving=applyRanges(pavingRanges[i+'_'+j],i,j,p,n,size,returns)
  const sites=renewOutlook(i,j,p,n,size,paving)
  const ground=applyRanges(groundRanges[i+'_'+j],i,j,p,n,size,sites,true)
  const plazas=applyRanges(plazaRanges[i+'_'+j],i,j,p,n,size,ground,true)
  const estates=applyRanges(estateRanges[i+'_'+j],i,j,p,n,size,plazas,true)
  const openings=applyRanges(streetRanges[i+'_'+j],i,j,p,n,size,estates,true)
  const victoria=applyRanges(victoriaRanges[i+'_'+j],i,j,p,n,size,openings,true)
  const fields=applyRanges(fieldRanges[i+'_'+j],i,j,p,n,size,victoria,true)
  // Keep a changed group of infield spans intact, just as on the walk.
  const group=infieldRanges[i+'_'+j]
  const edited=applyRanges(group,i,j,p,n,size,fields,true)
  const complete=group&&edited?.length!==(fields?.length??0)+group.length-2?fields:edited
  const commons=applyRanges(commonsRanges[i+'_'+j],i,j,p,n,size,complete,true)
  const venues=applyRanges(venueRanges[i+'_'+j],i,j,p,n,size,commons,true)
  const routes=applyRanges(routeRanges[i+'_'+j],i,j,p,n,size,venues,true)
  const pitches=applyRanges(pitchRanges[i+'_'+j],i,j,p,n,size,routes,true)
  // A roof that occupies a former outbuilding's ground and the removal
  // of that outbuilding must travel together. An earlier edit or stale
  // byte range invalidates the same connected group as on the walk.
  const sheet=bandSpans[i+'_'+j]
  const joined=sheet?.some(row=>row[3]===null)
  const bands=applyRanges(sheet,i,j,p,n,size,pitches,true,joined)
  const rings=applyRanges(ringSpans[i+'_'+j],i,j,p,n,size,bands,true)
  const measured=applyRanges(fittedSpans[i+'_'+j],i,j,p,n,size,rings,true)
  const pavilions=applyRanges(pavilionRanges(i,j,measured),i,j,p,n,size,measured)
  const sheds=applyRanges(shedSpans(i,j,pavilions),i,j,p,n,size,pavilions)
  const carports=applyRanges(baySpans[i+'_'+j],i,j,p,n,size,sheds,true)
  const storage=applyRanges(storageRanges[i+'_'+j],i,j,p,n,size,carports,true)
  const rows=applyRanges(rowRanges[i+'_'+j],i,j,p,n,size,storage,true)
  const warehouses=applyRanges(warehouseRanges[i+'_'+j],i,j,p,n,size,rows,true)
  const civic=applyRanges(publicRoofSpans[i+'_'+j],i,j,p,n,size,warehouses,true)
  const shops=applyRanges(shopSpans[i+'_'+j],i,j,p,n,size,civic,true)
  const links=applyRanges(airlinkRanges(i,j),i,j,p,n,size,shops,true)
  const signed=applyRanges(identityRanges(i,j),i,j,p,n,size,links,true)
  const identities=coveredOutlook(i,j,p,n,signed)
  const terraces=applyRanges(terraceRanges(i,j),i,j,p,n,size,identities,true)
  const passages=passageOutlook(i,j,p,n,size,terraces)
  const bays=applyRanges(bayRanges[i+'_'+j],i,j,p,n,size,passages,true)
  const shallow=applyRanges(fallRanges[i+'_'+j],i,j,p,n,size,bays,true)
  const refit=applyRanges(refitRanges[i+'_'+j],i,j,p,n,size,shallow,true)
  const facets=applyRanges(facetPages[i+'_'+j],i,j,p,n,size,refit,true)
  const cells=applyRanges(cellFacetPage(i,j),i,j,p,n,size,facets,true)
  const extra=applyRanges(extraFacetPage(i,j),i,j,p,n,size,cells,true)
  const garageRoofs=applyRanges(garageFacetPage(i,j),i,j,p,n,size,extra,true)
  const paired=applyRanges(pairedFacetPage(i,j),i,j,p,n,size,garageRoofs,true)
  const extended=applyRanges(extendedFacetPage(i,j),i,j,p,n,size,paired,true)
  const silos=siloRanges(i,j,p,n,size,extended)
  const rest=i===0&&j===-2?applyRanges(daldySpan,i,j,p,n,size,silos,true):tankRanges(i,j,p,n,size,silos)
  if(i!==2||j!==0){
    const front=i===0&&j===-1?applyRanges(grahamSpan,i,j,p,n,size,rest,true):rest
    const slabs=slabOutlook(i,j,p,n,size,front)
    const reviewed=applyRanges(inferenceRanges[i+'_'+j],i,j,p,n,size,slabs,true)
    const rebuilt=rebuiltOutlook(i,j,p,n,size,reviewed)
    const groups=applyRanges(inferredGroups[i+'_'+j],i,j,p,n,size,rebuilt,true)
    if(i===1&&j===-2){
      const loader=applyRanges(loaderSite.spans,i,j,p,n,size,groups,true,true)
      const annex=loader===groups?groups:applyRanges(annexSite.spans,i,j,p,n,size,loader,true,true)
      return applyRanges(workshopSpans,i,j,p,n,size,annex,true)
    }
    if(i===2&&j===-2){
      const cargo=applyRanges(cargoSpans,i,j,p,n,size,groups,true)
      const station=applyRanges(stationSpans,i,j,p,n,size,cargo,true)
      return applyRanges(forkSpans,i,j,p,n,size,station,true)
    }
    if(i===-2&&j===0)return applyRanges(ridgeSpans,i,j,p,n,size,groups,true)
    if(i===3&&j===8){
      const neighbour=applyRanges(mahunga.spans,i,j,p,n,size,groups,true,true)
      return applyRanges(mill.spans,i,j,p,n,size,neighbour,true,true)
    }
    if(i===-1&&j===-5)return applyRanges(kawana.spans,i,j,p,n,size,groups,true,true)
    if(i===-12&&j===-10){
      const school=applyRanges(riverheadSpans,i,j,p,n,size,groups,true,true)
      return school===groups?groups:applyRanges(playgroundSpans,i,j,p,n,size,school,true,true)
    }
    if(i===10&&j===15)return applyRanges(schoolSpans,i,j,p,n,size,groups,true,true)
    if(i===11&&j===4){
      const pavilion=applyRanges(lloydSpans,i,j,p,n,size,groups,true,true)
      return applyRanges(gateSpans,i,j,p,n,size,pavilion,true,true)
    }
    if(i===-4&&j===-11)return applyRanges(hockeySpans,i,j,p,n,size,groups,true,true)
    if(i===-1&&j===0)return applyRanges(domusSpans,i,j,p,n,size,groups,true,true)
    if(i===1&&j===-7)return applyRanges(sentinel.spans,i,j,p,n,size,groups,true,true)
    if(i===1&&j===-6)return applyRanges(loxley.spans,i,j,p,n,size,groups,true,true)
    if(i===0&&j===-6){
      const village=applyRanges(northbridge.spans,i,j,p,n,size,groups,true,true)
      return village===groups?groups:applyRanges(gardens.spans,i,j,p,n,size,village,true,true)
    }
    return groups
  }
  const full=applyRanges(nathanSpans,i,j,p,n,size,rest,true)
  return full?.length===(rest?.length??0)+nathanSpans.length-2?full:rest
}

function applyRanges(page,i,j,p,n,size,prior,preserve=false,together=false){
  if(!page||page[0]!==n||page[1]!==size)return prior
  let rows,applied=0
  for(let k=2;k<page.length;k++){
    const [first,count,digest,source]=page[k],end=first+count
    if(first<0||!count||end>n||shapeHash(p,n,first,count)!==digest)continue
    const active=rows||prior
    const old=active?.find(q=>q.first<end&&q.end>first)
    // A measured wing may replace an earlier coarse roof correction.
    // Require that exact single volume in addition to the byte range,
    // shape checksum and source ID. Keep all unrelated spans reserved.
    const envelope=page[k][4]&&(page===bandSpans[i+'_'+j]||page===fittedSpans[i+'_'+j]||
      page===hockeySpans&&old)&&page[k][4]
    if(envelope&&(!old||old.parts||JSON.stringify(old.r)!==JSON.stringify(envelope)))continue
    if(old&&(preserve&&!envelope||old.first!==first||old.end!==end||source&&old.r?.[0]!==source[0]))continue
    rows??=prior?.slice()||[]
    // A prior roof correction on exactly this span is superseded by
    // the current source record. A removed shape contributes no faces.
    const edited=source?surveyBuildings(i,j,[source.slice()]):null
    // A former single packed span can own multiple detached houses.
    if(page[k][4]?.length&&page===inferredGroups[i+'_'+j])for(const other of page[k][4])edited.push(other.slice())
    const record={first,end,r:edited?.[0]??null}
    if(edited?.length>1)record.parts=edited.slice(1)
    if(old)rows[rows.indexOf(old)]=record
    else rows.push(record)
    if(together)applied++
  }
  if(together&&applied!==page.length-2)return prior
  return rows?rows.sort((a,b)=>a.first-b.first):prior
}
