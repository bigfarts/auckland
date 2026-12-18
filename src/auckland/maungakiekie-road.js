import {outer,inner} from './maungakiekie-sections.js'

export const atSummitRoad=(x,z,pad=0)=>x>=2811-pad&&x<=2933+pad&&z>=4817-pad&&z<=4955+pad
export const summitRoad=id=>id===11907601||id===12268084||id===193831488||id===1251036425||
  id===1251036426||id===188726507||id===188726510

const key=(x,z)=>Math.floor(x/10)*8192+Math.floor(z/10)
const cells=new Map()
const mix=(a,b,t)=>a+(b-a)*t
const sat=u=>u<=0?0:u>=1?1:u

function row([ix,iz,iy,ox,oz,oy,h,b,m]){
  const x=2800+ix*.01,z=4800+iz*.01,y=150+iy*.01
  const u=2800+ox*.01,v=4800+oz*.01,k=150+oy*.01
  const w=Math.hypot(u-x,v-z),nx=(u-x)/w,nz=(v-z)/w
  return {x,z,y,u,v,k,w,nx,nz,h:h*.01,b:b*.01,m:m*.01}
}
function segment(a,b,j,loop){
  const x=(a.x+a.u)*.5,z=(a.z+a.v)*.5
  const dx=(b.x+b.u)*.5-x,dz=(b.z+b.v)*.5-z
  const d=Math.hypot(dx,dz)
  const p={a,b,j,loop,x,z,dx,dz,d,tx:dx/d,tz:dz/d,left:Math.min(a.x,a.u,b.x,b.u),right:Math.max(a.x,a.u,b.x,b.u),
    north:Math.min(a.z,a.v,b.z,b.v),south:Math.max(a.z,a.v,b.z,b.v)}
  for(let i=Math.floor((p.left-3)/10);i<=Math.floor((p.right+3)/10);i++){
    for(let j=Math.floor((p.north-3)/10);j<=Math.floor((p.south+3)/10);j++){
      const id=i*8192+j
      let list=cells.get(id)
      if(!list)cells.set(id,list=[])
      list.push(p)
    }
  }
  return p
}
export const circuits=[outer,inner].map((data,loop)=>{
  const rows=data.map(row)
  return rows.slice(1).map((b,j)=>segment(rows[j],b,j,loop))
})

// Interpolate in measured cross sections. Refine the longitudinal
// coordinate so both sides of the same road section give identical
// values at a shared edge, even through the tight southern bend.
export function loopGrade(x,z,raw){
  const near=cells.get(key(x,z))
  if(!near)return raw
  let sum=0,total=0,factor=0
  for(const p of near){
    if(x<p.left-2||x>p.right+2||z<p.north-2||z>p.south+2)continue
    const {a,b,dx,dz,d}=p
    const ux=x-p.x,uz=z-p.z
    let f=sat((ux*dx+uz*dz)/(d*d))
    const nx=mix(a.nx,b.nx,f),nz=mix(a.nz,b.nz,f)
    const turn=dz*nx-dx*nz
    if(Math.abs(turn)>.01)f=sat((uz*nx-ux*nz)/turn)
    const ix=mix(a.x,b.x,f),iz=mix(a.z,b.z,f)
    const vx=mix(a.u,b.u,f)-ix,vz=mix(a.v,b.v,f)-iz
    const w=Math.hypot(vx,vz)
    const s=((x-ix)*vx+(z-iz)*vz)/w
    const l=Math.abs((x-ix)*vz-(z-iz)*vx)/w
    const overshoot=Math.max(0,-s,s-w)
    if(l>1.661||overshoot>1.98)continue
    const damp=sat((1.98-overshoot)/1.53)*sat((1.66-l)/1.486)
    const ease=damp*damp*(3-2*damp)
    const h=mix(mix(a.y,b.y,f),mix(a.k,b.k,f),sat(s/w))
    const weight=ease/(.022+l*l+overshoot*overshoot)
    sum+=h*weight
    total+=weight
    factor=Math.max(factor,ease)
  }
  return total?mix(raw,sum/total-.132,factor):raw
}

export function roadWall(x,z,r){
  const near=cells.get(key(x,z))
  if(!near)return false
  for(const {a,b} of near){
    if(a.h&&within(x,z,a.u,a.v,b.u,b.v,.208+r))return true
    if(a.b>.21&&within(x,z,a.x,a.z,b.x,b.z,.196+r))return true
  }
  return false
}
function within(x,z,u,v,a,b,r){
  const dx=a-u,dz=b-v
  const t=sat(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz))
  return (x-u-t*dx)**2+(z-v-t*dz)**2<r*r
}

// Only the two original polylines traced around these roads are
// replaced. Keep the adjoining livestock fences and reserve entrances.
const outside=new Set([
  321465,405411,573298,581501,645206,661491,666382,672352,676424,692319,693145,
  698494,712304,730593,737054,756680,756984,768738,768928,772316,774832,788321,
  814303,860281,922265,963498,1006252,1144232,1183494,1270224,1437477,1520220,1679452,
  1686224,1732226,1864243,1873420,2020284,2037386,2180344,2201322,2313252,2320416,2400470,
  2429162,2470539,2493082,2504620,2504716,2516840,2517005
])
const inside=new Set([
  537438,597383,721268,771184,824408,829077,836376,836474,851031,856569,864931,
  866652,866848,868736,880346,920326,1002306,1128290,1156490,1162453,1166525,1186589,
  1192411,1220726,1224378,1252814,1284277,1288339,1290864,1324892,1356276,1356918,1416279,
  1432944,1476955,1550967,1598969,1648961,1720946,1760300,1808906,1848336,1904827,1918370,
  1984748,1996428,2042674,2054498,2076547,2080626,2088590
])
const node=(x,z)=>Math.round((x-2800)*10)*2000+Math.round((z-4800)*10)
export function originalSummitEdge({ax,az,bx,bz,k}){
  if((k!==5&&k!==6)||!atSummitRoad(ax,az))return false
  const points=k===5?outside:inside
  return points.has(node(ax,az))&&points.has(node(bx,bz))
}

// This one OSM way crosses both loops. Suppress its inferred terrain
// cut only when every node still matches the surveyed replacement.
export function originalSummitBank(s,path){
  if(s.i!==2||s.j!==4||path.length!==102)return false
  for(let i=0;i<path.length;i+=2){
    if(!inside.has(node(s.x+path[i]*.1,s.z+path[i+1]*.1)))return false
  }
  return true
}
