// Recover the individual metre posts around each NZTM survey point.
// Signed elevations are in 1/64 m, relative to 192 m to fit the entire
// regional range. Decode sequentially. All line and page joins reference
// the same neighbouring coarse samples so processing order is irrelevant.
export const edge=1201,datum=192
const count=edge*edge
export const nativeGrid=field=>field?.length===count
export function elevations(h,bytes){
  if(bytes.byteLength<count+4||bytes[3]!==49)throw Error('Incomplete 1 m survey')
  const a=new Int8Array(bytes.buffer,bytes.byteOffset+4,count)
  const y=new Int16Array(count)
  let index=0,cursor=count+4
  function next(){
    const d=a[index++]
    if(d!==-128)return d
    const low=bytes[cursor++],high=bytes[cursor++]
    return (low<<16|high<<24)>>16
  }
  for(let j=0;j<=600;j++){
    const lo=(j>>1)*301,hi=lo+(j&1)*301
    for(let i=0,k=j*2*edge;i<=600;i++,k+=2){
      const l=i>>1,r=l+(i&1)
      const estimate=(h[lo+l]+h[lo+r]+h[hi+l]+h[hi+r]+1)>>1
      y[k]=estimate-datum*64+next()
    }
  }
  for(let j=0;j<edge;j+=2)for(let k=j*edge+1,stop=k+1200;k<stop;k+=2){
    y[k]=((y[k-1]+y[k+1]+1)>>1)+(next()<<2)
  }
  for(let j=1;j<edge;j+=2)for(let k=j*edge,stop=k+edge;k<stop;k+=2){
    y[k]=((y[k-edge]+y[k+edge]+1)>>1)+(next()<<2)
  }
  for(let j=1;j<edge;j+=2)for(let k=j*edge+1,stop=k+1200;k<stop;k+=2){
    y[k]=((y[k-edge-1]+y[k-edge+1]+y[k+edge-1]+y[k+edge+1]+2)>>2)+(next()<<2)
  }
  if(index!==count||cursor!==bytes.byteLength)throw Error('Corrupt survey residuals')
  return y
}
export function onSlope(h,x,z){
  const a=x<=0?0:x>=1200?1200:x
  const b=z<=0?0:z>=1200?1200:z
  const i=a>=1200?1199:a|0,j=b>=1200?1199:b|0,k=j*edge+i
  const u=a-i,v=b-j
  const q=u+v<=1?h[k]*(1-u-v)+h[k+1]*u+h[k+edge]*v:
    h[k+edge+1]*(u+v-1)+h[k+1]*(1-v)+h[k+edge]*(1-u)
  return datum+q/64
}
