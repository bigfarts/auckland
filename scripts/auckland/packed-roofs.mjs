// Small, planar streams compress better than a GL buffer interleave. No
// repeated tessellation on the device. Heights and plan locations below
// the skyline are quantised to the same 1/32 m used for ground elevations.
import {blocks} from '../../src/auckland/outlook-build.js'
export function packRoofs(i,j,street){
  if(!street.length)return Buffer.alloc(8)
  const m=blocks([[i,j,street]])
  if(!m)return Buffer.alloc(8)
  const n=m.position.length/3,len=m.index.length
  const data=Buffer.alloc(8+n*16+len)
  data.writeUInt32LE(n,0);data.writeUInt32LE(len,4)
  const d=data.subarray(8)
  const cx=i*1200+600,cz=j*1200+600
  const put=(base,value,k)=>{
    const q=Math.round(value)
    if(!Number.isFinite(value)||q< -32768||q>32767)throw Error('Invalid position '+[i,j,base,k,value])
    d[base*n+k]=q&255
    d[(base+1)*n+k]=q>>8
  }
  for(let k=0;k<n;k++){
    put(0,(m.position[3*k]-cx)*32,k)
    put(2,m.position[3*k+1]*32,k)
    put(4,(m.position[3*k+2]-cz)*32,k)
    d[6*n+k]=m.owner[2*k]-20*i
    d[7*n+k]=m.owner[2*k+1]-20*j
    for(let t=0;t<4;t++)d[(8+t)*n+k]=m.colour[4*k+t]
    put(12,m.uv[2*k],k)
    put(14,m.uv[2*k+1],k)
  }
  let prev=0
  for(let k=0;k<len;k++){
    const delta=m.index[k]-prev
    if(Math.abs(delta)>127)throw Error('Nonlocal roof index')
    d[n*16+k]=delta
    prev=m.index[k]
  }
  return data
}
