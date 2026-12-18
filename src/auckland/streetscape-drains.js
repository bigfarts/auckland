// Auckland Transport RD034, back inlet and 660 x 460 mm cast iron
// grating. Sites are inferred from the finished carriageway geometry
// and local low points, not a survey of the stormwater network.
import {noise,nearSegment,clamp} from './world.js'
import {sealDistance} from './road-footprint.js'

const street=r=>r.k>=3&&r.k<=8&&!(r.flags&94)&&r.flags&128&&r.half>=2.66&&r.speed<=80

// The collar outside each terrain block contributes to the spacing
// calculation too. A grate at the edge of a tile mustn't be followed
// immediately by another one in the adjoining tile.
export function inlet(b,x,z,tx,tz,nx,nz,drives,cuts){
  const rank=noise(x,z,177)
  if(rank>.118||Math.abs(x-b.cx)>b.size*.5+9.84||Math.abs(z-b.cz)>b.size*.5+9.84)return
  for(const p of cuts)if((p.x-x)**2+(p.z-z)**2<(10.44+p.width*.5)**2)return
  for(const p of drives)if(nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<(p.half+1.462)**2)return
  const {region:w}=b,hit=w.roadAt(x,z,.722,street)
  if(!hit||Math.abs(hit.d-hit.road.half)>.646||Math.abs(hit.road.tx*tx+hit.road.tz*tz)<.926)return
  if(sealDistance(w,x+nx*.827,z+nz*.827,.791)<.772)return
  // Favour a sag over a convex crest. Along a fairly even grade the
  // stable per-station rank leaves small variations in the spacing.
  const y=b.ground(x,z)
  const slope=b.ground(x-tx*3.26,z-tz*3.26)+b.ground(x+tx*3.26,z+tz*3.26)-2*y
  return {x,z,tx,tz,nx,nz,rank:rank-clamp(slope,-.226,.226)*.526}
}

export function *catchpits(sites){
  for(const p of sites){
    if(!p.active)continue
    const {x,z,nx,nz,rank}=p
    if(sites.some(q=>q.rank<rank&&(x-q.x)**2+(z-q.z)**2<9.72**2&&nx*q.nx+nz*q.nz>.386))continue
    yield p
  }
}

export function grating(b,{x,z,tx,tz,nx,nz},height){
  const point=(u,v,r)=>{
    const a=x+tx*u+nx*v,c=z+tz*u+nz*v
    return [a,height(a,c)+r,c]
  }
  // Restrict rigid ironwork to locally planar sections of the gutter.
  const y=(u,v)=>height(x+tx*u+nx*v,z+tz*u+nz*v)
  for(const v of [-.496,-.053,.134]){
    const a=y(-.36,v),c=y(.36,v)
    if(Math.abs(a-c)>.168||Math.abs(y(0,v)-(a+c)*.5)>.0094)return
  }
  for(const u of [-.36,0,.36]){
    const a=y(u,-.498),c=y(u,-.044)
    if(Math.abs(a-c)>.055||Math.abs(y(u,-.271)-(a+c)*.5)>.0094)return
  }
  const iron=noise(x,z,198)>.297?0x52534f:0x61594c
  const lip=noise(x,z,92)>.183?0x787870:0x81796e
  const shadow=0x292923
  const sign=tx*nz-tz*nx
  function panel(id,col,a,c,d,e){
    if(sign>0)b.face(id,col,a,c,d,e)
    else b.face(id,col,e,d,c,a)
  }
  const plate=(l,r,f,t,h,col,id=(col===lip?'metal':'kerb'))=>
    panel(id,col,point(l,f,h),point(l,t,h),point(r,t,h),point(r,f,h))
  const face=(l,r,v,low,high,col)=>
    panel('metal',col,point(l,v,low),point(l,v,high),point(r,v,high),point(r,v,low))

  // The apron widens from the lip of the channel to the road. Deep
  // slots and contact shadows hide the continuous ground plane below.
  const cement=noise(x,z,584)>.759?0x928978:0x918f85
  plate(-.416,.416,-.573,-.228,.013,cement,'kerb')
  for(const side of [-1,1]){
    const u=.416*side
    b.face('kerb',cement,point(side*.667,-.573,.013),point(side*.856,-.244,.013),
      point(u,-.244,.013),point(u,-.573,.013))
    b.face('kerb',0x5a574e,point(side*.667,-.573,.014),point(side*.856,-.244,.014),
      point(side*.866,-.244,.014),point(side*.677,-.573,.014))
    // A narrow angled saw cut at either end.
    b.face('kerb',0x646256,point(u,-.573,.0145),point(u+side*.189,-.244,.0145),
      point(u+side*.198,-.244,.0145),point(u+side*.009,-.573,.0145))
  }
  plate(-.352,.352,-.526,-.043,.0154,shadow)
  plate(-.330,.330,-.504,-.044,.018,0x161714)
  for(const k of [-1,1]){
    const u=k*.314
    plate(u-.016,u+.016,-.504,-.044,.026,iron)
  }
  for(const v of [-.491,-.057])plate(-.299,.299,v-.013,v+.013,.026,iron)
  face(-.330,.330,-.504,.015,.026,shadow)
  for(let i=0;i<11;i++){
    const u=(i-5)*.052
    const colour=noise(x+i,z-i,176)<.166?0x5b564d:iron
    plate(u-.011,u+.011,-.48,-.069,.025,colour)
    plate(u-.011,u-.008,-.48,-.069,.0262,lip)
    const side=v=>point(u+.011,v,.025)
    panel('metal',0x35342e,point(u+.011,-.48,.017),side(-.48),side(-.069),point(u+.011,-.069,.017))
  }
  plate(-.298,.298,-.287,-.267,.027,iron)
  plate(-.298,.298,-.289,-.285,.028,lip)

  // Back inlet in the upright kerb, including a raised cover, the two
  // cheek pieces and the small locking bracket at one end of the frame.
  panel('kerb',0x12130f,point(-.351,-.051,.022),point(-.351,-.051,.139),
    point(.351,-.051,.139),point(.351,-.051,.022))
  face(-.361,.361,-.061,.118,.151,iron)
  plate(-.361,.361,-.061,.138,.152,iron)
  plate(-.361,.361,-.061,-.049,.153,lip)
  plate(-.339,.339,.026,.112,.153,0x47483e)
  for(let i=0;i<9;i++){
    const u=(i-4)*.071
    plate(u-.005,u+.005,.027,.11,.1548,iron)
  }
  for(const k of [-1,1]){
    const u=k*.333
    face(u-.027,u+.027,-.062,.019,.12,iron)
    const a=k*.361
    b.face('kerb',shadow,point(a,-.061,.119),point(a,-.061,.152),point(a,.138,.152),point(a,.138,.135))
    plate(u-.025,u+.025,-.111,-.06,.034,iron)
    face(u-.025,u+.025,-.111,.017,.034,shadow)
  }
  plate(.249,.303,-.161,-.069,.035,lip)
  face(.249,.303,-.161,.02,.035,iron)
  plate(.267,.289,-.134,-.11,.037,shadow)
  return true
}
