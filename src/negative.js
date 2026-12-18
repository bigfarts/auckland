// Single-part scene-linear RGB OpenEXR. Assemble complete 16-line strips
// from the camera tiles. Compress and release each strip as soon as its
// final column arrives, keeping a writable full-frame buffer off the heap.
import {zlibSync} from 'three/addons/libs/fflate.module.js'

const text=new TextEncoder()
const string=s=>text.encode(s+'\0')
const integers=(...values)=>new Int32Array(values)
function header(w,h,focus,fov){
  const parts=[integers(20000630,2)]
  function tag(name,type,...items){
    const size=items.reduce((n,data)=>n+data.byteLength,0)
    parts.push(string(name),string(type),integers(size),...items)
  }
  const channels=[]
  for(const name of 'BGR')channels.push(string(name),integers(1,0,1,1))
  tag('channels','chlist',...channels,Uint8Array.of(0))
  tag('compression','compression',Uint8Array.of(3))
  for(const key of ['dataWindow','displayWindow'])tag(key,'box2i',integers(0,0,w-1,h-1))
  tag('lineOrder','lineOrder',Uint8Array.of(0))
  tag('pixelAspectRatio','float',Float32Array.of(1))
  tag('screenWindowCenter','v2f',Float32Array.of(0,0))
  tag('screenWindowWidth','float',Float32Array.of(1))
  tag('chromaticities','chromaticities',Float32Array.of(.64,.33,.30,.60,.15,.06,.3127,.329))
  tag('focus','float',Float32Array.of(focus))
  tag('aperture','float',Float32Array.of(9))
  tag('verticalFieldOfView','float',Float32Array.of(fov))
  tag('comments','string',text.encode('Auckland, New Zealand. Computer-generated in linear sRGB.'))
  return new Blob([...parts,Uint8Array.of(0)])
}
function compress(data){
  const n=data.length
  // OpenEXR ZIP stores the low bytes together before the high bytes,
  // then codes first differences modulo 256 with a bias of 128.
  const delta=new Uint8Array(n*2)
  let previous=0
  for(let plane=0;plane<2;plane++)for(let i=0;i<n;i++){
    const byte=(data[i]>>>(8*plane))&255
    delta[plane*n+i]=byte-previous+128
    previous=byte
  }
  delta[0]=data[0]&255
  const packed=zlibSync(delta,{level:5})
  return packed.length<data.byteLength?packed:data
}

export function negative(width,height,focus,fov){
  const file=header(width,height,focus,fov)
  const count=Math.ceil(height/16)
  const blocks=new Array(count)
  const partial=new Map()
  const offsets=new DataView(new ArrayBuffer(count*8))
  let offset=file.size+offsets.byteLength,next=0
  async function append(left,top,w,h,rgba,checked){
    let last=performance.now()
    for(let j=0;j<h;j++){
      const y=top+j,key=y>>4
      if(!partial.has(key)){
        const lines=Math.min(16,height-key*16)
        partial.set(key,{written:0,data:new Uint16Array(3*width*lines)})
      }
      const strip=partial.get(key)
      const start=4*w*(h-j-1)
      const k=(y%16)*width*3+left
      for(let col=0,i=start;col<w;col++,i+=4){
        strip.data[k+col]=rgba[i+2]
        strip.data[k+width+col]=rgba[i+1]
        strip.data[k+2*width+col]=rgba[i]
      }
      strip.written+=w*3
      if(strip.written!==strip.data.length)continue
      if(key!==next++)throw Error('Out-of-sequence EXR scan lines')
      const data=compress(strip.data)
      offsets.setBigUint64(8*key,BigInt(offset),true)
      const block=new Blob([integers(key*16,data.byteLength),data])
      blocks[key]=block
      offset+=block.size
      partial.delete(key)
      if(performance.now()-last>18){
        await new Promise(resolve=>setTimeout(resolve,0))
        checked()
        last=performance.now()
      }
    }
  }
  function finish(){
    if(next!==count||partial.size)throw Error('Incomplete EXR')
    return new Blob([file,offsets.buffer,...blocks],{type:'image/x-exr'})
  }
  return {append,finish}
}
