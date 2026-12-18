// Repack the Radiance scanlines. Retain RGBE exactly, including the
// hottest highlights and the land in the lower half of the panorama.
import {readFile,writeFile} from 'node:fs/promises'
import {gzipSync,gunzipSync} from 'node:zlib'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {unpackSky} from '../src/skylight.js'
const source=await readFile(process.argv[2]||'scripts/data/sky.hdr')
const original=new HDRLoader().parse(source.buffer.slice(source.byteOffset,source.byteOffset+source.length))
const {width:w,height:h}=original
if(w!==4096||h!==2048)throw Error('Expected the 4K panorama')
const header=Buffer.from('-Y '+h+' +X '+w+'\n')
let at=source.indexOf(header)
if(at<0)throw Error('Unsupported orientation')
at+=header.length
const n=w*h,planes=Buffer.alloc(4*n),row=Buffer.alloc(w*4)
let r=0,g=0,b=0,e=0
for(let y=0;y<h;y++){
  if(source.readUInt16BE(at)!==514||source.readUInt16BE(at+2)!==w)throw Error('Invalid scanline')
  at+=4
  let j=0
  while(j<w*4){
    const count=source[at++]
    if(!count)throw Error('Invalid RGBE data')
    if(count>128){
      row.fill(source[at++],j,j+count-128)
      j+=count-128
    }else{
      source.copy(row,j,at,at+count)
      at+=count
      j+=count
    }
  }
  for(let x=0;x<w;x++){
    const i=y*w+x,R=row[x]-row[x+w],G=row[x+w],B=row[x+2*w]-G,E=row[x+3*w]
    planes[i]=G-g
    planes[i+n]=R-r
    planes[i+2*n]=B-b
    planes[i+3*n]=E-e
    r=R;g=G;b=B;e=E
  }
}
const compressed=gzipSync(planes,{level:7})
const stream=gunzipSync(compressed)
console.time('Unpack')
const check=unpackSky(stream,w,h)
console.timeEnd('Unpack')
if(!Buffer.from(original.data.buffer).equals(Buffer.from(check.buffer)))throw Error('Sky values changed')
console.log('Exact RGBA16F match for',n,'pixels.',source.length,'→',compressed.length,'bytes')
await writeFile(process.argv[3]||'public/assets/daylight.bin',compressed)
