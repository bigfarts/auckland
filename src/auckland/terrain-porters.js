// Porters Avenue, Maungawhau. The two OSM footways into the lift doors
// and the stair heads share one flared floor at each end of the span.
// Use its cross sections for both rendering and walking. The ground-level
// stub to the southern lift has no upper walkway.
import {stairFlight} from './terrain-landings.js'
import {liftTower} from './terrain-porters-lift.js'

const crossing=724670382,stairWidth=1.56,centreWidth=1.632,wide=2.718
const shell=0x303137,panel=0x3b3b40,dark=0x26272e,steel=0xb7b7b0,galv=0x83888a
const mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const span=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z)
const vertex=(p,r,h=0)=>[p.x+p.nx*r,p.y+.052+h,p.z+p.nz*r]
const interpolate=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t))

// Local +z follows the stairs towards the crossing. Both lift towers
// stand on the right (+x). Roof levels and the deck flare come from
// the Auckland 2024 surface model. Stations are in NZVD2016 metres.
function endFrame(id,n,x,z,bx,bz,lx,lz,roof){
  const run=Math.hypot(x-bx,z-bz)
  const tx=(x-bx)/run,tz=(z-bz)/run
  const lift=(lx-x)*tz-(lz-z)*tx,depth=-2*((lx-x)*tx+(lz-z)*tz)
  const edge=2*lift-1.67
  return {id,n,x,z,tx,tz,lift,depth,edge,run,roof}
}
const north=endFrame(1085529066,4,511.1,1297.35,502.3,1278.9,513.6,1293.65,80.72)
const south=endFrame(1085529064,3,537.45,1336.65,543.85,1350.1,535.05,1340.15,80.49)
const ends=[north,south]
export const liftPath=id=>id===1186687993||id===1343715426

export function portersPlan(route,points){
  const {id}=route
  if(id===crossing){
    route.half=centreWidth
    route.porters=true
    // Interpolate across the full landing even where the mapped path
    // bends towards the inner stair. Do not rotate the lift door with it.
    points.splice(1,1)
    for(const p of points){
      const distance=Math.hypot(p.x-523.75,p.z-1316.4)
      const taper=smooth((distance-7)/10.6)
      p.flare={x:p.x,z:p.z,y:p.y,r:mix(centreWidth,wide,taper),cap:2.72-1.32*taper}
    }
    for(const end of ends){
      const f=end===north?-1:1
      const head=points.at(f<0?-1:0),join=points.at(f<0?-2:1)
      const {x,z,tx,tz,edge}=end
      const d=(edge-1.64)*.5,nx=f*tz,nz=-f*tx
      head.flare={x:x+tz*d,z:z-tx*d,y:head.y,r:d+1.64,cap:1.4,nx,nz,end}
      Object.assign(join.flare,{r:wide,cap:1.4,nx,nz})
    }
    for(let i=2;i<points.length-2;i++){
      const a=points[i-1],c=points[i+1],l=span(a,c)
      Object.assign(points[i].flare,{nx:(c.z-a.z)/l,nz:(a.x-c.x)/l})
    }
    return
  }
  if(id!==north.id&&id!==south.id)return
  const frame=route.porters=id===north.id?north:south
  const {n,run}=frame
  route.half=stairWidth
  // Twelve treads per flight, with a flat restart and a top platform.
  const bottom=points[0],top=points.at(-1),landing=1.53
  const length=(run-.64-landing*(n-1))/n
  route.launch=bottom.y
  route.rise=top.y-bottom.y
  bottom.approach=frame===north?-.022:.028
  points.length=1
  for(let i=1;i<=n;i++){
    const y=mix(bottom.y,top.y,i/n)
    for(const extra of [0,i===n?.64:landing]){
      const t=(i*length+(i-1)*landing+extra)/run
      points.push({x:mix(bottom.x,top.x,t),z:mix(bottom.z,top.z,t),y})
    }
  }
}

