import {V,rgb,clamp} from '../mesh.js'
import {facetTag} from './architecture-facet-planes.js'
import {recess} from './architecture-recess.js'
import {wallBlocked} from './architecture-opening-clearance.js'

// Folded ogee, rolled half-round and square spouting. Each section runs
// from the back under the trough, over the bead and down into the open
// channel. Metres outward, height from drip line, local light at the fold.
const spouting=[
  [.003,-.148,.368],[.082,-.138,.55],[.125,-.094,.827],
  [.133,-.049,.769],[.146,-.023,1.18],[.113,-.022,1.047],
  [.106,-.071,.324],[.006,-.105,.198]
]
const round=[
  [.002,-.078,.392],[.021,-.116,.434],[.064,-.133,.492],
  [.111,-.121,.637],[.142,-.082,.871],[.149,-.04,.877],
  [.158,-.024,1.19],[.132,-.022,1.046],[.109,-.087,.314],[.004,-.071,.191]
]
const box=[
  [.002,-.127,.354],[.115,-.127,.432],[.133,-.109,.689],
  [.133,-.049,.878],[.147,-.044,.863],[.147,-.017,1.16],
  [.118,-.016,1.063],[.114,-.092,.295],[.004,-.092,.171]
]
const basic=[[.008,-.139,.416],[.122,-.102,.737],[.14,-.027,1.11],[.008,-.078,.254]]

// Keep the underside at the same elevation 67 mm from the fascia, even
// where the distant section merges its small bead and both side folds.
const compact=y=>[[.008,-y-.018,.416],[.122,-y+.01678,.737],basic[2],basic[3]]
const compactBox=compact(.127),compactRound=compact(.132),compactZinc=compact(.14)

// Pick the profile once for the entire house. The local character
// overlay, construction period and palette already inform this fit.
// Neither the ornamental section nor outlet positions are surveyed.
export function spoutPlan(p,level,r,layout,skin){
  if(level>=2)return
  if(p.shed){
    // Only a measured, pitched single-bay shell with its entrance
    // resolved. A speculative pitch can put the pipe on the high edge.
    if(!skin?.style||!r?.[12]?.length||r[1].length!==8||r[11]?.length||
      r[7]!==1||r[3]<21||r[4]>46||r[4]-r[3]<2||!layout||
      layout.shutters||layout.wing||layout.door||!layout.garage&&!layout.service)return
    const roof=r[12]
    if(roof[0]===facetTag&&roof[2]===1&&!roof[3]&&!roof[4])return
    return {profile:level?compactZinc:spouting,square:false,tone:p.trim,match:true,
      invert:.14,utilityRoof:skin,runs:[],sockets:[]}
  }
  const square=p.modern||p.pavilion
  const rolled=!square&&(p.old||p.cottage||p.salt%3===1)
  const tone=square?p.frame:p.trim
  const profile=level?(square?compactBox:rolled?compactRound:compactZinc):
    (square?box:rolled?round:spouting)
  return {profile,square,tone,match:square||p.old&&p.salt%3!==1||!p.old&&p.salt%4===0,
    invert:square?.127:rolled?.132:.14,runs:[],sockets:[]}
}

// A fixed height tolerance admits short strips of steep bargeboard,
// yet rejects a long, gently falling eave. Compare longitudinal fall
// with its measured length and check which way the tiles shed water.
export function catchment(a,d,header,water,e){
  const span=Math.hypot(d.x-a.x,d.z-a.z),dh=Math.abs(d.y-a.y)
  if(water?.utilityRoof){
    if(span<.56)return false
    // Sample inside the roof, normal to the wall. The direction of the
    // mitre is unreliable at either end, particularly on short barges.
    const x=(a.x+d.x)*.5,z=(a.z+d.z)*.5,h=water.utilityRoof
    const fall=(h(x-e.nx*.24,z-e.nz*.24)-h(x,z))/.24
    if(fall<.022||dh>span*Math.min(.055,fall*.64)+.006)return false
  }
  const fall=(a.y-a.outer)+(d.y-d.outer)
  const reach=Math.hypot(d.u-a.u,d.v-a.v)
  if(Math.abs(d.outer-a.outer)>reach*.063+.009)return false
  if(fall<-.017||dh>.326||dh>span*(header?.044:.053)+.009)return false
  return dh<.126||fall>.036&&dh<.036*span
}

