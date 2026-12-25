// A stepped roof leaves a wall between a low wing and an upper room.
// Its base and crown may both change slope within one window opening.
import {shade,withSeed} from '../mesh.js'
import {clamp,hash} from './world.js'
import {windowRuns} from './architecture-openings.js'
import {cutWall,bead} from './architecture-panelling.js'
import {recessedWindow} from './architecture-casements.js'
import {roomCoordinates} from './architecture-rooms.js'
import {surround} from './architecture-arrangement.js'

const eps=1e-6

// The roof builder cuts at every intersection of pitch planes, including
// concealed planes. Lay out a room across all the continuous fragments.
function returns(b,p,roof,low){
  const pieces=[]
  roof.join(b,p.body,(a,d,left,right,w,trim)=>{
    pieces.push({a,d,left,right,w,trim,nx:(a[2]-d[2])/w,nz:(d[0]-a[0])/w})
  })
  const runs=[]
  function adjacent(a,d){
    return a.nx*d.nx+a.nz*d.nz>1-eps&&Math.abs(a.right[1]-d.left[1])<eps&&
      a.d.every((x,k)=>Math.abs(x-d.a[k])<eps)
  }
  while(pieces.length){
    const row=[pieces.pop()]
    for(let k;(k=pieces.findIndex(q=>adjacent(q,row[0])))>=0;)row.unshift(...pieces.splice(k,1))
    for(let k;(k=pieces.findIndex(q=>adjacent(row.at(-1),q)))>=0;)row.push(...pieces.splice(k,1))
    const {a:[x,y,z],left,nx,nz,trim}=row[0]
    const {d:[u,,v]}=row.at(-1),w=Math.hypot(u-x,v-z)
    const stops=[[-w*.5,y-low,left[1]-low]]
    let t=-w*.5
    for(const q of row){
      t+=q.w
      stops.push([t,q.d[1]-low,q.right[1]-low])
    }
    runs.push({x,z,nx,nz,w,trim,stops,cx:(x+u)*.5,cz:(z+v)*.5,yaw:Math.atan2(nx,nz)})
  }
  return runs
}

function levels([x,a,c],[u,d,g],t){
  const f=(t-x)/(u-x)
  return [a+(d-a)*f,c+(g-c)*f]
}

// Use the most restrictive heights over the full trim, not just at
// the window centre. Check the projecting sill and the recessed frame
// in plan as well, especially at a corner of an L-shaped step.
function clearances(e,roof,low,x,w){
  const r=w*.5+.226,l=x-r,h=x+r
  let floor=-Infinity,head=Infinity
  for(let i=1;i<e.stops.length;i++){
    const a=e.stops[i-1],d=e.stops[i]
    if(d[0]<=l||a[0]>=h)continue
    for(const t of [Math.max(a[0],l),Math.min(d[0],h)]){
      const [foot,top]=levels(a,d,t)
      const X=e.cx+e.nz*t,Z=e.cz-e.nx*t
      const height=z=>roof(X+e.nx*z,Z+e.nz*z)-low
      floor=Math.max(floor,foot+.08,height(.34))
      head=Math.min(head,top,height(-.24))
    }
  }
  return [floor,head]
}

// The roof is measured, the joinery follows the same inferred room
// spacing and period as the house. Never put a bay or deck on a roof.
function upperLights(e,roof,low,p,level,base){
  // On a steep site the front door may be a full flight below the
  // house datum. The room over a roof need not follow the threshold.
  base=clamp(base,0,.72)
  const windows=[]
  const runs=windowRuns(p.id,p.period,e,null,null,true,p.cottage,p.pavilion)
  for(const run of runs)for(const q of run.windows){
    // A lower ridge can pass through the centre of a bay. A narrower
    // light can sit to one side, still inside the same room.
    const span=Math.min(q.w,q.step-.47)
    const half=span*.52,shift=(q.step-half)*.5-.294
    for(const [x,w] of [[q.t,span],[q.t,span*.74],[q.t,half],[q.t-shift,half],[q.t+shift,half]]){
      if(w<.601)break
      const [floor,ceiling]=clearances(e,roof,low,x,w)
      const top=Math.min(ceiling-.372,base+(p.modern?5.414:5.222))
      const sill=Math.max(floor+.389,base+3.484,top-(p.modern?1.568:1.391))
      if(top-sill<.701)continue
      const win={...q,x,w,h:top-sill,y:(top+sill)*.5,l:x-w*.5-.046,r:x+w*.5+.046,
        a:sill-.041,c:top+.043,inset:true,compact:!!level,overRoof:true}
      if(level&&(p.old||p.cottage||p.material==='siding'))
        win.fold={l:win.l-.076,r:win.r+.076,a:win.a,c:win.c+.065}
      windows.push(win)
      break
    }
  }
  // Keep the heads level when the lower pitch leaves enough sill
  // height at both ends of the run.
  const common=Math.min(...windows.map(q=>q.c))
  if(windows.length>1&&windows.every(q=>common-q.a>.785))for(const q of windows){
    const trim=q.c-common
    q.c=common
    q.y-=trim*.5
    q.h-=trim
    if(q.fold)q.fold.c-=trim
  }
  return windows
}