// The two cross sections need not be parallel. Calculate progress from
// the signed distances to the end lines, and then the lateral offset.
export function portersDeck(s,x,z,prior,margin){
  const a=s.a.flare,b=s.b.flare
  const l=(z-a.z)*a.nx-(x-a.x)*a.nz,r=(x-b.x)*b.nz-(z-b.z)*b.nx
  if(l<-.002||r<-.002)return null
  const t=l/(l+r),height=mix(a.y,b.y,t)
  if(prior!=null&&Math.abs(height-prior)>1.04)return null
  const off=(x-mix(a.x,b.x,t))*mix(a.nx,b.nx,t)+(z-mix(a.z,b.z,t))*mix(a.nz,b.nz,t)
  const radius=mix(a.r,b.r,t)
  return Math.abs(off)<=radius+margin?{route:s.route,height,off,radius,dist:t*s.d}:null
}

export function portersBlocked(world,x,z,h){
  if(x<497||x>549||z<1273||z>1356)return false
  const deck=world.bridges.at(x,z,world.terrain(x,z),h)
  if(deck?.route.porters&&Math.abs(deck.off)>deck.radius-.25)return true
  for(const f of ends){
    const d=(x-f.x)*f.tz-(z-f.z)*f.tx,u=(x-f.x)*f.tx+(z-f.z)*f.tz
    // Lift core, centre handrail and service space below the stair.
    if(d>1.49&&d<f.edge+.18&&u> -f.depth-.18&&u<.19)return true
    if(u> -f.run-.29&&u<.19){
      if(Math.abs(d)<.206)return true
      if(u<-.05&&Math.abs(d)<1.756&&!deck?.route.porters)return true
    }
    if(h!=null&&h<74.5&&d> -1.654&&d<f.edge+.09&&u>-.05&&u<1.89)return true
  }
  return false
}

export function portersMesh(b,s){
  if(s.route.id!==crossing){
    flight(b,s,s.route.porters)
    return
  }
  const a=s.a.flare,c=s.b.flare
  girder(b,a,c)
  if(a.end||c.end)head(b,a.end?a:c)
}

