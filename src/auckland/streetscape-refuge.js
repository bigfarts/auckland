// AT gives the position and board type at each end of a refuge, but
// no heading. Project to the centre of the same undivided road used by
// traffic and paint. A lateral GPS residual doesn't identify the approach.
import {groundAt} from './streetscape-height.js'
import {usableRoad} from './streetscape-access.js'
import {closest,isIsland,unsuitable} from './streetscape-survey.js'
import {lanesAcross} from './streetscape-markings.js'
import {clockLocal} from './streetscape-princes.js'
import {edenRoad,edenMedians} from './streetscape-eden.js'
import {kerbUV} from './streetscape-kerb-section.js'
import {sealDistance} from './road-footprint.js'

const sameStreet=(r,s)=>r.id===s.id||r.name&&r.name===s.name&&r.k===s.k
const admissible=(w,r)=>!(r.flags&81)&&r.half>=3.55&&!w.motorways?.ids.has(r.id)
const maxPair=9.65
const crossing=r=>r.k===17&&!(r.flags&6)
const dot=(r,s)=>r.tx*s.tx+r.tz*s.tz
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

function open(ctx,x,z,except){
  const {all,b,w}=ctx
  return !unsuitable(b,x,z)&&!closest(all.nodes,x,z,5,j=>j.branch||j.gate)&&
    sealDistance(w,x,z,1.56)<=-1.47&&!closest(ctx.used,x,z,2.946,a=>a!==except)&&
    Math.abs(b.ground(x,z)-w.terrain(x,z))<=.051
}

export function reserveRefuge(ctx,p,owner){
  const {w}=ctx
  const item=w.roadAt(p.x,p.z,14,usableRoad,true)
  if(!item||item.d>1.8||!admissible(w,item.road))return
  const {road,x,z,side}=item
  if(road.id===874479618&&Math.abs(clockLocal(p.x,p.z)[1]-10)<16)return
  if(!open(ctx,x,z))return
  const pole={x,z,r:2.112,head:.56,items:[],blades:[]}
  ctx.used.push(pole)
  const {code}=p.boards.find(a=>isIsland(a.code))
  const type=code==='PW 5'?'warn':code.startsWith('RG 34')?'right':'left'
  const sites=ctx.refuges??=[]
  sites.push({pole,road,type,owner,twin:code.endsWith('.1'),sign:side>=0?-1:1,gap:maxPair,
    walk:w.roadAt(x,z,1.69,crossing)})
}

function aligned(a,b){
  const r=a.road,s=b.road
  if(!sameStreet(r,s)||Math.abs(dot(r,s))<.971)return false
  const dx=a.pole.x-b.pole.x,dz=a.pole.z-b.pole.z
  return Math.max(Math.abs(dx*r.tz-dz*r.tx),Math.abs(dx*s.tz-dz*s.tx))<=Math.min(1.2,Math.hypot(dx,dz)*.174)
}

// Overlapping surveys can report more than two ends of one island.
// The ordinary sign pass retains other boards from the same record.
function reconcile(ctx,sites){
  // A replacement pair can leave an older survey on the same approach.
  // Use the closest tips straddling a single mapped walking line. A
  // second crossing or a junction might need all the recorded posts.
  for(const c of ctx.all.points){
    if(c.k!==2)continue
    const row=sites.filter(a=>!a.skip&&distance(c,a.pole)<10.55)
    if(row.length<3||row.length>4)continue
    const ref=row[0],{road}=ref
    if(ref.type==='warn'||row.some(a=>a.road.id!==road.id||a.type!==ref.type||
      a.twin!==ref.twin||!aligned(a,ref)))continue
    const dx=c.x-ref.pole.x,dz=c.z-ref.pole.z
    if(Math.abs(dx*road.tz-dz*road.tx)>.47||closest(ctx.all.nodes,c.x,c.z,13,j=>j.branch||j.gate)||
      closest(ctx.all.points,c.x,c.z,14,p=>p!==c&&p.k===2))continue
    const q=ctx.w.roadAt(c.x,c.z,.48,crossing,true)
    if(!q||Math.abs(dot(q.road,road))>.32)continue
    const pos=a=>(a.pole.x-c.x)*road.tx+(a.pole.z-c.z)*road.tz
    row.sort((a,b)=>pos(a)-pos(b))
    const j=row.findIndex(a=>pos(a)>0)
    if(j<=0||distance(row[j-1].pole,row[j].pole)>=maxPair||
      distance(row[0].pole,row.at(-1).pole)>19.2)continue
    for(const a of row)if(a!==row[j-1]&&a!==row[j]){
      a.skip=true
      ctx.used.splice(ctx.used.indexOf(a.pole),1)
    }
  }
  // A redundant board can be mapped in the walking slot itself.
  // Only merge an identical face on the same short straight refuge.
  for(const a of sites){
    if(!a.walk||a.walk.d>=a.walk.road.half||a.skip)continue
    const row=sites.filter(b=>!b.skip&&distance(a.pole,b.pole)<8.4&&aligned(a,b))
    if(row.length!==3)continue
    const {tx,tz}=a.road
    const [l,m,r]=row.sort((u,v)=>(u.pole.x-v.pole.x)*tx+(u.pole.z-v.pole.z)*tz)
    if(distance(l.pole,r.pole)>8.1||distance(a.pole,m.pole)>3.19)continue
    const twin=b=>b.type===m.type&&b.twin===m.twin
    if(a===m){
      if(l.type!==r.type||!twin(l)&&!twin(r))continue
    }else{
      if(a.type!=='warn'||!twin(a===l?r:l))continue
      a.opposite=a===l?r:l
    }
    m.skip=true
    ctx.used.splice(ctx.used.indexOf(m.pole),1)
  }
  return sites.filter(a=>!a.skip)
}

