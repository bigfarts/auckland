import {corners} from '../../src/auckland/roofs.js'
import {hash} from '../../src/auckland/world.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'

// Identify a contiguous AKV2 roof from its matching walls. Interior ridge
// triangulation can differ between existing and freshly packed pages.
// Require every eave coordinate, owner, base elevation and archived swatch.
export function registeredRoof(m,p,n,swatch,color,indices,domestic,check){
  const short=(k,a)=>(p[n*a+k]|p[n*(a+1)+k]<<8)<<16>>16
  const tag=k=>p[n*11+k],roof=k=>(tag(k)&31)===19
  const {s,r}=m
  const x=k=>Math.round(6000+short(k,0)*.3125),z=k=>Math.round(6000+short(k,4)*.3125)
  const plan=corners(r[1],s).map(([a,b])=>[Math.round((a-s.x)*10),Math.round((b-s.z)*10)])
  const ring=(k,pt)=>x(k)===pt[0]&&z(k)===pt[1]
  const ownerX=Math.floor((m.x-s.x)/60)&255,ownerZ=Math.floor((m.z-s.z)/60)&255
  const tenant=1+(hash(m.x,m.z,r[0]+91)&1023)%59
  const base=Math.round((r[2]*.1-6.86)*32)
  let found
  corner:for(let body=3;body<n;body++){
    if(!roof(body-1)||roof(body)||!ring(body,plan[0])||short(body,2)!==base)continue
    let end=body
    for(let j=0;j<plan.length;j++){
      const t=tag(end)
      if(t>>5!==4||tag(end+1)!==t+32||tag(end+2)!==t+96||tag(end+3)!==t+64)continue corner
      if(!ring(end,plan[j])||!ring(end+1,plan[(j+1)%plan.length])||short(end,2)!==base)continue corner
      if(domestic&&short(end,12)!==tenant)continue corner
      end+=4
      while(end<n&&tag(end)===18)end+=4
    }
    let first=body-1
    while(first&&roof(first-1))first--
    for(let k=first;k<body;k++){
      if(p[6*n+k]!==ownerX||p[7*n+k]!==ownerZ)continue corner
      const tint=(p[8*n+k]<<16)|(p[9*n+k]<<8)|p[10*n+k]
      if(tint!==swatch&&tint!==color)continue corner
    }
    if(found)return
    found=[first,body-first,shapeHash(p,n,first,body-first)]
  }
  if(!found)return
  // Do not recolour hidden, clipped or partially replaced shapes. Require
  // a complete independent triangle list and the plan's horizontal area.
  const [first,count]=found
  const active=new Set()
  let area=0
  const xyz=k=>[s.x+600+short(k,0)/32,short(k,2)/32,s.z+600+short(k,4)/32]
  const texture=k=>short(k,12+check.channel*2)
  for(let t=0;t<indices.length;t+=3){
    const a=indices[t],b=indices[t+1],c=indices[t+2]
    const lo=Math.min(a,b,c),hi=Math.max(a,b,c)
    if(hi<first||lo>=first+count)continue
    if(lo<first||hi>=first+count)return
    active.add(a).add(b).add(c)
    if(check){
      const normal=(tag(a)&128)?Math.atan2(short(a,14),short(a,12))+check.channel*Math.PI*.5:undefined
      check.triangle(xyz(a),xyz(b),xyz(c),texture(b)-texture(a),texture(c)-texture(a),normal)
    }
    const ux=short(b,0)-short(a,0),uz=short(b,4)-short(a,4)
    area+=Math.abs(ux*(short(c,4)-short(a,4))-uz*(short(c,0)-short(a,0)))/(2*32*32)
  }
  const expected=Math.abs(plan.reduce((s,[x,z],i)=>{
    const [u,v]=plan[(i+1)%plan.length]
    return s+x*v-z*u
  },0))/200
  if(active.size===count&&Math.abs(area-expected)<Math.max(0.5,0.011*expected))return found
}
