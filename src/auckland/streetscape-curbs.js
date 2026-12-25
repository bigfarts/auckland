// Kerb profiles share the DEM triangles of the ground below. A crossing
// changes both the section of the concrete and the cutout in the upper
// terrain layer, so the footpath ramps all the way down to the channel.
import {pocketDrops} from './streetscape-pockets.js'
import {kerbChain,kerbUV,crossingUV,hasStone,stoneAt} from './streetscape-kerb-section.js'
import {inGully} from './terrain-gully.js'
import {sharedPavement} from './streetscape-lorne.js'
import {gateEnd} from './maungawhau-court-plan.js'
import {rainGardenEdge} from './streetscape-lanes.js'
import {lowerRoad,wellesleyEdge} from './terrain-wellesley-cut.js'
import {inlet,catchpits,grating} from './streetscape-drains.js'
import {groundStep} from './streetscape-height.js'
import {druryThroat,druryThroatCut} from './station-drury-grade.js'
import {nearLynn,inTrench} from './streetscape-lynn.js'
import {crossingPatch} from './streetscape-level.js'
import {clamp,mix,noise} from './world.js'

function accesses(items,paths,cuts){
  const drives=[]
  for(const p of paths){
    if(!p.drive||p.joined)continue
    if(!p.fire){drives.push(p);continue}
    // Adjacent appliance bays share one apron. Subdivide it for the
    // usual driveway cuts so the full entrance stays flush on bends.
    const {ax,az,bx,bz}=p,length=Math.hypot(bx-ax,bz-az)
    const n=Math.ceil(p.half/2.925),half=p.half/n
    for(let i=0;i<n;i++){
      const t=((i*2+1)*half-p.half)/length
      const x=(bz-az)*t,z=(ax-bx)*t
      drives.push({ax:ax+x,az:az+z,bx:bx+x,bz:bz+z,half})
    }
  }
  for(const {k,x,z,p,w,flags,name,id} of items){
    if(k!==21&&!(k===9&&(!name||flags&8)))continue
    if(id===1049460306&&w<3&&druryThroat(p)){
      drives.push(druryThroatCut())
      continue
    }
    for(let i=2;i<p.length;i+=2)drives.push({
      ax:x+p[i-2]*.05,az:z+p[i-1]*.05,bx:x+p[i]*.05,bz:z+p[i+1]*.05,half:w*.5
    })
  }
  if(paths.garageCuts)for(const p of paths.garageCuts){
    if(cuts.some(c=>Math.hypot(c.x-p.bx,c.z-p.bz)<p.half+c.width*.5+1.42))continue
    drives.push(p)
  }
  return drives
}

// Measure drops along the *continuous* kerb. A crossing on a bend or
// a driveway next to a joint often spans a handful of polygon edges.
// Evaluating the ramp separately on each edge leaves a step at a join.
function outline(b,x,z,path,hole,drives,cuts){
  const edges=[],events=[],pedestrians=new Map()
  const limit=b.size*.5+10
  let d=0,area=0,last=0
  for(let i=2;i<path.length;i+=2){
    area+=path[i-2]*path[i+1]-path[i]*path[i-1]
    const ax=x+path[i-2]*.02,az=z+path[i-1]*.02
    const bx=x+path[i]*.02,bz=z+path[i+1]*.02
    if(Math.min(ax,bx)>b.cx+limit||Math.min(az,bz)>b.cz+limit||
       Math.max(ax,bx)<b.cx-limit||Math.max(az,bz)<b.cz-limit)continue
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
    if(len<.015)continue
    const tx=dx/len,tz=dz/len
    // Don't assign two separated parts of a ring consecutive distances.
    if(i>last+2)d+=20
    last=i
    edges.push({i,ax,az,tx,tz,len,d})
    for(const p of drives){
      const a=(p.ax-ax)*tz-(p.az-az)*tx,c=(p.bx-ax)*tz-(p.bz-az)*tx
      if(a>.53&&c>.53||a<-.53&&c<-.53||p.door&&a*c>0)continue
      const x=p.bx-p.ax,z=p.bz-p.az
      const dot=Math.abs(x*tz-z*tx)/Math.max(.1,Math.hypot(x,z))
      if(dot<.467)continue
      const r=clamp(Math.abs(a-c)<.05?0:a/(a-c),0,1)
      const t=(p.ax+x*r-ax)*tx+(p.az+z*r-az)*tz
      if(t<-.126||t>len+.126)continue
      events.push({d:d+t,w:Math.min(3.86,(p.kerbHalf??p.half)/dot+.139),door:p.door})
    }
    for(const p of cuts){
      const a=p.x-ax,c=p.z-az
      if(Math.abs(a*tz-c*tx)>1.244||Math.abs(tx*p.tx+tz*p.tz)<.63)continue
      const t=clamp(a*tx+c*tz,0,len),score=(a-t*tx)**2+(c-t*tz)**2
      if(score>1.244**2||(pedestrians.get(p)?.score??Infinity)<score)continue
      // Use complete 300 mm tiles across the full width of a cutdown.
      const count=Math.max(4,Math.round((p.width-.079)/.3))
      pedestrians.set(p,{d:d+t,w:count*.15,cut:p,score})
    }
    d+=len
  }
  events.push(...pedestrians.values())
  if(last===path.length-2&&edges[0]?.i===2){
    // Continue intervals across the closing vertex of a ring.
    for(let i=events.length-1;i>=0;i--){
      const e=events[i]
      if(e.d<e.w+.67)events.push({...e,d:e.d+d})
      if(e.d>d-e.w-.67)events.push({...e,d:e.d-d})
    }
  }
  const sign=(area>0)===hole?1:-1
  return {edges,events,sign}
}

