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
  const iron=noise(x,z,198)>.297?0x555651:0x655c4e
  const lip=noise(x,z,92)>.183?0x898980:0x92887a
  const shadow=0x2a2924
  const sign=tx*nz-tz*nx
  function panel(id,col,a,c,d,e){
    if(sign>0)b.face(id,col,a,c,d,e)
    else b.face(id,col,e,d,c,a)
  }
  // Dull, pitted cast iron on the broad faces. Only the narrow
  // wheel-polished edges and locking tabs return a sharp highlight.
  const plate=(l,r,f,t,h,col,id=col===lip?'metal':'kerb')=>
    panel(id,col,point(l,f,h),point(l,t,h),point(r,t,h),point(r,f,h))
  const face=(l,r,v,low,high,col)=>
    panel('metal',col,point(l,v,low),point(l,v,high),point(r,v,high),point(r,v,low))

  // RD034 concrete collar. Two flared wings return into the water
  // table, with a 60 degree contraction cut visible on both slopes.
  // A continuous terrain skin below limits the depth of the sump.
  const cement=noise(x,z,584)>.759?0xa39d8f:0xa7a599
  // Match each concrete bay to its front fascia. A single chord over
  // the 1.35 m mouth can float above a hollow or cut into a crown.
  const nose=.008,bed=-.014
  const rim=[point(-.352,-.632,nose)]
  function apron(col,p,q,s,t,side){
    // Preserve the rear edge shared with the grate and saw cuts.
    // Only subdivide the exposed lip where the seal bends under it.
    if((p[0]-t[0])**2+(p[2]-t[2])**2>.09**2){
      const x=(p[0]+t[0])*.5,z=(p[2]+t[2])*.5,y=height(x,z)+nose
      if(Math.abs(y-(p[1]+t[1])*.5)>.0015){
        const a=[x,y,z],back=q.map((v,i)=>(v+s[i])*.5)
        apron(col,p,q,back,a,side)
        apron(col,a,back,s,t,side)
        return
      }
    }
    if(side>0){
      panel('kerb',col,p,q,s,t)
      rim.push(t)
    }else{
      panel('kerb',col,t,s,q,p)
      rim.unshift(t)
    }
  }
  apron(cement,rim[0],point(-.352,-.516,.030),
    point(.352,-.516,.030),point(.352,-.632,nose),1)
  for(const side of [-1,1]){
    const cast=(l,r,col,returnEdge=false)=>{
      const edge=(u,v,h)=>point(side*(u===.352?u:u+.57735*(v+.632)),v,h)
      const wing=(a,c,lo,hi)=>{
        const p=edge(l,a,lo),q=edge(l,c,hi)
        const s=edge(r,c,returnEdge?bed:hi),t=edge(r,a,returnEdge?bed:lo)
        if(a===-.632&&!returnEdge)apron(col,p,q,s,t,side)
        else if(side>0)panel('kerb',col,p,q,s,t)
        else panel('kerb',col,t,s,q,p)
      }
      wing(-.632,-.516,nose,.030)
      wing(-.516,-.338,.030,.022)
    }
    cast(.352,.401,cement)
    cast(.401,.410,0x504e43)
    cast(.410,.652,cement)
    cast(.652,.677,0x797365,true)
  }

  // Merge straight runs. Carry the foot below the seal and join the
  // splayed sides without a slit between adjacent panels.
  let start=rim[0],foot=point(-.677,-.632,bed)
  const axis=Math.abs(tx)>Math.abs(tz)?0:2
  for(let i=1;i<rim.length;i++){
    const end=rim[i],next=rim[i+1]
    if(next){
      const t=(end[axis]-start[axis])/(next[axis]-start[axis])
      if(Math.abs(end[1]-start[1]-(next[1]-start[1])*t)<1e-7)continue
    }
    const toe=next?[end[0],end[1]+bed-nose,end[2]]:point(.677,-.632,bed)
    panel('kerb',0x716d63,foot,start,end,toe)
    start=end;foot=toe
  }

  // Seat the frame in the channel slot, below the lip of the apron.
  // Every blade is solid from both kerb and carriageway viewpoints.
  for(const v of [-.504,-.274])for(const u of [-.330,0])
    plate(u,u+.330,v,v+.230,.0095,0x161714,'kerb')
  for(const side of [-1,1]){
    const u=side*.341
    plate(u-.011,u+.011,-.516,-.044,.024,shadow)
    const frame=side*.314
    plate(frame-.016,frame+.016,-.504,-.044,.028,iron)
  }
  plate(-.330,.330,-.517,-.503,.025,shadow)
  for(const v of [-.491,-.057])plate(-.299,.299,v-.013,v+.013,.028,iron)
  face(-.330,.330,-.504,.009,.028,shadow)
  face(-.298,.298,-.070,.008,.028,shadow)
  for(let i=0;i<11;i++){
    const u=(i-5)*.052
    const colour=noise(x+i,z-i,176)<.166?0x625c50:iron
    plate(u-.008,u+.011,-.479,-.069,.026,colour)
    panel('metal',lip,point(u-.011,-.479,.023),point(u-.011,-.069,.023),
      point(u-.008,-.069,.026),point(u-.008,-.479,.026))
    for(const side of [-1,1]){
      const edge=u+side*.011,f=side>0?-.479:-.069,r=side>0?-.069:-.479
      const top=side>0?.026:.023
      panel('metal',0x363630,point(edge,f,.005),point(edge,f,top),point(edge,r,top),point(edge,r,.005))
    }
  }
  plate(-.298,.298,-.287,-.267,.028,iron)
  plate(-.298,.298,-.289,-.285,.029,lip)
  face(-.298,.298,-.287,.008,.027,shadow)
  face(.298,-.298,-.267,.008,.027,shadow)

  // Back inlet with a recessed cast panel, rolled rim, two recessed
  // keys and the small keeper bracket at one end of the grating.
  panel('kerb',0x12130f,point(-.351,-.051,.022),point(-.351,-.051,.139),
    point(.351,-.051,.139),point(.351,-.051,.022))
  face(-.361,.361,-.061,.118,.149,iron)
  plate(-.361,.361,-.061,.111,.152,iron)
  panel('metal',lip,point(-.361,-.061,.149),point(-.361,-.055,.156),
    point(.361,-.055,.156),point(.361,-.061,.149))
  plate(-.361,.361,-.055,-.041,.156,lip)
  plate(-.327,.327,-.025,.094,.153,0x3f403a)
  for(let i=0;i<9;i++){
    const u=(i-4)*.059
    plate(u-.009,u+.009,-.024,.093,.156,iron)
  }
  for(const k of [-1,1]){
    const u=k*.333
    face(u-.027,u+.027,-.062,.021,.12,iron)
    const a=k*.361
    b.face('kerb',shadow,point(a,-.061,.119),point(a,-.061,.152),point(a,.111,.152),point(a,.111,.135))
    plate(u-.025,u+.025,-.111,-.06,.035,iron)
    face(u-.025,u+.025,-.111,.017,.035,shadow)
    const key=k*.287
    plate(key-.022,key+.022,.002,.063,.155,lip)
    plate(key-.014,key+.014,.009,.052,.156,shadow)
  }
  plate(.249,.303,-.161,-.069,.036,lip)
  face(.249,.303,-.161,.02,.036,iron)
  plate(.267,.289,-.134,-.11,.037,shadow)
  return true
}
