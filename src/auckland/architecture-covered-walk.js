// Cross-sections in survey order, from one side of the canopy to the
// other. Intermediate stations along long edges preserve the exact ring.
// Heights and camber are centimetres. The curved top, underside, light
// cells and the distant mesh all use the same clipped triangles.
export function coveredWalk(path,x0,z0,sections){
  const top=[],triangles=[],rim=[]
  const n=sections.some(s=>s[4])?12:1,stride=n+1
  const at=(i,axis)=>{
    const j=2*Math.floor(i)+axis,t=i%1
    return .1*(t?path[j]*(1-t)+path[(j+2)%path.length]*t:path[j])
  }
  for(const [left,right,a,c,rise] of sections){
    const x=at(left,0),z=at(left,1),dx=at(right,0)-x,dz=at(right,1)-z
    const first=top.length
    for(let k=0;k<=n;k++){
      const t=k/n,p=first+k
      const y=(a+t*(c-a)+4*t*(1-t)*rise)*.01
      top.push([x0+x+t*dx,y,z0+z+t*dz])
      if(first&&k)triangles.push([p-stride-1,p-stride,p],[p-stride-1,p,p-1])
    }
    rim.push(first)
  }
  // Walk the perimeter without crossing the roof along an internal seam.
  for(let k=top.length-n;k<top.length;k++)rim.push(k)
  for(let k=top.length-1-stride;k>0;k-=stride)rim.push(k)
  for(let k=n-1;k>0;k--)rim.push(k)
  const outline=rim.map(k=>[top[k][0],top[k][2]])
  function height(x,z){
    for(const [a,b,c] of triangles){
      const [u,h,v]=top[a],q=top[b],r=top[c]
      const dx=q[0]-u,dz=q[2]-v,ex=r[0]-u,ez=r[2]-v
      const det=dx*ez-ex*dz
      const s=((x-u)*ez-(z-v)*ex)/det,t=((z-v)*dx-(x-u)*dz)/det
      if(s>=-1e-6&&t>=-1e-6&&s+t<=1.000001)return h+s*(q[1]-h)+t*(r[1]-h)
    }
  }
  return {top,triangles,outline,height}
}

// Infer a regular rhythm only on clear outer edges. Inset the supports
// and keep the centreline open. The precise post sizes are estimates.
export function walkSupports(b,m,lines,posts,height,depth){
  const narrow=depth<.1,width=narrow?.082:.146,inset=narrow?.08:.217
  for(const [index,count] of posts){
    const {x,z,u,v,nx,nz}=lines[index]
    for(let i=0;i<count;i++){
      const t=(i+.5)/count
      const X=x+(u-x)*t-inset*nx,Z=z+(v-z)*t-inset*nz
      const low=b.level<3?b.ground(X,Z)-.071:m.r[2]*.1-1.7
      const high=height(X,Z)-depth+(narrow?.016:.033)
      b.line(X,low,Z,X,high,Z,width,width,0x646d70,'metal')
      if(b.level>1)continue
      if(narrow){
        // Short one-sided roof on a narrow footway. Keep its entire
        // walking line free, with a small knee under the low edge.
        b.hit(X,Z,.125,.125)
        b.line(X,low,Z,X,low+.22,Z,.118,.118,0xa1a7a4)
        const tx=X-.37*nx,tz=Z-.37*nz
        b.line(X,high-.286,Z,tx,height(tx,tz)-depth,tz,.038,.046,0x727878,'metal')
        continue
      }
      b.hit(X,Z,.22,.22)
      b.line(X,low,Z,X,low+.305,Z,.215,.215,0xbabbb6)
      b.line(X,high-.119,Z,X,high,Z,.24,.24,0x484e51,'metal')
    }
  }
}
