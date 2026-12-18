import {courtEdges} from './maungawhau-court-edge.js'
import {gateDecks,puhiEdges,puhiWalk,puhiSite} from './maungawhau-puhi.js'
import {groundAt} from './streetscape-height.js'
import {shade} from '../mesh.js'

const lift=([x,y,z],h)=>[x,y+h,z]
const blend=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const face='path',galv='lookoutRail',wood='lookoutDeck'

function concrete(b,{a,b:q,c,d,i,step}){
  const owns=b.covers((a[0]+q[0]+c[0]+d[0])*.25,(a[2]+q[2]+c[2]+d[2])*.25)
  if(!owns)return
  const edge=(p,r,h,k)=>b.face(face,k,r,p,lift(p,-h),lift(r,-h),null,[.925,.91,.486,.51])
  if(step){
    b.face(face,0xd1c9bd,a,q,c,d,null,[.95,.97,.79,.813])
    edge(q,a,.211,0xbfb4a5)
    edge(a,d,.284,0x988b7c)
    edge(c,q,.284,0x988b7c)
    if(step===3)edge(d,c,.234,0x8d7f72)
    return
  }
  const tint=.985+.055*Math.sin(i*634)
  const lip=blend(a,d,.103),lip2=blend(q,c,.103)
  const j=blend(a,d,.113),k=blend(q,c,.113)
  if(b.level){
    b.face(face,0xbab4a8,a,q,c,d)
  }else{
    b.face(face,0xcac5b7,a,q,lip2,lip,null,[1,1,.93,.92])
    b.face(face,0x928677,lip,lip2,k,j)
    b.face(face,shade(0xbcb8ac,tint),j,k,c,d,null,[.95,.94,.843,.81])
    const w=Math.min(.01,.015/Math.hypot(d[0]-c[0],d[2]-c[2]))
    b.face(face,0x968e80,lift(j,.002),lift(blend(j,k,w),.002),lift(blend(d,c,w),.002),lift(d,.002))
  }
  edge(a,q,.216,0xb9ab98)
  edge(c,d,.289,0x928775)
  if(i===1)edge(d,a,.232,0xa59a8c)
  if(i===puhiEdges.length-1)edge(q,c,.229,0xa59a8c)
}

// Galvanised W section on roughly 1.9 m timber centres. The western
// barrier follows the road. The shorter one turns along the uphill side
// of the path beside the new platform. Positions share every mitre.
const profile=[[.738,-.037],[.733,-.002],[.686,.053],[.65,.056],[.592,.004],
  [.563,.004],[.505,.056],[.469,.053],[.422,-.002],[.417,-.037]]
const farProfile=[[.738,-.024],[.654,.045],[.572,.006],[.484,.045],[.417,-.024]]
function railing(b,inside){
  const rows=puhiEdges.filter(p=>inside?p.u>=183&&p.u<=197:p.u>=0&&p.u<=276.95)
  const points=rows.map(p=>{
    const side=inside?-1:1
    let [x,y,z]=inside?p.back:p.beam
    if(inside){x+=p.nx*.129;z+=p.nz*.129}
    if(p.u>=269)y=b.ground(x,z)+.139
    return {x,z,y,nx:side*p.nx,nz:side*p.nz}
  })
  // Along the final flare the beam follows a second branch, so its
  // normal comes from the adjoining lengths rather than the kerb.
  if(!inside)for(let i=1;i<points.length;i++){
    const m=points[i-1],p=points[i],q=points[i+1]||p
    const length=Math.hypot(q.x-m.x,q.z-m.z)
    p.nx=(q.z-m.z)/length
    p.nz=(m.x-q.x)/length
  }
  const shape=b.level?farProfile:profile
  const point=(p,h,r)=>[p.x+p.nx*r,p.y+h,p.z+p.nz*r]
  let station=0,post=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],q=points[i]
    const dx=q.x-a.x,dz=q.z-a.z
    const distance=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx)
    const x=(a.x+q.x)*.5,z=(a.z+q.z)*.5
    if(b.covers(x,z)){
      for(let j=1;j<shape.length;j++){
        const m=shape[j-1],n=shape[j]
        const col=j%2===0?0x92989a:0x889092
        b.face(galv,col,point(a,...m),point(q,...m),point(q,...n),point(a,...n))
      }
      if(b.level<2)b.hit(x,z,distance+.057,.211,angle)
    }
    while(post<station+distance){
      const t=(post-station)/distance
      const u=a.x+dx*t,v=a.z+dz*t,y=a.y+(q.y-a.y)*t
      if(b.covers(u,v)){
        const nx=a.nx+(q.nx-a.nx)*t,nz=a.nz+(q.nz-a.nz)*t
        const bed=Math.min(y-.124,b.ground(u-.16*nx,v-.16*nz)-.095)
        const cap=y+.781+.022*Math.sin(post*25.53)
        const col=shade(0x75695c,.817+.169*Math.sin(post*11.413))
        b.at(u-.166*nx,0,v-.166*nz,angle,()=>{
          b.box(0,(bed+cap)*.5,0,.164,cap-bed,.213,col,wood,.439)
          if(!b.level)b.box(0,cap-.005,0,.161,.015,.212,0xaba18c,wood)
        })
        if(!b.level){
          const end=(w,h)=>[u+nx*w,y+h,v+nz*w]
          b.pipe(end(-.091,.579),end(.023,.579),.025,0x7d7b76,galv,.026,6)
          b.pipe(end(.018,.579),end(.028,.579),.04,0xc2c4c2,galv,.04,8)
        }
      }
      post+=1.88
    }
    station+=distance
  }
}

