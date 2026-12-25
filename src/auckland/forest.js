import {savageBeds} from './savage-gardens.js'
import {surveyedSpread,scaledCrown,habitWidth,surveyedLean} from './vegetation-spread.js'
import {leafFall} from './vegetation-autumn.js'
import {plantingBed,breathingRoots} from './vegetation-soil.js'
import {parkingGarden,parkingBorders} from './vegetation-parking-kerbs.js'
import {trimForFence,trimForEntries} from './vegetation-hedgerows.js'
import {fitCrown} from './vegetation-clearance.js'
import {trimForTraffic} from './vegetation-banks.js'
import {fittedGarden,raisedSkirt} from './vegetation-garden.js'
import {lightpathVerge} from './vegetation-lightpath.js'
import {siteGardens} from './vegetation-site-beds.js'
import {campusBeds} from './vegetation-campus-beds.js'
import {civicBeds} from './vegetation-civic.js'
import {nikauRing,stormBeds} from './vegetation-promenades.js'
import {freyPlanting} from './vegetation-freyberg.js'
import {terraceBeds} from './vegetation-terraces.js'
import {fountains} from './vegetation-fountains.js'
import {ponds} from './vegetation-ponds.js'
import {pondPacket} from './vegetation-pond-bank.js'
import {grip,headlandSkirt} from './vegetation-onewa.js'
import {planterShoots,palmGrate,wharfPlants,quayBeds} from './vegetation-quay.js'
import {treeGrate} from './vegetation-pits.js'
import {portersBeds} from './vegetation-porters.js'
import {stationGrasses} from './vegetation-rail.js'
import {plantContacts} from './vegetation-contact.js'
import {treePacket,treeForm,treeAxes} from './vegetation-packet.js'
import {tallTreeHeight} from './vegetation-habits.js'
import {trunkSize,fittedGirth} from './vegetation-species.js'
import {understory,perchedAstelia,frontGardens} from './vegetation-understory.js'
import {summitPlanting} from './maungakiekie-planting.js'
import {lowGrowth} from './vegetation-bank-shrubs.js'
import {PlantingSite,resolvedTrees} from './vegetation-sites.js'

function highMast(b,t,y){
  const {x,z}=t,h=t.h
  const steel=0x737878
  b.pipe([x,y-.58,z],[x,y+h-.56,z],.291,steel,'paint',.113,b.level?6:10)
  b.pipe([x,y-.52,z],[x,y+.57,z],.437,0x99948b,'pierFace',.437,9)
  b.pipe([x,y+h-1.01,z],[x,y+h-.77,z],.716,0x626764,'paint',.72,10)
  for(let i=0;i<6;i++){
    const th=i*Math.PI/3
    const u=Math.sin(th),v=Math.cos(th)
    b.line(x,y+h-.885,z,x+u*1.279,y+h-.49,z+v*1.279,.139,.106,steel)
    b.line(x+u*.933,y+h-.61,z+v*.933,x+u*1.692,y+h-.373,z+v*1.692,.267,.511,0x565b5c)
    if(b.level<2)b.line(x+u*1.08,y+h-.713,z+v*1.08,x+u*1.61,y+h-.534,z+v*1.61,.046,.388,0xbfc3ba)
  }
}

// At a clipped verge the metre cells often join a young tree to the
// neighbouring hedge. Bound the width of the raised crown against its
// live depth. Keep the original top, root and lean, and never enlarge
// the directional envelope already fitted to a building or road.
// Isolated classified returns already exclude neighbouring hedges. Keep
// the measured spread after the usual clearance and branch fitting.
function juvenileSpan(t){
  if(t.classified||!t.raised||t.h>=4.851||t.deck||t.pit!==undefined)return t
  const form=treeForm(t)
  if(form!=='road-young'&&form!=='road-standard')return t
  const age=Math.max(0,t.h-3.27)
  const width=t.h*(.26+.131*age+.04*((t.key>>>5)%11)/10)
  const span=Math.max(t.rx,t.rz)
  if(width>=span)return t
  // Preserve the resolved form. Otherwise a narrowed survey ellipse can
  // be mistaken for a cabbage tree when the instance packet is built.
  if(!t.fittedAxes)return {...t,form:'verge',rx:Math.min(t.rx,width),rz:Math.min(t.rz,width)}
  const fittedAxes=t.fittedAxes.slice()
  const scale=width/span
  for(const k of [0,2,8,10])fittedAxes[k]*=scale
  return {...t,form:'verge',fittedAxes,rx:t.rx*scale,rz:t.rz*scale}
}

