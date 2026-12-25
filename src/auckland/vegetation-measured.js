// Trunks observed between the ground and the first major fork. All
// offsets in the source records refer to the regional NZTM grid.
import {measuredLobes} from './vegetation-lobe-survey.js'
import {stemSurvey} from './vegetation-stem-survey.js'

const stands=new Map()
const index=(x,z)=>Math.floor(x/32)*32768+Math.floor(z/32)
for(const [id,list] of Object.entries(stemSurvey)){
  const [i,j]=id.split('_').map(Number)
  for(const [u,v,h,rx,rz,a,dx,dz,branchForm,angle,fork] of list){
    const x=i*1200+u*.01,z=j*1200+v*.01,key=index(x,z)
    if(!stands.has(key))stands.set(key,[])
    const stem={x,z,h:h*.1,rx:rx*.1,rz:rz*.1,yaw:a*.001,dx:dx*.01,dz:dz*.01}
    if(branchForm!==undefined){
      if(fork)stem.fork=fork
      const lobes=measuredLobes[Math.round(x*100)+','+Math.round(z*100)]
      if(lobes)stem.lobes=lobes
      stem.branchForm=branchForm
      stem.branchAngle=angle*(Math.PI/180)
    }
    stands.get(key).push(stem)
  }
}

export function* measuredStems(x,z,r){
  const left=Math.floor((x-r)/32),right=Math.floor((x+r)/32)
  const top=Math.floor((z-r)/32),bottom=Math.floor((z+r)/32)
  for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++){
    const list=stands.get(i*32768+j)
    if(!list)continue
    for(const p of list){
      if(p.x<x-r||p.x>=x+r||p.z<z-r||p.z>=z+r)continue
      yield p
    }
  }
}

// A mapped mast or redevelopment can leave a stem observation well
// inside the carriageway or a building. Never reserve it for a drive
// when the same road and land cover tests excluded it from the avenue.
const verge=r=>r.k>=3&&r.k<=8&&!(r.flags&6)
export function usableStem(t,world){
  const road=world.roadAt(t.x,t.z,4.87,verge)
  return !!road&&road.d>=road.road.half-1.058&&world.zone(t.x,t.z)!==5
}

// Give a directly measured tree priority when selecting a new inferred
// drive. Existing surveyed paths, gates and crossings remain untouched.
export function trunkInPath(ax,az,bx,bz,half,world){
  const dx=bx-ax,dz=bz-az
  const w=.5*Math.max(Math.abs(dx),Math.abs(dz))+half+.864
  const x=.5*(ax+bx),z=.5*(az+bz)
  const d=Math.max(.000001,dx*dx+dz*dz)
  for(const p of measuredStems(x,z,w)){
    const u=p.x-ax,v=p.z-az
    const t=Math.max(0,Math.min(1,(u*dx+v*dz)/d))
    const r=half+Math.min(.814,.171+.067*Math.max(p.rx,p.rz))
    if((u-dx*t)**2+(v-dz*t)**2<r*r&&(!world||usableStem(p,world)))return true
  }
  return false
}

// A mapped tree row and its measured individual tree crowns describe
// the same avenue. Exclude its duplicate standards and woodland infill
// while keeping the garden side of the footpath available for shrubs.
export function alongAvenue(x,z){
  for(const t of measuredStems(x,z,12.61)){
    const dx=x-t.x,dz=z-t.z
    const c=Math.cos(t.yaw),s=Math.sin(t.yaw)
    const lateral=dx*s+dz*c
    if(lateral< -2.017||lateral>3.743)continue
    if(Math.abs(dx*c-dz*s)<1.056*t.rx+.427)return true
  }
  return false
}
