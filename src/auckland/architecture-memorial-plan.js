// Auckland Domain, Court of Honour. Local u runs west and v runs from
// the portico towards the city. Fit the court independently of the
// slightly different angle of the museum survey polygon. Heights are
// NZVD2016, with a small allowance above the walking surface.
// Auckland 2024 LiDAR BA32 3806 and LINZ 7.5 cm BA32_1000_3806.
// See scripts/auckland/measure_memorial.py for the measured sections.
import {wingFloor,wingGrade,wingBarrier} from './architecture-memorial-wings.js'
const x0=2479.082,z0=434.7,s=.015,c=-Math.sqrt(1-s*s)
export const memorialFrame=[x0,0,z0,Math.atan2(s,c)]
export const memorialPoint=(u,v)=>[x0+u*c+v*s,z0+v*c-u*s]
export const memorialLocal=(x,z)=>[(x-x0)*c-(z-z0)*s,(x-x0)*s+(z-z0)*c]
export const nearMemorial=(x,z)=>z>363&&z<459&&(z<437?x>2434&&x<2525:
  x>2427&&x<2437||x>2520&&x<2530)
export const monumentV=35.41
const lerp=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(1,t))
export const courtLevel=v=>74.669-(v-22.12)*.0276
const northLevel=v=>73.103-(v-51.02)*.0179
export const footLevel=v=>v>64.48?72.862-(v-64.48)*.037:northLevel(v)
export const panels=[]
// A panel is a trapezoid in plan. Its two long edges can be oblique,
// and its plane can fall along either axis. Use the same planes for
// the stonework, the subgrade and the feet of the walker.
function slab(kind,l,r,a,b,y,aa=a,bb=b){
  const panel={kind,l,r,a,b,aa,bb,y}
  panels.push(panel)
  return panel
}
const flat=y=>()=>y
function landing(kind,w,a,b,low,high){
  return slab(kind,-w,w,a,b,(_,v)=>lerp(low,high,(v-a)/(b-a)))
}
export const flights=[]
function stairs(w,a,b,top,foot,n){
  const delta=(b-a)/n,rise=(top-foot)/n
  flights.push({w,a,b,top,foot,n,delta,rise})
  for(let i=0;i<n;i++){
    const tread=slab('step',-w,w,a+i*delta,a+(i+1)*delta,flat(top-i*rise))
    tread.rise=rise
  }
}
const upper=v=>76.83-(v-4.45)*.0131
// The top landing meets the modelled column plinth at 78.72. The
// double flight below has a distinct intermediate landing.
landing('portico',15.15,-.14,1.21,78.72,78.72)
stairs(15.15,1.21,4.45,78.72,upper(4.45),11)
landing('terrace',42.51,4.45,12.47,upper(4.45),upper(12.47))
landing('terrace',18.52,12.47,16.23,upper(12.47),upper(16.23))
stairs(17.61,16.23,18.66,upper(16.23),75.68,7)
landing('rest',17.61,18.66,19.52,75.68,75.65)
stairs(17.61,19.52,22.12,75.65,courtLevel(22.12),7)
slab('court',-42.8,42.8,22.12,49.02,(_,v)=>courtLevel(v))
stairs(17.63,49.02,51.02,courtLevel(49.02),northLevel(51.02),6)
slab('apron',-18.89,18.89,51.02,64.48,(_,v)=>northLevel(v))
slab('apron',-18.89,18.89,64.48,69.31,(_,v)=>footLevel(v))