// Folded steel sideplates, narrow soffit, matt walking surface and the
// perforated anti-throw screens. Only the end pylons reach the ground.
function girder(b,a,c){
  const length=span(a,c),bays=Math.round(length/1.2)
  const at=(p,f,h=0)=>vertex(p,f*p.r,h)
  const course=(side,p,d)=>vertex(p,side*(p.r-d))
  const surface=(v,ao)=>b.face('path',0xbcbab6,...v,v.flatMap(([x,,z])=>[(x-520)/2.8,(z-1315)/2.8]),ao)
  const w=.396
  surface([course(-1,a,w),course(-1,c,w),course(1,c,w),course(1,a,w)])
  surface([at(a,-1),at(c,-1),course(-1,c,w),course(-1,a,w)],[.478,.478,1,1])
  surface([course(1,a,w),course(1,c,w),at(c,1),at(a,1)],[1,1,.478,.478])
  if(!b.level)b.line(...at(a,-1,.002),...at(a,1,.002),.004,.017,0x655f57,'iron')
  b.face('metal',dark,at(a,.72,-1.122),at(c,.72,-1.122),at(c,-.72,-1.122),at(a,-.72,-1.122))
  for(const side of [-1,1]){
    const corner=(p,d,h)=>vertex(p,side*(p.r+d),h)
    const strip=(mat,color,p,q,r,t,ao)=>{
      if(side>0)b.face(mat,color,p,q,r,t,null,ao)
      else b.face(mat,color,t,r,q,p,null,ao?.slice().reverse())
    }
    strip('metal',shell,at(a,.72*side,-1.122),corner(a,.11,-.172),corner(c,.11,-.172),at(c,.72*side,-1.122))
    strip('metal',panel,corner(a,.11,-.172),corner(a,.11,1.031),corner(c,.11,1.031),corner(c,.11,-.172),[.66,1,1,.66])
    strip('metal',shell,corner(a,0,1.031),corner(a,0,-.094),corner(c,0,-.094),corner(c,0,1.031),[1,.43,.43,1])
    strip('metal',dark,corner(a,.11,1.031),corner(a,0,1.031),corner(c,0,1.031),corner(c,.11,1.031))
    const base=corner(a,.059,1.028),end=corner(c,.059,1.028)
    const top=corner(a,.059,a.cap),finish=corner(c,.059,c.cap)
    // The panel's metric UVs keep perforations circular through the flare.
    b.face('portersScreen',0xb4b5b2,base,end,finish,top,[0,1.028,length,1.028,length,c.cap,0,a.cap])
    const frame=a.end||c.end?galv:dark
    b.line(...top,...finish,.052,.07,frame,'metal')
    if(b.level===2)continue
    b.line(...corner(a,-.027,1.028),...corner(c,-.027,1.028),.046,.084,shell,'metal')
    const joint=a.end||c.end
    for(let i=0;i<bays+(c.end?1:0);i++){
      const t=i/bays
      const lower=interpolate(base,end,t),upper=interpolate(top,finish,t)
      b.line(...lower,...upper,.089,.09,frame,'metal')
      if(b.level)continue
      const wall=(f,d,h)=>interpolate(corner(a,d,h),corner(c,d,h),f)
      b.line(...wall(t,-.002,.028),...wall(t,-.002,1.025),.008,.008,0x22242c,'iron')
      if(i===bays)continue
      for(let k=0;k<6;k++){
        const u=(i+(k+.5)/6)/bays,delta=.012/length
        for(const h of [.76,.808])b.face('kerb',0xa7a9ac,wall(u-delta,-.005,h),wall(u+delta,-.005,h),
          wall(u+delta,-.005,h+.018),wall(u-delta,-.005,h+.018))
      }
      if(i===1&&!joint&&Math.round((a.z-1300)/4)%2===(side+1)/2){
        const u=(i+.5)/bays
        const lamp=(w,d,h,shade,mat)=>b.line(...wall(u-w/length,d,.629),...wall(u+w/length,d,.629),h,.028,shade,mat)
        lamp(.119,-.018,.271,0x181a1e,'metal')
        lamp(.081,-.041,.201,0xb0a690,'metal')
        lamp(.057,-.051,.152,0xffcc63,'stationLight')
      }
    }
    b.line(...at(a,.72*side,-1.122),...corner(a,.111,-.174),.031,.038,shell,'metal')
  }
  if(!b.level)b.line(...at(a,-.72,-1.122),...at(a,.72,-1.122),.039,.043,shell,'metal')
}

function head(b,p){
  const f=p.end,{x,z,tx,tz,edge,lift,depth,roof}=f
  const level=p.y+.052,mid=(edge-1.64)/2,width=edge+1.64
  const ground=b.ground(x+lift*tz-.5*depth*tx,z-lift*tx-.5*depth*tz)-level+.114
  b.at(x,level,z,Math.atan2(tx,tz),()=>{
    // Pylon crosshead and twin battered legs behind the service panels.
    const low=ground-.62
    b.box(mid,-.602,.13,width+.21,1.034,.245,dark,'metal')
    b.box(mid,(low-1.017)*.5,.374,width-.814,-1.017-low,.744,shell,'metal',.53)
    for(const side of [-1,1]){
      const d=mid+side*(width*.5-.55)
      b.line(d,low,.46,d,-.765,1.65,1.035,.798,shell,'metal')
      b.box(d,low+.31,.421,1.179,.834,1.389,0x8c8982,'plaster',.54)
      if(!b.level){
        b.line(d+.334*side,low,.999,d+.334*side,-.787,2.19,.027,.041,galv,'metal')
        for(let y=low+.96;y<-1.24;y+=.263){
          b.box(d+.406*side,y,mix(.46,1.65,(y-low)/(-.765-low)),.027,.031,.031,galv,'iron')
        }
      }
    }
    if(b.level<2){
      b.box(mid,.011,.962,width-.845,.026,.158,steel,'metal')
      if(!b.level)for(let d=-1.063;d<edge-.521;d+=.051)b.box(d,.027,.962,.023,.005,.108,dark,'iron')
      warning(b,0,-.3,2.7)
      warning(b,lift,.506,1.8)
    }
    liftTower(b,lift,depth,edge-lift,ground,roof-level)
  })
}

