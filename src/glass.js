import {V,clamp} from './mesh.js'

// Fit one smooth quadratic patch to each pane. Small position errors at
// the edges of a triangle have a large effect on a reflected skyline.
// Use the fitted gradient for optics and keep the exact window aperture.
function leastSquares(rows){
  const size=6
  const M=Array.from({length:size},()=>new Float64Array(size+1))
  for(const row of rows)for(let i=0;i<size;i++)for(let j=0;j<=size;j++)
    M[i][j]+=row[i]*row[j]
  // Tikhonov regularisation leaves the orientation free and limits
  // curvature on the tiny triangular fixed quarter lights.
  for(let i=0;i<size;i++)M[i][i]+=i>2?.00051:1e-7
  for(let i=0;i<size;i++){
    const scale=M[i][i]
    for(let j=i;j<=size;j++)M[i][j]/=scale
    for(let k=0;k<size;k++){
      if(k===i)continue
      const t=M[k][i]
      for(let j=i;j<=size;j++)M[k][j]-=t*M[i][j]
    }
  }
  return M.map(row=>row[size])
}
export function curvedGlazing(g){
  const p=g.attributes.position,n=g.attributes.normal
  const index=g.index.array
  const parent=Uint16Array.from({length:p.count},(_,k)=>k)
  const root=k=>parent[k]===k?k:(parent[k]=root(parent[k]))
  const join=(a,b)=>parent[root(a)]=root(b)
  const key=new Map(),parts=new Map()
  for(let i=0;i<p.count;i++){
    const code=V().fromBufferAttribute(p,i).toArray().map(x=>Math.round(x*1e4)).join('/')
    if(key.has(code))join(i,key.get(code))
    else key.set(code,i)
  }
  for(let j=0;j<index.length;j+=3){
    join(index[j],index[j+1])
    join(index[j],index[j+2])
  }
  for(let k=0;k<p.count;k++){
    const id=root(k)
    if(!parts.has(id))parts.set(id,{points:[],normal:V()})
    parts.get(id).points.push(k)
  }
  const point=k=>V().fromBufferAttribute(p,k)
  for(let j=0;j<index.length;j+=3){
    const a=point(index[j]),u=point(index[j+1]).sub(a),v=point(index[j+2]).sub(a)
    parts.get(root(index[j])).normal.add(u.cross(v))
  }
  for(const {points,normal} of parts.values()){
    if(points.length<5||normal.lengthSq()<1e-9)continue
    const W=normal.normalize(),U=V().crossVectors(V(0,1,0),W).normalize()
    const Vaxis=V().crossVectors(W,U)
    const centre=points.reduce((c,i)=>c.add(point(i)),V()).multiplyScalar(1/points.length)
    const rows=points.map(i=>{
      const d=point(i).sub(centre)
      const x=d.dot(U),y=d.dot(Vaxis)
      return [1,x,y,x*x,x*y,y*y,d.dot(W)]
    })
    const [,s,t,xx,xy,yy]=leastSquares(rows)
    // Depth along W falls off on either side of the convex glass.
    const outside=W.x*centre.x+W.z*centre.z>0?1:-1
    const side=Math.abs(W.x)>.72
    const a=-outside*clamp(-outside*2*xx,0,side?.217:.77)
    const c=-outside*clamp(-outside*2*yy,0,side?.922:.632)
    const cross=clamp(xy,-.083,.083)
    points.forEach((i,k)=>{
      const [,x,y]=rows[k]
      const q=W.clone().addScaledVector(U,-s-a*x-cross*y)
        .addScaledVector(Vaxis,-t-c*y-cross*x).normalize()
      n.setXYZ(i,q.x,q.y,q.z)
    })
  }
  return g
}

// Rubber seals on the actual window openings. Weld coincident seam vertices
// for topology only, then retain the edges with just one incident triangle.
export function windowEdges(g,visit){
  const {position:p,normal:n}=g.attributes
  const index=g.index.array
  const weld=new Map(),boundary=new Map()
  const point=k=>V().fromBufferAttribute(p,k)
  const corner=Array.from({length:p.count},(_,i)=>{
    const key=point(i).toArray().map(x=>Math.round(x*1e4)).join('/')
    if(!weld.has(key))weld.set(key,i)
    return weld.get(key)
  })
  for(let k=0;k<index.length;k+=3)for(let j=0;j<3;j++){
    const a=corner[index[k+j]],c=corner[index[k+(j+1)%3]]
    const key=Math.min(a,c)*p.count+Math.max(a,c)
    if(boundary.has(key))boundary.delete(key)
    else boundary.set(key,[a,c,corner[index[k+(j+2)%3]]])
  }
  for(const [a,c,d] of boundary.values()){
    const A=point(a),B=point(c),D=point(d)
    if(A.distanceToSquared(B)<.000001)continue
    const dir=B.clone().sub(A).normalize()
    const N=V().fromBufferAttribute(n,a).add(V().fromBufferAttribute(n,c)).normalize()
    if(N.x*A.x+N.z*A.z<0)N.negate()
    const inner=V().crossVectors(N,dir).normalize()
    if(inner.dot(D.sub(A))<0)inner.negate()
    visit(A,B,N,dir,inner)
  }
}

export function windowSeals(b,g){
  windowEdges(g,(A,B,N,dir,inner)=>{
    const windscreen=Math.abs(N.z)>.57
    const depth=windscreen?.014:.008
    const lip=windscreen?.0061:.0047
    b.pipe(A.clone().addScaledVector(dir,-.002),B.clone().addScaledVector(dir,.002),
      lip,0x181918,'trim',lip,6,false)
    const K=A.clone().addScaledVector(N,.0017),L=B.clone().addScaledVector(N,.0017)
    b.face('trim',0x0e1112,K,L,L.clone().addScaledVector(inner,depth),K.clone().addScaledVector(inner,depth))
  })
}
