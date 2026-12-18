// A profile is shared by the street geometry and the distant envelope.
// Entries store the positions of the original (pre-profile) AKV2 spans
// followed by a rounded fit and a compact copy of the measured contour.
import {foldPages} from './architecture-fold-pages.js'
import {shapeHash} from './architecture-clearance.js'

export const ridgeProfiles=new Map()
for(const page of Object.values(foldPages)){
  for(let k=2;k<page.length;k++){
    const [,,,params,r]=page[k]
    ridgeProfiles.set(r[0],{params,r})
  }
}

export function oldFolds(i,j,p,n,size,prior){
  const page=foldPages[i+'_'+j]
  if(!page||page[0]!==n||page[1]!==size)return prior
  let rows
  for(let k=2;k<page.length;k++){
    const [first,count,digest,,r]=page[k],end=first+count
    if(!count||end>n||shapeHash(p,n,first,count)!==digest)continue
    if(prior?.some(q=>q.first<end&&q.end>first))continue
    rows??=prior?.slice()||[]
    rows.push({first,end,r})
  }
  return rows?rows.sort((x,y)=>x.first-y.first):prior
}

const fraction=x=>x-Math.floor(x)
// A shared residential block can supply a measured section directly.
export function ridgePlan(m,wall,peak,section=null){
  const measured=section?{params:section,r:m.r}:ridgeProfiles.get(m.id)
  if(!measured)return
  const {params,r}=measured,live=m.r
  // A later release of the measured footprint has priority.
  if(live!==r){
    if(live[10]?.length||live[11]?.length||r[1].length!==live[1].length)return
    for(const i of [2,3,4,6,8])if(live[i]!==r[i])return
    for(let k=0;k<r[1].length;k++)if(r[1][k]!==live[1][k])return
  }
  const [angle,period,shift,steep,kind]=params
  const pitch=period*.001,short=steep*.001
  const nx=Math.cos(angle*.00001),nz=Math.sin(angle*.00001)
  const rise=peak-wall
  if(rise<.15||rise>pitch*.44)return
  // u runs along a crease. v is the distance from its peak, measured
  // across the roof. The short side faces towards increasing v.
  const turn=shift*.001
  const u=(x,z)=>(x-m.x)*nz-(z-m.z)*nx
  const v=(x,z)=>(x-m.x)*nx+(z-m.z)*nz+turn
  const point=(along,y,cross)=>[m.x+nz*along+nx*(cross-turn),y,m.z-nx*along+nz*(cross-turn)]
  const nursery=kind===1||kind===2,round=kind===2
  const chords=round?8:2
  const heights=round?Array.from({length:9},(_,k)=>wall+rise*Math.sqrt(k*(8-k))/4):null
  const top=d=>{
    if(!round){
      const t=fraction(d/pitch)
      return wall+rise*Math.max(1-t/short,1-(1-t)/(1-short))
    }
    const t=fraction(d/pitch+.5)*8
    const a=Math.min(7,Math.floor(t))
    return heights[a]+(heights[a+1]-heights[a])*(t-a)
  }
  function creases(lo,hi){
    const result=[]
    for(let j=Math.floor(lo/pitch);j<=Math.floor(hi/pitch);j++){
      for(let k=0;k<chords;k++){
        const d=pitch*(j+(round?k/8:k*short))
        if(d>lo+.00001&&d<hi-.00001)result.push(d)
      }
    }
    return result
  }
  const bends=e=>{
    const l=v(e.x,e.z),r=v(e.u,e.v)
    const ds=creases(Math.min(l,r),Math.max(l,r))
    if(r<l)ds.reverse()
    return [0,...ds.map(d=>(d-l)/(r-l)),1]
  }
  const h=(x,z)=>top(v(x,z))
  return Object.assign(h,{u,v,point,top,creases,bends,wall,peak,rise,chords,nx,nz,
    pitch,short,round,nursery,clerestory:kind===3,folded:true,style:2,skin:'roof'})
}
