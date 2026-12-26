// A large change of level can belong to two roof surfaces sharing one
// footprint. Do not stretch a continuous roof across the change of floor.
// The exact same rings and wall endpoints are used by all detail levels.
import {edges,roof,fascia} from './roofs.js'
import {divideRoof} from './architecture-tier-plan.js'
import {gableCourse} from './architecture-panelling.js'
import {veneerUV} from './architecture-veneer.js'
import {flashing} from './architecture-crimp.js'

// The entrance survey can be newer than a measured step in the roof.
// Its offsets belong to the complete original edge. Translate the local
// origin of the opening and landing together, keeping world coordinates.
export function tierApproach(layout,steps,sides){
  const edge=layout.front
  const same=sides.find(q=>q.x===edge.x&&q.z===edge.z&&q.u===edge.u&&q.v===edge.v)
  if(same||layout.units)return {layout,steps}
  const openings=[layout.door,layout.garage,layout.service]
  const parts=[]
  for(const part of sides){
    const x=edge.cx-part.cx,z=edge.cz-part.cz
    if(part.w>=edge.w||edge.nx*part.nx+edge.nz*part.nz<.999999||
       Math.abs(x*part.nx+z*part.nz)>.001)continue
    const delta=x*part.nz-z*part.nx
    if(Math.abs(delta)+part.w*.5>edge.w*.5+.001)continue
    parts.push(part)
    if(openings.some(q=>q&&Math.abs(q.t+delta)+q.w*.5>part.w*.5))continue
    if(steps&&Math.max(Math.abs(steps.l+delta),Math.abs(steps.r+delta))>part.w*.5)continue
    const [door,garage,service]=openings.map(q=>q&&{...q,t:q.t+delta})
    const local=steps&&{...steps,e:part,x:steps.x+delta,l:steps.l+delta,r:steps.r+delta}
    if(local?.originX!=null)local.originX+=delta
    return {layout:{...layout,front:part,door,garage,service},steps:local}
  }
  // A landing can straddle the step itself. With a flat lower roof,
  // the ground floor is a continuous wall. Only the upper floor stops
  // at the step. The two actual roof edges retain separate fascias.
  if(parts.length===2&&Math.abs(parts[0].w+parts[1].w-edge.w)<.001){
    const [lower,upper]=parts.sort((a,b)=>a.tier.wall-b.tier.wall)
    if(!lower.tier.style&&upper.tier.wall>lower.tier.wall)
      return {layout,steps,joined:{lower,upper}}
  }
  return {layout,steps}
}

function abut(e,wall){
  const dot=e.nx*wall.nx+e.nz*wall.nz
  const length=1/Math.max(.376,1-dot*dot)
  return [(e.nx-dot*wall.nx)*length,(e.nz-dot*wall.nz)*length]
}

export function tierRoof(b,row,outline,base,style,tint,skin='roof'){
  const {high,low,distance}=divideRoof(row,outline)
  function wing(part,plan){
    const lines=edges(part)
    const cover=skin==='panTiles'&&Math.abs(plan.survey?.[1]??0)<17?'roof':skin
    const h=roof(b,part,[],lines,base+plan.wall,base+plan.peak,style,tint,b.level<2,cover,plan.survey,outline)
    const joints=row.turns&&lines.splice(-1-row.turns.length)
    const wall=joints?joints[0]:lines.pop()
    for(const e of lines)e.tier=h
    return {h,lines,wall,joints}
  }
  const joint=row.gable&&divideRoof(row.gable,high)
  const upper=wing(joint?.high??high,row.high),lower=wing(low,row.low)
  // The lower barge ends at the face of the high wall. The upper
  // barge instead wraps the corner like any other outside eave.
  if(b.level<3){
    lower.lines[0].left=abut(lower.lines[0],lower.joints?.at(-1)??lower.wall)
    lower.lines.at(-1).right=abut(lower.lines.at(-1),lower.wall)
  }
  if(joint){
    // A gable can project ahead of the higher roof and share its
    // returning pitch. Both intersections use the same wall basis.
    const front=wing(joint.low,row.gable)
    const at=upper.lines.findIndex(e=>e.x===high.at(-1)[0]&&e.z===high.at(-1)[1])
    const back=upper.lines[at],side=upper.lines.slice(at+1)
    const core={...upper,lines:side.concat(upper.lines.slice(0,at)),wall:back}
    const head={upper,lower:front,shared:row.gable}
    if(b.level<3){
      front.lines[0].left=abut(front.lines[0],front.wall)
      front.lines.at(-1).right=abut(front.lines.at(-1),front.wall)
      // The two right-hand roof edges meet without a change of height.
      upper.lines[0].left=front.lines.at(-1).right
    }
    const sides=side.concat(front.lines,upper.lines.slice(0,at),lower.lines)
    const height=(x,z)=>(distance(x,z)<0?lower:joint.distance(x,z)<0?front:upper).h(x,z)
    return Object.assign(height,upper.h,{sides,distance,upper:core,lower,head,joint})
  }
  const height=(x,z)=>(distance(x,z)>=0?upper:lower).h(x,z)
  const sides=upper.lines.concat(lower.lines)
  return Object.assign(height,upper.h,{sides,distance,upper,lower})
}

