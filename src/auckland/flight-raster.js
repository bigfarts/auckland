// Cloud Optimized GeoTIFF reader for exactly the Auckland 2024–25 RGB
// collection. Its 512 px lossless WebP tiles are independently decodable.
// No API token, catalog request, full-scene fetch or reprojection is needed.
import {bounds,coverage} from './flight-area-data.js'

export const pitch=.075
const size=512,cols=6400,rows=9600
const data=atob(coverage)
const [left,top,width,height]=bounds
const bands=['AY','AZ','BA','BB','BC']
const two=n=>String(n).padStart(2,'0')
export const flightCollection='auckland_2024_0.075m'
const BASE='https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/'+flightCollection+'/rgb/2193/'

// A local measurement is valid only for its own image collection, tile
// and layout of compressed blocks. Do not add requests for this check.
export function flightEdition(key,spans,collection=flightCollection){
  if(!key||spans?.length!==247)return
  let h=2166136261
  const add=n=>{h=Math.imul(h^n,16777619)}
  for(const c of collection+'/'+key)add(c.charCodeAt(0))
  for(const [offset,size] of spans){add(offset);add(size)}
  return h>>>0
}

export function flightSheet(i,j){
  const u=i-left,v=j-top,k=u+width*v
  if(u<0||u>=width||v<0||v>=height||!(data.charCodeAt(k>>3)&(1<<(k&7))))return
  const a=Math.floor(i/50),b=Math.floor(j/50)
  return bands[b+2]+(a+32)+'_1000_'+two(j-b*50+1)+two(i-a*50+1)
}

// The east edge occupies half a block and the south edge three quarters.
// Pick contiguous *real* intervals straddling the focus, including across
// the 480 × 720 m survey boundaries. Equal width strides there lose 19.2 m.
function intervals(at,extent,count){
  const sheet=Math.floor(at/extent)
  const list=[]
  for(let s=sheet-1;s<=sheet+1;s++){
    for(let t=0;t*size<extent;t++){
      const a=s*extent+t*size,b=Math.min(a+size,(s+1)*extent)
      if(a<=at+count*size&&b>=at-count*size)list.push({s,t,a,b})
    }
  }
  let best=-Infinity,first=0
  for(let i=0;i<=list.length-count;i++){
    const d=Math.min(at-list[i].a,list[i+count-1].b-at)
    if(d>best){first=i;best=d}
  }
  return list.slice(first,first+count)
}

export function flightWindow(x,z,count){
  if(count!==2&&count!==3)return
  if(!Number.isFinite(x)||!Number.isFinite(z)||Math.max(Math.abs(x),Math.abs(z))>180000)return
  const east=intervals(x/pitch,cols,count),south=intervals((z+26400)/pitch,rows,count)
  const u=east[0].a,v=south[0].a
  const blocks=[]
  for(const row of south)for(const col of east){
    const key=flightSheet(col.s,row.s)
    if(!key)continue
    const index=row.t*13+col.t
    blocks.push({key,index,id:key+'/'+index,i:col.s,j:row.s,row:row.t,
      x:col.a-u,y:row.a-v,w:col.b-col.a,h:row.b-row.a})
  }
  return {id:u+'_'+v,x:u*pitch,z:v*pitch-26400,w:east.at(-1).b-u,h:south.at(-1).b-v,blocks}
}

function ensure(ok){
  if(!ok)throw Error('Unexpected Auckland imagery format')
}

export function flightDirectory(bytes,i,j){
  const file=new DataView(bytes)
  const short=p=>file.getUint16(p,true),word=p=>file.getUint32(p,true),real=p=>file.getFloat64(p,true)
  ensure(word(0)===0x2a4949)
  const offset=word(4),count=short(offset),tags=new Map()
  ensure(count>10&&count<128)
  for(let k=0;k<count;k++){
    const p=offset+2+k*12
    tags.set(short(p),[short(p+2),word(p+4),word(p+8)])
  }
  function tag(id,n=1,type){
    const value=tags.get(id)
    ensure(value&&value[1]===n&&(type?value[0]===type:value[0]===3||value[0]===4))
    return value[2]
  }
  ensure(tag(256)===cols&&tag(257)===rows&&tag(259)===50001&&tag(262)===2&&tag(277)===4)
  ensure(tag(322)===size&&tag(323)===size)
  const scale=tag(33550,3,12),tie=tag(33922,6,12)
  ensure(Math.abs(real(scale)-pitch)<1e-8&&Math.abs(real(scale+8)-pitch)<1e-8)
  ensure(real(tie)===0&&real(tie+8)===0)
  ensure(Math.abs(real(tie+24)-(1756000+i*480))<.002)
  ensure(Math.abs(real(tie+32)-(5919600+26400-j*720))<.002)
  const start=tag(324,247,4),length=tag(325,247,4)
  const spans=[]
  for(let k=0;k<247;k++){
    const a=word(start+k*4),n=word(length+k*4)
    ensure((!a&&!n)||(a>=4096&&n>=25&&n<2**20&&a+n<2**30))
    spans.push([a,n])
  }
  return spans
}

