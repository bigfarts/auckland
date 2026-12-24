// Low-cost silhouettes built from the same sections as the walk. Each
// memorial keeps its own street-cell ownership while a distant court is
// replaced by its detailed counterpart in the neighbouring street cell.
import {monumentPoint,terrace,parapets} from './maungakiekie-plan.js'
import {memorialPoint,monumentV,panels} from './architecture-memorial-plan.js'
import {cenotaphProfile} from './architecture-memorial.js'

const pos=plan=>(u,y,v)=>{
  const [x,z]=plan(u,v)
  return [x,y,z]
}

export function summitBase(b){
  const p=pos(monumentPoint)
  for(const {points,y,stair} of terrace){
    const f=points.map(([u,v])=>p(u,y,v))
    const [a,c,,d]=f
    if((c[2]-a[2])*(d[0]-a[0])<(c[0]-a[0])*(d[2]-a[2]))f.reverse()
    b.face('paint',stair?0xa59d90:0x956e61,...f)
  }
  for(const {p:[u,v],q:[x,z],y,h,w,tx,tz} of parapets){
    const at=(a,c,f,r)=>p(a-tz*r*w*.5,f,c+tx*r*w*.5)
    const a=at(u,v,y,1),c=at(x,z,h,1),d=at(x,z,h,-1),e=at(u,v,y,-1)
    b.face('paint',0x74736d,a,c,d,e)
    b.face('paint',0x64635d,at(u,v,y-4.7,1),at(x,z,h-4.7,1),c,a)
    b.face('paint',0x66665f,at(x,z,h-4.7,-1),at(u,v,y-4.7,-1),e,d)
  }
}

export function domainCourt(b){
  const p=pos(memorialPoint)
  for(const {l,r,a,b:t,aa,bb,y,rise} of panels){
    const f=(u,v,dy=0)=>p(u,y(u,v)+dy,v)
    b.face('paint',rise?0x878276:0x938f82,f(l,a),f(l,t),f(r,bb),f(r,aa))
    if(rise)b.face('paint',0x77736a,f(l,t,-rise),f(r,bb,-rise),f(r,bb),f(l,t))
  }
  b.cell(...memorialPoint(0,monumentV))
  let previous
  for(const [y,w,d,col] of cenotaphProfile){
    const q=([u,v])=>p(u,y,monumentV+v)
    const ring=[[-w,d],[w,d],[w,-d],[-w,-d]].map(q)
    if(previous)for(let i=0;i<4;i++){
      const j=(i+1)%4
      b.face('paint',col,previous[i],previous[j],ring[j],ring[i])
    }
    previous=ring
  }
  b.face('paint',0xd7d5c7,...previous)
  const lo=55.913,hi=61.314
  const edge=(u,v)=>p(u,74.37-.241*(v-lo),v)
  b.face('paint',0x455356,edge(-5.066,lo),edge(-5.066,hi),edge(5.066,hi),edge(5.066,lo))
}
