// Storeys set back on several sides. Keep the ground-floor outline and
// its access coordinates intact. Load only the current 1200 metre sheet.
import {setbacks} from './architecture-setback-data.js'
import {tierStamp} from './architecture-tier-plan.js'
import {pitchStamp} from './architecture-hips.js'
import {measuredHeight} from './architecture-ridges.js'
import {nearSegment} from './world-math.js'

const cache=new Map(),packed=new WeakMap()

export function setbackProfile(id,key,base,stamp,original,shapeHash,kind,shape,angle,upper,lower,ring){
  // The lower skirt can have as many as three independent ridges.
  function surface(wall,data){
    if(!data.length||data[0]===0)return {wall:.1*wall,peak:.1*wall,survey:null}
    const survey=[angle]
    let peak=wall
    for(let j=0;j<data.length;j+=5){
      peak=Math.max(peak,data[j+1])
      survey.push(data[j],data[j+1]-wall,data[j+2],data[j+3],data[j+4])
    }
    return {wall:.1*wall,peak:.1*peak,survey}
  }
  return {id,key,base,stamp,original,packed:shapeHash,kind,n:1,shape,ring,
    high:surface(upper[0],upper.slice(1)),low:surface(lower[0],lower.slice(1))}
}

export function setbackRows(i,j){
  const key=i+'_'+j
  const payload=setbacks[key]
  if(!payload)return
  if(cache.has(key))return cache.get(key)
  const raw=atob(payload)
  let k=0
  const read=()=>raw.charCodeAt(k++)
  const short=()=>(read()|read()<<8)<<16>>16
  const word=()=>(read()|read()<<8|read()<<16|read()<<24)>>>0
  const roof=count=>{
    const out=[read()]
    for(let w=0;w<count;w++)out.push(read()<<24>>24,read(),short(),short(),short())
    return out
  }
  const page=new Map()
  while(k<raw.length){
    const id=word(),anchor=short()*32768+short(),base=short()
    const stamp=short(),original=word(),hash=word(),format=read(),angle=short()
    const high=roof(format>>4&1),low=roof(format>>2&3)
    const ring=Array.from({length:2*read()},short)
    page.set(id,setbackProfile(id,anchor,base,stamp,original,hash,1+(format&1),
      1+(format>>1&1),angle,high,low,ring))
  }
  if(cache.size>=16)cache.delete(cache.keys().next().value)
  cache.set(key,page)
  return page
}

// A reconstructed skyline row carries its own validated AKV2 checksum.
// At walking distance verify the original ring, height and roof stamp.
export function bindSetback(r,q){
  packed.set(r,q.packed)
}
export function setbackRecord(m,outline){
  const {s,r}=m
  if(!s||r[7]!==1||r[0]<=0)return
  const row=(s.setbackRecords??setbackRows(s.x/1200,s.z/1200))?.get(r[0])
  if(!row||row.base!==r[2]||tierStamp(outline,s)!==row.stamp)return
  if(packed.get(r)!==row.packed&&(r[10]?.length||r[11]?.length||r[14]?.length||pitchStamp(r)!==row.original))return
  return row
}

export function setbackRing(row,outline){
  let u=Infinity,v=Infinity
  for(const [x,z] of outline){u=Math.min(u,x);v=Math.min(v,z)}
  const path=[]
  for(let i=0;i<row.ring.length;i+=2)path.push([u+.01*row.ring[i],v+.01*row.ring[i+1]])
  return path
}

export function setbackHeight(row,outline){
  const lo=row.low
  return lo.survey?measuredHeight(lo.survey,outline,lo.wall):()=>lo.wall
}

// The upper wall has no shared seam with the footprint. Keep a flue on
// its measured side of the wall, and away from the change in elevation.
export function setbackDistance(path,x,z){
  let inside=false,d=Infinity
  for(let i=0,j=path.length-1;i<path.length;j=i++){
    const [a,b]=path[j],[u,v]=path[i]
    if((b>z)!==(v>z)&&x<a+(z-b)*(u-a)/(v-b))inside=!inside
    d=Math.min(d,nearSegment(x,z,a,b,u,v))
  }
  return Math.sqrt(d)*(inside?1:-1)
}