function profile(t,list,dropOnly=false){
  let drop=0
  for(const e of list){
    if(dropOnly&&e.cut?.level)continue
    drop=Math.max(drop,clamp((e.w+.665-Math.abs(e.t-t))/.665,0,1))
  }
  return drop
}

function steps({ax,az,tx,tz,len},list){
  const n=Math.max(1,Math.ceil(len/1.628))
  const t=Array.from({length:n+1},(_,i)=>len*i/n)
  for(const a of list)for(const s of [-1,1])for(const h of [0,.665]){
    const f=a.t+s*(a.w+h)
    if(f>.003&&f<len-.003)t.push(f)
  }
  // Exact breaks at mesh and survey-sheet boundaries. Ownership of
  // the whole strip cannot be decided by its midpoint across a seam.
  const split=(a,d)=>{
    if(Math.abs(d)<1e-7)return
    const b=a+d*len
    for(let i=Math.ceil(Math.min(a,b)/120);i*120<Math.max(a,b);i++){
      const f=(i*120-a)/d
      if(f>.0002&&f<len-.0002)t.push(f)
    }
  }
  split(ax,tx);split(az,tz)
  t.sort((a,c)=>a-c)
  return t
}

// Use precisely the same clipped angle bisector for both segments at
// an acute corner. Limit the inside return before two segments cross.
// The road polygon runs 44 mm behind the foot of the face. AT KC0001
// and KC0002 both show a further 300 mm of concrete to the edge of seal.
const channelEdge=.044+.300
function corner(path,i,sign){
  const k=i===0?path.length-4:i-2,j=i===path.length-2?2:i+2
  const a=path[i]-path[k],c=path[i+1]-path[k+1]
  const u=path[j]-path[i],v=path[j+1]-path[i+1]
  const m=Math.max(.01,Math.hypot(a,c)),n=Math.max(.01,Math.hypot(u,v))
  const dx=a/m+u/n,dz=c/m+v/n
  const r=sign/Math.max(.001,Math.hypot(dx,dz)/1.913,1+(a*u+c*v)/(m*n))
  const nx=-dz*r,nz=dx*r
  const along=(u*nx+v*nz)/n
  const bound=Math.min(m,n)*.0088
  // Reserve the 18 mm back bevel and limit how quickly a sharp
  // inside panel may widen. Otherwise the two mitres can cross and
  // turn a paving or tactile triangle upside down.
  return {nx,nz,back:along>.001?Math.min(1.12,Math.max(.01,bound/along-.018)):1.12,
    growth:along>.001?Math.min(.462,.4/along):.462,
    channel:along<-.001?Math.min(channelEdge,-bound/along):channelEdge}
}

// Signal bases must clear the visible tile edges, including their mitres.
export {outline as kerbOutline,corner as kerbCorner}

// A mitre joins two concrete strips at a corner. Interpolating it along
// a whole block skews straight ramps and can put their heels a metre
// outside the paved landing. Use the transverse direction in the middle
// and blend to the exact shared mitre on the short return. Leave room
// for wider inside angles without reversing the top of the apron.
export function kerbNormal(a,c,tx,tz,sign,d,len){
  const reach=2.443*Math.max(1,Math.abs(a.nx*tx+a.nz*tz),Math.abs(c.nx*tx+c.nz*tz))
  if(len<2*reach+.19)
    return [mix(a.nx,c.nx,d/len),mix(a.nz,c.nz,d/len)]
  const nx=-sign*tz,nz=sign*tx
  if(d<reach)return [mix(a.nx,nx,d/reach),mix(a.nz,nz,d/reach)]
  if(len-d<reach)return [mix(c.nx,nx,(len-d)/reach),mix(c.nz,nz,(len-d)/reach)]
  return [nx,nz]
}

