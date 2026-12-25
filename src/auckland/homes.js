import {byronHouse} from './architecture-byron.js'
import {spencerTower} from './architecture-spencer.js'
import {sentinelTower} from './architecture-sentinel.js'
import {courtCanopy} from './architecture-court-returns.js'
import {grandstand} from './architecture-grandstand.js'
import {previousCentre} from './architecture-placement.js'
import {pick,withSeed} from '../mesh.js'
import {bridgeClearances} from './archive.js'
import {airlinkShell} from './architecture-airlink.js'
import {identityShell} from './architecture-identity-shell.js'
import {galleryJoints} from './architecture-airlink-joints.js'
import {retractableShell} from './architecture-retractable.js'
import {graftonGlass} from './architecture-grafton-plan.js'
import {pembridgeHouse} from './architecture-pembridge.js'
import {waikohanga} from './architecture-waikohanga.js'
import {achillesHouse} from './architecture-achilles.js'
import {daldyOffice} from './architecture-daldy.js'
import {partyFront,partyBoundary} from './architecture-party.js'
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
import {stMatthew} from './architecture-matthew.js'
import {atkinCorner} from './architecture-atkin.js'
import {hallParking} from './university-hall-forecourt.js'
import {civic} from './architecture-civic.js'
import {residence} from './architecture-residence.js'
import {nativeRoofs} from './architecture-native.js'
import {surveyTone} from './architecture-colour.js'
import {appearanceFor} from './architecture-appearance.js'
import {attachedHomes} from './architecture-attached-shell.js'
import {terraceShade} from './architecture-terrace-shade.js'
import {dwelling} from './architecture-front.js'
import {commercialUse} from './architecture-retail-use.js'
import {clamp,hash} from './world.js'
import {commercial} from './architecture-commercial.js'
import {localShopfronts} from './architecture-mall.js'
import {sharedFurniture} from './architecture-public-furniture.js'
import {courtRoofs} from './architecture-court-roofs.js'
import {outdoorBasins} from './architecture-basins.js'
import {edges,corners,roof} from './roofs.js'

const iron=[0x596367,0x424644,0x435450,0x9d5544,0xa2a49d,0x726760,0xaaa8a3]
export function roofColour(n){
  if(!n)return pick(iron)
  const r=n>>16,g=(n>>8)&255,b=n&255
  if(g>r*1.122&&g>b*1.224)return pick(iron)
  const low=Math.min(1,Math.max(.7,(r+g+b)/480))
  const rc=v=>Math.round(clamp(v*(1.19-low*.219)-13,35,203))
  return rc(r)*65536+rc(g)*256+rc(b)
}
function frontLine(b,m,lines){
  const near=b.region.roadAt(m.x,m.z,54,a=>a.k>2&&a.k<=9&&!(a.flags&4))
  if(!near)return lines.reduce((a,c)=>a&&a.w>c.w?a:c,null)
  let best=null,score=-Infinity
  for(const e of lines){
    const {tx,tz}=near.road
    const dx=near.x-e.cx,dz=near.z-e.cz
    const d=Math.max(.1,Math.hypot(dx,dz))
    const facing=(dx*e.nx+dz*e.nz)/d
    const alignment=Math.abs(e.nx*tz-e.nz*tx)
    const weight=facing*6.2+alignment*2.4+Math.min(8,e.w)*.53-d*.091
    if(weight>score){score=weight;best=e}
  }
  return best
}
function shelter(b,m,outline,lines){
  const r=m.r,awning=r[6]===11
  if(awning&&retractableShell(b,m))return
  const low=Math.max(r[2],bridgeClearances.get(r[0])??-1000)*.1
  const h=awning?clamp((r[2]+r[3])*.1-low,2.88,13.8):clamp(r[3]*.1,2.42,3.2)
  const colour=roofColour(r[5]),skirt=0x505453
  const top=low+h
  roof(b,outline,[],lines,top,top+.06,0,colour,b.level<2)
  const cantilever=awning&&courtCanopy(b,m,outline,top)
  const front=frontLine(b,m,lines)
  for(const e of lines){
    const {x,z,u,v,w}=e
    const d=bridgeClearances.has(r[0])?low:Math.min(low,b.ground(x,z))-.018
    const clear=b.region.motorways.obscures(x,z,d-.1,top-d,.52)
    if(!clear&&!cantilever)b.line(x,d,z,x,top,z,awning?.141:.076,awning?.141:.076,skirt)
    b.line(x,top-.068,z,u,top-.068,v,.169,.145,skirt)
    if(awning||e===front||b.level>1||w>14)continue
    b.face('screenGlass',0xfffffc,[x,low+.17,z],[u,low+.17,v],[u,top-.15,v],[x,top-.15,z])
    b.line(x,low+.23,z,u,low+.23,v,.049,.065,skirt)
    if(w>2.76&&e.nx*front.nx+e.nz*front.nz<-.9){
      b.at(e.cx,low,e.cz,e.yaw,()=>{
        const span=Math.min(3.8,w-.54)
        for(let j=0;j<5;j++)b.box(0,.484,-.13-.094*j,span,.062,.079,0x96643d)
        for(const sign of [-1,1])b.box((span*.5-.233)*sign,.206,-.267,.095,.452,.401,0x343737)
      })
    }
  }
}
function building(b,m){
  if(m.id===3919001)m={...m,r:partyFront(b,m.r)}
  const {r,s}=m
  const [id,path,h,,,col,kind]=r
  if(graftonGlass(id))return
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
  if(pembridgeHouse(b,id)||waikohanga(b,id)||atkinCorner(b,id))return
  const outline=corners(path,s)
  if(outline.length<3)return
  const lines=edges(outline)
  if(!lines.length)return
  if(kind===11&&grandstand(b,m))return
  if(kind===11&&airlinkShell(b,r,outline,lines))return
  if(kind>2&&kind!==9&&identityShell(b,m,outline,lines))return
  if(civic(b,m,outline,lines,h*.1))return
  if(kind===11||kind===13)return shelter(b,m,outline,lines)
  const underside=bridgeClearances.get(id)
  const low=Math.max(h,underside??-1000)*.1
  const fallback=roofColour(col)
  const commercialRoof=kind===4||kind===6?surveyTone(r,s):undefined
  const colour=appearanceFor(id)?.roof??commercialRoof??fallback
  if(underside==null&&attachedHomes(b,m,outline,lines,colour))return
  const build=kind===9&&!commercialUse(r)||dwelling(r)?residence:commercial
  // finishes() applies the measured roof after the original palette
  // draw. Keep an improved roof tone from reseeding the door and trim.
  const original=colour!==fallback&&build===residence&&nativeRoofs[id]
  build(b,m,outline,lines,low,underside,original?fallback:colour)
  if(r[11]?.length)courtRoofs(b,m)
  if(kind===1&&b.level<2)terraceShade(b,m,lines,low)
}
export function homes(b){
  for(const m of b.region.houses(b.cx,b.cz,b.size*.5)){
    // The Anzac entrance equipment room shares the residence's signature.
    if(m.id===3972670||m.id===-1041821932||m.id===3920959)continue
    const centre=previousCentre(m)
    const joints=galleryJoints(b,m)
    withSeed(hash(centre.x,centre.z,m.id),()=>building(b,m))
    joints?.()
  }
  localShopfronts(b)
  partyBoundary(b)
  sharedFurniture(b)
  outdoorBasins(b)
  hallParking(b)
}
