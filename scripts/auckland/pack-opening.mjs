// Optional network copies for the three large, stable first-view packets.
// Run only when their source surveys change. The local viewer, generators,
// offline reader and older published viewers keep the original scripts.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync,gzipSync} from 'node:zlib'

// Flat coordinate arrays dominate the guide. Keep every intervening byte,
// including UTF-8 street names, labels and the two different road lengths.
function guide(input){
  const out=Buffer.alloc(input.length*2)
  let at=0,pos=0
  function number(n){
    while(n>=128){out[pos++]=128|(n&127);n>>>=7}
    out[pos++]=n
  }
  function copy(end){
    number(end-at)
    input.copy(out,pos,at,end)
    pos+=end-at
  }
  // Latin-1 keeps match offsets in bytes. Leave quoted names unchanged.
  for(const match of input.toString('latin1').matchAll(/\[-?\d+(?:,-?\d+){3,}\]/g)){
    copy(match.index)
    const row=match[0].slice(1,-1).split(',').map(Number)
    number(row.length)
    for(let i=0;i<row.length;i++){
      const d=row[i]-(i<2?0:row[i-2])
      if(!Number.isInteger(d)||Math.abs(d)>1<<26)throw Error('Unexpected guide coordinate')
      number((d<<1)^(d>>31))
    }
    at=match.index+match[0].length
  }
  copy(input.length)
  return out.subarray(0,pos)
}

function freeways(data){
  const start=16+data.readUInt32LE(4),n=data.readUInt32LE(8)
  if(data.toString('ascii',0,4)!=='AKM1'||start+36*n!==data.length)throw Error('Unknown motorway format')
  const out=Buffer.from(data)
  for(let column=0;column<36;column++){
    let prev=0,delta=0
    for(let i=0;i<n;i++){
      const a=data[start+36*i+column],step=a-prev
      out[start+column*n+i]=step-delta
      delta=step
      prev=a
    }
  }
  return out
}

function iron(data){
  const n=(data.length-8)/4
  if(data.toString('ascii',0,4)!=='AHB1'||!Number.isInteger(n))throw Error('Unknown span format')
  const out=Buffer.from(data)
  for(let i=0,p=8;i<n;i++,p+=4){
    const g=data[p+1]
    out[8+i]=g
    out[8+i+n]=data[p]-g
    out[8+i+2*n]=data[p+2]-g
    out[8+i+3*n]=data[p+3]
  }
  return out
}

const dir=new URL('../../Auckland-data/',import.meta.url)
const records={}
mkdirSync(new URL('packed/',dir),{recursive:true})
for(const [name,pack] of Object.entries({guide,freeways,iron})){
  const text=readFileSync(new URL(name+'.js',dir),'ascii').trim()
  const prefix='globalThis.loadAuckland("'+name+'","'
  if(!text.startsWith(prefix)||!text.endsWith('");'))throw Error('Invalid source file '+name)
  const raw=gunzipSync(Buffer.from(text.slice(prefix.length,-3),'base64'))
  const packed=gzipSync(pack(raw),{level:9})
  const hash=createHash('sha256').update(packed).digest('hex')
  const path='packed/'+name+'-'+hash+'.bin'
  records[name]={hash,size:packed.length,raw:raw.length}
  writeFileSync(new URL(path,dir),packed)
  console.log(path,packed.length)
}
const comment='// Optional Pages copies from scripts/auckland/pack-opening.mjs. Keep the matching survey scripts.\n'
writeFileSync(new URL('../../src/auckland/packet-data.js',import.meta.url),
  comment+'export const packets='+JSON.stringify(records,null,2)+'\n')
console.log('Verify the original bytes with node test/startup-packets.mjs')