// Some of the small traffic islands have several 10–15 cm chords at
// the end of a rounded nose. Continue a tight return onto its neighbours
// rather than abruptly widening it to a full driveway at the next point.
function join(path,i,sign){
  const joint=corner(path,i,sign)
  for(const direction of [-2,2]){
    let at=i,d=0
    for(let k=2;k<path.length;k+=2){
      const j=(at+direction+path.length-2)%(path.length-2)
      d+=Math.hypot(path[at]-path[j],path[at+1]-path[j+1])*.02
      if(k>2&&d*.462>=Math.max(joint.back,joint.channel))break
      const {back,channel,growth}=corner(path,j,sign)
      joint.back=Math.min(joint.back,back+d*(k===2?growth:.462))
      joint.channel=Math.min(joint.channel,channel+d*.462)
      at=j
    }
  }
  return joint
}

function punch(mask,size,b,quad,kerb=false){
  // Fill only the narrow band underneath the ramp. Leave the road plane
  // below it intact so a grazing angle cannot see through the terrain.
  const ppm=size/(b.size+4),ox=b.ox-2,oz=b.oz-2
  let low=size,high=-1
  const q=quad.map(([x,z])=>{
    const v=(z-oz)*ppm-.5
    low=Math.min(low,v);high=Math.max(high,v)
    return [(x-ox)*ppm-.5,v]
  })
  for(let j=Math.max(0,Math.ceil(low));j<=Math.min(high,size-1);j++){
    let l=size,r=-1
    for(let k=0;k<4;k++){
      const [x,z]=q[k],[a,c]=q[(k+1)%4]
      if((z>j)===(c>j))continue
      const u=x+(a-x)*(j-z)/(c-z)
      l=Math.min(l,u);r=Math.max(r,u)
    }
    for(let i=Math.max(0,Math.ceil(l));i<=Math.min(r,size-1);i++){
      const idx=(i+size*j)*4
      if(kerb){
        // The grass pass shares this mask. Reserve the concrete footprint
        // so that grass roots do not grow through the crown of the kerb.
        if(!mask[idx]&&mask[idx+1]<=35)mask[idx+1]=196
      }else{
        mask[idx]=255;mask[idx+1]=mask[idx+2]=0
      }
    }
  }
}

// Keep each tactile strip on the same triangles as the broom-finished
// concrete. Clipping interpolates the pad's two UV axes together with the
// sloped apron so the stud pattern continues across the terrain seams.
function tactile(b,kind,a,c,d,e,uv){
  const lift=([x,y,z])=>[x,y+.0041,z]
  b.face('tactile',kind==='plain'?0xeab635:0xf5c039,lift(a),lift(c),lift(d),e&&lift(e),uv)
}

// All height changes of the rendered mesh lie on its grid lines and
// diagonals. Sample those crossings at the channel, lip and heel, and
// keep only stations needed to hold the concrete within 3.5 mm of grade.
function fit(a,c,step,height,emit){
  const cuts=[]
  function cross(x,y){
    if(Math.abs(y-x)<.0001)return
    for(let k=Math.ceil(Math.min(x,y)/step);k*step<Math.max(x,y);k++){
      const t=(k*step-x)/(y-x)
      if(t>.0001&&t<.9999)cuts.push(t)
    }
  }
  const split=(x,z,u,v)=>{cross(x,u);cross(z,v);cross(x+z,u+v)}
  split(a.gx,a.gz,c.gx,c.gz)
  split(a.x-a.nx*.044,a.z-a.nz*.044,c.x-c.nx*.044,c.z-c.nz*.044)
  split(a.hx,a.hz,c.hx,c.hz)
  const row=t=>{
    const x=mix(a.x,c.x,t),z=mix(a.z,c.z,t)
    const gx=mix(a.gx,c.gx,t),gz=mix(a.gz,c.gz,t)
    const hx=mix(a.hx,c.hx,t),hz=mix(a.hz,c.hz,t)
    const nx=mix(a.nx,c.nx,t),nz=mix(a.nz,c.nz,t)
    return {t,x,z,nx,nz,gx,gz,hx,hz,roll:mix(a.roll,c.roll,t),q:mix(a.q,c.q,t),drop:mix(a.drop,c.drop,t),
      ground:height(x-nx*.044,z-nz*.044),channel:height(gx,gz),heel:height(hx,hz)}
  }
  const first=row(0),last=row(1)
  if(!cuts.length){emit(first,last);return}
  cuts.sort((x,y)=>x-y)
  const points=[]
  let prior=0
  for(const t of cuts)if(t-prior>.0002){
    points.push(row(t))
    prior=t
  }
  function reduce(l,r,lo,hi){
    let at=-1,worst=.0035
    for(let i=lo;i<hi;i++){
      const p=points[i],t=(p.t-l.t)/(r.t-l.t)
      const delta=Math.max(Math.abs(p.ground-mix(l.ground,r.ground,t)),
        Math.abs(p.channel-mix(l.channel,r.channel,t)),Math.abs(p.heel-mix(l.heel,r.heel,t)))
      if(delta>worst){at=i;worst=delta}
    }
    if(at<0){emit(l,r);return}
    const p=points[at]
    reduce(l,p,lo,at)
    reduce(p,r,at+1,hi)
  }
  reduce(first,last,0,points.length)
}

