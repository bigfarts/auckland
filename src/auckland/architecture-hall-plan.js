// Resolve the store and its approach from the same wall, threshold,
// grade and tenancies in both the architecture and footpath workers.
import {hash,clamp} from './world.js'
import {edges,corners} from './roofs.js'
import {hallSites} from './architecture-hall-data.js'
import {retailWalk} from './architecture-walk.js'
import {entryBay} from './architecture-shop-entry.js'

const layouts=new WeakMap()
const grade=(b,e,t)=>b.ground(e.cx+t*e.nz+.286*e.nx,e.cz-t*e.nx+.286*e.nz)
const noDoor=(m,i,name)=>m.id===3824531&&(i===11&&name==='North Beach'||i===66&&!name||i===30&&!name)
const noCanopy=/^(Crackerjack|The Outlet|Repco|Toyworld|Spotlight|Bedpost)$/i

function fit(b,m,p,site,e,i,l,r,top,name){
  const width=r-l,centre=(l+r)*.5
  const x=e.cx+centre*e.nz,z=e.cz-centre*e.nx
  const surface=grade(b,e,centre),seed=hash(x,z,p.seed)
  const tilt=grade(b,e,r-.13)-grade(b,e,l+.13)
  const frontage=Math.max(2.66,Math.min(width-.16,Math.abs(tilt)>.633?7.12:9.58))
  const off=width>15&&(seed&3)===1?width*.108:0
  const bank=t=>({
    t,w:frontage,grade:grade(b,e,t),x:e.cx+t*e.nz,z:e.cz-t*e.nx
  })
  let main=bank(centre+off)
  const usable=width>=3.39&&!noDoor(m,i,name)
  let best
  for(const delta of [off,0,-.19*width,.19*width,-.314*width,.314*width]){
    if(!usable||Math.abs(delta)>=(width-frontage)*.5)continue
    const bay=bank(centre+delta)
    const contact=entryBay(b,m,e,bay,p,true,Infinity)
    if(contact){best=contact;main=bay;break}
  }
  if(best){
    main.grade=best.grade
    main.entry=best.index
    main.door={...best,e,w:best.width,nx:e.nx,nz:e.nz}
  }
  main.access=!!best
  const office=m.id===3860165&&i!==7
  const height=clamp(top-surface,.52,13.6)
  const glass=clamp(height*.451,2.81,3.876)
  const head=main.grade+(office?3.953:name==='JD'?4.12:glass)
  const infill=Math.max(top+(office?.14:.31),head+.96)
  const depth=noCanopy.test(name)&&!site.inset?.[i] ? .227 : site.projection[i]
  return {e,i,l,r,width,t:centre,x,z,name,grade:surface,head,top:infill,depth,office,main,seed}
}

export function hallLayout(b,m,p){
  const site=hallSites[m.id]
  if(!site)return
  const saved=layouts.get(m)
  if(saved)return saved
  const outer=edges(corners(m.r[1],m.s))
  const walk=retailWalk(m,b.region)
  const walls=walk.lines||outer
  const fronts=new Map(),units=[]
  for(const [i,fraction,top,title]of site.fronts){
    const e=walls[i]
    if(!e)continue
    let row=fronts.get(i)
    if(!row){row=[];fronts.set(i,row)}
    const l=row.at(-1)?.r??-e.w*.5,r=(fraction-.5)*e.w
    const unit=fit(b,m,p,site,e,i,l,r,top,title)
    row.push(unit)
    units.push(unit)
  }
  const layout={walls,outer,fronts,units,site}
  layouts.set(m,layout)
  return layout
}

export function hallEntrances(world,m){
  if(!hallSites[m.id])return []
  const b={region:world,ground(x,z){
    const y=world.terrain(x,z)
    return world.motorways?.cut(x,z,y)??y
  }}
  const p={seed:hash(m.x,m.z,m.id)}
  return hallLayout(b,m,p).units.map(u=>u.main.door).filter(Boolean)
}
