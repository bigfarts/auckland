import {supportedEnvelope} from './architecture-support.js'
import {seatWall,flightReturn} from './architecture-court-returns.js'
import {wallSeat} from './architecture-foundation.js'
import {clamp,noise} from './world.js'
import {surveyShell} from './architecture-survey-shell.js'
import {drawCrowns} from './architecture-roof-crowns.js'
import {plateEnvelope,plateRows} from './architecture-plate-plan.js'
import {rooftop} from './architecture-rooftop.js'
import {surveyedEaves} from './architecture-eaves.js'
import {shade} from '../mesh.js'
import {corners,edges,fascia} from './roofs.js'
import {measuredRow} from './architecture-row-pitch.js'
import {glazedCourt} from './architecture-glazed-court.js'
import {drawFold} from './architecture-folds.js'
import {hallRoof} from './architecture-podium.js'
import {wingCover} from './architecture-lower-wings.js'
import {upperFloors,towerSide,separated,podiumHeight,towerSoffit} from './architecture-towerlines.js'
import {upperFront} from './architecture-lobby-retail.js'
import {profile,bays,elevation} from './architecture-elevation.js'
import {apartmentProfile} from './architecture-apartment-plan.js'
import {apartmentFront} from './architecture-apartments.js'
import {whitakerLobby,mart} from './architecture-whitaker-plan.js'
import {whitakerTowers,columbiaMart} from './architecture-whitaker.js'
import {campus,schoolWings} from './architecture-campus.js'
import {parkingDeck} from './architecture-decks.js'
import {workshop,serviceFacade} from './architecture-works.js'
import {highBayWall} from './architecture-high-bay.js'
import {highBayPitch} from './architecture-high-bay-plan.js'
import {highBayCover} from './architecture-high-bay-roof.js'
import {arcades,storeys,customers} from './architecture-arcades.js'
import {wellesleyPlan} from './architecture-lower-wings.js'
import {wellesleyCentre} from './architecture-wellesley.js'
import {wingFront} from './architecture-wing-front.js'
import {characterFacade} from './architecture-shop-cornice.js'
import {surveyedShop} from './architecture-awning.js'
import {fitShopCanopies} from './architecture-shop-canopy.js'
import {retailWalk} from './architecture-walk.js'
import {officeEnvelope} from './architecture-link-office.js'
import {shoppingBlock,floorCount,firstFloor,highStreet} from './architecture-mall.js'
import {signature} from './architecture-signature.js'
import {station,townClock} from './architecture-heritage.js'
import {railFronts} from './architecture-porters.js'
import {cuttingRoof,cuttingWall,druryWorks} from './architecture-rail-walls.js'
import {neighbourhoodShop} from './architecture-neighbourhood.js'
import {grandEntrance} from './architecture-public-grand.js'
import {hallShell} from './architecture-hall-shell.js'
import {completedCampbell} from './architecture-campbell-mass.js'
import {campbellHouse} from './architecture-campbell-house.js'
import {kiwiHotel,kiwiHotelMesh,kiwiHotelFace} from './architecture-kiwi.js'

import {ledge,rib} from './architecture-trims.js'

