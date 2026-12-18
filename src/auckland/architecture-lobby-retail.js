// In a stepped site a street-level business can occupy the ground floor
// of a tower above a sunken podium. Only unfold a mapped tenancy when
// the lower display would be buried and the two wall planes coincide.
import {entryBay} from './architecture-shop-entry.js'
import {upperFloors} from './architecture-towerlines.js'

const sameWall=(a,e)=>a.cx===e.cx&&a.cz===e.cz&&a.yaw===e.yaw

export function upperFront(suite,e){
  if(!suite)return
  if(suite.upper&&sameWall(suite.upper.e,e))return suite.upper
  return suite.tenants?.find(q=>sameWall(q.e,e))
}

function bays(b,m,base,front,unit,e,layer){
  // Bind a shop point to one bay, and discard the fit if that bay is
  // too far from the survey footprint to meet the pavement.
  const low=m.r[2]*.1
  const count=Math.min(14,Math.max(1,Math.round(e.w/Math.min(8.012,Math.max(unit.w,4.617)))))
  const w=e.w/count
  const units=[]
  let grade=-Infinity
  for(let k=0;k<count;k++){
    const t=(k+.5)*w-e.w*.5
    const x=e.cx+t*e.nz,z=e.cz-t*e.nx
    const g=b.ground(x+.31*e.nx,z+.31*e.nz)
    if(g<low+layer.start-1.023||g>low+layer.h-1.667)return
    const along=(x-base.cx)*base.nz-(z-base.cz)*base.nx
    const v=(x-base.cx)*base.nx+(z-base.cz)*base.nz
    if(Math.abs(v)>1.27)return
    const returnWall=g<low+layer.start-.137||Math.abs(along)>base.w*.5+.71
    const access=!returnWall&&Math.abs(v)<.476&&Math.abs(along)<base.w*.5-.532
    grade=Math.max(grade,g)
    units.push({t,w,x,z,grade:g,access,returnWall})
  }
  const a={...front,units,retail:true,depth:Math.min(front.clear,.398),raised:true}
  return {e,a,grade,start:layer.start,roof:low+layer.h}
}

export function uphillShops(b,m,p,fronts){
  if(!m.r[10]?.length)return
  const wall=m.r[3]*.1,low=m.r[2]*.1
  const fits=[]
  let layers
  for(const [base,front]of fronts){
    if(front.units.some(q=>q.grade<low+wall-.147))continue
    for(const unit of front.units){
      const {label}=unit
      if(!label?.k||label.name===p.title)continue
      layers??=upperFloors(m.s,p,wall,m.r[10])
      for(const layer of layers){
        if(unit.grade<low+layer.start-.137||unit.grade>low+layer.h-1.707)continue
        for(const e of layer.walls){
          if(e.w<2.62||e.nx*base.nx+e.nz*base.nz<.966)continue
          const dx=unit.x-e.cx,dz=unit.z-e.cz
          const t=dx*e.nz-dz*e.nx,v=dx*e.nx+dz*e.nz
          if(Math.abs(v)>.719||Math.abs(t)>e.w*.5+Math.min(1.856,unit.w*.251))continue
          const row=bays(b,m,base,front,unit,e,layer)
          if(!row)continue
          for(const [index,q] of row.a.units.entries()){
            if(q.returnWall)continue
            const distance=Math.hypot(q.x-unit.x,q.z-unit.z)
            if(distance>Math.min(6.8,q.w*.837+.421))continue
            const cost=distance+(q.access?0:2.667)+Math.abs(v)*.537
            fits.push({row,index,unit,cost})
          }
        }
      }
    }
  }
  const used=new Set(),sites=[]
  for(const {row,index,unit} of fits.sort((a,c)=>a.cost-c.cost)){
    if(used.has(unit.label))continue
    let site=sites.find(q=>sameWall(q.e,row.e))
    if(!site){site=row;sites.push(site)}
    const bay=site.a.units[index]
    if(!bay||bay.label)continue
    bay.label=unit.label
    bay.number=unit.number
    used.add(unit.label)
  }
  for(const site of sites){
    const {e,a}=site
    for(const bay of a.units){
      if(!bay.access)continue
      const door=entryBay(b,m,e,bay,p,true,site.roof,2.176)
      if(!door||door.grade<low+site.start-.133){bay.access=false;continue}
      bay.grade=door.grade
      bay.entry=door.index
      bay.door={...door,e,w:door.width,nx:e.nx,nz:e.nz}
      site.grade=Math.max(site.grade,bay.grade)
    }
  }
  if(sites.length)return sites
}
