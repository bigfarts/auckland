// Wilkinson Road industrial frontage, LINZ BA32 1000 4512. One perimeter
// spans the two halls and the low projecting cover. u follows the ramp.
// d points out of the loading wall toward SH1. Absolute heights NZVD2016.
import {laneStamp} from './architecture-plan-stamp.js'

export const loadingID=3917149
const path=[8339,6727,8107,6557,8053,6632,7906,6524,7960,6450,7580,6171,7816,5850,8543,6383]
const old=JSON.stringify([loadingID,path,298,97,97,14276556,6,1,0])
const revised=JSON.stringify([loadingID,path,298,59,103,14276556,6,1,0])
export const loadingPlan=r=>r?.[0]===loadingID&&JSON.stringify(r)===revised
export function registerLoading(r,roads){
  if(JSON.stringify(r)!==old)return false
  const road=(k,stamp)=>roads.some(row=>row[0]===k&&laneStamp(row)===stamp)
  if(!road(478029718,2098595776)||!road(1117498222,461946940))return false
  r[3]=59
  r[4]=103
  return true
}

// No old silhouette to remove. The entire archived 4_4 position stream,
// including the three adjoining buildings, must still match.
export function extraLoading(i,j,p,n,len,hash){
  if(i===4&&j===4&&n===104316&&len===138708&&hash(p,n,0,n)===1537306273)
    return JSON.parse(revised)
}

export const loadingAxis=[5558,5417.1,Math.atan2(53.3,72.7)]
const [x0,z0,theta]=loadingAxis
const c=Math.cos(theta),s=Math.sin(theta)
export const loadingXZ=(u,d)=>[x0+c*u-s*d,z0+s*u+c*d]
export const loadingUV=(x,z)=>[(x-x0)*c+(z-z0)*s,(z-z0)*c-(x-x0)*s]
export const wall=u=>-.726-.00418*(u-39.79)
export const split=39.79
export const rear=-39.84
export const corner=d=>94.09+.0976*d
export const ridge=u=>-21.19-.018*(u-63)
export const tall=(u,d)=>40.124-.00059*(u-63)-Math.abs(d-ridge(u))*.0176
export const low=(u,d)=>35.772-.00462*Math.abs(u-18)-.00176*Math.abs(d+21)
export const cover=(u,d)=>34.878-.00085*u-.04925*d
export const posts=[47.47,53.35,59.21,65.08]
export const dock=u=>8.32-.0841*(u-65.36)
export const vents=[[44.53,-24.33,41.44,1.01,1.02],[57.18,-23,41.18,1.42,2.03],[75.02,-22.94,41.19,1.42,2.03]]
export const stacks=[]
for(let i=0;i<5;i++)for(let j=0;j<3;j++)
  stacks.push([6.11+i*6.688-j*.089,-1.256-j*13.243-i*.028])
// The two 12 m objects along the low roof return as unclassified plant
// in both strips. They are below the fascia, not ordinary building wings.
export const service=[[6.51,18.8],[22.8,35.12]]
export function loadingColumn(x,z){
  const [u,d]=loadingUV(x,z)
  if(d>.08&&u>47&&u<65.5){
    const y=cover(u,d)
    return [y-.19,y]
  }
  if(u<split)return [0,d> -1.08?37.655:low(u,d)]
  return [0,d>wall(u)-.492&&d<=wall(u)?40.326:tall(u,d)]
}

const checked=new WeakMap()
export function loadingPage(s){
  if(s?.i!==4||s.j!==4||!s.b)return false
  if(!checked.has(s))checked.set(s,s.b.some(loadingPlan))
  return checked.get(s)
}
export function loadingPass(x,z,margin){
  const [u,d]=loadingUV(x,z)
  return d>(u<split?-.526-.0047*u:wall(u))+margin
}

// Hold the concrete loading pad at its laser level until the cut, then
// leave the shoulder to the independent, banked motorway surface.
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export const padHeight=(u,d)=>{
  const blend=ease((u-30)/11)
  return 29.811-.00065*Math.min(32,Math.max(u,0))-.0285*d+
    blend*(-.161+.005*d)+.048*ease((u-44)/17)-.139*ease((u-65)/26)
}
const limit=u=>u<0?9.38+.105*u:u<40?9.47+.064*u:u<51?12.07:12.07-.083*(u-51)
export function loadingGrade(s,x,z,h){
  const [u,d]=loadingUV(x,z)
  const w=Math.min(1,(u+18)/10,(102-u)/7,(d+6.3)/3.7,(limit(u)+1.15-d)/.84)
  if(w<=0||!loadingPage(s))return h
  return h+(padHeight(u,d)-.132-h)*w*w*(3-2*w)
}
export function loadingApron(g,tone,b,pad=0,page=null){
  if(!page){
    const r=b.size*.5+pad
    if(Math.abs(b.cx-5591)>r+50||Math.abs(b.cz-5446)>r+42)return
  }
  if(!loadingPage(page??b.region.at(x0,z0)))return
  g.save()
  g.transform(c,s,-s,c,x0-(page?.x??0),z0-(page?.z??0))
  g.fillStyle=tone
  g.beginPath()
  g.moveTo(-13.6,-3.1)
  for(const [u,d] of [[94.42,-3.3],[94.48,7.16],[78.31,8.48],[65.37,9.76],
    [44.74,10.173],[41.39,8.709],[13.061,7.31],[-13.56,5.68]])g.lineTo(u,d)
  g.closePath()
  g.fill()
  g.restore()
}