// The upper wall starts at the actual lower pitch, not its bounding box.
// Include bends on both edges so neither a hip nor a valley leaves a hole.
export function closeTier(b,tier,base,p,over){
  if(tier.head){
    const {body,wallCourse}=tier.head.shared
    closeTier(b,tier.head,base,{...p,body,wallCourse,brick:false,material:'siding'},Math.min(over??.18,.18))
  }
  if(tier.upper.joints){
    for(const e of tier.upper.joints)closeJoint(b,tier,base,p,over,e)
  }else closeJoint(b,tier,base,p,over,tier.upper.wall)
}

function closeJoint(b,tier,base,p,over,e){
  const {upper,lower,shared}=tier
  const cuts=upper.h.bends?.(e)||[0,1]
  for(const t of lower.h.bends?.(e)??[]){
    if(cuts.every(v=>Math.abs(t-v)*e.w>.001))cuts.push(t)
  }
  cuts.sort((a,b)=>a-b)
  const local=b.level<2,trim=b.level<3
  const lining=!local?'far':p.material==='archBrick'?'homeBrick':p.material
  const lap=lining==='siding'?gableCourse(p):null
  const clay=lining==='homeBrick'?veneerUV(p,0,0,0,0)[1]:0
  const tile=lining==='plaster'?2.1:1
  const sheet=local?flashing(lower.h.colour,lower.h.skin==='panTiles',1.003):0
  function station(t){
    const x=e.x+(e.u-e.x)*t,z=e.z+(e.v-e.z)*t
    const h=upper.h(x,z),y=lower.h(x,z)
    // Mitre the apron around a return so the two strips use the same
    // folded corner, including the lower roof elevation at the tip.
    const end=upper.joints&&(t===0?e.left:t===1?e.right:null)
    const nx=end?end[0]:e.nx,nz=end?end[1]:e.nz
    const u=x+nx*.158,v=z+nz*.158
    const uv=height=>lap?[lap.first+(height-base)/lap.span,t*e.w/2.4]:[t*e.w/tile,clay+(height-base)/tile]
    const near=Math.min(.457,.357*(h-y))
    return {hi:[x,h,z],lo:[x,y,z],hu:uv(h),lu:uv(y),
      mid:[x,h-near,z],mu:uv(h-near),
      down:[u,lower.h(u,v)+.026,v],turn:[x+nx*.031,y+.037,z+nz*.031],
      cover:[x+nx*.031,y+.167,z+nz*.031]}
  }
  let a=station(0),stop=1
  for(let i=1;i<cuts.length;i++){
    const c=station(cuts[i])
    if(shared){
      // This seam narrows to zero. Stop the projecting barge before
      // its underside intersects the continuous lower sheet.
      const l=a.hi[1]-a.lo[1],r=c.hi[1]-c.lo[1]
      if(l<.001&&r<.001)break
      if(l>.25&&r<=.25)stop=cuts[i-1]+(.25-l)/(r-l)*(cuts[i]-cuts[i-1])
    }
    if(local){
      b.face(lining,p.body,a.lo,c.lo,c.mid,a.mid,[...a.lu,...c.lu,...c.mu,...a.mu],[.724,.724,.954,.954])
      b.face(lining,p.body,a.mid,c.mid,c.hi,a.hi,[...a.mu,...c.mu,...c.hu,...a.hu],[.954,.954,.548,.548])
      if(!shared||cuts[i]<=stop)b.face('paint',sheet,a.turn,c.turn,c.cover,a.cover,null,[.452,.452,.81,.81])
      b.face('paint',sheet,a.down,c.down,c.turn,a.turn,null,[.875,.875,.579,.579])
    }else b.face(lining,p.body,a.lo,c.lo,c.hi,a.hi,null,[.723,.723,.761,.761])
    a=c
  }
  if(local&&!p.brick){
    // Vertical boxed corners cover the ends of the weatherboards.
    for(const t of shared?[.052/e.w]:[.052/e.w,1-.052/e.w]){
      const edge=station(t)
      const x=edge.lo[0]+e.nx*.029,z=edge.lo[2]+e.nz*.029
      b.line(x,edge.lo[1]+.124,z,x,edge.hi[1]-.16,z,.095,.088,p.trim)
    }
  }
  if(trim){
    const end=stop===1?e:{...e,u:e.x+(e.u-e.x)*stop,v:e.z+(e.v-e.z)*stop,w:e.w*stop,right:[e.nx,e.nz]}
    fascia(b,end,upper.h.peak,upper.h,p.body,p.trim,true,!upper.h.style,lining,over)
  }
}