function mould(p,height){
  const {x,z,nx,nz,hx,hz,gx,gz}=p
  const project=(r,h)=>{
    const a=x+r*nx,c=z+r*nz
    return [a,height(a,c)+h,c]
  }
  // Local settlement stays within the freeboard above the upper
  // terrain and fades out at a crossing. Share the exact same corner
  // everywhere the profile meets another material or block.
  const wear=noise(x,z,703)
  const loss=(1-p.q)*.0041*wear
  const y=.146-.124*p.drop-loss+p.roll
  const front=(r,h)=>[x-nx*r,p.ground+h,z-nz*r]
  p.bed=front(.045,-.052)
  p.face=front(.043,y-.0118-(1-p.q)*(.009+.004*wear))
  p.lip=project(-.022+(1-p.q)*(.004+.005*wear),y)
  // A ramp meets the 132 mm footpath with a shallow joint. Keep
  // 4 mm above grade to cover interpolation at the rear edge.
  p.rear=[hx,p.heel+.144-.008*p.drop-loss,hz]
  const bx=hx+nx*.018,bz=hz+nz*.018
  p.back=[bx,Math.min(height(bx,bz),p.heel)+.086,bz]
  p.inner=front(p.roll?.043:.044,.0076+p.roll)
  // Fall to the water table. The seal is a continuous terrain skin
  // underneath, so retain the 7.6 mm minimum projection at the toe.
  // Return the outside edge into the seal over a short asphalt fillet.
  const run=Math.min(1,Math.hypot(x-nx*.044-gx,z-nz*.044-gz)/.30)
  p.outer=[gx,p.channel+.0076+.0114*run,gz]
  p.under=[gx-nx*.031,p.channel-.006,gz-nz*.031]
  p.shade=.842+.124*noise(Math.floor(x/3),Math.floor(z/3),53)
}

function midpoint(p,height){
  if(p.apron)return p.apron
  const {lip,rear}=p
  const x=mix(lip[0],rear[0],.49),z=mix(lip[2],rear[2],.49)
  const y=p.q?height(x,z)+mix(.146-.124*p.drop+p.roll,.144-.008*p.drop,.49):mix(lip[1],rear[1],.49)
  p.apron=[x,y,z]
  return p.apron
}

