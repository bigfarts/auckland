import {shade} from '../mesh.js'
import {clamp} from './world.js'
import {corners,edges,fascia} from './roofs.js'
import {bridgeClearances} from './archive.js'
import {retailWalk} from './architecture-walk.js'
import {landmark} from './architecture-landmarks.js'
import {upperFloors,towerSoffit} from './architecture-towerlines.js'
import {hallRoof} from './architecture-podium.js'
import {rooftop} from './architecture-rooftop.js'
import {profile} from './architecture-elevation.js'
import {publicPlan} from './architecture-public-plan.js'
import {publicShell} from './architecture-public-data.js'
import {bays,notice,skin} from './architecture-public-bays.js'
import {hubStair,hubWall} from './architecture-public-hub.js'
import {supplyTank} from './architecture-fire-tank.js'
import {applianceFront} from './architecture-public-station.js'
import {stationEnvelope} from './architecture-public-station-roofs.js'
import {field,sill,entry} from './architecture-public-foyer.js'
import {recess,footing} from './architecture-recess.js'
import {remueraSide} from './architecture-public-remuera.js'
import {edenVillage} from './architecture-public-eden.js'
import {northcoteChurch} from './architecture-public-northcote.js'
import {greyLynnStation} from './architecture-public-greylynn.js'
import {devonportRoof,devonportWall} from './architecture-public-library.js'
import {birkenheadWall} from './architecture-public-birkenhead.js'
import {peninsula} from './architecture-public-peninsula.js'
import {centralLibrary} from './architecture-public-central.js'
import {albertoLane} from './architecture-public-alberto.js'
import {panmureLibrary} from './architecture-public-panmure.js'
import {waitakereLibrary,unitec} from './architecture-public-waitakere.js'
import {federalBridge} from './architecture-public-federal.js'
import {vulcanFront} from './architecture-public-vulcan.js'
import {elliottHotel} from './architecture-public-elliott.js'
import {albanChurch} from './architecture-public-alban.js'
import {capitolCinema} from './architecture-public-capitol.js'
import {capitol,capitolRow} from './architecture-public-capitol-plan.js'
import {cinemaNeighbours} from './architecture-public-capitol-row.js'
import {melvilleCentre} from './architecture-public-melville.js'
import {squareStore} from './architecture-public-frey-steps.js'
import {oConnell} from './architecture-public-oconnell.js'
import {carport} from './architecture-service-carport.js'
import {greenhouse} from './architecture-service-greenhouse.js'
import {conveniences} from './architecture-service-facilities.js'
import {serviceExterior} from './architecture-service-exterior.js'
import {parnellBaths,bathsWest} from './architecture-public-baths.js'
import {puhiFacilities} from './architecture-public-puhi.js'

const limestone=0xd4cebd,metal=0x777977,concrete=0x938f85

function gutter(b,p,e,bounds,grade,y,h){
  const w=e.w,l=-w*.5,r=-l
  if(b.level>1||w<.927||h-y<.4)return
  if(p.old){
    sill(b,0,h-.129,w+.067,.183,.279,p.trim,.088)
    sill(b,0,h-.279,w+.026,.091,.211,shade(p.trim,.893),.069)
    recess(b,bounds,0,h-.296,w,.126,.204,.518)
  }
  if(p.material==='siding'){
    for(const side of [-1,1]){
      const x=side*(r-.059)
      sill(b,x,(h+y)*.5,.117,h-y,.091,p.trim,.037)
    }
    sill(b,0,h-.107,w,.171,.109,p.trim,.047)
  }
  if(b.level||w<4.91)return
  const side=e.nx+e.nz>.02?1:-1
  const x=side*(r-.207)
  const bottom=grade(x)+.059,top=h-.174
  if(top-bottom<1.68)return
  const tone=p.old||p.material==='siding'?shade(p.trim,.812):metal
  b.pipe([x,bottom,.088],[x,top-.223,.088],.043,tone,'paint',.043,8,false)
  b.pipe([x,top-.223,.088],[x,top,.167],.043,tone,'paint',.043,7,false)
  for(let d=bottom+.268;d<top-.239;d+=1.913){
    b.pipe([x,d,.088],[x,d+.033,.088],.049,tone,'paint',.049,7,false)
    b.box(x,d+.013,.028,.164,.028,.06,metal)
  }
  recess(b,bounds,x,(bottom+top)*.5,.077,top-bottom,.142,.379)
}

