// Encode the three measured surface channels together without chroma
// subsampling. Height starts as 16-bit data and needs a material-specific range.
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {mkdir} from 'node:fs/promises'
const source=process.argv[2]
if(!source)throw Error('Supply the directory containing the four Poly Haven source maps')
const destination=process.argv[3]||'public/assets/detail'
await mkdir(destination,{recursive:true})
const size='2048x2048',n=2048**2
function read(path,format,depth=8){
  const bytes=execFileSync('magick',[join(source,path),'-depth',String(depth),'-endian','LSB',format+':-'],{maxBuffer:n*5})
  const expected=n*(format==='gray'?1:3)*depth/8
  if(bytes.length!==expected)throw Error('Expected 2K image in '+path)
  return bytes
}
for(const id of ['bark','road']){
  const wood=id==='bark'
  const height=read(id+'-disp.png','gray',16)
  const detail=wood?read('bark_ao.jpg','gray'):read('road-arm.jpg','rgb')
  const bytes=Buffer.allocUnsafe(3*n)
  const unorm=x=>Math.min(255,Math.max(0,Math.round(x*255)))
  for(let i=0;i<n;i++){
    const h=height.readUInt16LE(2*i)/65535
    bytes[3*i]=wood?detail[i]:detail[3*i]
    bytes[3*i+1]=unorm(wood?(h-.61)/.08:(h-.1)/.6)
    bytes[3*i+2]=wood?detail[i]:detail[3*i+1]
  }
  execFileSync('magick',['-size',size,'-depth','8','rgb:-','-sampling-factor','4:4:4',
    '-quality',wood?'91':'90',join(destination,id+'_surface.jpg')],{input:bytes})
}