function warning(b,d,u,width){
  const a=d-width/2,c=a+width
  b.face('tactile',0xfed448,[a,.022,u-.3],[a,.022,u+.3],[c,.022,u+.3],[c,.022,u-.3],
    [0,.3,0,.9,width,.9,width,.3])
}

// The sloping guard has one continuous top edge. The treads, central
// handrail and side rails follow the individual flights and landings.
function flight(b,s,f){
  const {a,b:c,route:r}=s,R=stairWidth
  if(!stairFlight(b,s,R,0xe9ac32,.033))b.face('path',0xe2ded5,vertex(a,-R),vertex(c,-R),vertex(c,R),vertex(a,R))
  const top=p=>r.launch+1.482+p.len/f.run*r.rise-p.y
  const foot=p=>r.launch-.109-p.y-(f===south?p.len*.064:0)
  const count=Math.max(1,Math.round(s.d/1.33))
  for(const side of [-1,1]){
    const at=(p,d,h)=>vertex(p,side*d,h)
    const panel=(p,d)=>at(p,d,foot(p)-.302)
    const cap=p=>at(p,R+.055,top(p)),l=cap(a),h=cap(c)
    const base=p=>at(p,R+.055,foot(p))
    b.face('kerb',0x61676c,panel(a,R-.09),panel(c,R-.09),at(c,R,0),at(a,R,0))
    b.face('portersScreen',0xc6c8c4,panel(a,R+.055),panel(c,R+.055),h,l,
      [a.len,foot(a)-.302+a.y-r.launch,c.len,foot(c)-.302+c.y-r.launch,
        c.len,top(c)+c.y-r.launch,a.len,top(a)+a.y-r.launch])
    b.line(...l,...h,.053,.072,galv,'metal')
    if(b.level===2)continue
    b.line(...base(a),...base(c),.074,.097,shell,'metal')
    for(let y=1.92;y<r.rise+1.475;y+=1.92){
      const t=Math.max(0,Math.min(1,((y-1.482)*f.run/r.rise-a.len)/s.d))
      if(t>=1)break
      const seam=p=>at(p,R+.062,y+r.launch-p.y)
      b.line(...interpolate(seam(a),seam(c),t),...seam(c),.036,.073,steel,'metal')
    }
    for(let i=0;i<count+(s.end?1:0);i++){
      const t=i/count
      b.line(...interpolate(base(a),base(c),t),...interpolate(l,h,t),.051,.079,steel,'metal')
    }
    const rail=(p,d,y)=>at(p,d,y)
    for(const d of [.086,R-.157]){
      b.pipe(rail(a,d,.946),rail(c,d,.946),.03,steel,'metal',.03,7)
      if(!b.level)b.pipe(rail(a,d,.716),rail(c,d,.716),.026,galv,'metal',.026,6)
      if(d<1&&side<0)continue
      for(let i=0;i<count+(s.end?1:0);i++){
        const t=i/count
        const point=(o,y)=>interpolate(rail(a,o,y),rail(c,o,y),t)
        const v=d<1?0:d
        b.line(...point(v,-.03),...point(v,.939),.059,.056,galv,'metal')
        if(d<1)b.line(...point(-.086,.916),...point(.086,.916),.038,.049,steel,'metal')
      }
    }
    if(s.start){
      const x=side*R
      b.line(...vertex(a,x,-.43),...vertex(a,x,1.482),.066,.116,dark,'metal')
      b.line(...vertex(a,x,.94),...vertex(a,x-side*.18,.94),.072,.072,shell,'metal')
    }
  }
  if(s.start){
    b.face('kerb',0x747779,vertex(a,-R,-.376),vertex(a,-R),vertex(a,R),vertex(a,R,-.376))
    if(b.level<2){
      const at=(d,u)=>[a.x+s.tz*d-s.tx*u,a.y+.06+u*a.approach,a.z-s.tx*d-s.tz*u]
      b.face('tactile',0xfed448,at(-1.35,.92),at(-1.35,.32),at(1.35,.32),at(1.35,.92),
        [0,.9,0,.3,2.7,.3,2.7,.9])
    }
  }
}