function doorBay(b,m,e,p,l,r,y,h,bounds,i){
  const {t}=p.door
  const reach=Math.min(Math.min(t-l,r-t)-.11,p.branch?3.27:p.old?1.259:2.193)
  const width=Math.max(.741,reach)
  const left=Math.max(l,t-width),right=Math.min(r,t+width)
  if(!entry(b,m,e,p,left,right,y,h,bounds))return false
  const club=p.use==='hall'||p.use==='recreation'||p.use==='gathering'
  for(const side of [-1,1]){
    let from=side===-1?l:right,to=side===-1?left:r
    const room=to-from
    if(club&&room>2.347&&side===(left-l>r-right?-1:1)){
      const x=side<0?to-.842:from+.842
      skin(b,p,x-.842,x+.842,y,h)
      notice(b,p,x,y+1.477,1.241)
      if(side<0)to=x-.842
      else from=x+.842
    }
    bays(b,m,e,p,from,to,y,h,bounds,i+side*173,true)
  }
  return true
}

// Every face has its own strip foundation. Include intermediate grade
// samples along the foot of long sports halls and civic centres.
function frontage(b,m,p,e,low,i,roofHeight){
  const h=p.height,w=e.w,r=w*.5,l=-r
  const grade=(t,d=.315)=>b.ground(e.cx+t*e.nz+d*e.nx,e.cz-t*e.nx+d*e.nz)-low+.141
  const n=clamp(Math.ceil(w/3.861),1,28)
  let bottom=Infinity,peak=-Infinity
  for(let j=0;j<=n;j++){
    const d=grade(l+w*j/n)
    bottom=Math.min(bottom,d)
    peak=Math.max(peak,d)
  }
  const main=e===p.door?.e
  let y=main?grade(p.door.t):clamp(0,bottom,Math.max(bottom,peak))
  const foot=Math.min(-.355,bottom-.434,y-.277)
  const bounds={left:l,right:r,base:foot,head:h,z:.007}
  if(p.hub)return hubWall(b,p,e,i,foot,grade)
  if(p.branch==='remuera')return remueraSide(b,e,p,i,foot,h,low,bounds,grade)
  if(p.branch==='devonport'&&p.door)return devonportWall(b,m,e,p,i,foot,grade)
  if(p.branch==='birkenhead')return birkenheadWall(b,m,e,p,i,foot,grade)
  const gap=h-y
  if(gap<1.575||w<1.281){
    skin(b,p,l,r,foot,h)
    return
  }
  const appliance=p.use==='station'&&(p.branch==='greylynn'?i===9:main)
  if(appliance){
    const roofAt=t=>roofHeight(e.cx+t*e.nz,e.cz-t*e.nx)-low
    if(applianceFront(b,e,p,l,r,foot,h,bounds,grade,roofAt))return
  }
  const base=p.material==='archBrick'?shade(p.body,.782):concrete
  field(b,l,r,foot,y,0,base,b.level<2?'plaster':'far',[.268,.268,.724,.724])
  const rows=clamp(p.rows,1,Math.max(1,Math.floor(gap/2.737)))
  const first=Math.min(h,y+gap/rows)
  if(!main||!doorBay(b,m,e,p,l,r,y,first,bounds,i))
    bays(b,m,e,p,l,r,y,first,bounds,i)
  for(let row=1;row<rows;row++){
    const below=y+row*gap/rows
    const high=y+(row+1)*gap/rows
    bays(b,m,e,p,l,r,below,high,bounds,i*23+row)
    sill(b,0,below,w,.167,.207,p.old?limestone:shade(p.body,.812),.069)
    recess(b,bounds,0,below-.059,w,.157,.22,.48)
  }
  gutter(b,p,e,bounds,grade,foot,h)
  footing(b,(x,z)=>grade(x,z)-.141,l,r)
}

function high(b,m,p,e,low,layer,i){
  const h=layer.h-layer.start
  b.at(e.cx,low+layer.start,e.cz,e.yaw,()=>{
    const w=e.w,l=-w*.5,r=-l
    if(w<1.3||h<2.1){
      skin(b,p,l,r,-.14,h)
      return
    }
    const bounds={left:l,right:r,base:-.08,head:h,z:.007}
    const n=clamp(Math.round(h/4.21),1,4)
    for(let j=0;j<n;j++)bays(b,m,e,p,l,r,j*h/n-.006,(j+1)*h/n,bounds,i+j*37)
    sill(b,0,h-.106,w,.214,.184,p.trim,.06)
  })
}

