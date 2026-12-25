// Small-scale planting visible either side of Dominion Road in
// KartaView 363639457 / 363639459. The 4 m height samples here contain
// both mature crowns and lower planting. These estimates are only for
// the walk. Keep the surveyed root and the distant canopy unchanged.
import {bankPlants} from './architecture-landing-bank.js'
import {species} from './vegetation-species.js'
import {albanGarden,albanPoint} from './streetscape-alban.js'
import {completedCampbell} from './architecture-campbell-mass.js'
import {nearCampbell} from './architecture-campbell-plan.js'
import {pot,albanBox,campbellBoxes,empireBoxes,graftonBeds,ficklingBeds} from './vegetation-entry-boxes.js'
import {nathanPlants} from './architecture-nathan-grounds.js'
import {domusPlants} from './architecture-domus-grounds.js'
import {loxleyPlants} from './architecture-loxley-grounds.js'
import {northbridgePlants} from './architecture-northbridge-grounds.js'
import {kowhaiPlants} from './architecture-kowhai-grounds.js'
import {sentinelPlants} from './architecture-sentinel-terrace.js'
import {spencerPlants} from './architecture-spencer-front.js'
import {byronPlants} from './architecture-byron-arcade.js'
import {northcroftPlants} from './architecture-northcroft.js'
import {spanPlants} from './architecture-span-plan.js'
import {awateaPlants} from './architecture-awatea-grounds.js'
import {ridgeBeds} from './architecture-ridge-gardens.js'
import {kawanaPlants} from './architecture-kawana-grounds.js'
import {pembridgeBoxes} from './vegetation-pembridge.js'

const frontage=-1.84545

export function fittedGarden(t){
  // Young standards in the movable boxes have a lower, fuller skirt on
  // some trees. Their timber surrounds and tie-downs use the same centres.
  if(t.deck&&t.x<700&&t.z< -1820){
    const form=t.key%5<2?'broad':t.key%4===1?'lime':'verge'
    const hue=t.key%3===0?[1.149,1.018,1.496]:t.key%3===1?[1.331,1.037,.931]:[.847,.914,1.166]
    return {...t,form,hue}
  }
  // The low shrub just below the window is clipped alongside the wall.
  if(t.reference&&t.inferred&&t.form==='shrub'&&Math.abs(t.x+167.7)<.65&&Math.abs(t.z-2996.82)<.65)
    return {...t,rx:1.926,rz:.521,yaw:frontage,dx:0,dz:0}
  return t
}

// Street plantings partly below the Norfolk pine, from KartaView
// 363639473/475/477 southbound and 359426835 northbound. Distances are
// measured along Dominion Road, then uphill from the centre line. The
// clinic sign and the two drive openings remain clear on the lower side.
function clinic(site,place){
  const root=(s,d,form,h,span,r,hue)=>{
    const x=-179.746-.271214*s+.962519*d
    const z=3000.585+.962519*s+.271214*d
    if(!site.vacant(x,z,.221))return
    place(site,form,x,z,h,r,{span,yaw:frontage,hue,light:7.32,wall:1.84,bed:form!=='hedge'})
  }
  const pale=[1.671,1.338,1.914],russet=[1.119,.322,.626],lime=[1.613,1.321,.713]
  root(125.644,12.314,'poplar',4.557,1.272,1.466)
  root(133.319,13.626,'shrub',1.434,1.146,.861,russet)
  root(134.723,12.709,'shrub',1.32,1.066,.963,lime)
  root(138.617,12.714,'shrub',1.51,1.173,1.141)
  root(140.443,12.911,'shrub',1.636,1.17,1.032,lime)
  root(147.763,13.623,'bush',4.183,2.117,1.947,pale)
  for(let i=0;i<6;i++)root(132.671+i*.577,11.639,'lily',.755+.061*Math.cos(i),.372,.368,lime)
  for(let i=0;i<14;i++)root(141.69+i*.742,11.417,'hedge',1.073+.06*Math.cos(i*1.31),.578,.394)
  for(let i=0;i<4;i++)root(126.721+i*.397,11.578,'sedge',.547+.123*Math.sin(i*3.75),.37,.396)
}

export function gardenAccents(site,place){
  const b=site.block
  albanGarden(site,place)
  albanBox(b,albanPoint)
  empireBoxes(b)
  graftonBeds(b)
  ficklingBeds(b)
  nathanPlants(b,pot)
  domusPlants(b,pot)
  loxleyPlants(b,pot)
  northbridgePlants(b,pot)
  kowhaiPlants(b,pot)
  sentinelPlants(b,pot)
  northcroftPlants(b,pot)
  spencerPlants(b,pot)
  byronPlants(b,pot)
  spanPlants(b,pot)
  awateaPlants(b,pot)
  kawanaPlants(b,pot)
  bankPlants(b,pot)
  ridgeBeds(b,pot)
  pembridgeBoxes(b)
  if(nearCampbell(b.cx,b.cz,b.size*.5))for(const m of b.region.houses(1381,-411,33))if(completedCampbell(m.r)){
    campbellBoxes(b)
    break
  }
  if(Math.abs(b.cx+205)<b.size*.5+16&&Math.abs(b.cz-3134)<b.size*.5+17)clinic(site,place)
  if(Math.abs(b.cx+182)>b.size*.5+21||Math.abs(b.cz-3004)>b.size*.5+19)return
  const lower=[
    [-165.765,2994.031,'bush',4.571,1.696,1.473],
    [-164.964,2990.818,'shrub',3.446,1.391,1.192]
  ]
  for(const [x,z,form,h,span,r] of lower){
    if(site.world.canopy(x,z)<h*.731||!site.vacant(x,z,.317))continue
    place(site,form,x,z,h,r,{span,yaw:frontage,light:7.312,wall:1.836})
  }
  // The clipped return runs behind the cars across the road.
  for(let i=0;i<9;i++){
    const x=-195.137-i*.768,z=3017.218-i*.2163
    if(!site.vacant(x,z,.41))continue
    place(site,'hedge',x,z,1.392+.041*Math.cos(i*2.31),.446,
      {span:.648,yaw:frontage+Math.PI*.5,light:6.161})
  }
}

// A tree rooted down a bank can have its lowest scaffold branches at
// head height on the uphill footway. Use a higher, pruned version of the
// same species there, preserving its surveyed root, spread and apex.
const carriageway=r=>r.k>=3&&r.k<=8&&!(r.flags&6)
const skirt={broad:.234,coast:.169,rock:.286,thicket:.234}
export function raisedSkirt(site,t){
  if(t.beside&&t.h>=3.27&&t.h<6.8&&!t.grove&&species(t)==='verge'){
    return !site.clearOfPaths(t.x,t.z,Math.min(2.78,1.117*Math.max(t.rx,t.rz)))
  }
  if(t.h<7.6||t.wet||t.inferred&&!t.grove)return false
  const low=skirt[species(t)]
  if(!low)return false
  const {world}=site
  const r=Math.max(t.rx,t.rz)
  const road=world.roadAt(t.x,t.z,r+10,carriageway)
  if(!road)return false
  const gap=road.d-road.road.half
  if(gap>r+2.02)return false
  const rise=world.terrain(road.x,road.z)-t.y
  return rise>.38&&t.h*low-rise<(gap<r*.912?3.479:2.464)
}
