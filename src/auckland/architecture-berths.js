// Te Ngau o Horotiu and the two sail canopies at the Downtown Terminal.
// Geometry fitted to the roof outlines and 1 m surface survey. Pontoon
// landings share the 1.5 m datum of the floating dock mesh.
// https://www.audo.co.nz/projects/the-cloud/
// https://architecturenow.co.nz/articles/ebb-and-flow/
// https://www.thermosash.co.nz/project-gallery/transport/auckland-ferry-terminal/
// https://www.nzia.co.nz/awards/local-architecture-awards/te-ngau-o-horotiu-ferry-berthing-facility/10520/
// https://architecturenow.co.nz/articles/the-space-between/
// https://www.tournament.co.nz/flagship-buildings/the-ferry-building
import {frame} from './architecture-frame.js'
import {queensTerminal} from './quay-queens-terminal.js'
import {queensLevel} from './quay-queen-levels.js'
import {innerTerminal} from './quay-inner-terminal.js'
import {terminalDetails} from './quay-amenities.js'
import {innerLevel,northDatum} from './quay-inner-levels.js'

const sail=0xe4e5e0,lining=0x939fa3,fascia=0xf1f0ea
const pier=0x626868,iron=0x353c41,pile=0x464946,rim=0x788287,trim=0xadb5b5
const west=4034123,east=4034125,queens=4034127
const westDock=[
  [[1519.5,-1535.3],[1518.9,-1499.7],[1529.8,-1498],[1531.3,-1532.7]],
  [[1506.8,-1564.6],[1513.8,-1536.9],[1531.3,-1528.7],[1532.1,-1575]],
  [[1507.8,-1566],[1508.3,-1558.5],[1531.8,-1567],[1523.8,-1583]],
  [[1505.3,-1564.8],[1506.7,-1558.1],[1516.7,-1565],[1514.4,-1577.7]]
]
const eastDock=[
  [[1581.5,-1594.6],[1581.9,-1553],[1599.5,-1553],[1599.8,-1588.4]],
  [[1574.2,-1561.5],[1576.7,-1517.9],[1593.7,-1517.9],[1599.5,-1553]],
  [[1561.5,-1528.8],[1563.6,-1504.4],[1591,-1491.1],[1591.6,-1528.8]],
  [[1569.4,-1507],[1565.7,-1490],[1589,-1484.6],[1592.2,-1510]],
  [[1579.2,-1603.2],[1579.8,-1576.2],[1585,-1576],[1585.1,-1602.9]]
]
const eastArm=[[1565.3,-1572.2],[1565.6,-1567.6],[1582.8,-1568.6],[1582.8,-1573.6]]
const shift=(p,y)=>[p[0],p[1]+y,p[2]]
const mix=(a,b,t)=>a+(b-a)*t
const edge=(p,q,t)=>p.map((v,i)=>mix(v,q[i],t))
const sample=(q,u,v)=>edge(edge(q[0],q[1],v),edge(q[3],q[2],v),u)
const span=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])

const decks=[]
function slab(id,ring,left,right=left){
  const q=ring.map(([x,z],i)=>[x,i<2?left:right,z])
  const x=q.map(p=>p[0]),z=q.map(p=>p[2])
  // Interpolate using the diagonal used by Build.face. Some of the
  // four corner heights differ by 20 cm from the first face plane.
  const triangle=(a,b,c)=>{
    const u=b[0]-a[0],v=b[2]-a[2],s=c[0]-a[0],t=c[2]-a[2],det=u*t-v*s
    return (x,z)=>{
      const i=((x-a[0])*t-(z-a[2])*s)/det,j=((z-a[2])*u-(x-a[0])*v)/det
      if(i>=-1e-6&&j>=-1e-6&&i+j<=1.000001)return a[1]+(b[1]-a[1])*i+(c[1]-a[1])*j
    }
  }
  const first=triangle(q[0],q[1],q[2]),second=triangle(q[0],q[2],q[3])
  decks.push({id,q,x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z),
    floor:(x,z)=>first(x,z)??second(x,z)})
  return q
}
westDock.forEach((p,j)=>slab(west,p,3.118+j*.009))
eastDock.forEach((p,j)=>slab(east,p,j===4?northDatum:3.087+j*.01))
slab(east,eastArm,3.118)
export function terminalFloor(x,z){
  if(z< -1602){
    const q=queensLevel(x,z)
    if(q!=null)return q
  }
  const ramp=innerLevel(x,z)
  if(ramp!=null)return ramp
  let y=null
  for(const d of decks){
    if(x<d.x0||x>d.x1||z<d.z0||z>d.z1)continue
    const h=d.floor(x,z)
    if(h!=null)y=Math.max(y??0,h)
  }
  return y
}
// Covered ramps are represented as solids in both the building survey
// and a supplementary OSM layer. Their physical obstructions are emitted
// below with the actual column and rail dimensions.
export const ferryAccess=id=>id===east||id===west||id===4034121||id===-1195979661||id===-903724974||
  id===-911142816||id===-911142817||id===-911142818||id===-1195979662||
  id===4033610||id===-1105429432||id===-1195979663