function balconies(b,e,p,base,ceil,columns,rows){
  const {w}=e,left=-w*.5,dx=w/columns,dy=(ceil-base)/rows
  const light=p.seed%3!==1
  const rail=light?0xc3c0b2:p.trim
  const slab=p.seed%2?0xcfcdc4:p.body
  const skip=columns>5&&(p.seed&4)
  const depth=.782+noise(e.cx,e.cz,p.seed)*.564
  const split=skip?Math.max(1,Math.floor(columns*.394)):columns
  const ranges=skip?[[0,split],[columns-split,columns]]:[[0,columns]]
  for(const [start,end] of ranges){
    const l=left+dx*start+.091,r=left+dx*end-.091
    for(let j=0;j<rows;j++){
      const y=base+j*dy
      if(y<2.1||dy<2.32||r-l<1.96)continue
      ledge(b,l,r,y+.073,.184,depth,slab)
      ledge(b,l,r,y+.21,.132,depth+.013,p.trim)
      const f=depth-.054,top=y+1.151
      const tint=light?0x546f78:0x33464b
      b.face('balustrade',tint,[l,y+.227,f],[r,y+.227,f],[r,top,f],[l,top,f],null,[.584,.584,.924,.924])
      b.face('balustrade',tint,[l,y+.227,0],[l,y+.227,f],[l,top,f],[l,top,0])
      b.face('balustrade',tint,[r,y+.227,f],[r,y+.227,0],[r,top,0],[r,top,f])
      b.face('paint',rail,[l,top-.024,f],[r,top-.024,f],[r,top+.028,f],[l,top+.028,f])
      if(b.level===0&&j<6){
        for(let k=start;k<end;k++)for(let h=0;h<3;h++){
          const x=left+dx*(k+h/3)+.091
          b.face('paint',rail,[x-.017,y+.186,f+.016],[x+.017,y+.186,f+.016],[x+.017,top,f+.016],[x-.017,top,f+.016])
        }
        for(const x of [l,r])b.box(x,top,f*.5,.039,.042,f,rail)
      }
    }
    for(let k=start;k<=end;k++){
      if(k!==start&&k!==end&&k%2===1)continue
      const x=clamp(left+dx*k,l,r)
      rib(b,x,base,ceil,.09,depth-.087,p.body)
    }
  }
}

function wallDetail(b,e,p,form,a,h,rows,cols,top){
  const {w}=e,l=-w*.5,r=w*.5
  if(w<1.03||h-a<1.12)return
  const tower=p.height>22
  const close=b.level<2
  const cornice=form===4||form===8
  const vertical=form===3||form===0||form===1
  const apartments=p.residential&&(form===5||form===6)
  const finish=form<2?0x697478:p.body
  if(top&&(close||tower)){
    const height=tower?.483:cornice?.328:.177
    const depth=tower?.266:cornice?.34:.151
    ledge(b,l-.014,r+.014,h-.07,height,depth,finish)
    if(close||tower)ledge(b,l-.055,r+.055,h+height*.46,.086,depth+.064,p.trim)
    if(cornice||tower&&form!==0)ledge(b,l,r,h-.49,.124,depth*.89,finish)
  }
  if(close&&a>.71)ledge(b,l,r,a,.156,.157,p.trim)
  if(w<2.66||a>=h-.23)return
  if(apartments&&w>4.32&&(form===5||noise(e.cx,e.cz,p.seed)<.67)&&(close||tower)){
    balconies(b,e,p,a,h,cols,rows)
    return
  }
  const show=close||tower
  if(!show)return
  const interval=form===3||cornice?1:form===2?4:form<2?2:3
  const fins=vertical||cornice||form===6||form===2&&p.seed%2
  if(fins){
    const width=form===3?.267:cornice?.228:form===2?.223:form===6?.117:.083
    const depth=form===3?.312:cornice?.203:form<2?.119:.175
    const colour=form<2?(p.special?p.trim:p.seed%4===0?0xcacfc9:0x657073):p.body
    for(let k=0;k<=cols;k+=interval){
      const x=l+Math.min(cols,k)*w/cols
      const gilt=p.special==='gilt'||p.special==='bronze'&&a<31
      rib(b,x,a,h,gilt?.205:width,gilt?.327:depth,colour)
    }
  }
  if(w>3.15&&form!==5&&form!==10){
    const pitch=(h-a)/rows
    const every=vertical?(p.seed%2?4:6):form===6?2:1
    for(let k=every;k<rows;k+=every){
      const y=a+pitch*k
      if(form===9)ledge(b,l,r,y,.518,.285,p.body)
      else if(cornice){
        ledge(b,l,r,y,.191,.223,p.body)
        if(close)ledge(b,l,r,y+.176,.089,.134,shade(p.body,.861))
      }else if(form===2)ledge(b,l,r,y+.227,.116,.296,p.body)
      else ledge(b,l,r,y,vertical?.164:.119,vertical?.192:.145,vertical?p.trim:p.body)
    }
  }
  // Raised architraves on the low masonry floors catch sun at street level.
  if(cornice&&b.level===0&&w>3.21){
    const unit=w/cols,dy=(h-a)/rows
    for(let k=0;k<cols;k++){
      const x=l+(k+.5)*unit
      for(let j=0;j<Math.min(4,rows);j++){
        const y=a+(j+.512)*dy,d=unit*.369
        ledge(b,x-d,x+d,y-.353*dy,.108,.192,0xe8ddc4)
        ledge(b,x-d,x+d,y+.356*dy,.142,.163,0xd5c9b1)
        for(const u of [-d,d])rib(b,x+u,y-.355*dy,y+.361*dy,.085,.126,0xe2d7c1)
      }
    }
  }
}