export function gutterRun(b,e,a,d,start,end,trim,street,water=null){
  const w=Math.hypot(d.u-a.u,d.v-a.v)
  if(w<.171||Math.abs(d.outer-a.outer)>.176*w+.023)return
  const {nx,nz}=e
  const L=start&&e.left?e.left:[nx,nz]
  const R=end&&e.right?e.right:[nx,nz]
  const spot=(p,n,r,y)=>[p.u+n[0]*r,p.outer+y,p.v+n[1]*r]
  if(water){
    if(water.match)trim=water.tone
    // Keep the exact two points under the invert, including the offset
    // at a mitred return. The swan neck must terminate on this surface.
    const l=spot(a,L,.067,-water.invert),r=spot(d,R,.067,-water.invert)
    const width=(r[0]-l[0])*nz-(r[2]-l[2])*nx
    const turn=(R[0]-L[0])*nz-(R[1]-L[1])*nx
    if(width<.103||width+turn*.091<.019)return
    // A ridge can cross just inside the wall and leave two collinear
    // segments at the fascia. Carry the same trough through that point.
    const last=water.runs.at(-1)
    if(last?.d===a&&last.e===e){
      const x0=last.l[0],z0=last.l[2]
      const distance=(r[0]-x0)*nz-(r[2]-z0)*nx
      const t=((l[0]-x0)*nz-(l[2]-z0)*nx)/distance
      if(t>0&&t<1&&Math.abs(l[1]-last.l[1]-(r[1]-last.l[1])*t)<.0011&&
        Math.hypot(l[0]-x0-(r[0]-x0)*t,l[2]-z0-(r[2]-z0)*t)<.0011){
        last.r=r;last.d=d;last.R=R
        return
      }
    }
    water.runs.push({e,a,d,L,R,l,r,trim,street})
    return
  }
  channel(b,e,a,d,L,R,trim,street)
}

function channel(b,e,a,d,L,R,trim,street,water){
  const {nx,nz}=e
  const profile=water?.profile??(b.level===0?spouting:basic)
  const spot=(p,n,r,y)=>[p.u+n[0]*r,p.outer+y,p.v+n[1]*r]
  let l=spot(a,L,...profile[0]),r=spot(d,R,...profile[0])
  for(let k=1;k<profile.length;k++){
    const u=spot(a,L,...profile[k]),v=spot(d,R,...profile[k])
    const c=profile[k-1][2],q=profile[k][2]
    b.face('paint',trim,l,r,v,u,null,[c,c,q,q])
    l=u;r=v
  }
  if(b.level||!street)return
  const w=Math.hypot(d.u-a.u,d.v-a.v)
  if(w<.942)return
  const count=clamp(Math.round(w/1.11),1,18)
  // Wrap each support strap around the actual section, centred on the
  // change of profile even where its end cuts are oblique.
  for(let k=0;k<count;k++){
    const t=(k+.5)/count
    const at=([r,y])=>[a.u+(d.u-a.u)*t+(L[0]+(R[0]-L[0])*t)*(r+.006),
      a.outer+(d.outer-a.outer)*t+y-.005,a.v+(d.v-a.v)*t+(L[1]+(R[1]-L[1])*t)*(r+.006)]
    let v=at(profile[0])
    for(let i=1;i<=3;i++){
      const u=at(profile[i])
      const a=.013*nz,c=.013*nx
      b.face('paint',trim,[v[0]-a,v[1],v[2]+c],[v[0]+a,v[1],v[2]-c],
        [u[0]+a,u[1],u[2]-c],[u[0]-a,u[1],u[2]+c],null,[.31,.31,.64,.64])
      v=u
    }
  }
}

