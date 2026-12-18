// Some halls span sloping ground and several captured roof terraces.
// A slab or stair-step return which is opaque in the overhead model
// can bisect the room behind a real window. Subtract just that occupied
// room from triangles of the hall envelope. Other buildings, pavement,
// framing and the floor/return/rear seal remain untouched.
import {showroom} from './architecture-showroom-plan.js'

export function storeVolumes(b,layout){
  const boxes=[]
  for(const u of layout.units){
    const q=showroom(b,u,layout)
    if(!q)continue
    const {left,right,depth,base,top}=q
    const {cx,cz,nx,nz}=u.e
    const width=right-left
    const t=(left+right)*.5,d=depth*.5
    const x=cx-b.ox+t*nz-d*nx,z=cz-b.oz-t*nx-d*nz
    const dx=Math.abs(nz)*width*.5+Math.abs(nx)*d+.391
    const dz=Math.abs(nx)*width*.5+Math.abs(nz)*d+.391
    const u0=nz*x-nx*z,v0=nx*x+nz*z
    boxes.push({a:x-dx,c:x+dx,b:z-dz,d:z+dz,low:base+.004,high:top-.004,
      // Inner normals. Keep a few millimetres of the four original jambs.
      planes:[[0,1,0,-base-.004],[0,-1,0,top-.004],
        [nz,0,-nx,width*.5-u0-.004],[-nz,0,nx,width*.5+u0-.004],
        [nx,0,nz,d-v0-.003],[-nx,0,-nz,d+v0+.346]]})
  }
  return boxes
}

function vertex(q,i){
  const a=3*i,s=2*i
  return [q.p[a],q.p[a+1],q.p[a+2],q.n[a],q.n[a+1],q.n[a+2],q.c[a],q.c[a+1],q.c[a+2],q.u[s],q.u[s+1],i]
}
function index(q,v){
  if(v[11]>=0)return v[11]
  const i=q.p.length/3
  q.p.push(v[0],v[1],v[2])
  q.n.push(v[3],v[4],v[5])
  q.c.push(v[6],v[7],v[8])
  q.u.push(v[9],v[10])
  v[11]=i
  return i
}
function distance(p,v){
  return p[0]*v[0]+p[1]*v[1]+p[2]*v[2]+p[3]
}
function subtract(ring,box){
  // A separating axis or an empty intersection returns the original
  // face verbatim. Otherwise emit the disjoint pieces outside each plane.
  if(box.planes.some(p=>ring.every(v=>distance(p,v)<=0)))return [ring]
  let clip=ring
  const out=[]
  for(const p of box.planes){
    const exterior=[],interior=[]
    let prev=clip.at(-1),da=distance(p,prev)
    for(const v of clip){
      const db=distance(p,v)
      if(da*db<0){
        const fraction=da/(da-db),hit=[]
        for(let j=0;j<11;j++)hit.push(prev[j]+fraction*(v[j]-prev[j]))
        hit.push(-1)
        interior.push(hit)
        exterior.push(hit)
      }
      if(db<=0)exterior.push(v)
      if(db>=0)interior.push(v)
      prev=v
      da=db
    }
    if(interior.length<3)return [ring]
    if(exterior.length>=3)out.push(exterior)
    clip=interior
  }
  return out
}

export function clearDisplays(b,layout,from){
  const rooms=storeVolumes(b,layout)
  if(!rooms.length)return
  for(const [key,q] of b.batches){
    const start=from.get(key)||0
    if(start===q.i.length)continue
    const p=q.p,source=q.i.splice(start)
    for(let k=0;k<source.length;k+=3){
      const a=source[k]*3,c=source[k+1]*3,d=source[k+2]*3
      const h=Math.max(p[a+1],p[c+1],p[d+1]),l=Math.min(p[a+1],p[c+1],p[d+1])
      const x=Math.max(p[a],p[c],p[d]),z=Math.max(p[a+2],p[c+2],p[d+2])
      const u=Math.min(p[a],p[c],p[d]),v=Math.min(p[a+2],p[c+2],p[d+2])
      let pieces
      for(const box of rooms){
        if(h<box.low||l>box.high||x<box.a||u>box.c||z<box.b||v>box.d)continue
        if(!pieces)pieces=[[vertex(q,source[k]),vertex(q,source[k+1]),vertex(q,source[k+2])]]
        pieces=pieces.flatMap(ring=>subtract(ring,box))
        if(!pieces.length)break
      }
      if(!pieces){q.i.push(source[k],source[k+1],source[k+2]);continue}
      for(const ring of pieces){
        const first=index(q,ring[0])
        for(let j=1;j<ring.length-1;j++)q.i.push(first,index(q,ring[j]),index(q,ring[j+1]))
      }
    }
  }
}
