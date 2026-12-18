// Domestic carports. Geometry follows the matched roof corners, individual
// surveyed eaves and the same driveway crossing used by enclosed garages.
// Steel or timber construction inferred from the roof form and span.
// https://www.versatile.co.nz/buildings/carports/
// https://www.idealbuildings.co.nz/buildings/carport/
import {shade} from '../mesh.js'
import {hash} from './world.js'
import {roof,houseWall,housePeak} from './roofs.js'
import {groundAt} from './streetscape-height.js'
import {frontage} from './architecture-front.js'
import {serviceRole} from './architecture-service-plan.js'

const powder=[0x3e4546,0xdadad3,0xd7d6c8,0x505653,0xbdc3bf,0x656a68]
const zinc=[0x9da39f,0xd9d9cf,0xa89f91,0x969c99,0x5d635f]

function socket(b,x,y,z,angle,wood){
  const col=wood?0x686c68:0x999c97
  b.at(x,y,z,angle,()=>{
    b.box(0,-.111,0,.241,.284,.241,0x999b90,'aggregate',.65)
    b.box(0,.042,0,.212,.031,.212,col,'metal')
    b.box(0,.113,0,.139,.131,.139,0x757975,'metal')
    if(!b.level)for(const s of [-1,1])for(const t of [-1,1]){
      b.disc(s*.082,.059,t*.082,.014,0x767a76,'metal',6)
    }
  })
}

function brace(b,a,d,roof,len,height,width,col){
  const dx=d[0]-a[0],dz=d[2]-a[2]
  const t=Math.min(.24,len/Math.max(.12,Math.hypot(dx,dz)))
  const x=a[0]+t*dx,z=a[2]+t*dz
  b.line(a[0],a[1]-height,a[2],x,roof(x,z)-.111,z,width,width,col)
}

// Roof planes can meet at a hip, a ridge, or a clipped return between
// two surveyed corners. Subdivide the purlins at the same creases.
function rail(b,skin,a,d,drop,w,h,col,depth=0){
  const x=(a[0]+d[0])*.5,z=(a[2]+d[2])*.5
  const y=skin(x,z)
  if(depth<6&&Math.abs(y-(a[1]+d[1])*.5)>.027){
    const m=[x,y,z]
    rail(b,skin,a,m,drop,w,h,col,depth+1)
    rail(b,skin,m,d,drop,w,h,col,depth+1)
  }else b.line(a[0],a[1]-drop,a[2],d[0],d[1]-drop,d[2],w,h,col)
}
function lerp(skin,a,d,t){
  const x=a[0]+t*(d[0]-a[0]),z=a[2]+t*(d[2]-a[2])
  return [x,skin(x,z),z]
}

export function carport(b,m,outline,lines){
  const {r,id}=m
  if(r[6]!==9||lines.length!==4||serviceRole(id)!=='carport')return false
  const key=hash(m.x,m.z,id)
  const low=r[2]*.1
  const frame=powder[key%powder.length],steel=zinc[(key>>>7)%zinc.length]
  const iron=r[5]||steel
  const wood=r[8]===2&&(key>>>8)%3!==2
  const tint=wood?frame:steel
  const detail=b.level<2
  const skin=roof(b,outline,[],lines,low+houseWall(r,outline,lines),
    low+housePeak(r,outline,lines),r[8],iron,detail,'roof',r[12])
  const rim=outline.map(([x,z])=>[x,skin(x,z),z])
  const inset=lines.map((e,i)=>{
    const next=lines[(i+3)%4]
    const side=next.w<2.71?.061:.145,end=e.w<2.71?.061:.145
    const x=e.x-e.nx*side-next.nx*end,z=e.z-e.nz*side-next.nz*end
    return [x,skin(x,z),z]
  })
  const access=detail?frontage(b,m,lines):null
  const front=access?.front||lines[0]
  const approach=lines.indexOf(front)
  const w=wood?.118:.09
  function post(a,yaw){
    const [x,y,z]=a
    const floor=groundAt(b,x,z)+.132
    const foot=floor-.171,top=Math.max(foot+.22,y-.039)
    b.at(x,(top+foot)*.5,z,yaw,()=>b.box(0,0,0,w,top-foot,w,frame,wood?'paint':'metal',.71))
    if(detail){
      b.hit(x,z,w,w,yaw)
      if(floor<y-.314)socket(b,x,floor,z,yaw,wood)
    }
  }
  for(let i=0;i<4;i++){
    const e=lines[i],j=(i+1)%4
    const a=inset[i],d=inset[j]
    post(a,e.yaw)
    // The eaves follow the sheet. Keep the slender painted steel
    // channel shallow where the garage opens onto rising ground.
    let clearance=Infinity
    if(detail)for(let k=0;k<=6;k++){
      const [x,y,z]=lerp(skin,rim[i],rim[j],k/6)
      clearance=Math.min(clearance,y-groundAt(b,x,z)-.132)
    }
    const shallow=clearance<2.056
    rail(b,skin,rim[i],rim[j],shallow?.028:.063,shallow?.067:.134,.055,frame)
    if(!detail)continue
    rail(b,skin,a,d,shallow?.035:.092,shallow?.056:.103,.087,tint)
    if(!b.level&&e.w>3.33&&!shallow){
      rail(b,skin,rim[i],rim[j],.012,.023,.078,shade(frame,1.12))
      rail(b,skin,rim[i],rim[j],.136,.019,.064,shade(frame,.72))
    }
    if(e.w>6.69){
      const count=Math.ceil(e.w/5.43)
      for(let k=1;k<count;k++){
        // Never put an intermediate post across the access strip.
        if(i===approach||i===(approach+2)%4){
          const opening=access?.garage,offset=(opening?.t||0)*(i===approach?1:-1)
          if(Math.abs((k/count-.5)*e.w-offset)<(opening?.w||2.49)*.5+.251)continue
        }
        post(lerp(skin,a,d,k/count),e.yaw)
      }
    }
    if(wood&&e.w>3.275&&!b.level){
      brace(b,a,d,skin,.421,.449,.062,frame)
      brace(b,d,a,skin,.421,.449,.062,frame)
    }
  }
  if(!detail)return true
  const far=lines[0].w>lines[1].w?0:1
  const a=inset[far],d=inset[far+1],c=inset[far+2],f=inset[(far+3)%4]
  const pitch=wood?.949:1.168
  const n=Math.max(2,Math.ceil(lines[far].w/pitch))
  for(let j=1;j<n;j++){
    const p=lerp(skin,a,d,j/n),q=lerp(skin,f,c,j/n)
    rail(b,skin,p,q,.047,.064,wood?.051:.041,tint)
  }
  // One round PVC downpipe at the lower rear post. Avoid putting an
  // extra obstacle in the entrance described by the driveway survey.
  if(!b.level){
    const j=approach
    if(j>=0){
      const edge=lines[(j+2)%4]
      const p=inset[(j+2)%4],q=inset[(j+3)%4]
      const [x,y,z]=p[1]<q[1]?p:q
      const u=x+edge.nx*.091,v=z+edge.nz*.091
      const top=y-.152,foot=groundAt(b,x,z)+.131
      if(top>foot+.523){
        b.pipe([u,foot-.087,v],[u,top,v],.037,frame,'paint',.037,8,false)
        for(const h of [foot+.389,top-.274])b.pipe([u,h,v],[u,h+.027,v],.044,steel,'metal',.044,8,false)
      }
    }
  }
  return true
}
