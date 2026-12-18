// Summarise the classified crown area in each 60 m cell. At several
// kilometres the renderer uses a stand surface, without per-tree data.
// Separate autumn and coastal-flowering fractions fit in one byte.
// This summarises the output of scripts/auckland/outlook.mjs. The
// viewer reads the complete packaged table once at startup.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {join} from 'node:path'

const folder='Auckland-data/outlook'
const pages=readdirSync(folder).filter(f=>/^-?\d+_-?\d+\.js$/.test(f)).sort()
const out=Buffer.alloc(8+404*pages.length)
out.write('AKS1')
out.writeUInt32LE(pages.length,4)
let offset=8,trees=0,changed=0
for(const file of pages){
  const [i,j]=file.split('.')[0].split('_').map(Number)
  const src=readFileSync(join(folder,file),'utf8').split('"')[3]
  const b=gunzipSync(Buffer.from(src,'base64'))
  const count=b.readUInt32LE(8)
  if(b.toString('ascii',0,4)!=='AKV2'||b.length<16+14*count)throw Error(file)
  const cover=new Float32Array(400),deciduous=new Float32Array(400),flowering=new Float32Array(400)
  for(let s=16,k=0;k<count;k++,s+=14){
    const x=Math.max(0,Math.min(19,Math.floor((b.readUInt16LE(s)-1200)/3000)))
    const z=Math.max(0,Math.min(19,Math.floor((b.readUInt16LE(s+2)-1200)/3000)))
    const cell=x+20*z,kind=b[s+11]
    const h=b[s+6]*.25,r=Math.sqrt(b[s+7]*b[s+8])*.1
    const w=r*(.65*h+.7*r)
    cover[cell]+=w
    if(kind===1||kind===6)deciduous[cell]+=w
    if(kind===9)flowering[cell]+=w
  }
  trees+=count
  out.writeInt16LE(i,offset)
  out.writeInt16LE(j,offset+2)
  for(let k=0;k<400;k++){
    const scale=15/(cover[k]+12)
    const code=Math.round(deciduous[k]*scale)|(Math.round(flowering[k]*scale)<<4)
    out[offset+4+k]=code
    if(code)changed++
  }
  offset+=404
}
const bytes=gzipSync(out,{level:8,mtime:0})
writeFileSync(process.argv[2]||'public/assets/groves/seasons.bin',bytes)
console.log(pages.length,'sheets',trees,'canopy records',changed,'cells with seasonal colour',bytes.length,'bytes')