function findEnds(sites){
  // Only pair reciprocal nearest ends. Two searches and the projection
  // allowance fit inside the sign solver's 23 m overlap across cell seams.
  for(let i=0;i<sites.length;i++){
    const a=sites[i]
    for(let j=0;j<i;j++){
      const b=sites[j]
      if((a.type!==b.type||a.type==='warn')&&a.opposite!==b&&b.opposite!==a)continue
      const d=distance(a.pole,b.pole)
      if(d>=Math.max(a.gap,b.gap)||!aligned(a,b))continue
      if(d<a.gap){a.gap=d;a.near=b}
      if(d<b.gap){b.gap=d;b.near=a}
    }
  }
}

// A crossing can be more recent than either post. Where they overlap,
// clear a slot on the same centreline without landing on another arm,
// a crossing signal, a gate or another sign. Keep the measured pole if
// no correction passes all the original site checks.
function clearWalk(ctx,a){
  const {w}=ctx,{pole,road,pair}=a,{x,z}=pole
  let q=a.walk
  if(!q)return
  const facing=(q.x-x)*road.tx+(q.z-z)*road.tz
  const out=pair?a.sign:(facing>0?-1:1)
  const angle=Math.abs(dot(road,q.road))
  if(angle<.675&&q.d-q.road.half<.612){
    const projected=Math.sqrt(1-angle*angle)
    search:for(const side of [out,-out])for(const tail of [.976,.686,.425]){
      const offset=Math.sign(-side*facing)*q.d
      const change=side*(q.road.half+tail+.71*angle+.069-offset)/projected
      if(Math.abs(change)>3.234||Math.abs(change)<.032)continue
      const h=w.roadAt(x+road.tx*change,z+road.tz*change,.31,usableRoad,true)
      if(!h||!admissible(w,h.road)||h.road.flags&6||!sameStreet(road,h.road)||
         Math.abs(dot(road,h.road))<.985||!open(ctx,h.x,h.z,pole)||closest(ctx.fixtures,h.x,h.z,.676))continue
      const walk=w.roadAt(h.x,h.z,1.69,crossing)
      if(walk&&walk.d-walk.road.half<tail)continue
      pole.x=h.x;pole.z=h.z
      if(dot(road,h.road)<0)a.sign*=-1
      a.road=h.road
      q=walk
      break search
    }
  }
  a.walk=q
  if(!pair&&q&&a.sign*((q.x-pole.x)*a.road.tx+(q.z-pole.z)*a.road.tz)>0)a.sign*=-1
}

// Retain the active deck only on its own centreline. At the join a
// neighbouring span in the same street can support part of the nose.
function surface(b,a,x,z){
  const h=groundAt(b,x,z)
  if(a.ramp===false)return h
  const q=b.region.bridges?.at(x,z,h,null,.08,a.road)
  if(a.ramp===undefined)a.ramp=!!q?.route?.ramp&&q.route.id===a.road.id&&Math.abs(q.off)<.37
  return a.ramp&&q?.route&&sameStreet(a.road,q.route)&&Math.abs(q.off)<1.04?
    Math.max(h,q.height+.052):h
}