// Resolve the cut only after all the fascia strips are known. A
// mitre turning away from a gable leaves a pointed, unsupported tip.
// Square those exposed ends. Retain a recessed cut against a return.
function finishCuts(water){
  const {runs,invert}=water
  function edge(run,left){
    const {e}=run,n=left?run.L:run.R
    const turn=n[0]*e.nz-n[1]*e.nx
    if((left?-turn:turn)>.01&&Math.abs(n[0]*e.nx+n[1]*e.nz-1)<.0001)return [e.nx,e.nz]
  }
  let previous=runs.at(-1)
  for(const run of runs){
    const a=previous.d,b=run.a
    if(Math.abs(a.u-b.u)+Math.abs(a.v-b.v)+Math.abs(a.outer-b.outer)<.001){
      const n=previous.R,m=run.L
      if(Math.abs(n[0]-m[0])+Math.abs(n[1]-m[1])>.002){
        // Different eave depths have different wall-to-rim vectors.
        // The gutter itself has a uniform width on the two fascias.
        const p=previous.e,q=run.e
        const det=1+p.nx*q.nx+p.nz*q.nz
        if(det>.56)previous.end=run.start=[(p.nx+q.nx)/det,(p.nz+q.nz)/det]
      }
    }else{
      previous.end=edge(previous,false)
      run.start=edge(run,true)
    }
    previous=run
  }
  const at=(p,n)=>[p.u+n[0]*.067,p.outer-invert,p.v+n[1]*.067]
  for(const run of runs){
    if(!run.start&&!run.end)continue
    const {e,a,d}=run,L=run.start??run.L,R=run.end??run.R
    const l=at(a,L),r=at(d,R)
    const width=(r[0]-l[0])*e.nz-(r[2]-l[2])*e.nx
    const turn=(R[0]-L[0])*e.nz-(R[1]-L[1])*e.nx
    if(width<.103||width+turn*.091<.019)continue
    const start=(l[0]-e.cx)*e.nz-(l[2]-e.cz)*e.nx
    // The outlet must retain a clear landing on the underside.
    if(run.first!=null&&(run.first-start<.060||start+width-run.last<.060))continue
    run.L=L;run.R=R;run.l=l;run.r=r
  }
  for(const {run,e,low,best} of water.sockets){
    if(!run.start&&!run.end)continue
    const {l,r}=run
    const s=(l[0]-e.cx)*e.nz-(l[2]-e.cz)*e.nx
    const w=(r[0]-l[0])*e.nz-(r[2]-l[2])*e.nx
    best.h=l[1]+(best.u-s)/w*(r[1]-l[1])-low
  }
}

// A stop end closes a channel terminating at a gable, step or change
// of pitch. Keep a true mitred corner open where the next eave meets it.
function stopEnds(b,water){
  const {runs,profile}=water
  const lip=b.level?2:profile.length===round.length?6:profile.length===box.length?5:4
  const g=b.batch('paint'),vertex=V(),normal=V()
  function cap(p,n,sign,tone){
    // A flat pressed end. Share the fan centre and each fold with
    // its neighbouring triangle, preserving the curved lower edge.
    const paint=rgb(tone),base=g.p.length/3
    const len=Math.hypot(n[0],n[1])
    if(len<.0001)return
    const a=sign/len
    normal.set(n[1]*a,0,-n[0]*a)
    vertex.set(p.u,p.outer-.023,p.v)
    b.vert(g,vertex,normal,paint,0,0,.688)
    for(let i=0;i<=lip;i++){
      const [r,y]=profile[i]
      vertex.set(p.u+n[0]*r,p.outer+y,p.v+n[1]*r)
      b.vert(g,vertex,normal,paint,r,y,.49+.43*i/lip)
      if(i)g.i.push(base,base+i+(sign>0?1:0),base+i+(sign<0?1:0))
    }
  }
  let last=runs.at(-1)
  for(const run of runs){
    if(Math.abs(run.l[0]-last.r[0])+Math.abs(run.l[2]-last.r[2])+Math.abs(run.l[1]-last.r[1])>.009){
      cap(last.d,last.R,1,last.trim)
      cap(run.a,run.L,-1,run.trim)
    }
    last=run
  }
}

function clearBay(plan,x){
  if(!plan)return true
  const {door,garage,steps,windows,decks}=plan
  if(door&&Math.abs(door.t-x)<door.w*.5+.222||
    garage&&Math.abs(garage.t-x)<garage.w*.5+.163||
    steps&&x>steps.l-.088&&x<steps.r+.088)return false
  for(const w of windows){
    const side=w.projected?.513:w.cap?.197:.129
    if(x>w.l-side&&x<w.r+side)return false
  }
  for(const d of decks)if(Math.abs(d.x-x)<d.width*.5+.083)return false
  return true
}

