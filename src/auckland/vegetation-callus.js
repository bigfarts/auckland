import {shells} from './vegetation-sculpture.js'

// Larger branches share a single continuous shell with the fluted roots.
// Append the shell to the same wood buffer as its fine twigs, so a stand
// of old trees still costs one wood draw per form and viewing distance.
export function grownForks(out,id,level){
  const bytes=Uint8Array.from(atob(shells[id][level]),c=>c.charCodeAt(0))
  const view=new DataView(bytes.buffer)
  const count=view.getUint16(0,true)
  const length=view.getUint16(2,true)*3
  const first=out.p.length/3
  let x=0,y=0,z=0
  for(let i=0;i<count;i++){
    const u=4+6*i
    x=x+view.getInt16(u,true)<<16>>16
    y=y+view.getInt16(u+2,true)<<16>>16
    z=z+view.getInt16(u+4,true)<<16>>16
    const k=4+count*6+4*i
    const access=bytes[k+3]*Math.min(.907,Math.max(.273,.346+y*.000315))
    out.p.push(x/4096,y/4096,z/4096)
    out.n.push(view.getInt8(k),view.getInt8(k+1),view.getInt8(k+2))
    out.c.push(Math.round(.938*access),Math.round(.842*access),Math.round(.712*access))
    out.uv.push((x+.517*z)*.63/4096,(y-.176*z)*.487/4096)
  }
  let k=4+count*10,last=first
  for(let i=0;i<length;i++){
    let word=bytes[k++]
    if(word&128){
      word=(word&127)+(bytes[k++]<<7)
      if(word&16384)word=(word&16383)+(bytes[k++]<<14)
    }
    last+=(word>>>1)^-(word&1)
    out.i.push(last)
  }
}
