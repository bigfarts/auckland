// These inferred lower volumes have no independent LINZ or OSM building
// ID. Registration is conditional on the original host, neighbour, street
// canopy and the absence of any new plan inside the two measured gaps.
import {structureStamp} from './architecture-plan-stamp.js'
import {within} from './world-math.js'

export const podiumAdditions=[
  {host:3973249,stamp:2852802571,
    r:[-300003973249,[2522,11120,2744,11010,2744,11006,2742,11000,2583,10945],
      48,48,48,0x999890,5,1,0,'',[],[]]},
  {host:3973249,stamp:2441291061,
    r:[-301003973249,[2800,11026,2910,11246,2944,11112,2923,11066,2804,11020],
      37,129,129,0x9ca09e,5,3,0,'',[[139,[2836,11056,2907,11199,2930,11110,2915,11079]]],[]]}
]

const byId=new Map(podiumAdditions.map(site=>[site.r[0],site]))
export function podiumAddition(r){
  const site=byId.get(r[0])
  if(site&&structureStamp(r)===site.stamp&&JSON.stringify(site.r)===JSON.stringify(r))return site
}

function intersects(a,b){
  for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
    const x=a[i],z=a[i+1]
    if(within(b,x,z))return true
    const dx=a[j]-x,dz=a[j+1]-z
    for(let k=0,l=b.length-2;k<b.length;l=k,k+=2){
      const u=b[k],v=b[k+1]
      if(within(a,u,v))return true
      const du=b[l]-u,dv=b[l+1]-v,d=dx*dv-dz*du
      if(!d)continue
      const p=((u-x)*dv-(v-z)*du)/d,t=((u-x)*dz-(v-z)*dx)/d
      if(p>0&&p<1&&t>0&&t<1)return true
    }
  }
  return false
}

export function registerPodium(rows){
  const host=rows.find(r=>r[0]===3973249),west=rows.find(r=>r[0]===3973252)
  if(!host||structureStamp(host)!==989160159||host[3]!==79||host[10]?.length!==5||
     !west||structureStamp(west)!==1459321494)return
  for(const r of rows){
    if(byId.has(r[0]))return
    if(r===host||r===west||r[0]===-450283392)continue
    const a=r[1]
    if(a.every((v,k)=>k&1||v<2522)||a.every((v,k)=>k&1||v>2944)||
       a.every((v,k)=>!(k&1)||v<10945)||a.every((v,k)=>!(k&1)||v>11246))continue
    if(podiumAdditions.some(site=>intersects(site.r[1],a)))return
  }
  for(const site of podiumAdditions)rows.push(site.r.slice())
}
