// A recorded entrance belongs to one specific wall of a surveyed shell.
// Store the position on the source segment so an inset arcade, cropped
// row or reversed ring can resolve it in its own local coordinate frame.
import {publicShell} from './architecture-public-data.js'
import records from './architecture-entrance-data.js'
import {structureStamp} from './architecture-plan-stamp.js'

export function hasEntry(m){return records.has(m.id)}

function project(m,e,data,k,setback){
  const ring=m.r[1],edge=data[k],f=data[k+1]*.0001
  const i=(Math.abs(edge)-1)*2,j=(i+2)%ring.length
  const dx=ring[j]-ring[i],dz=ring[j+1]-ring[i+1]
  const along=Math.sign(edge)*(dx*e.nz-dz*e.nx)
  if(along<.996*Math.hypot(dx,dz))return
  const x=m.s.x+.1*(ring[i]+dx*f)-e.cx
  const z=m.s.z+.1*(ring[i+1]+dz*f)-e.cz
  const d=x*e.nx+z*e.nz
  if(d<-.051||d>setback+.051)return
  return x*e.nz-z*e.nx
}

export function recordedEntry(m,e,target,l,r,setback=0){
  const data=records.get(m.id)
  if(!data||publicShell(m.r)||data[0]!==structureStamp(m.r))return
  let best
  for(let k=1;k<data.length;k+=3){
    const role=data[k+2],t=project(m,e,data,k,setback)
    if(t==null||t<l||t>r)continue
    // Descending priority from main (4) to home (3), shop (2), generic (1).
    // Role 0 denotes a sole private walk tip, never a surveyed door.
    if(!best||role>best.role||role===best.role&&Math.abs(t-target)<Math.abs(best.t-target))
      best={t,role,sole:data.length===4}
  }
  return best
}

// Multiple tagged homes on one wall can resolve an entire terrace.
// Require a single regular row, including believable end-to-wall widths.
// No new street names, unit numbers or public connections are inferred.
export function recordedRow(m,e){
  const data=records.get(m.id)
  if(!data||publicShell(m.r)||data.length<10||data.length>37||data[0]!==structureStamp(m.r))return
  const points=[]
  for(let k=1;k<data.length;k+=3){
    if(data[k]!==data[1]||data[k+2]!==3)return
    const t=project(m,e,data,k,0)
    if(t==null||Math.abs(t)>e.w*.5-.97)return
    points.push({t,number:''})
  }
  points.sort((a,b)=>a.t-b.t)
  const mean=e.w/points.length
  if(mean<3.17||mean>9.68)return
  for(let i=1;i<points.length;i++){
    const gap=points[i].t-points[i-1].t
    if(gap<Math.max(2.94,mean*.56)||gap>mean*1.62)return
  }
  if(points[0].t+e.w*.5>mean||e.w*.5-points.at(-1).t>mean)return
  return points
}
