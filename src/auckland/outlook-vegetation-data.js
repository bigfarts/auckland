// Optical volume and regional phenology ship with the viewer. asset()
// also resolves the embedded Blob URLs in the offline HTML package.
import {asset} from '../materials.js'
import {gunzipSync} from '../../vendor/three/fflate.module.js'

export async function groveData(name,options){
  const response=await fetch(asset('groves/'+name+'.bin'),options)
  if(!response.ok)throw Error('Auckland '+name+' response '+response.status)
  if(response.body&&globalThis.DecompressionStream){
    const body=response.body.pipeThrough(new DecompressionStream('gzip'))
    return new Uint8Array(await new Response(body).arrayBuffer())
  }
  return gunzipSync(new Uint8Array(await response.arrayBuffer()))
}

// AKS1 follows 1,200 m sheets, each with 20 by 20 cells. The lower
// nibble records deciduous cover, the upper one flowering coast trees.
export function readGroveMix(bytes){
  const b=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  if(bytes.length<8||b.getUint32(0)!==0x414b5331||bytes.length!==8+b.getUint32(4,true)*404)
    throw Error('Unknown Auckland canopy calendar')
  const index=new Map()
  for(let i=8;i<bytes.length;i+=404){
    const x=b.getInt16(i,true),z=b.getInt16(i+2,true)
    index.set(x*65536+z,bytes.subarray(i+4,i+404))
  }
  function mix(x,z){
    const a=Math.floor(x/1200),c=Math.floor(z/1200)
    const tile=index.get(a*65536+c)
    if(!tile)return 0
    return tile[Math.floor((x-a*1200)/60)+20*Math.floor((z-c*1200)/60)]
  }
  // Stand generation visits an entire survey page at a time.
  mix.page=(i,j)=>index.get(i*65536+j)
  return mix
}
