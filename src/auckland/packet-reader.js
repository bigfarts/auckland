import {packets} from './packet-data.js'

// Restore exactly the original JSON bytes. Keep punctuation, metadata
// and UTF-8 labels verbatim. Only flat lists of integers were packed.
function guide(data,n){
  const out=new Uint8Array(n)
  let i=0,p=0
  function number(){
    let v=0
    for(let bits=0;bits<32&&i<data.length;bits+=7){
      const byte=data[i++]
      v|=(byte&127)<<bits
      if(byte<128)return v>>>0
    }
    throw Error('Invalid map integer')
  }
  while(i<data.length){
    const size=number()
    out.set(data.subarray(i,i+size),p)
    i+=size
    p+=size
    if(i===data.length)break
    const count=number()
    out[p++]=91 // [
    let x=0,z=0
    for(let j=0;j<count;j++){
      const v=number(),d=(v>>>1)^-(v&1)
      let a=j&1?(z+=d):(x+=d)
      if(j)out[p++]=44
      if(a<0){out[p++]=45;a=-a}
      let digits=1
      for(let limit=10;a>=limit;limit*=10)digits++
      p+=digits
      for(let k=p;digits;digits--){
        out[--k]=48+a%10
        a=Math.trunc(a/10)
      }
    }
    out[p++]=93 // ]
  }
  if(p!==n)throw Error('Incomplete map packet')
  return out
}

// Second differences down each byte column of the 36-byte stations.
// Never round a height, horizontal position or floating-point distance.
function freeways(data){
  const v=new DataView(data.buffer,data.byteOffset,data.byteLength)
  const start=16+v.getUint32(4,true),n=v.getUint32(8,true)
  if(start+36*n!==data.length)throw Error('Invalid motorway packet')
  const out=new Uint8Array(data.length)
  out.set(data.subarray(0,start))
  for(let column=0;column<36;column++){
    let value=0,step=0
    for(let i=0;i<n;i++){
      step=(step+data[start+column*n+i])&255
      value=(value+step)&255
      out[start+36*i+column]=value
    }
  }
  return out
}

// Keep the four full-resolution transfer channels for every vertex.
// Green and both chroma differences are independent byte planes.
function iron(data){
  const n=(data.length-8)/4,out=new Uint8Array(data.length)
  out.set(data.subarray(0,8))
  for(let i=0,p=8;i<n;i++,p+=4){
    const g=data[8+i]
    out[p]=g+data[8+i+n]
    out[p+1]=g
    out[p+2]=g+data[8+i+2*n]
    out[p+3]=data[8+i+3*n]
  }
  return out
}
const readers={guide,freeways,iron}

async function verified(response,{hash,size},arm,signal){
  const reader=response.body.getReader()
  const bytes=new Uint8Array(size)
  let n=0
  try{
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      if(n+value.length>size){
        reader.cancel().catch(()=>{})
        throw Error('Oversized survey packet')
      }
      bytes.set(value,n)
      n+=value.length
      arm()
    }
  }finally{reader.releaseLock()}
  if(n!==size)throw Error('Incomplete survey packet')
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  const actual=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
  if(actual!==hash)throw Error('Unexpected survey packet')
  signal.throwIfAborted()
  const plain=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const data=new Uint8Array(await new Response(plain).arrayBuffer())
  signal.throwIfAborted()
  return data
}

export function packet(path){
  if(!Object.hasOwn(packets,path)||!Object.hasOwn(readers,path)||
     !globalThis.crypto?.subtle||typeof DecompressionStream!=='function')return
  const info=packets[path]
  return {
    file:'packed/'+path+'-'+info.hash+'.bin',
    async read(response,arm,signal){
      const bytes=await verified(response,info,arm,signal)
      const raw=readers[path](bytes,info.raw)
      if(raw.length!==info.raw)throw Error('Unexpected survey length')
      // The archive already reads a Blob for each consumer on localhost.
      return new Blob([raw])
    }
  }
}