async function request(key,start,length,signal,stats){
  stats.requests++
  const response=await fetch(BASE+key+'.tiff',{
    mode:'cors',priority:'low',credentials:'omit',referrerPolicy:'no-referrer',
    signal,headers:{Range:'bytes='+start+'-'+(start+length-1)}
  })
  // Refuse a full file when a proxy does not honour a single range.
  if(response.status!==206||Number(response.headers.get('Content-Length'))!==length){
    response.body?.cancel().catch(()=>{})
    throw Error('Auckland aerial range unavailable')
  }
  const bytes=await response.arrayBuffer()
  ensure(bytes.byteLength===length)
  stats.bytes+=length
  return bytes
}

export function strips(blocks,directory){
  const groups=[]
  for(const b of blocks){
    const [a,n]=directory.get(b.key)[b.index]
    if(!n)continue
    const end=a+n,prior=groups.at(-1)
    // The COG generally has just an eight-byte gap between neighbours.
    // Never bulk-read unrelated tiles, even on a revised source layout.
    if(prior&&prior.key===b.key&&prior.row===b.row&&a>=prior.end&&a-prior.end<=32){
      prior.tiles.push({b,a,n})
      prior.end=end
    }else groups.push({key:b.key,row:b.row,a,end,tiles:[{b,a,n}]})
  }
  return groups
}

async function parallel(jobs,run){
  let next=0
  async function worker(){
    while(next<jobs.length)await run(jobs[next++])
  }
  const results=await Promise.allSettled([worker(),worker()])
  const error=results.find(r=>r.status==='rejected')
  if(error)throw error.reason
}

function cached(map,key,value,limit){
  map.delete(key)
  map.set(key,value)
  if(map.size>limit)map.delete(map.keys().next().value)
}

export class FlightImages{
  constructor(){
    this.directories=new Map()
    this.images=new Map()
    this.stats={requests:0,bytes:0,hits:0,blocks:0}
  }
  async load(area,signal){
    const blocks=area.blocks.filter(b=>!this.images.has(b.id))
    this.stats.hits+=area.blocks.length-blocks.length
    const needed=new Map()
    for(const b of blocks)if(!this.directories.has(b.key))needed.set(b.key,b)
    await parallel([...needed.values()],async ({key,i,j})=>{
      const data=await request(key,0,8192,signal,this.stats)
      cached(this.directories,key,flightDirectory(data,i,j),36)
    })
    signal.throwIfAborted()
    const rows=strips(blocks,this.directories)
    const result=new Map()
    for(const b of area.blocks){
      const file=this.images.get(b.id)
      if(file){
        cached(this.images,b.id,file,24)
        result.set(b.id,file)
      }
    }
    await parallel(rows,async ({key,a,end,tiles})=>{
      const data=await request(key,a,end-a,signal,this.stats)
      for(const t of tiles){
        const bytes=new Uint8Array(data,t.a-a,t.n)
        // A partial or misdirected byte range cannot be passed to the
        // decoder. This collection uses the simple lossless WebP layout.
        const header=new DataView(data,t.a-a,t.n)
        ensure(header.getUint32(0)===0x52494646&&header.getUint32(4,true)===t.n-8&&
          header.getUint32(8)===0x57454250&&header.getUint32(12)===0x5650384c&&header.getUint8(20)===47)
        const frame=header.getUint32(21,true)
        ensure((frame&16383)===511&&((frame>>>14)&16383)===511)
        const file=new Blob([bytes],{type:'image/webp'})
        cached(this.images,t.b.id,file,24)
        result.set(t.b.id,file)
        this.stats.blocks++
      }
    })
    signal.throwIfAborted()
    return result
  }
}
