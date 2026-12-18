// Small detached service buildings. Only their observable envelope is
// modelled. Dimensions follow the survey while panel joints, grilles
// and door layouts are inferred from local prefabricated buildings.
import {shade} from '../mesh.js'
import {hash,clamp} from './world.js'
import {roof,fascia,houseWall,housePeak} from './roofs.js'
import {frontage} from './architecture-front.js'
import {groundAt} from './streetscape-height.js'
import {serviceRole} from './architecture-service-plan.js'
import {separateFront} from './architecture-service-use.js'
import {grille,ribWall} from './architecture-service-screens.js'

const precast=[0x92958a,0x9a9e98,0xa7a79f,0xb4b6aa,0x717971,0x8c8e88]
const sheet=[0xb7b8b3,0x909291,0x6e7879,0x819091,0x666c68,0x455950]
const trim=[0x5f635d,0x535959,0x4b5a53,0x66696a,0x546065,0x465550]
const dark=0x353938

// Determine the opening from the same fitted garage or storage door
// that supplied the public curb. Never extend a lintel into a low eave.
function aperture(b,e,g,top){
  const width=Math.min(g.w,e.w-2*Math.abs(g.t)-.15)
  const base=t=>groundAt(b,e.cx+t*e.nz+e.nx*.113,e.cz-t*e.nx+e.nz*.113)+.137
  const sill=Math.max(base(g.t-width*.5),base(g.t),base(g.t+width*.5))
  return {e,t:g.t,width,sill,doorTop:Math.min(top-.117,sill+(width>1.86?2.713:2.116))}
}
function fitting(b,m,lines,top){
  const split=separateFront(m)
  const f=split?frontage(Object.create(b),split,lines):frontage(b,m,lines)
  const g=f.garage||f.service||f.door
  if(g){
    const a=aperture(b,f.front,g,top)
    if(a.width>.751&&a.doorTop>a.sill+1.752)return a
  }
  let best=null,merit=Infinity
  for(const e of lines){
    if(e.w<1.256)continue
    const p=aperture(b,e,{t:0,w:.926},top)
    if(p.doorTop<p.sill+1.748)continue
    if(b.region.blocked(e.cx+.743*e.nx,e.cz+.743*e.nz,.367))continue
    const d=p.sill-.027*e.w
    if(d<merit){best=p;merit=d}
  }
  return best
}

function steelDoors(b,g,p){
  const {t,width:w,sill:y}=g,h=g.doorTop-y
  const n=w>3.603?4:w>1.695?2:1
  const l=t-w*.5,r=t+w*.5
  b.box(t,y+.5*h,.021,w+.104,h+.046,.047,p.trim,'metal')
  b.box(t,y+.5*h,.047,w+.006,h-.007,.012,dark,'metal')
  for(let i=0;i<n;i++){
    const x=l+w*(i+.5)/n,d=w/n-.014
    b.box(x,y+h*.5,.058,d,h-.021,.021,p.door,'metal')
    if(n>1||p.fluted){
      const vent=Math.min(d*.804,.843)
      grille(b,x,y+Math.min(h-.371,1.847),.066,vent,.413,p.trim)
      if(h>2.11&&n>1)grille(b,x,y+.394,.066,vent,.341,p.trim)
    }
    if(b.level)continue
    const side=i%2?-1:1
    const x0=x-d*.5*side
    for(const v of [.197,h*.559,h-.191]){
      b.box(x0+.039*side,y+v,.079,.084,.051,.019,p.trim,'metal')
      b.box(x0,y+v,.084,.021,.103,.024,0x969991,'metal')
    }
    if(i===Math.max(0,n*.5-1)||n===1){
      const u=x+side*(d*.5-.116)
      b.box(u,y+1.055,.081,.064,.297,.014,p.trim,'metal')
      b.box(u,y+1.045,.139,.021,.202,.026,0xb1b5ae,'metal')
      for(const j of [-1,1])b.box(u,y+1.045+.092*j,.108,.026,.018,.051,0x818683,'metal')
    }
  }
  if(!b.level){
    for(const x of [l-.027,r+.027])
      b.box(x,y+h*.5,.077,.049,h+.041,.067,p.trim,'metal')
    b.box(t,g.doorTop+.041,.081,w+.146,.052,.143,p.trim,'metal')
    b.box(t,y-.028,.077,w+.098,.11,.203,0x747772,'metal')
  }
}

function panel(b,e,low,high,p,g){
  const k=e.w*.5
  const ground=t=>groundAt(b,e.cx+t*e.nz+.055*e.nx,e.cz-t*e.nx+.055*e.nz)+.123
  const left=ground(-k),right=ground(k)
  const base=Math.min(left,right,ground(0),low)-.526
  const open=g&&Math.abs(g.e.cx-e.cx)+Math.abs(g.e.cz-e.cz)<.001
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    b.face(p.finish,p.wall,[-k,base,0],[k,base,0],[k,high,0],[-k,high,0],
      [-k,base,k,base,k,high,-k,high],[.398,.414,.808,.792])
    if(b.level>1)return
    b.line(-k,left+.061,.016,k,right+.061,.016,.162,.044,p.trim,'metal')
    const strips=open?[[-k,g.t-g.width*.5-.074],[g.t+g.width*.5+.074,k]]:[[-k,k]]
    for(const [l,r] of strips){
      if(r-l<.086)continue
      const n=Math.ceil((r-l)/(p.metal?1.112:2.573))
      for(let i=0;i<n;i++){
        const x=l+(r-l)*i/n,x1=x+(r-l)/n
        const y=Math.min(ground(x),ground(x1))+.093
        if(high-y<.123)continue
        if(p.fluted)ribWall(b,x+.009,x1-.009,y,high-.121,p.wall)
        if(i&&!b.level)b.box(x,(y+high)*.5,.006,.012,high-y,.017,p.trim,'paint')
      }
      if(!open&&r-l>1.254){
        const x=l+Math.min(.257*(r-l),1.267)
        if(high-ground(x)>1.395)
          grille(b,x,high-.605,p.fluted?.032:.006,Math.min(.874,.294*(r-l)),.449,p.trim)
      }
    }
    for(const [x,y] of [[-k,left],[k,right]])
      if(high-y>.06)b.box(x,(y+high)*.5,.023,.061,high-y,.061,p.trim,'metal')
    if(open)steelDoors(b,g,p)
  })
}

export function serviceExterior(b,m,outline,lines,low){
  if(serviceRole(m.id)!=='service')return false
  const {r}=m,key=hash(m.x,m.z,m.id)
  const high=low+houseWall(r,outline,lines),peak=low+housePeak(r,outline,lines)
  const flat=!r[8]||peak-high<.19,metal=flat&&(key&3)!==1
  const wall=metal?sheet[key%sheet.length]:precast[key%precast.length]
  const p={metal,wall,fluted:!metal&&(key%3!==2),finish:metal?'metal':'plaster',
    trim:trim[(key>>>9)%trim.length],door:metal?shade(wall,.958):sheet[(key>>>5)%sheet.length]}
  const g=fitting(b,m,lines,high)
  const skin=roof(b,outline,[],lines,high,peak,r[8],r[5]||p.trim,b.level<2,'roof',r[12])
  for(const e of lines){
    panel(b,e,low,high,p,g)
    const header=g&&Math.abs(e.cx-g.e.cx)+Math.abs(e.cz-g.e.cz)<.001?
      {x:g.t,half:g.width*.5+.077,top:g.doorTop+.064}:null
    fascia(b,e,high,skin,p.wall,p.trim,b.level<2,flat,p.finish,metal?.116:.181,null,header)
  }
  return true
}