function foundation(b,e,under,low){
  if(under!=null)return .034
  let foot=-.49
  const n=Math.min(24,Math.max(1,Math.ceil(e.w/9)))
  for(let i=0;i<=n;i++){
    const x=e.x+(e.u-e.x)*(i/n),z=e.z+(e.v-e.z)*(i/n)
    foot=Math.min(foot,b.ground(x,z)-low-.36)
  }
  return wallSeat(b,e,low+foot,n)-low
}
function envelope(b,e,p,form,low,foot,start,height,rows,crown){
  const parts=separated(e,p)
  if(parts){
    for(const {edge,material,offset} of parts){
      b.at(offset,0,0,0,()=>envelope(b,edge,material,material.form,low,foot,start,height,rows,crown))
    }
    return
  }
  const w=e.w,l=-w*.5,r=w*.5
  const solid=w<1.19||height-start<1.86
  if(foot<start-.001){
    b.face(b.level<2?'plaster':'far',shade(p.body,.641),[l,foot,0],[r,foot,0],[r,start,0],[l,start,0],null,[.366,.366,.827,.827])
    if(b.level<2&&w>1.42)ledge(b,l,r,start,.157,.103,p.trim)
  }
  if(p.suite&&apartmentFront(b,e,p,start,height,rows,crown))return
  const cols=bays(w,form,p.salt)
  const type=solid?10:form
  elevation(b,l,start,r,height,0,type,p.salt,type<2&&p.tint?p.tint:p.body,rows,cols,start>1?.877:.61)
  if(!solid)wallDetail(b,e,p,form,start,height,rows,cols,crown)
}
function stacked(b,m,low,wall,p,levels,colour){
  const layers=upperFloors(m.s,p,wall,levels)
  const cover=wingCover(m.r)
  const pitch=p.highBay&&highBayPitch(m.r,m.s)
  for(const layer of layers){
    towerSoffit(b,layer,low)
    if(pitch&&highBayCover(b,m,p,layer,low,colour,pitch))continue
    const {ring,walls,start,h,rows}=layer
    for(const e of walls){
      const q=towerSide(p,e)
      b.at(e.cx,low,e.cz,e.yaw,()=>{
        if(p.highBay)return highBayWall(b,e,p,start,h)
        // Neither balconies nor a deep coping can project through the
        // measured awning returns or across their central light well.
        if(cover)return elevation(b,-e.w*.5,start-.047,e.w*.5,h,0,q.form,q.salt,q.body,rows)
        // Some uphill streets meet a tower above its downhill podium.
        // Let the entrance occupy whole rows on the correct contour.
        const upper=upperFront(q.suite,e)
        if(upper){
          const pitch=(h-start)/rows
          const grade=upper.grade??upper.a.lobby.door.grade
          const count=clamp(Math.ceil((grade-low-start+2.69)/pitch),1,rows)
          const cap=start+count*pitch
          storeys(b,e,q,upper.a,low,start-.047,cap)
          if(count<rows)envelope(b,e,q,q.form,low,cap,cap,h,rows-count,true)
        }else envelope(b,e,q,q.form,low,start-.047,start,h,rows,true)
      })
    }
    hallRoof(b,m,ring,[],walls,low+h,low+h,0,colour,h)
  }
  return layers
}

