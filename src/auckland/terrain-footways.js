// The per-page heights in earth/ remain the original survey. This small
// optional overlay carries signed 1/64 m changes, never absolute heights.
// One gzip envelope covers 4 × 4 survey pages. The bit set avoids requests
// for every page that has no shaped pavement at all.
import groups from './terrain-footway-index.js'
import {edge,nativeGrid} from './contours.js'

const slot=(i,j)=>(j&3)*4+(i&3)
export function footwayGroup(i,j){
  const key=(i>>2)+'_'+(j>>2)
  if(groups[key]&(1<<slot(i,j)))return 'footways/'+key
}

// Validate once, before mutating any page. A missing group or a mismatch
// between two published survey versions leaves the original grade intact.
export function footwayPacket(path,bytes){
  if(!bytes||bytes.length<76)return
  const header=new DataView(bytes.buffer,bytes.byteOffset,76)
  const group=header.getInt16(4,true)+'_'+header.getInt16(6,true)
  if(header.getUint32(0)!==0x414b4631||path!=='footways/'+group)return
  let k=76,bits=0
  if(header.getUint32(8,true)!==k)return
  for(let m=0;m<16;m++){
    const stop=header.getUint32(12+m*4,true)
    if(stop<k||stop>bytes.length)return
    if(stop>k)bits|=1<<m
    let v=0
    while(k<stop){
      let inc=bytes[k++]&127
      if(bytes[k-1]&128){
        inc+=(bytes[k++]&127)<<7
        if(bytes[k-1]&128)inc+=bytes[k++]<<14
      }
      v+=inc
      if(!inc||v<=edge||v>=edge*(edge-1)||v%edge===0||v%edge===edge-1)return
      if(k>=stop||!bytes[k++])return
    }
  }
  if(k!==bytes.length||bits!==groups[group])return
  return {header,bytes,group}
}

export function gradeFootways(mesh,i,j,packet){
  if(!packet||packet.group!==(i>>2)+'_'+(j>>2)||!nativeGrid(mesh))return
  const {bytes,header}=packet
  const row=8+slot(i,j)*4,stop=header.getUint32(row+4,true)
  let k=header.getUint32(row,true),v=0
  while(k<stop){
    v+=bytes[k++]&127
    if(bytes[k-1]&128){
      v+=(bytes[k++]&127)<<7
      if(bytes[k-1]&128)v+=bytes[k++]<<14
    }
    mesh[v]+=bytes[k++]<<24>>24
  }
}
