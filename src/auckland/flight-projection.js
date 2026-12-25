// Project only roofs in the survey. A pixel on one roof must not take
// its offset from an adjacent building, even on a steep street. Each
// appearance field is transient and shared across all the page materials.
import {DataUtils} from '../../vendor/three/three.module.js'
import {corners} from './architecture-rings.js'
import {flightSlope} from './flight-slope.js'
import {home} from './archive.js'
import {registration} from './flight-fit.js'
import {pitch,flightEdition} from './flight-raster.js'
import {registeredProjection} from './architecture-renewed.js'

const half=DataUtils.toHalfFloat
const cell=pitch*4

// Even–odd fill. Include courtyard rings and the cropped ends of a roof
// crossing flight sheets. Cell centres sit half a texel inside the image.
function paint(grid,w,h,plan,tag){
  const {rings}=plan
  let top=h,bottom=0
  for(const ring of rings)for(const p of ring){
    top=Math.min(top,p[1]);bottom=Math.max(bottom,p[1])
  }
  const limit=Math.min(h,Math.ceil(bottom-.5)),row=[]
  for(let j=Math.max(0,Math.ceil(top-.5));j<limit;j++){
    const y=j+.5
    row.length=0
    for(const ring of rings){
      let a=ring.at(-1)
      for(const b of ring){
        if((b[1]>y)!==(a[1]>y))row.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]))
        a=b
      }
    }
    row.sort((a,b)=>a-b)
    for(let i=1;i<row.length;i+=2){
      const start=Math.max(0,Math.ceil(row[i-1]-.5))
      const end=Math.min(w,Math.ceil(row[i]-.5))
      if(end>start)grid.fill(tag,j*w+start,j*w+end)
    }
  }
}

export function flightPlans(world,area){
  const x=area.x+area.w*pitch/2,z=area.z+area.h*pitch/2
  const plans=[]
  for(const m of world.houses(x,z,Math.max(area.w,area.h)*pitch*.5,true)){
    if(m.a>x+area.w*pitch*.5||m.c<area.x||m.b>z+area.h*pitch*.5||m.d<area.z)continue
    const r=m.r,eave=r[3]*.1
    if(eave<1.4||eave>17)continue
    const rings=[r[1],...(r[11]||[])].map(path=>corners(path,m.s)
      .map(([u,v])=>[(u-area.x)/cell,(v-area.z)/cell]))
    const slope=flightSlope(m.x,m.z)
    const prior=slope?null:registeredProjection(m)
    plans.push({id:m.id,rings,ground:r[2]*.1-home.alt,eave,slope,prior})
  }
  return plans
}

export function flightField(area,plans,pixels,directories){
  const w=area.w/4,h=area.h/4
  const grid=new Uint16Array(w*h),data=new Uint16Array(w*h*4)
  const values=[null]
  let aligned=0,refined=0,editions
  for(const plan of plans){
    let slope=plan.slope
    if(!slope&&plan.prior&&directories){
      // The collection and block directory are known only after load.
      // A changed tile keeps the normal dynamic fit and inner margin.
      if(!editions){
        const keys=new Set(area.blocks.map(b=>b.key))
        editions=new Set([...keys].map(key=>flightEdition(key,directories.get(key))))
      }
      const [edition,dx,dz,confidence]=plan.prior
      if(editions.has(edition))slope=[dx*.01,dz*.01,confidence*.01]
    }
    const fit=pixels&&registration(area,pixels,slope===plan.slope?plan:{...plan,slope})
    if(fit?.accepted){
      slope=[fit.x/plan.eave,fit.z/plan.eave,Math.min(1,.64+.42*fit.check)]
      refined++
    }
    const [x,z,quality]=slope||[0,0,0]
    if(slope)aligned++
    const amp=Math.hypot(x,z)
    // A missing slope means there is no consistent local estimate. Use
    // the original position with a larger margin inside the eave.
    const support=slope?Math.min(1,.53+quality*.61):.85
    const uncertain=Math.max(0,Math.min(1,(amp-.275)*5))
    const strength=support*(1-(fit?.accepted ? .11 : .72)*uncertain)
    const fade=slope&&quality>=.67?1:.69
    const levels=fit?.accepted?[0,.19,.79,.964,1,1]:[0,0,.48*fade,.81*fade,.95,1]
    const codes=levels.map(v=>{
      // Premultiply to keep the height datum and offset constant under
      // bilinear filtering at a transparent roof edge.
      const a=v*strength
      return [half(a*x),half(a*z),half(a*plan.ground),half(a)]
    })
    paint(grid,w,h,plan,values.length)
    values.push(codes)
  }
  // A capped Manhattan distance transform. A shared wall must also
  // soften the photograph whenever the two houses have different lean.
  const depth=new Uint8Array(w*h)
  for(let y=1;y<h-1;y++)for(let i=y*w+1,end=(y+1)*w-1;i<end;i++){
    const id=grid[i]
    if(id)depth[i]=1+Math.min(4,grid[i-1]===id?depth[i-1]:0,grid[i-w]===id?depth[i-w]:0)
  }
  for(let y=h-2;y>0;y--)for(let i=(y+1)*w-2,end=y*w;i>end;i--){
    const id=grid[i]
    if(!id)continue
    const d=depth[i]=Math.min(depth[i],1+(grid[i+1]===id?depth[i+1]:0),1+(grid[i+w]===id?depth[i+w]:0))
    if(!d)continue
    const q=values[id][d]
    data[4*i]=q[0];data[4*i+1]=q[1];data[4*i+2]=q[2];data[4*i+3]=q[3]
  }
  return {data,w,h,aligned,refined,count:plans.length}
}
