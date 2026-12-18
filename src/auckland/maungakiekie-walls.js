import {circuits,atSummitRoad} from './maungakiekie-road.js'

const colors=[0x676965,0x696d6a,0x737369,0x78776e,0x696a62,0x626665,0x727266,0x666765]
const mix=(a,b,t)=>a+(b-a)*t

// The two walls retain opposite sides of a sloping road. Orient each
// span so local positive depth faces the walkway and join the copings on
// their actual cross sections at the bends, including the tight hairpin.
function edge(q,bank,tall){
  const h=bank?q.b:q.h,d=h&&Math.abs(h-tall)<.326?h:tall
  const x=bank?q.x:q.u,z=bank?q.z:q.v,y=bank?q.y:q.k
  const r=d>.73?.258:d>.22?.224:.131
  const sign=bank?1:-1
  return {x,z,y:y+d,r,nx:sign*q.nx,nz:sign*q.nz}
}
function masonry(b,span,bank){
  const {a,b:c,j}=span
  const height=bank?a.b:a.h
  if(!height)return
  const p=edge(bank?c:a,bank,height)
  const q=edge(bank?a:c,bank,height)
  if(!b.covers((p.x+q.x)/2,(p.z+q.z)/2))return
  const seed=59*j+(bank?1:37)
  const color=colors[seed%colors.length]
  const length=Math.hypot(p.x-q.x,p.z-q.z)
  const point=(t,y,d)=>{
    const offset=mix(p.r,q.r,t)*d
    return [mix(p.x,q.x,t)+mix(p.nx,q.nx,t)*offset,mix(p.y,q.y,t)+y,
      mix(p.z,q.z,t)+mix(p.nz,q.nz,t)*offset]
  }
  const low=-height-1.414
  const top=b.level>1?0:-.065
  const front=b.level>1?color:0x494c49
  const key='basaltWall'
  // Continuous masonry behind broken joints, including end returns.
  const face=(t,u,d,col)=>{
    const uv=[0,low,length,low,length,top,0,top]
    b.face(key,col,point(t,low,d),point(u,low,d),point(u,top,d),point(t,top,d),
      uv,[.371,.371,.929,.929])
  }
  face(0,1,1,front)
  face(1,0,-1,color)
  for(const i of [0,1]){
    const f=i?-1:1
    b.face(key,color,point(i,low,-f),point(i,low,f),point(i,top,f),point(i,top,-f),null,[.479,.479,.95,.95])
  }
  if(b.level>1){
    b.face(key,color,point(0,top,-1),point(0,top,1),point(1,top,1),point(1,top,-1))
    return
  }

  // Broken edges of the basalt coping are rounded by repeated local
  // variation in height and overhang. Keep every panel closed at ends.
  const count=Math.max(1,Math.round(length/.397))
  const width=1/count
  for(let i=0;i<count;i++){
    const t=i*width-.005/length,u=t+width+.007/length
    const k=i*47+seed,h=.017*Math.sin(k*19)
    const col=colors[k%colors.length],r=1.036+.034*Math.cos(k*2)
    const l=point(t,h,-r),m=point(t,h+.007,r),n=point(u,h-.011,r),o=point(u,h+.008,-r)
    const end=-.121-.029*Math.cos(k*5)
    const v=point(t,end,-r),w=point(t,end,r),x=point(u,end,r),z=point(u,end,-r)
    b.face(key,col,l,m,n,o)
    b.face(key,col,w,x,n,m,null,[.79,.78,.981,1])
    b.face(key,col,z,v,l,o,null,[.76,.762,1,.98])
    b.face(key,col,v,w,m,l)
    b.face(key,col,x,z,o,n)
  }
  if(height<.22)return
  // Scoria blocks on the visible side. Stagger the horizontal joints
  // and the course height independently of the slope of the cap.
  const rows=Math.max(2,Math.ceil((height-.056)/.239))
  const bed=(t,h)=>h+.022*Math.sin(t*length*7+seed+h*21)+.015*Math.sin(t*length*13+seed*16+h*37)
  for(let row=0;row<rows;row++){
    const n=Math.max(2,Math.round(length/(.376+.072*Math.cos(seed+row*4))))
    const rowTop=-.123-.237*row
    let left=0,tilt=0
    for(let j=1;j<=n;j++){
      const k=seed+row*73+j*23
      const right=j===n?1:(j+.176*Math.sin(k*137))/n
      const t=left+.008/length,u=right-.008/length
      const h=rowTop+.018*Math.cos(k*5),floor=h-.225
      const r=1.046+.036*Math.sin(k*16)
      const col=colors[k%colors.length]
      const s=j===n?0:.137*Math.sin(k*4+seed)/n
      const uv=[t*length,floor,u*length,floor,u*length,h,t*length,h]
      b.face(key,col,point(t+tilt,bed(t+tilt,floor),r),point(u+s,bed(u+s,floor+.007),r),
        point(u-s,bed(u-s,h),r),point(t-tilt,bed(t-tilt,h-.012),r),uv,[.762,.777,1,.983])
      left=right;tilt=s
    }
  }
}

export function summitWalls(b){
  if(!atSummitRoad(b.cx,b.cz,b.size*.5+4))return
  for(const road of circuits)for(const p of road){
    if(p.left>b.ox+b.size||p.right<b.ox||p.north>b.oz+b.size||p.south<b.oz)continue
    masonry(b,p,false)
    masonry(b,p,true)
  }
}
