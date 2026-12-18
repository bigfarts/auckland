// Optional dense survey for low shelves whose joints and steep edges
// fall between the native one-metre posts. A signed centimetre offset
// and six bits of local stone contrast share one 16-bit word.
export const refinement=3

export function decodeLedges(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const invalid=()=>{throw Error('Invalid coastal survey')}
  if(bytes.length<8||view.getUint32(0)!==0x414b4c33||view.getUint16(4,true)!==refinement)invalid()
  const count=view.getUint16(6,true)
  const patches=[]
  let offset=8
  for(let i=0;i<count;i++){
    if(offset+12>bytes.length)invalid()
    const x=view.getInt32(offset,true),z=view.getInt32(offset+4,true)
    const w=view.getUint16(offset+8,true),d=view.getUint16(offset+10,true)
    const n=w*refinement+1,length=n*(d*refinement+1)
    offset+=12
    if(!w||!d||w>1200||d>1200||offset+2*length>bytes.length)invalid()
    const field=new Int16Array(length)
    for(let k=0;k<length;k++,offset+=2)field[k]=view.getInt16(offset,true)
    patches.push({x,z,w,d,n,field})
  }
  if(offset!==bytes.length)invalid()
  return patches
}

// Two tide channels may have disjoint survey outlines whose bounding
// rectangles overlap. A zero post in the first patch must leave the
// other visible on both the rendered surface and the walking grade.
export function ledgePost(patches,x,z){
  for(const p of patches){
    if(x<p.x||z<p.z||x>=p.x+p.w||z>=p.z+p.d)continue
    const h=p.field[Math.round((x-p.x)*refinement)+p.n*Math.round((z-p.z)*refinement)]
    if(h)return h
  }
  return 0
}

// Every subcell uses the same diagonal as the parent metre triangle.
// Thus the sum of these triangular interpolants is exactly the surface
// rendered under the walker's feet.
export function ledgeOffset(patches,x,z){
  let offset=0
  for(const p of patches){
    if(x<p.x||z<p.z||x>=p.x+p.w||z>=p.z+p.d)continue
    const u=(x-p.x)*refinement,v=(z-p.z)*refinement
    const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j
    const {field:a,n}=p,k=i+j*n
    const dx=a[k+1]>>6,dz=a[k+n]>>6
    offset+=s+t<=1?dx*s+dz*t+(a[k]>>6)*(1-s-t):
      dx*(1-t)+dz*(1-s)+(a[k+n+1]>>6)*(s+t-1)
  }
  return offset*.01
}
