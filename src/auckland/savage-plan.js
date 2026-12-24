// Takaparawhau. Metres from the mausoleum, v towards the pool.
// The same rectangles describe the steps for walking, paving and drawing.
// Source sheet and control points in scripts/auckland/savage-memorial.md.
import {clamp} from './world-math.js'

export const savageID=4034989
export const siteX=6812.045,siteZ=-1094.75,yaw=-.175
const c=Math.cos(yaw),s=-Math.sin(yaw)
export const atSavage=(x,z,r=0)=>Math.abs(x-6808)<58+r&&Math.abs(z+1079)<46+r
export const onSite=(x,z)=>[(x-siteX)*c+(z-siteZ)*s,(z-siteZ)*c-(x-siteX)*s]
export const inWorld=(u,v)=>[siteX+c*u-s*v,siteZ+s*u+c*v]
export function savagePond(x,z){
  if(!atSavage(x,z))return false
  const [u,v]=onSite(x,z)
  return Math.abs(u)<1&&Math.abs(v-26.63)<1
}
export const water={half:3.8,near:14.75,far:38.51,y:30.215}
export const court=30.33,front=30.93
export const wing=u=>5.09-.00678*(u*u-100)
export const beds=[[14.12,25.53],[27.91,39.32]]
// Shallow recesses along the east and west garden walks.
export const niche={u:48.75,v:14.8,angle:1.163,y:30.56}
const tx=Math.cos(niche.angle),tz=Math.sin(niche.angle)
function seatCoordinates(u,v){
  const x=u-niche.u,z=v-niche.v
  return [Math.abs(tx*x+tz*z),tx*z-tz*x]
}

export const lawn=v=>30.36+1.196*clamp((v-43.07)/4.6,0,1)

// One half of the symmetric axial route. A short transverse flight on
// each side of the plinth connects the lower and upper stair landings.
export const slabs=[]
function pad(l,r,a,d,y,step=false){
  slabs.push({l,r,a,d,y,step})
}
function flight(l,r,a,d,y,top,count,across=false){
  for(let k=0;k<count;k++){
    const lo=k/count,hi=(k+1)/count
    const h=y+(top-y)*(y>top?lo:hi)
    if(across)pad(l+(r-l)*lo,l+(r-l)*hi,a,d,h,true)
    else pad(l,r,a+(d-a)*lo,a+(d-a)*hi,h,true)
  }
}
flight(0,1.87,-22.43,-21.23,32.41,32.86,3)
for(let k=0;k<14;k++){
  const next=-21.23+.515*(k+1)
  pad(0,1.87,-21.23+.515*k,next,32.86+(k+1)*.02,true)
}
flight(0,1.87,-14.02,-12.94,33.14,33.55,3)
pad(0,1.87,-12.94,-10.51,33.55)
flight(1.87,3.32,-12.94,-10.51,33.55,34.05,4,true)
pad(3.32,6.51,-12.94,-11.43,34.05)
flight(3.32,6.51,-11.43,-10.51,34.05,34.46,3)
pad(0,9.78,-10.51,-4.36,34.46)
pad(4,6.23,-4.36,-1.08,34.46)
flight(6.23,7.42,-3.42,-1.08,34.46,33.99,3,true)
pad(7.42,9.78,-3.42,-1.08,33.99)
flight(7.42,9.78,-1.08,2.19,33.99,32.1,12)
pad(7.42,9.78,2.19,4.49,32.1)
flight(6.21,7.42,2.19,4.49,31.61,32.1,4,true)
pad(4,6.21,2.19,4.49,31.61)
flight(4,6.95,4.49,5.83,31.61,front,4)
pad(0,4,4.22,5.83,front)
pad(0,10,5.83,8.49,front)
pad(6.95,10,5.09,5.83,front)
flight(0,7.28,8.49,10.49,front,court,4)
pad(0,7.04,10.49,water.near,court)
pad(water.half,7.04,water.near,water.far,court)
pad(0,7.04,water.far,43.05,court)
for(let i=0;i<3;i++){
  const a=43.05+i*3.09,y=court+i*.59
  flight(3.85,7.52,a,a+1.32,y,y+.59,4)
  pad(3.85,7.52,a+1.32,i===2?50.79:a+3.09,y+.59)
}
pad(4.11,7.52,50.79,53.52,32.1)
flight(2.83,4.11,50.79,53.52,32.86,32.1,5,true)
pad(0,2.83,50.79,54.21,32.86)

