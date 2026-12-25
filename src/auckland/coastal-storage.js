// Low shore stores have a single fall per sheet, including two mitred
// returns. The aerial supports the roof colour and the two junctions.
// Keep the wall neutral and unfenestrated in the absence of door evidence.
export function shoreStore(b,m,lines,{faces,h}){
  const far=b.level===3,y=m.r[2]*.1,tint=m.r[5]
  const crest=lines.map(({x,z},k)=>[x,y+h[k],z])
  for(let i=0;i<lines.length;i++){
    const {x,z,u,v,w}=lines[i],j=(i+1)%lines.length
    const low=far?y-6.86:Math.min(y,b.ground(x,z),b.ground(u,v))-.42
    const s=w/.57,t=(low-y)/.57
    b.face('batten',0xb2b4ad,[x,low,z],[u,low,v],crest[j],crest[i],
      [0,t,s,t,s,h[j]/.57,0,h[i]/.57],[.68,.68,.91,.91])
    if(b.level<2){
      const a=crest[i][1],d=crest[j][1]
      b.line(x,a-.117,z,u,d-.117,v,.052,.076,0x555a58)
      b.line(x,a-.051,z,u,d-.051,v,.105,.142,tint)
    }
  }
  if(far)b.mode=19
  for(const face of faces){
    const points=face.map(k=>crest[k]),[A,B,C,D]=points
    // Project across and down each pitch, independent of wall skew.
    const dx=B[0]-A[0],dz=B[2]-A[2],dy=B[1]-A[1]
    const ex=D[0]-A[0],ez=D[2]-A[2],ey=D[1]-A[1]
    const nx=dy*ez-dz*ey,nz=dx*ey-dy*ex
    const scale=1/(.615*Math.hypot(nx,nz))
    const uv=points.flatMap(([x,,z])=>[
      ((x-A[0])*nz-(z-A[2])*nx)*scale,((x-A[0])*nx+(z-A[2])*nz)*scale])
    b.face('archIron',tint,A,B,C,D,uv)
    if(b.level<2){
      for(let k=0;k<4;k++){
        const a=face[k],d=face[(k+1)%4]
        if(a>=d||d-a===1||d-a===lines.length-1)continue
        b.line(...crest[a],...crest[d],.05,.115,tint)
      }
    }
  }
  if(far)b.mode=18
  return true
}
