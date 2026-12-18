// AKD1 amends the 14-byte tree records of an AKV2 survey sheet. The
// version, sheet coordinates, count and CRC of the *trees* must match.
// A separately updated building section is independent of these edits.
const crc0=Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=(n>>>1)^(n&1?0xedb88320:0)
  return n
})

// Slicing by eight avoids a serial dependency for every byte while a
// dense sheet streams in. DataView accepts unaligned ranges in the pack.
const advance=table=>table.map(n=>(n>>>8)^crc0[n&255])
const crc1=advance(crc0),crc2=advance(crc1),crc3=advance(crc2)
const crc4=advance(crc3),crc5=advance(crc4),crc6=advance(crc5),crc7=advance(crc6)
export function canopyCRC(rows){
  const data=new DataView(rows.buffer,rows.byteOffset,rows.byteLength)
  let crc=-1,i=0
  for(;i<=rows.length-8;i+=8){
    const a=crc^data.getUint32(i,true),b=data.getUint32(i+4,true)
    crc=crc7[a&255]^crc6[(a>>>8)&255]^crc5[(a>>>16)&255]^crc4[a>>>24]^
      crc3[b&255]^crc2[(b>>>8)&255]^crc1[(b>>>16)&255]^crc0[b>>>24]
  }
  for(;i<rows.length;i++)crc=(crc>>>8)^crc0[(crc^rows[i])&255]
  return (crc^-1)>>>0
}

// Each fixed-width index entry ends with an exclusive offset. Keep
// the operations in their original buffer until a page becomes visible.
export function readCanopyChanges(bytes){
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  if(bytes.length<8||data.getUint32(0)!==0x414b4431)throw Error('Unknown Auckland canopy updates')
  const size=data.getUint32(4,true)
  let start=8+24*size
  if(start>bytes.length)throw Error('Truncated canopy index')
  const updates=new Map()
  for(let p=8,k=0;k<size;k++,p+=24){
    const key=data.getInt16(p,true)+'_'+data.getInt16(p+2,true)
    const before=data.getUint32(p+4,true),after=data.getUint32(p+8,true)
    const fromCRC=data.getUint32(p+12,true),toCRC=data.getUint32(p+16,true)
    const end=data.getUint32(p+20,true)
    if(end<start+12||end>bytes.length||updates.has(key)||after>before+(end-start)/14)
      throw Error('Invalid canopy update for '+key)
    updates.set(key,{before,after,fromCRC,toCRC,ops:bytes.subarray(start,end)})
    start=end
  }
  if(start!==bytes.length)throw Error('Unexpected canopy data')
  return updates
}

// Return a tree-only view for forest(). The original view and the native
// building offsets never change. Old, already regenerated or corrupt
// pages fall back to their own tree records without applying a splice.
export function amendedCanopy(view,updates){
  if(!updates?.size||view.byteLength<16||view.getUint32(0)!==0x414b5632)return view
  const edit=updates.get(view.getInt16(4,true)+'_'+view.getInt16(6,true))
  if(!edit)return view
  const {before,after,fromCRC,toCRC,ops}=edit
  if(before!==view.getUint32(8,true)||16+14*before>view.byteLength)return view
  const src=new Uint8Array(view.buffer,view.byteOffset+16,14*before)
  if(canopyCRC(src)!==fromCRC||after>before+ops.length/14)return view
  const out=new Uint8Array(16+14*after)
  const target=out.subarray(16)
  const data=new DataView(ops.buffer,ops.byteOffset,ops.byteLength)
  let read=0,written=0,p=0
  while(p<ops.length){
    if(p+12>ops.length)return view
    const at=14*data.getUint32(p,true),remove=14*data.getUint32(p+4,true)
    const add=14*data.getUint32(p+8,true)
    p+=12
    if(at<read||at+remove>src.length||!(add+remove)||p+add>ops.length||
        written+at-read+add>target.length)return view
    target.set(src.subarray(read,at),written)
    written+=at-read
    target.set(ops.subarray(p,p+add),written)
    written+=add
    p+=add
    read=at+remove
  }
  if(written+src.length-read!==target.length)return view
  target.set(src.subarray(read),written)
  if(canopyCRC(target)!==toCRC)return view
  out.set(new Uint8Array(view.buffer,view.byteOffset,8))
  const result=new DataView(out.buffer)
  result.setUint32(8,after,true)
  return result
}
