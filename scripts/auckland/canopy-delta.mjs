// Make a sparse, order-preserving edit stream for one AKV2 tree array.
// Indexing the two-centimetre trunk cells finds an unchanged run in
// linear time even when a sapling was inserted at the head of the page.
import {canopyCRC} from '../../src/auckland/canopy-changes.js'

export function treeEdits(source,destination){
  if(source.length%14||destination.length%14)throw Error('Incomplete tree record')
  if(source.equals(destination))return
  const before=source.length/14,after=destination.length/14
  const index=new Map()
  for(let i=0;i<before;i++)index.set(source.readUInt32LE(i*14),i)
  const pieces=[]
  let a=0,b=0
  function splice(from,to){
    if(from===a&&to===b)return
    const header=Buffer.alloc(12)
    header.writeUInt32LE(a)
    header.writeUInt32LE(from-a,4)
    header.writeUInt32LE(to-b,8)
    pieces.push(header,destination.subarray(14*b,14*to))
  }
  for(let j=0;j<after;j++){
    const k=j*14,i=index.get(destination.readUInt32LE(k))
    if(i===undefined||i<a)continue
    const p=i*14
    if(source.compare(destination,k+4,k+14,p+4,p+14)!==0)continue
    // The index is just an anchor. Reordered or co-located records
    // remain byte-identical to the target through the inserted spans.
    splice(i,j)
    a=i+1
    b=j+1
  }
  splice(before,after)
  return {before,after,fromCRC:canopyCRC(source),toCRC:canopyCRC(destination),ops:Buffer.concat(pieces)}
}

export function encodeChanges(edits){
  const index=Buffer.alloc(8+24*edits.size)
  index.write('AKD1')
  index.writeUInt32LE(edits.size,4)
  const parts=[index]
  let offset=index.length,p=8
  for(const id of [...edits.keys()].sort()){
    const [i,j]=id.split('_').map(Number)
    const {before,after,fromCRC,toCRC,ops}=edits.get(id)
    index.writeInt16LE(i,p)
    index.writeInt16LE(j,p+2)
    index.writeUInt32LE(before,p+4)
    index.writeUInt32LE(after,p+8)
    index.writeUInt32LE(fromCRC,p+12)
    index.writeUInt32LE(toCRC,p+16)
    offset+=ops.length
    index.writeUInt32LE(offset,p+20)
    parts.push(ops)
    p+=24
  }
  return Buffer.concat(parts)
}