// The elbow is a continuous folded sweep. A common mitre at both
// changes of direction avoids the broken seam between three cylinders.
// The exposed front and sides alone survive at the street-block level.
const angular=[[-1,1],[1,1],[1,-1],[-1,-1]]
const circle=Array.from({length:8},(_,i)=>[Math.sin(i*Math.PI*.25),Math.cos(i*Math.PI*.25)])
// At block distance the three exposed strips of the neck share their
// four mitred rings. Keep the shadowed back face at the elbow.
function simpleTube(b,tone,x,y,u,h,z,end,elbow,radius,along){
  const g=b.batch('paint'),base=g.p.length/3,colour=rgb(tone),v=V(),n=V()
  const dx=u-x,dz=z-.121
  const ring=(cx,cy,cz,k,light)=>{
    for(let j=-1;j<=1;j++){
      const c=j?-.43:1.28
      v.set(cx+j*radius,cy-k*(j*dx+c*dz)*radius/along,cz+c*radius)
      const w=j?.319:1
      n.set(j,-k*(j*dx+w*dz)/along,w).normalize()
      b.vert(g,v,n,colour,(j+1)*.06,cy-y,light)
    }
  }
  ring(x,y-.136,.121,0,.627)
  ring(x,elbow,.121,1,.797)
  ring(u,end,z,1,.626)
  ring(u,h+.009,z,0,.432)
  for(let k=base;k<base+9;k+=3){
    g.i.push(k,k+1,k+4,k,k+4,k+3,k+1,k+2,k+5,k+1,k+5,k+4)
  }
  const back=(i,cy,cx,cz)=>[cx+i*radius,cy-(dx*i-.43*dz)*radius/along,cz-.43*radius]
  b.face('paint',tone,back(1,elbow,x,.121),back(-1,elbow,x,.121),
    back(-1,end,u,z),back(1,end,u,z),null,[.781,.781,.616,.616])
}
function pipe(b,p,x,y,u,h,z){
  const {tone,square}=p
  const radius=square?.041:.045,back=.121
  const dx=u-x,dz=z-back
  const r=Math.hypot(dx,dz)
  const end=h-.143,elbow=end-r*.842
  const along=Math.hypot(r,end-elbow)+end-elbow
  if(b.level)return simpleTube(b,tone,x,y,u,h,z,end,elbow,radius,along)
  const ring=square?angular:circle
  const smooth=ring===circle
  const colour=smooth&&rgb(tone),vertex=smooth&&V(),normal=smooth&&V()
  const point=([a,c],t,y,k,s)=>[x+t*dx+a*s,y-k*(a*dx+c*dz)*s/along,back+t*dz+c*s]
  const band=(t0,h0,k0,s0,t1,h1,k1,s1,light)=>{
    if(smooth){
      // One normal at each sample, rotated through the bend. Sharing the
      // indices around each ring keeps a round tube as cheap as four flats.
      const g=b.batch('paint'),base=g.p.length/3
      const turn=t0!==t1?1/Math.hypot(r,end-elbow):0,flare=(s0-s1)/(h1-h0)
      for(let i=0;i<circle.length;i++){
        const q=circle[i],a=q[0],c=q[1]
        const dot=a*dx+c*dz,side=turn*dot,m=side/along,tilt=dot/along
        normal.set(a-m*dx,flare-side,c-m*dz).normalize()
        vertex.set(x+t0*dx+a*s0,h0-k0*tilt*s0,back+t0*dz+c*s0)
        b.vert(g,vertex,normal,colour,i/8,0,light[0])
        vertex.set(x+t1*dx+a*s1,h1-k1*tilt*s1,back+t1*dz+c*s1)
        b.vert(g,vertex,normal,colour,i/8,h1-h0,light[2])
        const j=base+i*2,l=i===7?base:j+2
        g.i.push(j,l,l+1,j,l+1,j+1)
      }
      return
    }
    let a=point(ring[0],t0,h0,k0,s0),d=point(ring[0],t1,h1,k1,s1)
    for(let i=0;i<ring.length;i++){
      const q=ring[(i+1)%ring.length]
      const v=point(q,t0,h0,k0,s0),w=point(q,t1,h1,k1,s1)
      b.face('paint',tone,a,v,w,d,null,light)
      a=v;d=w
    }
  }
  band(0,y+.207,0,radius,0,elbow,1,radius,[.627,.627,.809,.809])
  band(0,elbow,1,radius,1,end,1,radius,[.781,.781,.616,.616])
  band(1,end,1,radius,1,h+.009,0,radius,[.637,.637,.432,.432])
  // Tapered shoe, slip collar and clips with a return to the wall.
  band(0,y-.073,0,.074,0,y+.202,0,.068,[.494,.494,.627,.627])
  band(0,y+.202,0,.068,0,y+.224,0,radius,[.883,.883,.636,.636])
  band(1,h-.091,0,radius,1,h-.078,0,.054,[.44,.44,.516,.516])
  band(1,h-.078,0,.054,1,h+.005,0,.055,[.717,.717,.529,.529])
  const span=elbow-y-.697,n=span<.65?0:Math.ceil(span/2.13)
  for(let i=0;i<=n;i++){
    const v=n?y+.47+span*i/n:(y+elbow)*.5
    if(v+.075>elbow||v<y+.246)continue
    const l=x-.059,r=x+.059,a=v-.017,c=v+.017
    const outer=.182
    b.face('paint',tone,[l,a,outer],[r,a,outer],[r,c,outer],[l,c,outer],null,[.543,.543,.94,.94])
    b.face('paint',tone,[l,a,.01],[l,a,outer],[l,c,outer],[l,c,.01],null,[.337,.633,.641,.439])
    b.face('paint',tone,[r,a,outer],[r,a,.01],[r,c,.01],[r,c,outer],null,[.631,.338,.429,.659])
    b.face('paint',tone,[l,c,outer],[r,c,outer],[r,c,.01],[l,c,.01],null,[.941,.941,.413,.413])
  }
}