function railing(b,f,p,q){
  const w=span(p,q)
  if(w<.1)return
  if(f.far){
    f.strip(shift(p,.78),shift(q,.78),.44,0x839194,[p[2]-q[2],0,q[0]-p[0]])
    return
  }
  b.hit((p[0]+q[0])*.5,(p[2]+q[2])*.5,w,.064,Math.atan2(p[2]-q[2],q[0]-p[0]))
  f.line(shift(p,1.11),shift(q,1.11),.07,trim)
  f.line(shift(p,.123),shift(q,.123),.072,iron)
  const n=Math.ceil(w/2.526)
  for(let j=0;j<=n;j++){
    const l=edge(p,q,j/n)
    f.line(shift(l,-.187),shift(l,1.124),.056,rim)
  }
  if(b.level<2){
    for(let j=1;j<5;j++)f.line(shift(p,.1+.193*j),shift(q,.1+.193*j),.019,trim)
  }
}
function stanchion(f,p,r=.45){
  const a=[p[0],-1.42,p[2]]
  if(f.far){
    f.strip(a,p,r,pile,[0,0,1])
    f.strip(a,p,r,pile,[1,0,0])
  }else{
    f.line(a,p,r,pile)
    f.line(shift(p,-.94),shift(p,-.31),r+.13,pier)
  }
}
function substructure(b,f,id){
  for(const d of decks){
    if(d.id!==id)continue
    const q=d.q
    f.face(0xa2a39f,...q,22)
    for(let j=0;j<4;j++){
      const p=q[j],t=q[(j+1)%4]
      f.face(pier,shift(p,-.53),shift(t,-.53),t,p)
      if(!f.far)f.line(shift(p,-.093),shift(t,-.093),.17,rim,.126)
    }
    if(!f.far)f.face(pier,...q.slice().reverse().map(p=>shift(p,-.53)))
    const n=Math.max(1,Math.ceil(span(q[0],q[1])/8.7))
    for(let j=0;j<=n;j++){
      const v=.059+.882*j/n
      const a=sample(q,.062,v),p=sample(q,.938,v)
      stanchion(f,a)
      stanchion(f,p)
      if(!f.far){
        f.line(shift(a,-.539),shift(p,-.539),.34,pier,.43)
        const count=b.level<2?6:2
        if(j<n)for(let i=0;i<count;i++){
          const z=(j+(i+.5)/count)/n
          f.line(sample(q,.009,z),sample(q,.991,z),.015,rim,.014)
        }
      }
    }
  }
}
function column(b,f,p,q,w=.223){
  f.line(p,q,w,iron)
  if(f.far)return
  b.hit(p[0],p[2],w,w)
  f.line(shift(p,-.047),shift(p,.312),w+.101,rim)
  if(b.level!==0)return
  f.line(shift(p,1),shift(p,1.15),w+.01,0xbd9346)
  f.line(shift(p,1.21),shift(p,1.239),w+.01,0xc8a25b)
}
function lantern(f,p){
  const [x,y,z]=p
  // Oval ventilation plinth with a split orange fin.
  const band=(h,r)=>Array.from({length:10},(_,i)=>{
    const a=i*Math.PI*-.2
    return [x+r*Math.cos(a),y+h,z+r*Math.sin(a)*2.14]
  })
  f.shell(band(-.32,1.48),band(1.34,1.48),0x71777a,0x34393e)
  for(let j=0;j<10;j++){
    const a=band(1.23,1.5),t=band(1.382,1.5),k=(j+1)%10
    f.face(iron,a[j],a[k],t[k],t[j])
    f.line(band(-.097,1.49)[j],a[j],.061,iron)
  }
  f.box(x+.416,y+1.32,z,1.14,4.89,.375,0x5a5f64)
  f.box(x-.102,y+1.32,z-.105,1.174,4.475,.498,0xc8693c)
  f.box(x-.625,y+1.32,z-.36,.159,4.149,.304,0xd38e4c)
  f.line(shift(p,5.7),shift(p,8.56),.087,trim)
  f.line([x-.53,y+4.72,z-.18],[x+.95,y+5.16,z-.18],.104,0x23272e)
  // Pier 2 and Pier 1 are read from the harbour, looking south.
  const digit=x<1550?[[0,.78],[.06,.92],[.29,1],[.72,1],[.945,.901],[1,.765],
    [.925,.656],[.114,.139],[.037,0],[1,0]]:[[.16,.773],[.584,1],[.584,0]]
  const pt=([u,v])=>[x+.236-.596*u,y+2.67+1.176*v,z-.361]
  for(let j=1;j<digit.length;j++)f.strip(pt(digit[j-1]),pt(digit[j]),.105,0x283034,[0,0,-1])
  if(x>1550)f.strip(pt([.207,0]),pt([.917,0]),.102,0x283034,[0,0,-1])
}
function arch(b,f,raw,low,rise,count,mast=false){
  const q=raw.map(([x,z])=>[x,0,z])
  const roof=(u,v)=>shift(sample(q,u,v),low+rise*(1-(2*u-1)**2))
  const m=f.far?5:b.level===0?14:8
  for(let j=0;j<m;j++){
    const l=j/m,r=(j+1)/m
    const a=roof(l,0),p=roof(l,1),q=roof(r,1),d=roof(r,0)
    f.face(sail,a,p,q,d)
    if(!f.far)f.face(lining,...[d,q,p,a].map(t=>shift(t,-.23)))
    for(const [u,v] of [[p,q],[d,a]])f.face(fascia,shift(u,-.243),shift(v,-.243),v,u)
  }
  for(const side of [0,1]){
    const p=roof(side,side),q=roof(side,1-side)
    f.face(trim,shift(p,-.24),shift(q,-.24),q,p)
  }
  for(let i=0;i<=count;i++){
    const v=.038+i/count*.924
    for(const u of [.127,.873]){
      const top=roof(u,v)
      const y=terminalFloor(top[0],top[2])
      if(y==null)continue
      const foot=[top[0],y,top[2]]
      column(b,f,foot,shift(top,-.136))
      if(!f.far){
        const high=shift(top,-.39)
        f.line(shift(high,-.8),shift(roof(u<.5?.284:.716,v),-.253),.117,rim)
        f.line(shift(high,-.9),shift(roof(u<.5?.009:.991,v),-.244),.126,rim)
      }
    }
    if(f.far)continue
    for(let j=0;j<m;j++){
      const p=roof(j/m,v),q=roof((j+1)/m,v)
      f.line(p,q,.069,0xc3c5c0)
      f.line(shift(p,-.262),shift(q,-.262),.183,fascia)
    }
    if(i<count){
      const t=v+.462/count
      for(const u of [.293,.707])f.line(shift(roof(u,t-.143/count),-.328),shift(roof(u,t+.143/count),-.328),.173,0xe9e5d9,.201)
    }
  }
  if(mast){
    const p=roof(.504,.273)
    lantern(f,p)
    for(const u of [0,1])for(const v of [.024,.56])f.line(shift(p,1.28),roof(u,v),.049,0x596261)
  }
}
function waitingRoom(b,id){
  const E=id===east
  const x=E?1592.1:1521.64,z=E?-1571.4:-1549.8,w=E?8.8:5.2,d=E?30.9:18.2
  const f=frame(b,[x,z,.026],3.08)
  const glass=E?0x609789:0x5d7e92
  const h=E?6.71:3.89,base=E?3.623:.813
  f.box(0,-.12,0,w,base+.12,d,E?0x858681:iron)
  f.box(0,h-.384,0,w+.223,.47,d+.198,0xe3e1d9,0x555a5d)
  f.box(0,base-.109,0,w+.422,.237,d+.423,trim,iron,true)
  if(!f.far)b.hit(x,z,w,d,-.026)
  for(const sign of [-1,1]){
    const l=sign*w*.5,r=sign*d*.5
    f.glass(glass,0,E?14:9,1,[l,base,r],[l,base,-r],[l,h,-r],[l,h,r])
    f.glass(glass,0,3,1,[-l,base,r],[l,base,r],[l,h,r],[-l,h,r])
    f.line([l,-.05,r],[l,h,r],.21,fascia)
    if(E)f.glass(0x415d62,0,13,1,[l+sign*.026,.172,r],[l+sign*.026,.172,-r],[l+sign*.026,base-.372,-r],[l+sign*.026,base-.372,r])
    if(!f.far){
      const n=E?14:9
      for(let k=1;k<n;k++){
        const t=d*(k/n-.5)
        f.line([l,.07,t],[l,h-.218,t],.086,trim)
      }
      f.line([l,base+.828,r],[l,base+.828,-r],.098,trim)
      f.line([l,base+.828,r],[-l,base+.828,r],.098,trim)
    }
  }
}
function terminal(b,f,id){
  waitingRoom(b,id)
  if(id===west){
    arch(b,f,[[1506.2,-1564.3],[1513.3,-1537.2],[1530.2,-1531.2],[1531.4,-1574.9]],7.06,2.49,6,true)
    arch(b,f,[[1522.7,-1534.4],[1522.8,-1504.8],[1529,-1504.6],[1530.2,-1531.3]],5.96,.74,4)
    arch(b,f,[[1506.8,-1569.4],[1511.4,-1565.3],[1523.8,-1578.3],[1520.1,-1582.7]],5.87,.49,2)
  }else{
    arch(b,f,[[1582.6,-1594.6],[1582.3,-1556.5],[1598.8,-1552.3],[1599.6,-1588.3]],10.27,1.88,5,true)
    arch(b,f,[[1571.1,-1562.1],[1572,-1527.7],[1598.6,-1529.2],[1598.8,-1552.3]],8.54,3.21,5)
    arch(b,f,[[1560.9,-1528.9],[1563,-1504.4],[1591,-1493.6],[1589.8,-1526]],7.1,3.66,4)
    arch(b,f,eastArm,5.4,.265,1)
  }
  const rails=id===west?[[0,2],[1,2],[2,2],[2,3],[3,0,.368]]:
    [[0,0,.667],[0,3],[3,0],[5,0],[5,1]]
  const d=decks.filter(q=>q.id===id)
  // Stop the handrails where the short return enters each upper
  // landing. A continuous rail here would seal off the ramp entrance.
  for(const [i,j,start=0] of rails){
    const {q}=d[i],end=q[(j+1)%4]
    if(id===west&&i===0&&j===2){
      // Gate for concurrent calls on the inner basin, above the upper
      // apron. The boarding plate comes and goes with the ship.
      railing(b,f,q[j],edge(q[j],end,.548))
      railing(b,f,edge(q[j],end,.622),end)
    }else railing(b,f,edge(q[j],end,start),end)
  }
}
export function ferryPier(b,id){
  if(id===queens){queensTerminal(b);return}
  const f=frame(b,[0,0,0],0)
  substructure(b,f,id)
  innerTerminal(b,id===west)
  terminal(b,f,id)
  terminalDetails(b,id===west,terminalFloor)
}
