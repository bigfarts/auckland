// Only mapped swimming basins with a matching aerial signature and an
// open, level surveyed interior are listed. Reuse the local area rings,
// including L-shaped children's sections, without duplicating polygons.
import {ShapeUtils,Vector2} from '../../vendor/three/three.module.js'
import {basinPages} from './architecture-basin-data.js'

const records=new WeakMap()
const tones=[0x2883bb,0x66bdcc,0x449b9d,0x30a2bf]

export function basinPlans(s){
  if(records.has(s))return records.get(s)
  const result=[]
  for(const [index,stamp,y,tone] of basinPages[s.i+'_'+s.j]||[]){
    const a=s.a[index]
    if(a?.[0]!==12)continue
    const path=a[2]
    let h=2166136261
    for(const value of path)h=Math.imul(h^value,16777619)
    if((h>>>0)!==stamp)continue
    let l=Infinity,t=Infinity,r=-Infinity,d=-Infinity,area=0
    const ring=[]
    for(let i=0,j=path.length-2;i<path.length;j=i,i+=2){
      const x=s.x+path[i]*.1,z=s.z+path[i+1]*.1
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);d=Math.max(d,z)
      area+=path[j]*path[i+1]-path[i]*path[j+1]
      if(path[i]!==path[j]||path[i+1]!==path[j+1])ring.push([x,z])
    }
    if(ring.length<3||!area)continue
    if(area<0)ring.reverse()
    result.push({x:(l+r)*.5,z:(t+d)*.5,water:y*.01,tone,index,ring})
  }
  records.set(s,result)
  return result
}

const point=(p,y)=>[p[0],y,p[1]]
const vector=(a,b)=>{
  const x=b[0]-a[0],z=b[1]-a[1],w=Math.hypot(x,z)
  return {x:x/w,z:z/w,w}
}

// Offset in the common plane, keeping both ends of a corner coincident
// even at a return or a chamfer. Limit the mitre on very acute angles.
function edgePoint(p,a,b,w){
  const k=w/Math.max(.52,1+a.x*b.x+a.z*b.z)
  return [p[0]+k*(a.z+b.z),p[1]-k*(a.x+b.x)]
}
const at=(p,q,t)=>[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]
const metre=(a,b,c,d)=>[0,0,a,b,a+c,b+d,c,d]

export function basin(b,plan){
  const {x,z,water,tone,ring}=plan,n=ring.length
  const coping=water+.087
  const outline=ring.map(p=>new Vector2(p[0],p[1]))
  // The negative UV island selects the shallow, unmarked floor in the
  // shared pool material. One unit is one metre on the water plane.
  const uv=p=>[p[0]-x-96,p[1]-z]
  for(const [a,c,d] of ShapeUtils.triangulateShape(outline,[])){
    const p=ring[a],q=ring[c],r=ring[d]
    const area=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
    if(Math.abs(area)<.00001)continue
    const flip=area>0
    const u=flip?r:q,v=flip?q:r
    b.face('cityPool',tones[tone],point(p,water),point(u,water),point(v,water),null,
      [...uv(p),...uv(u),...uv(v)])
  }
  const lines=ring.map((p,k)=>vector(p,ring[(k+1)%n]))
  const offset=w=>ring.map((p,k)=>edgePoint(p,lines[(k+n-1)%n],lines[k],w))
  const top=offset(.289)
  const apron=offset(.657)
  const grade=apron.map(p=>b.ground(...p)+.145)
  for(let k=0;k<n;k++){
    const j=(k+1)%n,a=ring[k],c=ring[j],l=top[k],r=top[j]
    const line=lines[k],w=line.w
    const y=water-.027,t=b.level>=2||w<.5?coping:coping-.024
    b.face('kerb',0x1c6692,point(a,y),point(c,y),point(c,t),point(a,t),metre(w,0,0,t-y))
    b.face('kerb',0xe1e2d7,point(a,coping),point(c,coping),point(r,coping),point(l,coping),metre(w,0,0,.289))
    b.face('aggregate',0xb2aba0,point(l,coping),point(r,coping),point(apron[j],grade[j]),point(apron[k],grade[k]),
      metre(w*.41,0,0,.151))
    // Keep collision on the physical lip. The former building rectangle
    // no longer blocks the deck, especially at L-shaped corner returns.
    const mid=at(a,c,.5)
    b.hit(mid[0],mid[1],w+.025,.139,Math.atan2(-line.z,line.x))
    if(b.level>=2||w<.5)continue
    b.face('kerb',0xeee8da,point(a,coping-.024),point(c,coping-.024),point(c,coping),point(a,coping),metre(w,0,0,.024))
    if(b.level)continue
    const count=Math.round(w/.591)
    for(let i=1;i<count;i++){
      const u=i/count-.0035/w,v=i/count+.0035/w
      b.face('metal',0x7c8380,point(at(a,c,u),coping+.001),point(at(a,c,v),coping+.001),
        point(at(l,r,v),coping+.001),point(at(l,r,u),coping+.001))
    }
  }
}

export function outdoorBasins(b){
  const radius=b.size*.5+42
  for(const sheet of b.region.near(b.cx,b.cz,radius)){
    for(const p of basinPlans(sheet))if(b.covers(p.x,p.z))basin(b,p)
  }
}