export function commercial(b,m,outline,lines,low,under,colour){
  const {r,s}=m
  if(m.id===mart)return columbiaMart(b)
  if(completedCampbell(r))return campbellHouse(b)
  if(m.id===4239815&&druryWorks(b,m,lines))return
  if(railFronts(b,m,low))return
  const [,,,wallDm,topDm,,kind,n,shape,,levels=[],holes=[]]=supportedEnvelope(plateEnvelope(surveyedEaves(s,r)))
  const walk=retailWalk(m,b.region)
  if(walk.cover)return
  const p=apartmentProfile(m,profile(m))
  if(wellesleyPlan(r))return wellesleyCentre(b,m,{p,storeys,labels:customers(b,m)})
  if(under==null&&surveyShell(b,m,outline,lines,low,p))return
  if(p.hall)return hallShell(b,m,low,p,colour)
  if(kind===1||kind===2||kind===9){
    const shops=neighbourhoodShop(b,m,outline,lines,low,under,colour,p)
    if(shops){
      if(levels.length)stacked(b,m,low,shops.wall,p,levels,colour)
      return
    }
  }
  const cutting=cuttingRoof(m)
  const folded=under==null&&!cutting&&measuredRow(m)
  const wall=folded?.inset?wallDm*.1:folded?folded.wall-low:cutting?cutting.wall-low:podiumHeight(p,wallDm*.1)
  const top=folded?.inset?wall:folded?folded.peak-low:cutting?cutting.top-low:wall+(topDm-wallDm)*.1
  if(under==null&&kind===7&&schoolWings(b,m,outline,lines,low,p,colour))return
  if(station(b,m,p,outline,lines,low)){
    signature(b,p,low,[],true)
    return
  }
  const cutouts=holes.map(h=>corners(h,s))
  const original=outline
  const surveyed=under==null&&!levels.length&&!holes.length&&!p.special&&walk.fronts
  if(surveyed||walk.gallery){
    lines=walk.lines
    outline=lines.map(e=>[e.x,e.z])
  }
  const kiwi=kiwiHotel(m,lines)
  const height=folded?drawFold(b,m,outline,lines,folded,colour):
    kiwi?{wall:low+wall,top:low+top,style:0}:
    hallRoof(b,cutting?.m||m,outline,cutouts,lines,low+wall,low+top,cutting?.style??shape,colour,0,original)
  if(walk.gallery)return glazedCourt(b,m,walk,height)
  if(height.nursery)return rooftop(b,m,lines,outline,cutouts,height,[],low,p,true)
  if(kiwi)kiwiHotelMesh(b,lines)
  if(officeEnvelope(b,m,lines,height.wall,low)){
    rooftop(b,m,lines,outline,cutouts,height,[],low,p,false)
    return
  }
  if(p.suite&&whitakerLobby(m.id)){
    whitakerTowers(b,m,p,lines,height.wall)
    rooftop(b,m,lines,outline,cutouts,height,[],low,p,false)
    return
  }
  const designed=!surveyed&&under==null&&(workshop(b,m,lines,low,height,p)||
    campus(b,m,lines,low,height,p)||parkingDeck(b,m,lines,low,height,p))
  const block=shoppingBlock(b,m,p)
  const floors=plateRows(r,floorCount(p,wall,n))
  const shifted=!surveyed&&under==null&&(block||b.level<2)&&walk.lines
  const street=block?.street||shifted||lines
  const active=!designed&&under==null&&!(p.special&&['post','ferry','town'].includes(p.special))
  const fronts=block?.fronts||(active?arcades(b,m,street,p):new Map())
  if(!block&&fronts.size&&!p.special&&!p.suite)fitShopCanopies(m,street,fronts,surveyed)
  const crown=top-wall<.18
  const count=block?.count||(shifted?highStreet(fronts,wall,low,floors):1)
  const storey=shifted&&walk.arcade?walk.arcade.soffit-low:wall*count/floors
  const plain=block&&p.height<21?10:p.podium
  if(!designed)for(let i=0;i<street.length;i++){
    if(kiwi&&kiwiHotelFace(i))continue
    const e=street[i],outer=lines[i]
    if(cutting&&cuttingWall(b,cutting,e,height))continue
    if(m.id===3972652&&i===1){grandEntrance(b,outer,low+wall);continue}
    const foot=foundation(b,e,under,low),a=fronts.get(e)
    if(!a&&seatWall(b,m,i,e,low+foot,low+wall))continue
    const measured=surveyed&&surveyed.get(e)
    if(measured){
      b.at(e.cx,low,e.cz,e.yaw,()=>surveyedShop(b,m,e,lines,a,p,low,foot,wall,colour,measured))
      if(!crown)fascia(b,e,low+wall,height,p.body,p.trim,false)
      continue
    }
    let screen=false
    if(p.frontage&&wingFront(b,e,p,low,low+foot,low+wall,i)){
      if(!crown)fascia(b,e,low+wall,height,p.body,p.trim,false)
      continue
    }
    if(shifted){
      b.at(e.cx,low,e.cz,e.yaw,()=>{
        if(a&&e.w>2.6){
          storeys(b,e,p,a,low,foot,storey)
          if(walk.arcade?.edge===i)flightReturn(b,e,a,foot,storey)
        }
        else envelope(b,e,p,plain,low,foot,Math.max(.04,foot),storey,count,false)
      })
      // Corner intersections are computed on the actual exterior walls.
      // A soffit closes the gap between each inset and its original roof.
      const y=low+storey
      const dx=Math.hypot(e.x-outer.x,e.z-outer.z),dz=Math.hypot(e.u-outer.u,e.v-outer.v)
      if(dx>.016||dz>.016){
        const l=[outer.x,y,outer.z],r=[outer.u,y,outer.v],a=[e.x,y,e.z],c=[e.u,y,e.v]
        if(dz>.016)b.face('paint',0x888682,r,l,c)
        if(dx>.016)b.face('paint',0x888682,c,l,a)
      }
      b.at(outer.cx,low,outer.cz,outer.yaw,()=>{
        screen=characterFacade(b,outer,p,a,low,storey,wall,height)
        if(screen)return
        if(storey<wall-.04)envelope(b,outer,p,plain,low,storey,storey,wall,floors-count,crown)
        else if(crown)ledge(b,-outer.w*.5,outer.w*.5,wall-.09,.34,.257,p.trim)
      })
    }else b.at(e.cx,low,e.cz,e.yaw,()=>{
      if(a&&e.w>2.6){
        const first=firstFloor(a,floors,wall,low)
        const cap=clamp(first*wall/floors,0,wall)
        storeys(b,e,p,a,low,foot,cap)
        screen=characterFacade(b,e,p,a,low,cap,wall,height)
        if(screen)return
        if(cap<wall-.04)envelope(b,e,p,plain,low,cap,cap,wall,floors-first,crown)
        else if(crown&&b.level<2)ledge(b,-e.w*.5,e.w*.5,wall-.09,.34,.257,p.trim)
      }else{
        const service=block&&plain===10&&!fronts.has(e)
        envelope(b,e,p,plain,low,foot,Math.max(.04,foot),wall,floors,crown)
        if(service)serviceFacade(b,m,e,low,wall,p)
      }
    })
    // A shared party wall stops just behind the shopfront. A projecting
    // domestic eave here would put two loose gutters over the cornice.
    if(!screen&&!crown){
      // Only an inset that reaches the original roof exposes the inner
      // face of the eave. Side returns still have a full wall below it.
      const heel=shifted&&Math.abs(wall-storey)<.001&&
        (outer.cx-e.cx)*outer.nx+(outer.cz-e.cz)*outer.nz>.016
      fascia(b,heel?{...outer,exposedHeel:true}:outer,low+wall,height,p.body,p.trim,!p.characterRow)
    }
  }
  for(const hole of cutouts){
    for(const e of edges(hole.reverse())){
      const foot=foundation(b,e,under,low)
      b.at(e.cx,low,e.cz,e.yaw,()=>envelope(b,e,p,p.podium,low,foot,.04,wall,floors,false))
      if(!crown)fascia(b,e,low+wall,height,p.body,p.trim,false)
    }
  }
  if(kiwi)return
  const layers=levels.length?stacked(b,m,low,wall,p,levels,colour):[]
  if(!p.special)drawCrowns(b,m,height,p)
  rooftop(b,m,lines,outline,cutouts,height,layers,low,p,designed)
  if(p.special)signature(b,p,low,layers,true)
  if(p.special==='town')townClock(b,low)
}
