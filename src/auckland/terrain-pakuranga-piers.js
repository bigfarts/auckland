// Rā Hihi. Circular shaft and a flared capital spreading over the
// bearings. The form lines and relief hint at the incised concrete
// visible from Reeves Road. Their geometry is an approximation.
import {pakurangaStation as frame,pakurangaPoint as at,pakurangaSpans as spans} from './terrain-pakuranga.js'

import {reevesRoadLamps} from './night-lamps-reeves.js'

const mix=(a,b,t)=>a+(b-a)*t
const centres=[0,0,0,1.631,1.417,.804,.631,.527]
export const pakurangaSupports=spans.slice(1,-1).map((u,i)=>{
  const p=frame(u),offset=centres[i]||0,[x,,z]=at(p,offset)
  return {p,x,z,offset}
})
// A rounded rectangle through intermediate sections between the
// circular neck and the long, shallow bearing seat.
function section(h,rx,rz,centre,power,theta){
  const f=t=>Math.sign(t)*Math.pow(Math.abs(t),power)
  return [rx*f(Math.cos(theta)),h,centre+rz*f(Math.sin(theta))]
}
function capital(b,height,d){
  const n=[32,20,12][b.level],r=1.184
  const size=Math.min(1,Math.max(.25,(height-2.99)/2.57))
  const head=-2.592,neck=head-size*2.57
  const rows=[
    [-height-.892,r,r,-d,1], [neck,r,r,-d,1],
    [head-1.93*size,1.198,1.311,-d,.984],
    [head-1.45*size,1.231,1.68,-.972*d,.928],
    [head-.967*size,1.272,2.223,-.88*d,.795],
    [head-.504*size,1.332,3.102,-.74*d,.615],
    [head-.161*size,1.41,4.028,-.464*d,.472],
    [head,1.43,4.794,-.299*d,.433]
  ]
  const last=rows.at(-1)
  let prev
  for(const row of rows){
    const ring=Array.from({length:n},(_,i)=>section(...row,2*Math.PI*i/n))
    if(prev)for(let i=0;i<n;i++){
      const j=(i+1)%n
      b.face('pierFace',row===last?0x999688:0xb4b0a4,prev[i],ring[i],ring[j],prev[j])
    }
    prev=ring
  }
  // The lower formwork lines rise into fine bands on either side of
  // the bowl. Track each rounded profile rather than floating a decal.
  if(b.level===0){
    for(const sign of [-1,1]){
      const edge=(i,t)=>{
        const k=Math.abs(t),f=k-Math.floor(k)
        const a=section(...rows[i],Math.PI*2*Math.floor(k)/n)
        const c=section(...rows[i],Math.PI*2*Math.ceil(k)/n)
        return [(mix(a[0],c[0],f)+.008)*sign,a[1],mix(a[2],c[2],f)*Math.sign(t)+rows[i][3]*(1-Math.sign(t))]
      }
      const band=(i,a,j,c,w=.026)=>b.line(...edge(i,a),...edge(j,c),w,.025,0x777266)
      for(const side of [-1,1]){
        const angle=i=>side*(.491+.308*Math.max(0,i-1))
        for(let i=1;i<rows.length;i++)band(i-1,angle(i-1),i,angle(i))
        for(const hi of [4,6]){
          for(let j=1;j<=3;j++){
            const end=hi===4?.84:1.76
            band(hi,side*(j-1)*end/3,hi,side*j*end/3)
            band(hi-1,side*(j-1)*end/3,hi,side*j*end/3,.017)
          }
        }
      }
    }
  }
  // The headstock supports eight precast girders. The different box
  // widths produce a cantilever beyond each end of the rounded neck.
  b.box(0,-2.197,0,2.929,.834,16.212,0xaaa798,'pierFace')
  b.box(0,-1.846,0,3.014,.211,16.283,0x9f9d90,'pierFace')
  if(b.level!==2){
    for(let i=0;i<8;i++){
      const v=(i-3.5)*2.184
      b.box(0,-1.711,v,2.446,.097,1.074,0x66675e,'paint')
      b.box(0,-1.635,v,2.107,.125,.931,0x484d4c,'paint')
    }
  }
}
function centre(u){
  const a=pakurangaSupports.slice(3,8)
  let i=1
  while(i<a.length-1&&u>a[i].p.u)i++
  const l=a[i-1],r=a[i]
  return mix(l.offset,r.offset,(u-l.p.u)/(r.p.u-l.p.u))
}
// Narrow, raised islands keep the pier stems clear of moving traffic.
// Leave four ground-level pedestrian gaps in the surveyed positions.
function refuge(b,first,last){
  let prev
  const n=Math.ceil((last-first)/1.649)
  for(let i=0;i<=n;i++){
    const u=mix(first,last,i/n),p=frame(u)
    const round=1-Math.min(1,Math.min(last-u,u-first)/2.1)
    const r=.029+1.78*Math.sqrt(1-round*round)
    const a=[]
    for(const s of [-1,1]){
      const [x,,z]=at(p,centre(u)+s*r),y=b.ground(x,z)+.177
      a.push([x,y,z])
    }
    if(prev&&b.covers(.5*(a[0][0]+prev[1][0]),.5*(a[0][2]+prev[1][2]))){
      b.face('aggregate',0xada998,prev[0],a[0],a[1],prev[1])
      for(const j of [0,1]){
        const [x,y,z]=a[j],[x1,y1,z1]=prev[j]
        b.face('kerb',0xbdb9a8,[x1,y1-.379,z1],[x,y-.379,z],a[j],prev[j])
        if(b.level===0)b.line(...prev[j],...a[j],.031,.155,0xcfccb9,'kerb')
      }
    }
    prev=a
  }
}

export function pakurangaPiers(b){
  for(const {p,x,z,offset} of pakurangaSupports){
    if(!b.covers(x,z))continue
    const y=b.ground(x,z),yaw=Math.atan2(-p.tz,p.tx)
    b.at(p.x,p.y,p.z,yaw,()=>capital(b,p.y-y,offset))
    b.hit(x,z,2.095,2.095,yaw)
    b.hit(x,z,2.095,2.095,yaw+Math.PI*.25)
    if(offset)reevesRoadLamps(b,p)
  }
  if(b.cx<10695||b.cx>10900||b.cz<6450||b.cz>6645)return
  refuge(b,145.1,161.106)
  refuge(b,174.32,197.98)
  refuge(b,211.78,304.14)
}