function entrance(b){
  for(const [x,z]of [[1225.942,2070.242],[1227.049,2070.412]]){
    if(!b.covers(x,z))continue
    const y=x<1226?143.564:143.574
    const post=(base,top,r,col)=>b.pipe([x,y+base,z],[x,y+top,z],r,col,galv,r,b.level?7:16)
    post(-.129,.028,.185,0xae9141)
    post(.016,.045,.132,0x4e5151)
    post(.026,.798,.086,0x929a9b)
    post(.784,.808,.092,0x444440)
    post(.808,.826,.091,0xc8c8bd)
    b.hit(x,z,.153,.153)
  }
  if(!b.covers(1225.482,2073.309))return
  const side=(x,d,t)=>{
    const u=1224.089+x*.992-d*.126,v=2073.139+x*.126+d*.992
    return [u,groundAt(b,u,v)+.133+t,v]
  }
  const shape=[[-.199,-.014],[-.164,.023],[-.059,.059],[.061,.059],[.164,.023],[.199,-.014]]
  for(let i=0;i<5;i++){
    const color=i%2?0x272827:0xe4b238
    for(let j=1;j<shape.length;j++){
      const p=shape[j-1],q=shape[j],v=.538*i
      b.face(galv,color,side(v,...p),side(v,...q),side(v+.538,...q),side(v+.538,...p))
    }
  }
}

export function puhiKerb(b){
  if(!puhiSite(b.cx,b.cz,b.size*.5+3))return
  for(const slab of puhiWalk)concrete(b,slab)
  railing(b,false)
  railing(b,true)
  courtEdges(b)
  threshold(b)
  if(b.level<2)entrance(b)
}

function threshold(b){
  if(!b.covers(1226.2,2069.4))return
  for(let j=0;j<gateDecks.length;j++){
    const {a,b:q,c,d}=gateDecks[j]
    const paint=(s,t,col)=>{
      b.face('path',col,blend(a,d,s),blend(q,c,s),blend(q,c,t),blend(a,d,t))
    }
    if(b.level>1)paint(0,1,0x97a568)
    else for(let i=0;i<9;i++){
      const tint=.868+.122*Math.cos(i*141.76+j*934.22)
      paint(i/9,(i+1)/9,shade((i+j)%2?0xb5bb63:0x6b9964,tint))
    }
    const edge=(m,n,sign)=>{
      const shoulder=p=>{
        const x=p[0]+sign*.081,z=p[2]+sign*.008
        return [x,groundAt(b,x,z)+.134,z]
      }
      const u=shoulder(m),v=shoulder(n)
      b.face('tidalConcrete',0x928774,n,m,u,v)
      b.face('tidalConcrete',0x807a6f,v,u,lift(u,-.239),lift(v,-.239))
    }
    edge(a,q,-1)
    edge(c,d,1)
    if(j===gateDecks.length-1)b.face(face,0x8c8574,c,q,lift(q,-.163),lift(c,-.163))
  }
}