// Rounded nose, straight return, weathered white lip and inset fill.
// Fit a plane through the tangent points and tip of each semicircle.
// Sample the full arc on steep grades or at a bridge transition.
function refugeKerb(b,a,y,half,nose,tail){
  const {x,z}=a.pole,tx=a.road.tx*a.sign,tz=a.road.tz*a.sign
  const height=(u,v)=>surface(b,a,x+u*tz+v*tx,z-u*tx+v*tz)-y
  const rows=[],count=b.level?4:half>.45?8:6
  for(const side of [1,-1]){
    const end=side>0?nose:tail
    const radius=side<0&&(a.pair||end<.28)?0:Math.min(half,end*.819)
    const n=radius?count:1
    const endZ=side*(end-radius),l=height(-half,endZ),r=height(half,endZ)
    const avg=(l+r)*.5,tip=radius?height(0,end*side):avg
    const steep=a.ramp||Math.abs(r-l)>.075||Math.abs(tip-avg)>.066
    for(let i=0;i<=n;i++){
      const c=-Math.cos(i*Math.PI/n)*side,s=Math.sin(i*Math.PI/n)
      const u=c*half,v=side*(end-radius*(1-s))
      const base=steep&&i>0&&i<n&&2*i!==n?height(u,v):avg+(r-l)*c*.5+(tip-avg)*s
      const point=(d,h)=>[u-c*d,base+h,v-side*(radius?s*d:Math.min(d,end*.55))]
      rows.push({u,v,low:point(0,-.051),toe:point(.011,.103),
        lip:point(.052,.144),inside:point(.153,.143)})
    }
  }
  let from=.119
  for(let i=0;i<rows.length;i++){
    const l=rows[i],r=rows[(i+1)%rows.length]
    const to=from+Math.hypot(l.u-r.u,l.v-r.v)/2.94
    l.concrete=from
    r.concrete=to
    const uv=(lo,hi)=>kerbUV(l,r,-1,1,lo,hi)
    if(b.level){
      b.face('kerb',0xd6d5c9,l.low,r.low,r.lip,l.lip,uv(-.051,.162))
    }else{
      b.face('kerb',0xd6d5c9,l.low,r.low,r.toe,l.toe,uv(-.051,.103))
      b.face('kerb',0xf8f6eb,l.toe,r.toe,r.lip,l.lip,uv(.103,.162))
    }
    b.face('kerb',0xf4f2e4,l.lip,r.lip,r.inside,l.inside,uv(.162,.263))
    const p=l.inside,q=r.inside
    b.face('kerb',half>.45?0xb6a18c:0xb1ada1,[0,.143,0],p,q,null,
      [0,0,p[0]/2.8,p[2]/2.8,q[0]/2.8,q[2]/2.8])
    from=to
  }
}

function draw(b,a,panel){
  const {pole,road:r,sign,pair,type,twin,walk}=a,{x,z}=pole
  const y=surface(b,a,x,z),yaw=Math.atan2(sign*r.tx,sign*r.tz)
  // Match the painted reserve. A two-way road without a flush median
  // only has the original narrow footprint between moving vehicles.
  let half=.329,nose=1.074,tail=pair?Math.min(1.121,(distance(pole,pair.pole)-1.866)*.5):1.074
  if(pair&&!a.ramp&&r.k<=5&&r.k>1&&!(r.flags&70)&&(!edenRoad(r.id)||edenMedians.some(([l,h])=>z>l+1.4&&z<h-1.4))){
    const {median}=lanesAcross(r.half*2,r.lanes,r.flags,r.name,r.id)
    if(median>.48)half=Math.min(.677,median-.116)
  }
  if(walk){
    const angle=Math.abs(dot(r,walk.road))
    const along=sign*((walk.x-x)*r.tx+(walk.z-z)*r.tz)
    const room=(walk.d-walk.road.half-.098-angle*half)/Math.max(.1,Math.sqrt(1-angle*angle))
    if(room<.573)half=.329
    if(along<0)tail=Math.min(tail,Math.max(.092,room))
    else nose=Math.min(nose,Math.max(.283,room))
  }
  // NZTA R3-13 and R3-13.1. A twin is a vertical pair of 300 mm
  // discs on one face, mounted low to preserve the sight line.
  const size=type==='warn'?.45:twin?.3:r.speed>60?.6:.4
  const h=type==='warn'?1.122:.274+size*.5+(twin?.326:0)
  b.at(x,y,z,yaw,()=>{
    refugeKerb(b,a,y,half,nose,tail)
    // The low pole emerges from a recessed fixing in the paved infill.
    b.pipe([0,-.054,0],[0,h+.046,0],.029,0xbab8a8,'metal',.029,b.level?5:8,!b.level)
    if(!b.level){
      b.pipe([0,.09,0],[0,.168,0],.064,0x787367,'metal',.05,6)
      b.pipe([0,.167,0],[0,.244,0],.032,0xd59d43,'metal',.032,6,false)
    }
    b.hit(0,0,.058,.058)
    const face={type,msg:'5',extra:size===.4?'urban':''}
    // Unknown opposing faces stay readable on an isolated marker.
    // Centre the two-sided backing around its support.
    for(let i=0;i<(twin?2:1);i++){
      const y=h-.326*i
      panel(b,face,0,y,pair?.053:.036,size,size,!pair,pair?.018:.072)
      if(pair&&!b.level)b.box(0,y,.029,.156,.031,.012,0x828783,'metal')
    }
  })
}

export function drawRefuges(ctx,panel){
  const sites=ctx.refuges.length>2?reconcile(ctx,ctx.refuges):ctx.refuges
  if(sites.length>1)findEnds(sites)
  for(const a of sites){
    const {road,pole,near}=a
    if(near?.near===a){
      a.pair=near
      a.sign=(pole.x-near.pole.x)*road.tx+(pole.z-near.pole.z)*road.tz<0?-1:1
    }
    clearWalk(ctx,a)
  }
  for(const a of sites)if(a.owner)draw(ctx.b,a,panel)
}