// Clip the actual boards and masonry faces. Interpolate depth, UV and
// contact shade across a cut. The underside of a board is horizontal
// in wall coordinates but still has area in depth.
function clip(poly,distance){
  const out=[]
  let a=poly.at(-1),v=distance(a)
  for(const d of poly){
    const t=distance(d)
    if(v*t<0&&Math.min(Math.abs(v),Math.abs(t))>eps){
      const f=v/(v-t)
      out.push(a.map((q,k)=>q+(d[k]-q)*f))
    }
    if(t>=-eps)out.push(d)
    a=d
    v=t
  }
  return out
}

function panel(b,e){
  return {quality:b.quality,face(id,col,A,B,C,D,uv,ao){
    for(let i=1;i<e.stops.length;i++){
      const a=e.stops[i-1],d=e.stops[i]
      if(B[0]<=a[0]+eps||A[0]>=d[0]-eps)continue
      const l=Math.max(A[0],a[0]),r=Math.min(B[0],d[0])
      const [y,h]=levels(a,d,l),[v,g]=levels(a,d,r)
      if(A[1]>Math.max(h,g)||C[1]<Math.min(y,v))continue
      if(l===A[0]&&r===B[0]&&A[1]>=Math.max(y,v)&&C[1]<=Math.min(h,g)){
        b.face(id,col,A,B,C,D,uv,ao)
        continue
      }
      let poly=[A,B,C,D].map((q,k)=>[...q,uv?.[2*k]??0,uv?.[2*k+1]??0,ao?.[k]??1])
      poly=clip(poly,q=>q[0]-l)
      poly=clip(poly,q=>r-q[0])
      if(poly.length)poly=clip(poly,q=>q[1]-levels(a,d,q[0])[0])
      if(poly.length)poly=clip(poly,q=>levels(a,d,q[0])[1]-q[1])
      for(let k=2;k<poly.length;k++){
        const t=[poly[0],poly[k-1],poly[k]]
        b.face(id,col,...t.map(q=>q.slice(0,3)),null,uv&&t.flatMap(q=>q.slice(3,5)),t.map(q=>q[5]))
      }
    }
  }}
}

function flashing(b,e){
  const material=shade(e.trim,.844)
  // The wall extends 80 mm under the roof. Turn the flashing up from
  // its true contact height and lap the sloping sheet.
  const at=([x,y],z,v)=>[x,y+.08+v,z]
  for(let i=1;i<e.stops.length;i++){
    const a=e.stops[i-1],d=e.stops[i]
    b.face('paint',material,at(a,.104,.015),at(d,.104,.015),at(d,.014,.046),at(a,.014,.046))
    b.face('paint',material,at(a,.014,.036),at(d,.014,.036),at(d,.014,.132),at(a,.014,.132))
  }
}

// A corner dwelling may face a second street over a lower roof.
// Require a parallel public road and a clear approach past the
// lower wing. Never treat the opposite side as a second frontage.
function cornerView(world,id,e,front,approach){
  if(!approach?.name||!front||e.w<2.7||Math.abs(e.nx*front.nx+e.nz*front.nz)>.43)return false
  const {cx,cz,nx,nz}=e
  const street=world.roadAt(cx,cz,24,a=>a.k>2&&a.k<=9&&!(a.flags&6)&&a.name&&
    a.name!==approach.name&&Math.abs(a.tx*nz-a.tz*nx)>.82,true)
  if(!street||street.d<3||((street.x-cx)*nx+(street.z-cz)*nz)<.84*street.d)return false
  const other=m=>m.id!==id
  for(let d=2;d<street.d;d+=1.8){
    const x=cx+(street.x-cx)*d/street.d,z=cz+(street.z-cz)*d/street.d
    if(world.blocked(x,z,.96,other))return false
  }
  return true
}

export function steppedWalls(b,p,low,roof,front,base,approach){
  for(const e of returns(b,p,roof,low))b.at(e.cx,low,e.cz,e.yaw,()=>{
    const l=-e.w*.5,r=-l
    const foot=Math.min(...e.stops.map(q=>q[1])),top=Math.max(...e.stops.map(q=>q[2]))
    const street=front&&e.nx*front.nx+e.nz*front.nz>.677
    const windows=b.level<2&&!p.shed&&(street||cornerView(b.region,p.id,e,front,approach))?
      upperLights(e,roof,low,p,b.level,base):[]
    const cuts=windows.map(win=>win.fold??win)
    // An observed cladding break belongs to its own outside elevation.
    const skin=p.claddingBands?{...p,claddingBands:null}:p
    const raised=cutWall(panel(b,e),e,skin,l,r,foot,top,!b.level,false,cuts,!!b.level)
    if(b.level>=2)return
    if(raised)for(const [x,y,h] of [e.stops[0],e.stops.at(-1)]){
      const u=x<0?x+.039:x-.039
      bead(b,u-.043,u+.043,y+.082,h-.068,0,.061,p.trim,.721,'stile')
    }
    if(e.w>.12)flashing(b,e)
    for(const win of windows){
      const start=b.batches.get('housePane')?.u.length??0
      withSeed(hash(win.x,win.y,p.id),()=>recessedWindow(b,p,win))
      roomCoordinates(b,start,p,win)
      if(win.lead&&p.modern&&(!p.eraStyle||p.eraStyle==='recent'))
        surround(b,p,[win],1,l,top,win.seed)
    }
  })
}