// On a sharp cross-slope, a crest in the terrain can still fall inside
// a short and apparently flat panel. Check all sides and both diagonals.
// Split only bent panels along the exact triangle grid,
// interpolating concrete thickness instead of absolute height.
function followCrest(b,step,height,col,p,ao,tolerance=.0038,uv=null,warning=null){
  const h0=height(p[0][0],p[0][2]),h1=height(p[1][0],p[1][2])
  const h2=height(p[2][0],p[2][2]),h3=height(p[3][0],p[3][2])
  const changes=(a,c,lo,hi)=>{
    const dx=c[0]-a[0],dz=c[2]-a[2]
    const crosses=(start,d)=>{
      if(Math.abs(d)<.0001)return false
      const finish=start+d
      let value=Math.floor(Math.min(start,finish)/step)*step+step
      while(value<Math.max(start,finish)){
        const t=(value-start)/d
        if(Math.abs(height(a[0]+t*dx,a[2]+t*dz)-mix(lo,hi,t))>tolerance)return true
        value+=step
      }
      return false
    }
    return crosses(a[0],dx)||crosses(a[2],dz)||crosses(a[0]+a[2],dx+dz)
  }
  if(!changes(p[0],p[2],h0,h2)&&!changes(p[0],p[1],h0,h1)&&!changes(p[2],p[3],h2,h3)&&
    !changes(p[1],p[3],h1,h3)&&
    !changes(p[0],p[3],h0,h3)&&!changes(p[1],p[2],h1,h2))return false
  const base=[h0,h1,h2,h3]
  const shape=p.map(([x,y,z],i)=>[x,y-base[i],z,ao[i],
    uv?uv[i*2]:x/2.8,uv?uv[i*2+1]:-z/2.8])
  if(warning)for(let i=0;i<4;i++)shape[i].push(warning.uv[i*2],warning.uv[i*2+1])
  function draw(part){
    const point=([x,lift,z])=>[x,height(x,z)+lift,z]
    // Keep a planar quad together where no edge collapses. Build.face()
    // uses its first, second and fourth vertices for the shared normal.
    if(part.length===4){
      const [a,c,d,e]=part
      const area=(p,q)=>(q[0]-a[0])*(p[2]-a[2])-(q[2]-a[2])*(p[0]-a[0])
      const u=area(c,d),v=area(d,e),w=area(c,e)
      if(u>1e-8&&v>1e-8&&w>1e-8){
        const p=point(a),q=point(c),r=point(d),s=point(e)
        const bend=(q[1]-p[1])*v+(s[1]-p[1])*u-(r[1]-p[1])*w
        if(Math.abs(bend)<1e-5*Math.min(u,v,w)&&
          Math.max(p[1],q[1],r[1],s[1])-Math.min(p[1],q[1],r[1],s[1])<step*.827){
          b.face('kerb',col,p,q,r,s,[a[4],a[5],c[4],c[5],d[4],d[5],e[4],e[5]],[a[3],c[3],d[3],e[3]])
          if(warning)tactile(b,warning.kind,p,q,r,s,[a[6],a[7],c[6],c[7],d[6],d[7],e[6],e[7]])
          return
        }
      }
    }
    // A diagonal through a grid corner can produce repeated boundary
    // points. A quad normal computed from those points is zero even if
    // its other triangle has positive area, contaminating HDR probes.
    for(let j=1;j+1<part.length;j++){
      const a=part[0],c=part[j],d=part[j+1]
      if(Math.abs((c[0]-a[0])*(d[2]-a[2])-(c[2]-a[2])*(d[0]-a[0]))<1e-9)continue
      const p=point(a),q=point(c),r=point(d)
      if(Math.max(p[1],q[1],r[1])-Math.min(p[1],q[1],r[1])>step*.827)continue
      b.face('kerb',col,p,q,r,null,[a[4],a[5],c[4],c[5],d[4],d[5]],[a[3],c[3],d[3]])
      if(warning)tactile(b,warning.kind,p,q,r,null,[a[6],a[7],c[6],c[7],d[6],d[7]])
    }
  }
  function split(part,axis){
    if(part.length<3)return
    if(axis===3){draw(part);return}
    const coord=v=>axis===0?v[0]:axis===1?v[2]:v[0]+v[2]
    let l=Infinity,r=-Infinity
    for(const v of part){l=Math.min(l,coord(v));r=Math.max(r,coord(v))}
    const k=(Math.floor((l+.00001)/step)+1)*step
    if(k>=r-.00001){split(part,axis+1);return}
    const low=[],high=[]
    let a=part.at(-1),u=coord(a)-k
    for(const c of part){
      const v=coord(c)-k
      if((u<0)!==(v<0)){
        const t=u/(u-v)
        const m=[]
        for(let i=0;i<a.length;i++)m.push(mix(a[i],c[i],t))
        low.push(m);high.push(m)
      }
      if(v<0)low.push(c)
      else high.push(c)
      a=c;u=v
    }
    split(low,axis+1)
    split(high,axis)
  }
  split(shape,0)
  return true
}

// A parking apron can cross multiple terrain triangles between one
// gutter return and the next. Reuse the same exact grade fitting.
export function streetPanel(b,height,step,outline,col,lift){
  const corners=outline.map(([x,z])=>[x,height(x,z)+lift,z])
  const ao=[.945,.819,.819,.945]
  if(!followCrest(b,step,height,col,corners,ao,.00077))
    b.face('kerb',col,...corners,outline.flatMap(([x,z])=>[x/2.8,-z/2.8]),ao)
}

