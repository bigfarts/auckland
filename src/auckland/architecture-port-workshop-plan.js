// NZTM, NZVD2016. One LINZ outline covers the paired roofs of Shed 1,
// the engineering shop and the tall south-east wing. Retain its
// original ground polygon and the courtyard, including on a cold load.
import {plateStamp} from './architecture-plate-plan.js'

const id=3920705
const ring=[12645,11815,12568,12039,12327,11956,12260,12149,12073,12085,12058,12128,
  11807,12042,11778,12126,11315,11967,11660,10964,12123,11124,11965,11581]
const court=[12152,11897,12078,11872,12050,11953,12124,11978]
const proxy=[id,ring,32,101,184,12432038,6,1,0,'Shed 1',[],[court]]
const signature=plateStamp(proxy)
export const workshopSpans=[6956,9468,[148,620,4007033348,proxy]]
export function workshopHost(r,sky=false){
  if(r[0]!==id||r[9]!=='Shed 1'||r[5]!==12432038)return false
  const stamp=plateStamp(r)
  return r.length===12&&(stamp===3870813027||sky&&stamp===signature)||
    r.length===14&&stamp===1848162914
}

const axis=[2311.114,-1255.021,Math.PI/9-Math.atan(.017)]
const c=Math.cos(axis[2]),s=Math.sin(axis[2])
// Profiles are linear between consecutive ridges, valleys and eaves.
// The centre line need not be parallel to the wall. Two pitches which
// share a valley must intersect on precisely the same line in all tiers.
function ridge(top,grade,mid,drift,rise,datum){
  const centre=v=>mid+drift*(v-datum)
  return {grade,centre,level:v=>top+rise*(v-datum),
    height:(u,v)=>top+rise*(v-datum)-grade*Math.abs(u-centre(v))}
}
function peaks(a,b){
  if(!b)return {height:a.height,breaks:[a.centre]}
  const valley=v=>(a.level(v)-b.level(v)+a.grade*a.centre(v)+b.grade*b.centre(v))/(a.grade+b.grade)
  return {height:(u,v)=>Math.max(a.height(u,v),b.height(u,v)),breaks:[a.centre,valley,b.centre]}
}
function section(left,top,right,end,profile,tone,across=false){
  const height=across?(x,z)=>profile.height(z,x):profile.height
  return {left,top,right,end,across,tone,height,breaks:profile.breaks||[]}
}

const twin=section(36.09,-63.8,85.05,42.22,peaks(
  ridge(16.585,.26786,48.602,-.00289,.000165,-10.82),
  ridge(16.573,.26756,72.25,-.003176,.000085,-10.82)),0xb7a99a)
const west=section(85.05,-15.44,105.16,14.86,
  peaks(ridge(20.388,.26543,95.08,-.00228,-.000351,.605)),0xd3d0c8)
const gutter=section(85.05,14.86,105.16,16.95,
  peaks(ridge(13.145,-.214,15.97,0,0,0)),0x9b9995,true)
const low=section(85.05,16.95,111.63,33.27,peaks(
  ridge(16.32,.2684,92.179,-.00423,-.000861,25.125),
  ridge(16.317,.26938,104.774,-.00248,-.000831,25.125)),0xaba39a)
const pitched=peaks(ridge(12.653,.26217,-3.475,.002636,.000173,124.05))
const long=section(105.16,-15.44,143.34,8.22,pitched,0xb9aa99,true)
const lip=section(105.16,8.22,112.98,8.37,pitched,0xb9aa99,true)
const end=section(143.34,-15.44,151.13,8.22,
  peaks(ridge(15.779,.58292,147.212,.000352,.000955,-3.55)),0xada496)
const lean=section(151.13,-15.44,156.925,8.22,
  {height:(x,z)=>10.528-.57765*(x-151.55)-.000556*(z+15.1)},0xada496)
const upper=peaks(ridge(21.641,.26773,18.645,.002746,.000785,122.165))
const rear=section(112.98,8.22,131.425,16.95,upper,0xd8cec4,true)
const tall=section(111.63,16.95,131.425,28.67,upper,0xd8cec4,true)
const bridge=section(105.16,8.37,112.98,16.95,
  {height:(x,z)=>8.639+.0225*(x-105.65)-.00749*(z-8.78)},0x7e8483)
bridge.soffit=8.326
twin.wall=0xbdb9b0
west.wall=0xb1b5b4
long.wall=lean.wall=0xb6aea2
rear.wall=tall.wall=0xadaead
const sections=[twin,west,gutter,low,long,lip,end,lean,rear,tall,bridge]
const enclosed=(x,z)=>sections.find(q=>x>=q.left&&x<=q.right&&z>=q.top&&z<=q.end)

export function workshopHeight(x,z){
  const dx=x-axis[0],dz=z-axis[1]
  const u=c*dx+s*dz,v=c*dz-s*dx
  // Snap only columns on the survey's decimetre rounding edge.
  const q=enclosed(u,v)??sections.find(q=>u>=q.left-.09&&u<=q.right+.09&&v>=q.top-.09&&v<=q.end+.09)
  return q?.height(u,v)??13.3
}
export const workshop={axis,sections,twin,west,low,long,end,lean,rear,tall,bridge,enclosed,peak:21.648,eave:13.3}