// A roadside stem can turn or narrow as the crown clears a roof or
// carriageway. The nearby terrain shadow must use that same transform.
export function originalTree(site,corrected){
  const verge=trimForFence(site,trimForTraffic(site.world,fittedGarden(corrected)))
  const fitted=juvenileSpan(fitCrown(site,{...verge,raised:verge.raised||raisedSkirt(site,verge),
    y:verge.deck?verge.y:site.elevation(verge.x,verge.z)}))
  return trimForEntries(site,fitted)
}

// Flag 16 selects a distinct evergreen scaffold. A trailing
// deciduous crown keeps the same annual cycle and stem as its parent.
// Store mode plus one to keep zero reserved. Modes 0 and 13
// refit the two initial leans. The other twelve turn the
// scaffold inside the existing ellipse without moving its measured base.
export function fitHabit(site,source,t,code){
  const mode=(code&15)-1,trailing=!(code&16)
  t=scaledCrown(t,habitWidth(code))
  const shape={...t,form:trailing?'plane':'broad',trailing}
  if(mode===0||mode===13){
    shape.fittedAxes=undefined
    if(!mode){shape.dx=source.dx;shape.dz=source.dz}
    return fitCrown(site,shape)
  }
  if(mode===1)return shape
  const a=new Float32Array(12)
  treeAxes(a,0,t,treeForm(t))
  const angle=(mode-1)*Math.PI/6,c=Math.cos(angle),s=Math.sin(angle)
  for(const k of [0,2]){
    const x=a[k],z=a[k+8]
    a[k]=x*c-z*s
    a[k+8]=x*s+z*c
  }
  shape.fittedAxes=a
  return shape
}

export function fittedTree(site,corrected){
  const t=surveyedSpread(originalTree(site,surveyedLean(corrected,treeForm)),treeForm)
  return t.streetHabit?fitHabit(site,corrected,t,t.streetHabit):t
}

export function treesIn(b,pack=false){
  const site=new PlantingSite(b)
  for(const corrected of resolvedTrees(site)){
    if(b.level===2&&corrected.h<tallTreeHeight&&!corrected.wet)continue
    if(corrected.mast){
      highMast(b,corrected,corrected.y)
      continue
    }
    const tree=fittedTree(site,corrected)
    const {x,z,rx,rz,dx,dz,h}=tree
    const diameter=trunkSize(tree)
    const island=b.level<2&&parkingGarden(site,corrected)
    if(diameter*Math.min(rx,rz)>.2&&b.level<2){
      const lean=Math.min(.133,1.08/h),girth=fittedGirth(tree,diameter)
      b.hit(x+dx*lean,z+dz*lean,rx*girth,rz*girth)
      if(!island&&!corrected.wet&&!corrected.grove&&!corrected.deck&&!corrected.market&&!corrected.well&&corrected.pit===undefined)plantingBed(site,x,z,Math.min(1.391,.13+1.27*Math.sqrt(rx*rz)*girth),corrected.key,true)
    }
    leafFall(site,tree)
    if(tree.well)treeGrate(site,{...tree,pit:1.042,yaw:tree.well.yaw})
    else if(tree.street&&tree.form==='nikau')nikauRing(site,tree)
    else if(tree.pit)treeGrate(site,tree)
    else if(tree.pit===0&&b.level<2)plantingBed(site,x,z,Math.min(.53,.186+rx*diameter),tree.key,true)
    if(corrected.wet)breathingRoots(site,x,z,Math.min(3.19,Math.sqrt(rx*rz)),corrected.key)
    const plant={...tree,x:x-b.ox,z:z-b.oz}
    if(plant.bluff)grip(site,plant,x,z)
    if(plant.station)stationGrasses(b,plant)
    else if(plant.deck)planterShoots(b,plant)
    if(plant.market)palmGrate(site,x,z)
    b.crowns.push(plant)
    if(tree.grove)perchedAstelia(site,plant)
  }
  parkingBorders(site)
  campusBeds(site)
  civicBeds(site)
  savageBeds(site)
  stormBeds(site)
  freyPlanting(site)
  terraceBeds(site)
  portersBeds(b)
  wharfPlants(b)
  quayBeds(b)
  headlandSkirt(site)
  summitPlanting(site)
  understory(site)
  siteGardens(site)
  frontGardens(site)
  lightpathVerge(b)
  lowGrowth(site)
  const jets=fountains(site)
  if(pack){
    const contacts=plantContacts(site,b.crowns)
    b.crowns=treePacket(b.crowns,b.quality)
    if(contacts)b.crowns.push(contacts)
    if(jets)b.crowns.push(jets)
    for(const pond of ponds(b,1.3)){
      const packet=pondPacket(site,pond)
      if(packet)b.crowns.push(packet)
    }
  }
}