// A mapped edge may cross a retaining plane obliquely. Its channel and
// heel then sit on separate levels. Stop the concrete at that break.
function sameShelf(p,height){
  const gutter=Math.abs(p.channel-p.ground)
  if(gutter>=.36)return false
  const change=Math.abs(p.heel-p.ground)
  if(change<.36)return true
  // A broad cut on a steep bank can drop 40 cm without crossing a
  // ledge. Test short intervals across the actual apron before removing
  // the strip over an opening already reserved in the surface mask.
  if(p.q<.5||gutter>.146||change>.568)return false
  const x=p.x-p.nx*.044,z=p.z-p.nz*.044
  const dx=(p.hx-x)/6,dz=(p.hz-z)/6,limit=Math.hypot(dx,dz)*.644
  let last=p.ground
  for(let i=1;i<=6;i++){
    const h=i===6?p.heel:height(x+dx*i,z+dz*i)
    if(Math.abs(h-last)>limit)return false
    last=h
  }
  return true
}
// Two end normals on the arris give the rolled edge its changing
// highlight without adding a new strip for every 1.6 m of road.
function arris(p,side,up){
  const k=-side/Math.max(.001,Math.hypot(p.nx,p.nz))
  return {x:p.nx*k,y:up,z:p.nz*k}
}
function cast(b,a,c,sign,height,pad,step,block,slot,half){
  if(!sameShelf(a,height)||!sameShelf(c,height))return
  if(Math.abs(a.ground-c.ground)>.31+Math.hypot(c.x-a.x,c.z-a.z)*.73)return
  if(!a.bed)mould(a,height)
  if(!c.bed)mould(c,height)
  const rolled=!pad&&(a.roll||c.roll)&&b.batch?.('kerb')
  // Run the same joints over the front, narrow bevel and top face.
  // The cast concrete gutter keeps its own, longer expansion interval.
  function slab(l,r,L,R,col,base,top,wall=false,kind=0,h0=0,h1=0){
    const p=sign>0?[l,L,R,r]:[l,r,R,L]
    const drive=half&&!wall&&!kind
    const uv=kind?kerbUV(a,c,sign,kind,h0,h1):drive?
      crossingUV(a.across,c.across,sign,half,l===a.lip?0:.49,L===a.rear?1:.49):[]
    if(!kind&&!drive){
      const axis=Math.abs(a.x-c.x)>Math.abs(a.z-c.z)?0:2
      for(const v of p)if(wall)uv.push(v[axis]/2.8,v[1]/2.8)
      else uv.push(v[0]/2.8,-v[2]/2.8)
    }
    const ao=sign>0?[base*a.shade,top*a.shade,top*c.shade,base*c.shade]:
      [base*a.shade,base*c.shade,top*c.shade,top*a.shade]
    const ramp=!wall&&!kind
    let warning
    if(ramp&&pad){
      const tile=(p,v)=>[mix(pad.left,pad.right,p.t),Math.hypot(v[0]-p.face[0],v[2]-p.face[2])]
      const x=tile(a,l),z=tile(c,r),u=tile(a,L),v=tile(c,R)
      warning={kind:pad.kind,uv:sign>0?[...x,...u,...v,...z]:[...x,...z,...v,...u]}
    }
    // The channel sits just 7.6 mm clear of the seal. Keep the
    // closer fit there and allow up to 7 mm under the wider apron.
    const channel=rolled&&kind===3&&!wall?rolled.i.length:-1
    if(wall||!followCrest(b,step,height,col,p,ao,ramp?.007:.0038,uv,warning)){
      let normals
      if(wall&&kind===1&&h0===.186){
        const l=arris(a,.974,.226),r=arris(c,.974,.226)
        const L=arris(a,.227,.974),R=arris(c,.227,.974)
        normals=sign>0?[l,L,R,r]:[l,r,R,L]
      }
      b.face('kerb',col,...p,uv,ao,normals)
      if(warning)tactile(b,warning.kind,...p,warning.uv)
    }
    // Include only the top of a sloping channel in the walk surface.
    if(channel>=0&&rolled.i.length>channel)(rolled.ramps??=[]).push(channel,rolled.i.length)
  }
  slab(a.bed,c.bed,a.face,c.face,0xbab9aa,.362,1.012,true,block,0,.186)
  const bevel=rolled&&rolled.i.length
  slab(a.face,c.face,a.lip,c.lip,0xe4e2d7,.935,1.027,true,block,.186,.21)
  // Keep only walking triangles of actual cutdowns. A raised crossing
  // stays with its table. Tactile tops supersede their concrete support.
  const mesh=(a.drop||c.drop)&&b.batch?.(pad?'tactile':'kerb')
  const first=rolled?bevel:mesh&&mesh.i.length
  // A uniform ramp can use a single span. Keep the extra section at
  // changes of grade and underneath the warning strip where walkers
  // cross the changing slope between the gutter and the footpath.
  if(!pad&&(a.q||c.q)&&a.drop===c.drop){
    slab(a.lip,c.lip,a.rear,c.rear,0xe2e1d8,1.014,.899)
  }else if(a.q||c.q){
    const u=midpoint(a,height),v=midpoint(c,height)
    slab(a.lip,c.lip,u,v,0xe2e1d8,1.014,.966)
    slab(u,v,a.rear,c.rear,0xe2e1d8,.966,.899)
  }else slab(a.lip,c.lip,a.rear,c.rear,0xe2e1d8,1.014,.899,false,block,.21,.404)
  if(mesh&&mesh.i.length>first)(mesh.ramps??=[]).push(first,mesh.i.length)
  slab(a.rear,c.rear,a.back,c.back,0xb7b3a2,.889,.473,true,block,.404,.464)
  if(slot)return
  // The channel is the same poured concrete as the lip. Silt, seams
  // and damp deposits already follow the gutter section in the material.
  // Shade only towards the upstand, leaving the outer apron exposed.
  slab(a.under,c.under,a.outer,c.outer,0xb7b5ad,.727,1.012,true,3,0,.021)
  slab(a.outer,c.outer,a.inner,c.inner,0xdfdfd9,1.125,.783,false,3,.021,.224)
}

