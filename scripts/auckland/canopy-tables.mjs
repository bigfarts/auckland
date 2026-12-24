import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {regionalHabits,keepsLeaves} from '../../src/auckland/vegetation-spread.js'
import {readCanopyChanges} from '../../src/auckland/canopy-changes.js'

export const groves=fileURLToPath(new URL('../../public/assets/groves/',import.meta.url))
const folder=fileURLToPath(new URL('../../Auckland-data/outlook/',import.meta.url))
export const pages=readdirSync(folder).filter(f=>/^-?\d+_-?\d+\.js$/.test(f)).sort().map(f=>f.slice(0,-3))

export function loadChanges(dir=groves){
  const path=join(dir,'changes.bin')
  return existsSync(path)?readCanopyChanges(gunzipSync(readFileSync(path))):new Map()
}

export function treePage(id){
  const src=readFileSync(join(folder,id+'.js'),'utf8').split('"')[3]
  const b=gunzipSync(Buffer.from(src,'base64'))
  const end=16+14*b.readUInt32LE(8)
  if(b.toString('ascii',0,4)!=='AKV2'||b.length<end||
    b.readInt16LE(4)+'_'+b.readInt16LE(6)!==id)throw Error('Invalid outlook sheet '+id)
  return new DataView(b.buffer,b.byteOffset,end)
}

// At several kilometres the renderer uses a stand surface and a
// classified area fraction for each 60 m cell. Its seasonal table and
// mid-range trees must come from the same effective rows.
export function seasonalTable(){
  const out=Buffer.alloc(8+404*pages.length)
  out.write('AKS1')
  out.writeUInt32LE(pages.length,4)
  const offsets=new Map(pages.map((key,n)=>[key,8+404*n]))
  let trees=0,changed=0
  function record(id,view){
    const offset=offsets.get(id)
    if(!offsets.delete(id))throw Error('Unexpected tree sheet '+id)
    const count=view.getUint32(8,true)
    const b=Buffer.from(view.buffer,view.byteOffset,view.byteLength)
    const habits=regionalHabits(b.readInt16LE(4),b.readInt16LE(6))
    const cover=new Float32Array(400),deciduous=new Float32Array(400),flowering=new Float32Array(400)
    for(let s=16,k=0;k<count;k++,s+=14){
      const x=Math.max(0,Math.min(19,Math.floor((b.readUInt16LE(s)-1200)/3000)))
      const z=Math.max(0,Math.min(19,Math.floor((b.readUInt16LE(s+2)-1200)/3000)))
      const cell=x+20*z,kind=b[s+11]
      const h=b[s+6]*.25,r=Math.sqrt(b[s+7]*b[s+8])*.1
      const w=r*(.65*h+.7*r)
      cover[cell]+=w
      const evergreen=kind===1&&habits&&keepsLeaves(habits,b.readUInt16LE(s)-1200,b.readUInt16LE(s+2)-1200,
        b[s+6],b[s+7],b[s+8])
      if(kind===1&&!evergreen||kind===6)deciduous[cell]+=w
      if(kind===9)flowering[cell]+=w
    }
    trees+=count
    b.copy(out,offset,4,8)
    for(let k=0;k<400;k++){
      const scale=15/(cover[k]+12)
      const code=Math.round(deciduous[k]*scale)|(Math.round(flowering[k]*scale)<<4)
      out[offset+4+k]=code
      if(code)changed++
    }
  }
  function finish(){
    if(offsets.size)throw Error('Missing canopy sheets')
    const bytes=gzipSync(out,{level:8,mtime:0})
    console.log(pages.length,'sheets',trees,'canopy records',changed,'cells with seasonal colour',bytes.length,'bytes')
    return bytes
  }
  return {record,finish}
}
