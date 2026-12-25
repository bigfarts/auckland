import {laneFallback} from './architecture-plan-stamp.js'
import {storageRanges} from './coastal-storage-data.js'

const plans=new Map()
for(const page of Object.values(storageRanges)){
  for(const [,,,row,mm,faces] of page.slice(2)){
    plans.set(row[0],{row,faces,h:mm.map(v=>v*.001)})
  }
}

function site(r){
  const plan=plans.get(r[0])
  if(!plan||r.length!==9||r[2]!==plan.row[2])return
  const ring=plan.row[1]
  if(r[1].length===ring.length&&ring.every((v,i)=>r[1][i]===v))return plan
}

export function applyStorage(r){
  const plan=site(r)
  if(!plan||!laneFallback(r,1))return false
  for(let i=3;i<9;i++)r[i]=plan.row[i]
  return true
}

export function storagePlan(r){
  if(r[6]!==9||r[8]!==3)return
  const plan=site(r)
  if(plan&&plan.row.every((v,i)=>i<3||v===r[i]))return plan
}

// Intersect exactly the two rendered triangles of each sheet. Keep a
// conservative crest for a query beyond the outside of the roof.
export function storageHeight({faces,h},lines){
  const triangles=[]
  for(const [a,b,c,d] of faces)triangles.push([a,b,c],[a,c,d])
  return (x,z)=>{
    for(const [a,b,c] of triangles){
      const A=lines[a],B=lines[b],C=lines[c]
      const u=B.x-A.x,v=B.z-A.z,w=C.x-A.x,t=C.z-A.z
      const det=u*t-w*v,dx=x-A.x,dz=z-A.z
      const p=(dx*t-dz*w)/det,q=(u*dz-v*dx)/det
      if(p>=-1e-6&&q>=-1e-6&&p+q<=1.000001)return h[a]+p*(h[b]-h[a])+q*(h[c]-h[a])
    }
    return Math.max(...h)
  }
}
