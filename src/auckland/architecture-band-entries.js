// Join captured thresholds to the matching elevation, even when several
// addresses are attached to a single roof. All public paths and walking
// tests consume the same set of landings as the detailed mesh.
import {bandSurvey} from './architecture-band-plan.js'
import {entryCourt} from './architecture-entry-courts.js'
import {stairRun} from './architecture-steps.js'

export function tracedEntries(world,m,layout,lines){
  const group=bandSurvey(m.r)
  if(!group?.trace?.length)return
  const units=[],base=m.r[2]*.1
  for(const [index,row] of group.trace){
    const e=lines[index]
    const {cx,cz,nx,nz}=e
    const grade=(x,z)=>{
      const u=cx+nz*x+nx*z,v=cz-nx*x+nz*z,h=world.terrain(u,v)
      return (world.motorways?.cut(u,v,h)??h)-base
    }
    for(const [k,opening] of row.entries()){
      if(!opening.door)continue
      const [a,d,sill,,head]=opening.door
      const t=(opening.x+(a+d)/2)*.01,y=(opening.y+sill)*.01-base-.037
      const w=(d-a)*.01
      const x=cx+nz*t,z=cz-nx*t
      const door={x,z,t,y,nx,nz,w,reach:1.03,head:(opening.y+head)*.01-base}
      const l=k===0?-e.w*.5:(row[k-1].x+opening.x)*.005
      const r=k===row.length-1?e.w*.5:(opening.x+row[k+1].x)*.005
      const mid=(l+r)*.5
      const width=Math.min(1.273,2*Math.min(t-l,r-t)-.078)
      if(width<w||!Number.isFinite(y))return
      const depth=opening.post!=null?.697:.882
      let limit=3.74
      for(let reach=depth;reach<=depth+limit;reach+=.25){
        if(world.blocked(x+nx*reach,z+nz*reach,width*.45,q=>q.id!==m.id)){
          limit=Math.max(0,reach-depth-width*.5)
          break
        }
      }
      const steps={e,x:t,y,base,l:t-width*.5,r:t+width*.5,width,depth,room:door.head-y,
        ...stairRun(grade,t,y,width,depth,limit)}
      entryCourt(group,index,opening,steps,grade,limit,lines)
      // Preserve only a previously supported, nearby address. A photograph
      // of a coloured door doesn't establish a street number.
      const prior=layout.units?.find(q=>Math.hypot(x-q.door.x,z-q.door.z)<.49)
      const number=prior?.number||''
      const front={...e,x:cx+nz*l,z:cz-nx*l,u:cx+nz*r,v:cz-nx*r,
        cx:cx+nz*mid,cz:cz-nx*mid,w:r-l}
      const local={front,door:{...door,t:t-mid},number,garage:null,period:layout.period}
      const localSteps={...steps,e:front,x:t-mid,l:steps.l-mid,r:steps.r-mid}
      if(steps.turn)localSteps.originX-=mid
      units.push({door,number,steps,localSteps,local,l,r,mid,garage:null,opening})
    }
  }
  if(!units.length)return
  const distance=unit=>Math.hypot(unit.door.x-layout.front.cx,unit.door.z-layout.front.cz)
  const chosen=units.find(q=>q.number&&q.number===layout.number)||
    units.reduce((a,q)=>distance(a)<distance(q)?a:q)
  Object.assign(layout,{front:chosen.steps.e,door:chosen.door,number:chosen.number,garage:null,units})
}
