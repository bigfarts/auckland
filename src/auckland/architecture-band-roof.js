// Continuous planar bands share an outside ring and internal party lines.
// A ridge may run across the narrow dimension of just one dwelling. Never
// choose the orientation of an entire block from its longest edge.
import {wingRoof} from './architecture-wing-roof.js'
import {crossRoof} from './architecture-cross-roof.js'

const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
function section(plan,points,colour){
  const [a,b,c,d,heel,crown,gable]=plan
  const A=points[a],B=points[b],C=points[c],D=points[d]
  const end=mid(A,B),back=mid(D,C),left=mid(A,D),right=mid(B,C)
  const start=gable?left:back,stop=gable?right:end
  const dx=stop[0]-start[0],dz=stop[1]-start[1]
  const length=Math.hypot(dx,dz),nx=dx/length,nz=dz/length
  const wall=heel*.01,peak=crown*.01,rise=peak-wall
  const span=gable?length/2:length,slope=rise/span,stretch=Math.hypot(1,slope)
  const offset=(x,z)=>(x-start[0])*nx+(z-start[1])*nz
  const level=(x,z)=>{
    const t=offset(x,z)
    return gable?peak-Math.abs(t-span)*slope:wall+slope*t
  }
  const bends=e=>{
    if(gable){
      const a=offset(e.x,e.z)-span,d=offset(e.u,e.v)-span
      if(a*d<0&&Math.min(Math.abs(a),Math.abs(d))>.012)return [0,a/(a-d),1]
    }
    return [0,1]
  }
  const frame=sign=>({
    n:{x:-nx*slope*sign/stretch,y:1/stretch,z:-nz*slope*sign/stretch},
    uv:(x,z)=>[(x*nz-z*nx)/.615,(x*nx+z*nz)*stretch*sign/.615]
  })
  const one=frame(1),two=gable?frame(-1):one
  const regular=(x,z)=>offset(x,z)>span?two:one
  const cover={x0:A[0],z0:A[1],material:'archIron',regular}
  const planes=gable?[[one,A,end,back,D],[two,end,B,C,back]]:[[one,A,B,C,D]]
  return Object.assign(level,{wall,peak,style:gable?2:3,colour,skin:'roof',
    bends,eaveCover:cover,planes,spine:gable&&[end,back],ring:[A,B,C,D]})
}

function covers(plate,x,z){
  let gap=0
  for(let i=0;i<4;i++){
    const [u,v]=plate.ring[i],[s,t]=plate.ring[(i+1)%4]
    gap=Math.max(gap,((x-u)*(v-t)+(z-v)*(s-u))/Math.hypot(s-u,t-v))
  }
  return gap
}

// Door calipers, ground contacts and the rendered surface all evaluate
// the same planes. Either side of a shared line can have its own eave.
export function bandRoof(b,group,s,outline,lines,colour){
  if(group.sections)return wingRoof(b,group,lines,colour)
  if(group.cross)return crossRoof(b,group,lines,colour)
  const {extra,wing,edge,joint}=group
  const points=outline.slice()
  for(let i=0;i<extra.length;i+=2)points.push([s.x+extra[i]*.1,s.z+extra[i+1]*.1])
  const plates=wing.map(row=>section(row,points,colour))
  function height(x,z){
    let closest=Infinity,y=0
    for(const h of plates){
      const gap=covers(h,x,z)
      if(gap<closest-1e-6){y=h(x,z);closest=gap}
      else if(gap<=closest+1e-6)y=Math.max(y,h(x,z))
    }
    return y
  }
  if(!b)return height
  for(const h of plates){
    const {x0,z0}=h.eaveCover
    for(const [f,...path] of h.planes){
      const uv=path.flatMap(([x,z])=>f.uv(x-x0,z-z0))
      b.face('archIron',colour,...path.map(([x,z])=>[x,h(x,z),z]),uv)
    }
    if(h.spine&&b.level<2){
      const [[x,z],[u,v]]=h.spine
      b.line(x,h(x,z)+.007,z,u,h(u,v)+.007,v,.149,.049,colour,'paint')
    }
  }
  for(const [i,e] of lines.entries()){
    e.tier=plates[edge[i]>>2]
    e.bandFace=edge[i]%4
  }
  return Object.assign(height,{sides:lines,plates,points,joint})
}

export function closeBands(b,roof,paint){
  if(roof.join)return roof.join(b,paint)
  const {plates,points,joint}=roof
  for(const [i,j,a,d] of joint){
    const [x,z]=points[a],[u,v]=points[d]
    const p=plates[i],q=plates[j]
    // Orient the face toward the lower roof. There are no hidden walls
    // through the interior and no extensions into the glazed frontage.
    const high=p((x+u)*.5,(z+v)*.5)>q((x+u)*.5,(z+v)*.5)
    const below=high?q:p,above=high?p:q
    let A=[x,below(x,z)-.013,z],B=[u,below(u,v)-.013,v]
    let C=[u,above(u,v),v],D=[x,above(x,z),z]
    if(high)[A,B,C,D]=[B,A,D,C]
    const w=Math.hypot(u-x,v-z)
    b.face('archBrick',paint,A,B,C,D,[0,A[1],w,B[1],w,C[1],0,D[1]], [.67,.67,.84,.84])
  }
}
