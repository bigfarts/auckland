import {asset} from '../materials.js'
import {fetchAsset} from '../asset-load.js'
import {gunzipSync} from '../../vendor/three/fflate.module.js'
import {rise} from './vegetation-ramification.js'

// All forms share one backing allocation. Parse only the index at
// startup. The meshes themselves are still built once per visible LOD.
let shells
function unpack(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  if(bytes.length<8||view.getUint32(0)!==0x414b4631)throw Error('Invalid Auckland tree shells')
  const count=view.getUint32(4,true),table=Object.create(null)
  const decoder=new TextDecoder()
  let at=8
  for(let i=0;i<count;i++){
    const n=bytes[at],near=view.getUint32(at+1,true),mid=view.getUint32(at+5,true)
    const id=decoder.decode(bytes.subarray(at+9,at+9+n))
    at+=9+n
    if(table[id]||!n||near<4||mid<4||at+near+mid>bytes.length)throw Error('Invalid tree shell '+id)
    table[id]=[bytes.subarray(at,at+near),bytes.subarray(at+near,at+near+mid)]
    at+=near+mid
  }
  if(!count||at!==bytes.length)throw Error('Incomplete Auckland tree shells')
  shells=table
}

export async function loadTreeForks(){
  const response=await fetchAsset(asset('groves/forks.bin'))
  if(!response.ok)throw Error('Auckland tree shells response '+response.status)
  if(response.body&&globalThis.DecompressionStream){
    const body=response.body.pipeThrough(new DecompressionStream('gzip'))
    unpack(new Uint8Array(await new Response(body).arrayBuffer()))
  }else unpack(gunzipSync(new Uint8Array(await response.arrayBuffer())))
}

// The survey generators and native geometry tests construct meshes
// synchronously. Read the same archive on demand outside the viewer.
function localForks(){
  const read=globalThis.process?.getBuiltinModule?.('node:fs')?.readFileSync
  if(!read)throw Error('Auckland tree shells are not ready')
  const file='../../public/assets/groves/forks.bin'
  unpack(gunzipSync(read(new URL(file,import.meta.url))))
}

// Larger branches share a single continuous shell with the fluted roots.
// Append the shell to the same wood buffer as its fine twigs, so a stand
// of old trees still costs one wood draw per form and viewing distance.
export function grownForks(out,id,level,cfg,colour){
  const shared=cfg&&!cfg.vault
  if(!shells)localForks()
  const scale=1/(shared?3072:4096)
  const bytes=shells[id][level]
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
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
    const h=y*scale
    const access=bytes[k+3]*Math.min(.907,Math.max(.273,.346+h*1.29))
    let nx=view.getInt8(k),ny=view.getInt8(k+1),nz=view.getInt8(k+2)
    let height=h
    if(shared&&cfg.lifted){
      height=rise(h,cfg.lifted)
      // A vertically lifted fork changes the local slope of the surface.
      ny=ny*.004/(rise(h+.002,cfg.lifted)-rise(h-.002,cfg.lifted))
      const inv=127/Math.hypot(nx,ny,nz)
      nx=Math.round(nx*inv);ny=Math.round(ny*inv);nz=Math.round(nz*inv)
    }
    out.p.push(x*scale,height,z*scale)
    out.n.push(nx,ny,nz)
    if(shared)out.c.push(Math.round(colour.r*access),Math.round(colour.g*access),Math.round(colour.b*access))
    else out.c.push(Math.round(.938*access),Math.round(.842*access),Math.round(.712*access))
    out.uv.push((x+.517*z)*.63*scale,(height-.176*z*scale)*.487)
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
