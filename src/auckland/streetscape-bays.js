// Shared clearance and surface paint. Ownership is by surveyed bay,
// independent of the traffic direction and the street tile that draws it.
import rows from './streetscape-bays-data.js'

const cell=(x,z)=>x*65536+z
const grid=new Map()
for(const [a,b,heading,length,width,spaces,form,shift=0] of rows){
  const u=a*.01,v=b*.01,tx=Math.cos(heading*.00001),tz=Math.sin(heading*.00001)
  const x=u-tz*width*.005,z=v+tx*width*.005
  const bay={u,v,x,z,tx,tz,length:length*.01,width:width*.01,spaces,form,shift:shift*.01}
  const id=cell(Math.floor(x/120),Math.floor(z/120))
  if(!grid.has(id))grid.set(id,[])
  grid.get(id).push(bay)
}

// Allow for the longest bay, vehicle overhang and the texture collar.
export function* streetBays(x,z,radius){
  const r=radius+28
  for(let i=Math.floor((x-r)/120);i<=Math.floor((x+r)/120);i++)
    for(let j=Math.floor((z-r)/120);j<=Math.floor((z+r)/120);j++){
      const list=grid.get(cell(i,j))
      if(!list)continue
      for(const p of list){
        const span=radius+p.length*.5+5
        if(Math.abs(p.x-x)<=span&&Math.abs(p.z-z)<=span)yield p
      }
    }
}
export function reservedSpace(x,z){
  for(const p of streetBays(x,z,0)){
    const dx=x-p.x,dz=z-p.z
    if(Math.abs(p.tx*dx+p.tz*dz)<p.length*.5+2.899&&
      Math.abs(p.tz*dx-p.tx*dz)<p.width*.5+1.131)return true
  }
  return false
}
