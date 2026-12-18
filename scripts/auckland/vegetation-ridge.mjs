// Summarise the 12 m LiDAR canopy returns already in the landform pages
// for the outer 120 m terrain grid. Keep the four quadrants separate so
// an Auckland bush gully and the bare ridge beside it retain their shape.
import {readFileSync,readdirSync,writeFileSync,renameSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {crownSignal} from '../../src/auckland/vegetation-reflectance.js'

const base=fileURLToPath(new URL('../../Auckland-data/',import.meta.url))
const layers=join(base,'landform')
const read=path=>gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
const count=JSON.parse(read(join(base,'guide.js'))).cells.length
const bytes=Buffer.alloc(8+804*count)
bytes.write('VRG1')
bytes.writeUInt32LE(count,4)
const seen=new Set()
let occupied=0,clipped=0

function aggregate(i,j,ground,cover,pixels){
  const off=8+seen.size*804,id=i+'_'+j
  if(seen.has(id))throw Error('Duplicate sheet '+id)
  seen.add(id)
  bytes.writeInt16LE(i,off)
  bytes.writeInt16LE(j,off+2)
  // Invert the same two-dimensional difference as the relief worker.
  for(let z=0;z<=100;z++)for(let x=0;x<=100;x++){
    const k=x+101*z
    if(x)ground[k]+=ground[k-1]
  }
  for(let k=101;k<10201;k++)ground[k]+=ground[k-101]
  for(let z=0;z<20;z++)for(let x=0;x<20;x++){
    let amount=0,peak=0,sum=0,metres=0
    for(let u=x*5;u<x*5+5;u++)for(let v=z*5;v<z*5+5;v++){
      const h=cover[v*100+u]*.4
      if(h<1.2)continue
      const p=u+101*v,y=(ground[p+1]+ground[p+101])/64
      const rgb=pixels[v*100+u]
      if(y<.18||!crownSignal(rgb>>11<<3,(rgb>>5&63)<<2,(rgb&31)<<3,y,h))continue
      const density=Math.min(1,h*.246)
      peak=Math.max(peak,h)
      amount+=density
      sum+=h*density
      metres+=y*density
    }
    if(amount<1.83||peak<2.11)continue
    const density=Math.max(1,Math.round(7*amount/25))
    const h=Math.min(31,Math.round((.753*sum/amount+.441*peak+1.436)/1.179))
    // Store the stand's height correction relative to its supporting
    // large triangle. A couple of bytes put the treeline at the actual
    // elevation even when a 120 m triangle crosses a steep coastal slope.
    const k=(x>>1)*10+(z>>1)*1010
    const u=x%2 ? .75 : .25,v=z%2 ? .75 : .25
    const y=(u+v<=1?ground[k]*(1-u-v)+ground[k+10]*u+ground[k+1010]*v:
      ground[k+1020]*(u+v-1)+ground[k+10]*(1-v)+ground[k+1010]*(1-u))/32
    const residual=Math.round((metres/amount-y)/2)
    const t=off+4+x+z*20
    bytes[t]=h+32*density
    bytes.writeInt8(Math.max(-127,Math.min(127,residual)),t+400)
    occupied++
    if(Math.abs(residual)>127)clipped++
  }
}

for(const name of readdirSync(layers).filter(k=>/^-?\d+_-?\d+\.js$/.test(k)).sort()){
  const raw=read(join(layers,name))
  let k=4
  for(let m=0;m<raw.readUInt32LE(0);m++){
    const i=raw.readInt16LE(k),j=raw.readInt16LE(k+2),size=raw.readUInt32LE(k+4)
    const ground=new Int16Array(raw.buffer.slice(raw.byteOffset+k+8,raw.byteOffset+k+20410))
    const pixels=new Uint16Array(raw.buffer.slice(raw.byteOffset+k+30410,raw.byteOffset+k+50410))
    aggregate(i,j,ground,raw.subarray(k+20410,k+30410),pixels)
    k+=50410+size
  }
  if(k!==raw.length)throw Error('Unexpected landform format '+name)
}
if(seen.size!==count)throw Error('Missing terrain sheets')
const content='globalThis.loadAuckland("vegetation-ridge","'+gzipSync(bytes,{level:9}).toString('base64')+'");\n'
console.log({sheets:count,cells:count*100,quadrants:occupied,clipped,bytes:content.length})
if(!process.argv.includes('--dry')){
  const dest=join(base,'vegetation-ridge.js')
  writeFileSync(dest+'.new',content)
  renameSync(dest+'.new',dest)
}
