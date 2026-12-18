// Resolve the active storefronts in the same georeferenced frame as the
// street worker. Run by shop_aprons.py. No model data lives in this script.
import {fileURLToPath} from 'node:url'
import {district} from '../../test/district.mjs'
import {commercialUse,commercialSites} from '../../src/auckland/architecture-retail-use.js'
import {shopEntries} from '../../src/auckland/architecture-shop-entries.js'
import {forecourts} from '../../src/auckland/streetscape-access.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {within} from '../../src/auckland/world.js'

export function onPad(p,x,z){
  if(p.points)return within(p.points.flat(),x,z)
  const dx=x-p.cx,dz=z-p.cz
  const v=dx*p.nx+dz*p.nz,u=dx*p.nz-dz*p.nx
  return v>=0&&v<p.depth&&Math.abs(u)<p.w*.5+.53
}

export function* shopSites(){
  const {world,area}=district()
  for(const [id,info] of commercialSites()){
    const [x,z]=info[3]
    area(x,z,186)
    const m=[...world.houses(x,z,67,true)].find(m=>m.id===id&&commercialUse(m.r))
    if(!m)continue
    const pads=[...forecourts(world,x,z,62)]
    for(const f of shopEntries(world,m)){
      const {e}=f
      const project=(u,v)=>[e.cx+e.nz*u+e.nx*v,e.cz-e.nx*u+e.nz*v]
      const doors=f.units.map(u=>u.door).filter(Boolean)
      if(doors.length)yield {world,m,id,pads,e,f,doors,project,role:info[0],name:info[3][2]}
    }
  }
}

// Survey only storefronts with one or more interrupted concrete approaches.
// Exclude our own output when rebuilding the source polygons.
function covered({pads,project,doors}){
  const base=pads.filter(p=>!p.entrance)
  for(const door of doors)for(const u of [-.41,0,.41])for(const v of [.14,.81,1.46]){
    const [x,z]=project(door.t+u,v)
    if(!base.some(p=>onPad(p,x,z)))return false
  }
  return true
}

function grid({world,m,id,e,f,doors,project,role,name}){
  const step=.3,left=Math.floor((f.l-5.41)/step)*step
  const cols=Math.ceil((f.r+5.41-left)/step)+1,rows=82
  const mask=new Uint8Array(cols*rows)
  const other=h=>h.id!==id
  const publicWay=r=>r.k>=3&&r.k<=14&&!(r.flags&6)&&(r.flags>>10&3)!==2
  for(let i=0;i<cols;i++){
    const u=left+i*step,y0=world.terrain(...project(u,.18))
    let previous=y0
    for(let j=0;j<rows;j++){
      const v=step*j,[x,z]=project(u,v)
      const y=world.terrain(x,z),rise=Math.abs(y-previous)
      previous=y
      const blocked=(v>.28&&world.blocked(x,z,.147,other))||
        trunkInPath(x,z,x,z,.24,world)||rise>.128||Math.abs(y-y0)>.53+.156*v
      if(blocked){mask[j*cols+i]=1;continue}
      const way=world.roadAt(x,z,.14,publicWay)
      if(!way)continue
      const k=way.road.k
      const centre=way.d<.31||k<=8&&(way.d<way.road.half-.158)
      mask[j*cols+i]=(k>=10?2:k>=9?4:6)+Number(centre)
    }
  }
  const origin=[e.cx,e.cz,e.nx,e.nz]
  return {id,index:f.index,role,name,origin,l:f.l,r:f.r,doors:doors.map(d=>[d.t,d.width]),
    step,left,rows,cols,mask:Buffer.from(mask).toString('base64')}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  for(const s of shopSites())if(!covered(s))console.log(JSON.stringify(grid(s)))
}