export function createKerbs(b,kerbs,mask,res,items,paths,cuts,height,inlets){
  const channels=accesses(items,paths,cuts),patches=[],sites=[],frames=[]
  // Drop both lips where a measured sidewalk continues across a lane.
  // Use the normal rolled apron without adding tactile warning tiles.
  const walks=b.region?.at?.(b.cx,b.cz)?.throughWalks
  if(walks)for(const [ax,az,bx,bz,width] of walks)
    channels.push({ax,az,bx,bz,half:width*.5})
  pocketDrops(b,channels)
  const stone=height&&items.some(hasStone)
  const step=height?groundStep(b):0
  const limit=b.size*.5+1.999
  let count=0
  for(const {x,z,rings} of kerbs)for(const path of rings){
    const {edges,events,sign}=outline(b,x,z,path,path!==rings[0],channels,cuts)
    if(!height&&!events.length)continue
    const chain=height&&edges.length?kerbChain(path):null
    let previous=-1,joint
    for(const edge of edges){
      const {i,ax,az,tx,tz,len,d}=edge
      const nx=-sign*tz,nz=sign*tx
      const list=[]
      for(const e of events){
        const t=e.d-d
        if(t+e.w+.665>0&&t-e.w-.665<len)list.push({t,w:e.w,cut:e.cut,door:e.door})
      }
      if(!height&&!list.length)continue
      const stations=steps(edge,list)
      // A raised crossing has the full tactile apron, but its edge
      // meets the top of the table rather than the gutter below.
      const level=list.some(e=>e.cut?.level),direct=list.some(e=>e.door)
      const start=previous===i-2?joint:join(path,i-2,sign),end=join(path,i,sign)
      previous=i;joint=end
      const place=s=>{
        const q=profile(s,list)
        const x=ax+tx*s,z=az+tz*s
        const [nx,nz]=kerbNormal(start,end,tx,tz,sign,s,len)
        const u=s*.462,v=(len-s)*.462
        let w=Math.min(.106+q*1.014,start.back+s*start.growth,end.back+(len-s)*end.growth),roll=0
        // Finish the return against the concrete slab at the actual
        // setback. On a flush garage, roll the channel up to the lip
        // instead of climbing the full kerb within a few centimetres.
        if(direct&&q)for(const a of list){
          const p=a.door
          if(!p||a.w+.665-Math.abs(a.t-s)<q*.665-.00001)continue
          const dot=-nx*p.nx-nz*p.nz
          if(dot<.6)continue
          const gap=clamp(((x-p.x)*p.nx+(z-p.z)*p.nz+.014)/dot,.051,1.12)
          w=Math.min(w,.106+q*(gap-.106))
          roll=Math.max(roll,q*clamp((.54-gap)/.231,0,1)*(.0114+.0351/(gap+channelEdge)))
        }
        const g=Math.max(.045,Math.min(channelEdge,start.channel+u,end.channel+v))
        return {x,z,q,roll,drop:level?profile(s,list,true):q,nx,nz,gx:x-nx*g,gz:z-nz*g,hx:x+nx*w,hz:z+nz*w}
      }
      for(let k=1;k<stations.length;k++){
        const u=stations[k-1],v=stations[k]
        if(v-u<.000005)continue
        const mid=(u+v)*.5,mx=ax+tx*mid,mz=az+tz*mid
        if(mx<x||mz<z||mx>=x+1200||mz>=z+1200)continue
        if(lowerRoad(mx,mz,.245)||wellesleyEdge(mx,mz)||inGully(mx,mz,.55)||
          sharedPavement(mx,mz)||rainGardenEdge(mx,mz)||gateEnd(mx,mz))continue
        let pit
        if(height&&v-u>.927&&!profile(mid,list)){
          pit=inlet(b,mx,mz,tx,tz,nx,nz,channels,cuts)
          if(pit)sites.push(pit)
        }
        if(Math.abs(mx-b.cx)>limit||Math.abs(mz-b.cz)>limit)continue
        const m=b.region.motorways
        if(m?.near(mx,mz)?.length){
          // Keep the actual kerb beside a motorway. Removing it along
          // a whole shoulder exposed a slit below the raised footpath.
          // Skip only the deck itself and the paved transfer polygons
          // which continue through an older mapped kerb line.
          // Apply the full excavation clearance to kerbs too. Otherwise
          // an old surface kerb follows the steep interpolated terrain
          // from a portal roof down through the open traffic lane.
          if(m.obscures(mx,mz,b.ground(mx,mz),0,.035,null,5.79))continue
          const scale=res/(b.size+4)
          const ix=Math.floor((mx+nx*.143-b.ox+2)*scale)
          const iz=Math.floor((mz+nz*.143-b.oz+2)*scale)
          if(ix>=0&&iz>=0&&ix<res&&iz<res&&mask[(ix+iz*res)*4]>144)continue
        }
        const a=place(u),c=place(v)
        if(b.gradeCrossings?.some(p=>crossingPatch(p,mx,mz,.49)||crossingPatch(p,a.x,a.z)||crossingPatch(p,c.x,c.z)))continue
        if(nearLynn(mx,mz)&&[a,c].some(p=>inTrench(p.x,p.z)||inTrench(p.gx,p.gz)||inTrench(p.hx,p.hz)))continue
        if(a.q||c.q){
          const outer=p=>[p.x-p.nx*.025,p.z-p.nz*.025]
          const inner=p=>[p.hx-p.nx*.028,p.hz-p.nz*.028]
          // The taper at a vehicle cut continues into the flat slab.
          // Lock its two sides to the measured apron, closing hairline
          // turf wedges behind the heel without erasing a paved walk.
          if(a.q!==c.q){
            const side=Math.sign(c.q-a.q)
            const flare=p=>[p.hx+(.113*p.nx+side*.201*tx)*p.q,
              p.hz+(.113*p.nz+side*.201*tz)*p.q]
            punch(mask,res,b,[inner(a),inner(c),flare(c),flare(a)],true)
          }
          patches.push([outer(a),outer(c),inner(c),inner(a)])
        }else if(height){
          punch(mask,res,b,[[a.x,a.z],[c.x,c.z],[c.hx,c.hz],[a.hx,a.hz]],true)
        }
        if(!height||!b.covers(mx,mz))continue
        let pad
        for(const s of list){
          if(!s.cut||Math.abs(mid-s.t)>=s.w||s.cut.nx*nx+s.cut.nz*nz<.571)continue
          pad={left:u-s.t+s.w,right:v-s.t+s.w,kind:s.cut.kind}
          break
        }
        // Follow the event that actually controls the ramp. Keep
        // pedestrian cuts and tactile landings on their original UVs.
        let vehicle
        if(!pad&&(a.drop||c.drop)){
          let extent=0
          for(const e of list){
            const cover=e.w+.665-Math.abs(mid-e.t)
            if(cover>extent){extent=cover;vehicle=e.cut?null:e}
          }
        }
        const origin=chain.at[i/2-1]
        const block=a.q||c.q?0:stone&&stoneAt(b.region,mx,mz,tx,tz)?2:1
        const castRange=(l,r,left,right,slot=false)=>fit(l,r,step,height,(j,k)=>{
          const la=origin+left+(right-left)*j.t,ra=origin+left+(right-left)*k.t
          j.concrete=la*chain.concrete;k.concrete=ra*chain.concrete
          j.stone=la*chain.stone;k.stone=ra*chain.stone
          if(vehicle){
            j.across=la-origin-vehicle.t
            k.across=ra-origin-vehicle.t
          }
          cast(b,j,k,sign,height,pad,step,block,slot,vehicle?.w)
          count++
        })
        // Keep the real channel under rejected sites. Slot only where
        // the fitted grate will cover the cut, including at a mitre.
        if(!pit||a.q||c.q){castRange(a,c,u,v);continue}
        const left=mid-.326,right=mid+.326
        const l=place(left),r=place(right)
        if(Math.hypot(l.nx-nx,l.nz-nz)>.05||Math.hypot(r.nx-nx,r.nz-nz)>.05){
          castRange(a,c,u,v)
          continue
        }
        pit.active=true
        frames.push(()=>{
          if(!pit.open)return castRange(a,c,u,v)
          castRange(a,l,u,left)
          castRange(l,r,left,right,true)
          castRange(r,c,right,v)
        })
      }
    }
  }
  for(const p of catchpits(sites))if(grating(b,p,height)){
    p.open=true
    inlets?.push(p)
  }
  for(const finish of frames)finish()
  for(const quad of patches)punch(mask,res,b,quad)
  return count
}