export function savageFloor(x,z){
  const [side,v]=onSite(x,z),u=Math.abs(side)
  if(u>39&&u<57){
    const [t,w]=seatCoordinates(u,v)
    return t<=5.81&&w>-.3&&w<=1.43?niche.y:null
  }
  if(u>10){
    if(u<=28&&v>=wing(u)+1.34&&v<wing(u)+3.44)return front
    return null
  }
  if(u<3.85&&v>=43.05&&v<49.58)return lawn(v)
  for(const p of slabs)if(u>=p.l&&u<=p.r&&v>=p.a&&v<=p.d)return p.y
  return null
}

// A 1 m terrain mesh cannot resolve the 3 m garden wall. Tuck the earth
// underneath the slab skirts and drop the former pond bed below water.
// Blend back to surveyed grass outside the staircases, including seams.
export function savageGrade(x,z,h){
  const [side,v]=onSite(x,z),u=Math.abs(side)
  if(u>39&&u<57&&v>3&&v<26){
    const [t,w]=seatCoordinates(u,v)
    const d=Math.max(t-5.81,-.3-w,w-1.43,0)
    return Math.min(h,niche.y-.248+(h-niche.y+.248)*clamp((d-1.417)/1.583,0,1))
  }
  if(v< -25||v>57||u>31)return h
  if(u>11.5&&(v< -2||v>12))return h
  const q=Math.max(0,u-10,v-54.2,-22.43-v)
  let top=h
  if(q<2.6)for(const p of slabs){
    const dist=Math.max(p.l-u,u-p.r,p.a-v,v-p.d,0)
    if(dist<2.6){
      const bevel=p.step?.332:.235
      const y=p.y-bevel+.086*dist
      top=Math.min(top,y+(h-y)*clamp((dist-1.457)/1.143,0,1))
    }
  }
  if(v>=42.97&&v<51.5&&u<4.4)top=Math.min(top,lawn(v)-.27)
  if(v>12&&v<41&&u<6){
    const d=Math.max(u-water.half,water.near-v,v-water.far)
    top=Math.min(top,water.y-.251+clamp(d-.9,0,1.13)*.18)
  }
  if(u>7.58&&u<30.8){
    const d=Math.max(v-wing(u)-3.44,wing(u)-v,u-28,10-u,0)
    if(d<2.6)top=Math.min(top,front-.28+(h-front+.28)*clamp((d-1.76)/.84,0,1))
  }
  return top
}

export function savageBlocked(x,z,r){
  const [side,v]=onSite(x,z),u=Math.abs(side)
  const within=(l,h,a,d)=>u>=l-r&&u<=h+r&&v>=a-r&&v<=d+r
  if(within(0,4,-4.36,4.22)||within(0,water.half,water.near,water.far))return true
  if(within(4,7.42,-1.08,2.19)||within(6.23,9.78,-4.36,-3.42))return true
  if(within(7.52,9.33,42.99,53.55)||within(0,4.11,49.58,50.79))return true
  if(within(6.95,9.94,4.49,5.09)||within(9.77,10.07,-10.51,5.09))return true
  if(u>=10-r&&u<28+r&&v>wing(u)-.63-r&&v<wing(u)+1.44+r)return true
  if(u>39&&u<57){
    const [t,w]=seatCoordinates(u,v)
    return t<=5.81+r&&w>-.59-r&&w<.03+r
  }
  for(const [a,d] of beds)if(within(7.26,8.94,a,d))return true
  return false
}

// Supersede just the original five wall runs and four box-hedge rings.
// Leave the continuation of the public walk and boundary shrubbery.
const starts=new Set([80101086,81650918,81050945,81941031,80321000,79641418,79881282,81481311,81241446])
export const savageLine=(tile,p)=>tile.i===5&&tile.j===-1&&starts.has(p[0]*10000+p[1])
export const savagePath=id=>id>=128209728&&id<=128209730||id>=1416217073&&id<=1416217088||
  id>=1416217106&&id<=1416217121||id>=1416217130&&id<=1416217135

export function savagePaving(g,b){
  if(!atSavage(b.cx,b.cz,b.size*.5+2))return
  g.save()
  g.transform(c,s,-s,c,siteX,siteZ)
  g.fillStyle='#00ff00'
  for(const sign of [-1,1]){
    for(const {l,r,a,d} of slabs)g.fillRect(sign*l,a,sign*(r-l),d-a)
    g.fillRect(0,water.near,sign*water.half,water.far-water.near)
    for(let i=10;i<28;i++)g.fillRect(i*sign,wing(i+.5),sign,3.44)
    g.save()
    g.transform(tx,sign*tz,-sign*tz,tx,sign*niche.u,niche.v)
    g.fillRect(-5.81,-.3,11.62,1.73)
    g.restore()
  }
  g.restore()
}
