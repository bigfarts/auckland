// Tennyson Avenue. Break the measured perimeter into non-overlapping
// strips, then cut all surfaces to the same shallow hips. The western
// half of the southern block is an open terrace a storey below.
import {facets,knots,level,plane,at} from './architecture-wing-math.js'

const front=[[29.683,0,.0554],[31.078,0,-.05446],[29.941,.049,0],[31.259,-.05163,0]]
const rear=[[25.605,0,.0481],[29.14,0,-.0563],[28.11,-.046,0]]
const metal=0xa5a9ac,fascia=0x2a2c30

function strips(ring,planes){
  const xs=[...new Set(ring.map(q=>q[0]))].sort((a,b)=>a-b)
  const result=[]
  for(let i=1;i<xs.length;i++){
    const l=xs[i-1],r=xs[i],mid=(l+r)*.5
    const zs=ring.filter(([x],k)=>{
      const end=ring[(k+1)%ring.length][0]
      return (x-mid)*(end-mid)<0
    }).map(q=>q[1]).sort((a,b)=>a-b)
    for(let k=0;k<zs.length;k+=2){
      const top=zs[k],bottom=zs[k+1]
      result.push([null,planes,[[l,top],[l,bottom],[r,bottom],[r,top]]])
    }
  }
  return result
}

export function loxleyRoof(f,u,y){
  const ring=u.tiers[1][1],planes=u.parent?rear:front
  const pieces=strips(ring,planes)
  const low=([x,v])=>[x,y,v],high=([x,v])=>[x,level(planes,x,v),v]
  const lift=([x,h,v],d)=>[x,h+d,v]
  for(const [,,section] of pieces){
    const [a,b,c,d]=section.map(low)
    f.face(fascia,d,c,b,a)
  }
  for(const [j,a] of ring.entries()){
    const b=ring[(j+1)%ring.length]
    let A=a
    for(const k of knots(planes,a,b).slice(1)){
      const B=at(a,b,k)
      f.face(fascia,low(A),low(B),high(B),high(A))
      if(!f.far)f.strip(lift(high(B),.023),lift(high(A),.023),.144,0x545860,[0,1,0])
      A=B
    }
  }
  facets(pieces,(poly,p)=>{
    const points=poly.map(([x,v])=>[x,plane(p,x,v),v])
    const mid=[0,1,2].map(k=>points.reduce((a,q)=>a+q[k],0)/points.length)
    for(let j=0;j<points.length;j++){
      const a=points[j],b=points[(j+1)%points.length]
      const len=Math.hypot(a[0]-b[0],a[2]-b[2])
      if(len>.002)f.face(metal,a,b,mid,null,27)
      // Folded cappings only where two slopes actually meet. The
      // artificial strip boundaries are flush continuations of a sheet.
      if(!f.far&&len>.085&&planes.some(q=>q!==p&&q[0]<p[0]&&
        Math.abs(plane(q,a[0],a[2])-a[1])<.0001&&Math.abs(plane(q,b[0],b[2])-b[1])<.0001))
        f.strip(lift(a,.041),lift(b,.041),.251,0xc5c9ca,[0,1,0])
    }
  })
  if(!u.parent){
    f.box(14.145,30.021,14.825,3.09,.57,3.63,0x777975)
    f.box(14.145,30.59,14.825,3.277,.04,3.798,0x777975,0xb7b8b3)
  }
}