export function publicBuilding(b,m,outline,lines,low){
  const {r,s,id}=m
  if(id===3947376)return parnellBaths(b)
  if(id===3947403)return bathsWest(b)
  if(r[6]===9&&carport(b,m,outline,lines))return true
  if(r[6]===9&&greenhouse(b,m,outline,lines,low))return true
  if(r[6]===9&&conveniences(b,m,outline,lines,low))return true
  if(r[6]===9&&serviceExterior(b,m,outline,lines,low))return true
  if(id===-906971178)return puhiFacilities(b)
  if(federalBridge(b,id)||vulcanFront(b,id)||oConnell(b,id))return true
  if(id===3973022&&lines.length===8)return melvilleCentre(b)
  if(id===3973296&&lines.length===4)return true
  if(id===-1343150740&&lines.length===4)return squareStore(b)
  if(id===3972682&&lines.length===10)return elliottHotel(b)
  if(id===3967772&&lines.length===23)return albanChurch(b)
  if(id===capitol.north&&lines.length===6)return true
  if(id===capitol.id&&lines.length===4)return capitolCinema(b)
  if(id>=3967231&&id<=3967237&&capitolRow[id])return cinemaNeighbours(b,capitolRow[id])
  if(id===-914971308&&lines.length===6)return albertoLane(b)
  if(id===3674234&&lines.length===21)return unitec(b,m,lines,outline)
  if(!publicShell(r)||bridgeClearances.has(id)||landmark(m.x,m.z,id))return false
  if(id===4012643&&lines.length===18)return edenVillage(b,lines)
  if(id===3910090&&lines.length===36)return northcoteChurch(b,m,lines,low)
  const walk=retailWalk(m,b.region)
  // Preserve bespoke shops and mapped covered footways. A small setback
  // can be carried directly into the clipped roof without changing access.
  if(walk.cover||walk.fronts)return false
  const original=outline
  if(walk.lines){
    if(walk.lines.some((e,i)=>Math.hypot(e.cx-lines[i].cx,e.cz-lines[i].cz)>.648))return false
    lines=walk.lines
    outline=lines.map(e=>[e.x,e.z])
  }
  const p=publicPlan(b,m,lines,walk)
  if(p.branch==='central'&&lines.length===7)return centralLibrary(b,m,p,lines,outline,low)
  if(p.branch==='panmure'&&lines.length===40)return panmureLibrary(b,m,p,lines,outline)
  if(p.branch==='waitakere'&&lines.length===18)return waitakereLibrary(b,m,p,lines,outline)
  if(p.branch==='teatatu'&&lines.length===12)return peninsula(b,m,p,lines,low)
  if(id===3989897&&lines.length===12)return greyLynnStation(b,m,p,lines,low)
  if(p.hub)hubStair(b)
  if(p.fireTank)supplyTank(b)
  if(p.use==='station'&&stationEnvelope(b,m,p,lines,low,frontage))return true
  const holes=r[11]?.map(path=>corners(path,s))||[]
  const profileData=profile(m)
  const colour=r[5]||0x606460
  const height=hallRoof(b,m,outline,holes,lines,low+p.height,low+r[4]*.1,r[8],colour,0,original)
  for(const [i,e] of lines.entries()){
    b.at(e.cx,low,e.cz,e.yaw,()=>frontage(b,m,p,e,low,i,height))
    fascia(b,e,low+p.height,height,p.body,p.trim,b.level<2,!p.sloped,p.material,p.old?.255:p.sloped?.322:.114)
  }
  for(const ring of holes){
    for(const [i,e] of edges(ring.slice().reverse()).entries()){
      b.at(e.cx,low,e.cz,e.yaw,()=>frontage(b,m,p,e,low,i,height))
      fascia(b,e,low+p.height,height,p.body,p.trim,false,!p.sloped,p.material)
    }
  }
  if(p.branch==='devonport'){
    devonportRoof(b,lines[0],low)
    return true
  }
  const layers=upperFloors(s,profileData,p.height,r[10]||[])
  for(const layer of layers){
    towerSoffit(b,layer,low)
    for(const [i,e] of layer.walls.entries())high(b,m,p,e,low,layer,i)
    hallRoof(b,m,layer.ring,[],layer.walls,low+layer.h,low+layer.h,0,colour,layer.h)
  }
  rooftop(b,m,lines,outline,holes,height,layers,low,profileData,true)
  return true
}
