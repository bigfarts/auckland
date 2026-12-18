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

export function ledgeAt(patches,x,z){
  for(const patch of patches){
    if(x>=patch.x&&z>=patch.z&&x<patch.x+patch.w&&z<patch.z+patch.d)return patch
  }
}
export function ledgePost(patches,x,z){
  const p=ledgeAt(patches,x,z)
  return p?p.field[Math.round((x-p.x)*refinement)+p.n*Math.round((z-p.z)*refinement)]:0
}

// Every subcell uses the same diagonal as the parent metre triangle.
// Thus the sum of these two triangular interpolants is exactly the
// surface rendered under the walker's feet.
export function ledgeOffset(patches,x,z){
  const p=ledgeAt(patches,x,z)
  if(!p)return 0
  const u=(x-p.x)*refinement,v=(z-p.z)*refinement
  const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j
  const {field:a,n}=p,k=i+j*n
  const dx=(a[k+1]>>6),dz=(a[k+n]>>6)
  if(s+t<=1)return (dx*s+dz*t+(a[k]>>6)*(1-s-t))*.01
  return (dx*(1-t)+dz*(1-s)+(a[k+n+1]>>6)*(s+t-1))*.01
}