// Select a low outlet on this wall's own channel. Allow the mitre to
// pull the neck sideways within a short return. Do not invent a drain at
// a rake, in a high parapet or on the wrong tier of a measured roof.
export function outlet(b,e,p,grade,low,water,from,plan,visible){
  const {w,cx,cz,nx,nz}=e
  if(w<1.714||water.runs.length===from)return
  let best,run,score=Infinity
  for(let i=from;i<water.runs.length;i++){
    const {l,r}=water.runs[i]
    const a=(l[0]-cx)*nz-(l[2]-cz)*nx,width=(r[0]-l[0])*nz-(r[2]-l[2])*nx
    if(width<.712||Math.abs(r[1]-l[1])>.079*width+.016)continue
    // Try the lower end first so a clear corner only needs one grade probe.
    const first=l[1]+.019<r[1]?-1:1
    for(let side=0;side<2;side++){
      const sign=side?-first:first
      const x=sign*(w*.5-.15)
      const t=clamp((x-a)/width,.086/width,1-.086/width)
      const u=a+width*t
      if(Math.abs(u-x)>.493)continue
      const z=(l[0]-cx+(r[0]-l[0])*t)*nx+(l[2]-cz+(r[2]-l[2])*t)*nz
      const h=l[1]+(r[1]-l[1])*t
      if(z<.163||z>.777)continue
      const rank=h+Math.abs(u-x)*.376+(sign<0?.019:0)
      if(rank>score||rank===score&&sign<0||!clearBay(plan,x))continue
      const x0=cx+nz*x+nx*.121,z0=cz-nx*x+nz*.121
      if(wallBlocked(b.region,e,x0,z0,water.utilityRoof?.078:.055)||wallBlocked(b.region,e,cx+nz*u+nx*z,cz-nx*u+nz*z,.053))continue
      const y=grade(x,.121)
      if(h-low<y+(water.utilityRoof?1.73:1.073))continue
      best={x:x0,z:z0,t:x,u,y,h:h-low,d:z}
      run=water.runs[i]
      score=rank
    }
  }
  if(!best)return
  // Store the receiving surface as well as the wall. The next facade
  // in the loop has a different base, aperture layout and shadow plane.
  run.first=Math.min(best.u,run.first??Infinity)
  run.last=Math.max(best.u,run.last??-Infinity)
  water.sockets.push({run,e,low,best,visible,receiver:plan?p.receiver:null})
}

export function finishSpouting(b,water){
  if(!water?.runs.length)return
  finishCuts(water)
  // A very low eave needs a shallower section. Keep the top fold
  // and the mitres, lifting every matching outlet with the invert.
  const lift=water.shallow?(water.invert-.017)*.352:0
  if(lift)water={...water,profile:water.profile.map(([r,y,v])=>[r,(y+.017)*.648-.017,v])}
  for(const q of water.runs)
    channel(b,q.e,q.a,q.d,q.L,q.R,q.trim,q.street,water)
  stopEnds(b,water)
  // An outlet on a return must not steal the corner from the more
  // visible wall, then hand it back when that return loses detail.
  const placed=[]
  for(const visible of [true,false])for(const run of water.sockets){
    if(run.visible!==visible)continue
    const {e,low,best,receiver}=run
    const {x,z,t,u,y,d}=best,h=best.h+lift
    if(placed.some(q=>(x-q.x)**2+(z-q.z)**2<.573**2))continue
    placed.push(best)
    b.at(e.cx,low,e.cz,e.yaw,()=>{
      pipe(b,water,t,y,u,h,d)
      const length=h-.143-Math.hypot(d-.121,u-t)*.842-y
      recess(b,receiver,t,y+length*.5,.076,length,.157,.354)
    })
  }
}