const left=21.17,right=40.17
const ramp=(u,high)=>lerp(high?upper(14.36):courtLevel(22.12),75.673,clamp((Math.abs(u)-left)/(right-left)))
function pair(kind,l,r,a,b,y,aa=a,bb=b){
  slab(kind,l,r,a,b,y,aa,bb)
  slab(kind,-r,-l,aa,bb,y,a,b)
}
pair('ramp',18.52,left,12.47,16.23,flat(upper(14.36)))
pair('ramp',18.52,left,19.15,22.12,flat(courtLevel(22.12)))
pair('ramp',left,right,12.47,16.23,u=>ramp(u,true),14.56,17.13)
pair('ramp',left,right,19.15,22.12,u=>ramp(u,false),17.13,19.82)
pair('ramp',right,42.51,14.56,19.82,flat(75.673))
// Sloping outer routes bypass the flight overlooking the water feature.
const bypass=v=>lerp(courtLevel(49.02),footLevel(64.48),(v-49.02)/(64.48-49.02))
pair('ramp',18.89,21.43,49.02,64.48,(_,v)=>bypass(v))
pair('apron',18.89,27.9,64.48,69.31,(_,v)=>footLevel(v),64.48,67.26)
pair('apron',27.9,33.8,64.48,67.26,(_,v)=>footLevel(v),67.09,67.26)

export const standards=[[41.24,23.15],[42.18,35.41],[18.13,22.21],[21.5,49.35]]
export const lampBase=(x,v)=>courtLevel(v)+(Math.abs(x)>38?.25:0)
export const plinths=[[0,64.96],[4,64.96],[-4,64.96],[4.03,53.96],[-4.03,53.96]]
export const railings=[
  [18.93,16.06,40.17,16.97,1],
  [18.93,19.27,40.17,17.28,0],
  [18.89,51.29,18.89,63.74,2]
]
export const railLevel=(u,v,k)=>k===2?bypass(v):ramp(u,k===1)

function distance(p,u,v){
  const t=clamp((u-p.l)/(p.r-p.l))
  return Math.max(p.l-u,u-p.r,lerp(p.a,p.aa,t)-v,v-lerp(p.b,p.bb,t))
}
export function museumCourt(x,z){
  if(z>=437)return wingFloor(x,z)
  const [u,v]=memorialLocal(x,z)
  for(const p of panels)if(distance(p,u,v)<=1e-7)return p.y(u,v)
  return null
}
// A smoothed 1–2 m ground mesh would otherwise pierce the foot of
// each riser and fill the change of direction between the side ramps.
export function memorialGrade(x,z,h){
  if(z>=437)return wingGrade(x,z,h)
  const [u,v]=memorialLocal(x,z)
  if(Math.abs(u)>44.5||v< -1.5||v>70.8)return h
  let height=h
  for(const p of panels){
    if(u<p.l-1.7||u>p.r+1.7)continue
    const d=distance(p,u,v)
    if(d>1.7)continue
    const edge=p.kind==='apron'&&v>65
    const gap=edge?.173:p.kind==='step'?.392:p.kind==='ramp'?.368:p.kind==='apron'?.313:.236
    const target=p.y(u,v)-gap
    height=Math.min(height,lerp(target,h,clamp((d-.62)/1.08)))
  }
  return height
}

function wallHit(u,v,ax,az,bx,bz,r){
  const x=bx-ax,z=bz-az
  const t=clamp(((u-ax)*x+(v-az)*z)/(x*x+z*z))
  return (u-ax-x*t)**2+(v-az-z*t)**2<r*r
}
export function memorialBarrier(x,z,r=.23){
  if(z>=437)return wingBarrier(x,z,r)
  const [a,v]=memorialLocal(x,z),u=Math.abs(a)
  if(u>44||v<0||v>70)return false
  const box=(x,z,w,d)=>Math.abs(u-x)<w+r&&Math.abs(v-z)<d+r
  if(box(0,monumentV,3.22,4.12)||box(0,58.65,5.27,2.93))return true
  if(box(16.57,54.92,.683,2.59)||box(15.32,64.88,.47,.68)||box(8.16,67.28,.47,.68))return true
  if(box(18.063,19.16,.462,3.14)||box(18.26,50.02,.607,1.27))return true
  if(box(42.37,35.57,.43,13.45)||box(31.98,22.51,10.82,.39)||box(31.98,48.63,10.82,.39))return true
  if(box(15.05,2.71,.135,1.63))return true
  for(const [x,z] of standards)if(box(x,z,.39,.39))return true
  for(const [x,z] of plinths)if(box(Math.abs(x),z,1.27,.624))return true
  for(const [x,z,b,c] of railings)if(wallHit(u,v,x,z,b,c,r+.034))return true
  return false
}
