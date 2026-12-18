import {fetchAsset} from './asset-load.js'
import * as T from '../vendor/three/three.module.js'

// Decode a predictive RGBE stream with a table equivalent to HDRLoader's
// linear half-float conversion. It includes the entire lower hemisphere.
export function unpackSky(planes,width,height,reduce=false){
  const pixels=width*height
  if(planes.byteLength!==4*pixels)throw Error('Unexpected sky size')
  const half=new Uint16Array(65536)
  for(let e=0;e<256;e++){
    const scale=Math.pow(2,e-128)/255
    for(let v=0;v<256;v++)
      half[e*256+v]=T.DataUtils.toHalfFloat(Math.min(65504,v*scale))
  }
  const data=new Uint16Array(reduce?pixels:pixels*4)
  const pending=reduce?new Float32Array(width*2):null
  const linear=reduce?Float32Array.from(half,v=>T.DataUtils.fromHalfFloat(v)):null
  let r=0,g=0,b=0,e=0
  for(let i=0;i<pixels;i++){
    g=(g+planes[i])&255
    r=(r+planes[i+pixels])&255
    b=(b+planes[i+2*pixels])&255
    e=(e+planes[i+3*pixels])&255
    const row=e<<8
    const red=row+((r+g)&255),green=row+g,blue=row+((b+g)&255)
    if(!reduce){
      data[4*i]=half[red]
      data[4*i+1]=half[green]
      data[4*i+2]=half[blue]
      data[4*i+3]=0x3c00
    }else{
      // Integrate a 2 x 2 block in linear light on memory-limited
      // displays. Work one scanline pair at a time, before GPU upload.
      const x=i%width,y=Math.floor(i/width),k=(x>>1)*4
      pending[k]+=linear[red];pending[k+1]+=linear[green];pending[k+2]+=linear[blue]
      if(x&y&1){
        const j=(y>>1)*width*2+k
        for(let c=0;c<3;c++){
          data[j+c]=T.DataUtils.toHalfFloat(pending[k+c]*.25)
          pending[k+c]=0
        }
        data[j+3]=0x3c00
      }
    }
  }
  return data
}

export async function daylight(url,reduce=false){
  const response=await fetchAsset(url)
  if(!response.ok)throw Error('Unable to load the HDR sky')
  const bytes=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  const raw=unpackSky(bytes,4096,2048,reduce)
  const t=new T.DataTexture(raw,reduce?2048:4096,reduce?1024:2048,T.RGBAFormat,T.HalfFloatType)
  t.colorSpace=T.LinearSRGBColorSpace
  t.flipY=true
  t.minFilter=t.magFilter=T.LinearFilter
  t.wrapS=T.RepeatWrapping
  t.needsUpdate=true
  return t
}
