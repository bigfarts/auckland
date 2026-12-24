// Only read the current sheet's joins. The packet indexes actual address
// points, so a changed number on the same street needs no copied label.
import {structureStamp} from './architecture-plan-stamp.js'
import {hasEntry} from './architecture-entrances.js'
import {parcelPages} from './architecture-parcel-data.js'

const cache=new WeakMap()
function page(s){
  if(cache.has(s))return cache.get(s)
  const data=parcelPages[s.i+'_'+s.j]
  if(!data){cache.set(s,null);return}
  const bytes=atob(data),sites=new Map()
  let k=0
  const byte=()=>bytes.charCodeAt(k++)
  const short=()=>(byte()|byte()<<8)<<16>>16
  while(k<bytes.length){
    let id=0,scale=1,v
    do{
      v=byte()
      id+=(v&127)*scale
      scale*=128
    }while(v>=128)
    id=id%2?-(id+1)/2:id/2
    const stamp=(byte()|byte()<<8|byte()<<16|byte()<<24)>>>0
    const face=byte()-1,count=face<0?1:byte(),points=[]
    for(let i=0;i<count;i++){
      const x=s.x+.1*short(),z=s.z+.1*short(),r=face<0?0:.01*short()
      points.push({x,z,r})
    }
    sites.set(id,{stamp,face,points})
  }
  cache.set(s,sites)
  return sites
}

// The measured quantity is a party line on this exact face. Inferred
// thresholds can still move within their own bays to fit the grade.
export function parcelFront(world,m,f,lines,addresses){
  const data=page(m.s)?.get(m.id)
  if(!data||data.stamp!==structureStamp(m.r))return
  const e=f.front,{face,points}=data
  if(face>=0&&(lines[face]!==e||hasEntry(m)||f.court||f.wing))return
  let l=-e.w*.5
  const homes=[]
  for(const {x,z,r} of points){
    let number
    for(const a of addresses(world,x,z,.14)){
      if(a.street!==f.street||Math.abs(a.x-x)>.03||Math.abs(a.z-z)>.03)continue
      if(number&&number!==a.number)return
      number=a.number
    }
    if(!number)return
    if(face<0)return {number}
    if(r-l<3.2||r-l>12.81||homes.some(h=>h.number===number))return
    homes.push({number,t:(l+r)*.5,r})
    l=r
  }
  if(homes.length>=2&&homes.length<=12&&Math.abs(l-e.w*.5)<.078)return {homes}
}
