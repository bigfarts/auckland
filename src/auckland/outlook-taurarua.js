// The Tāmaki Drive road and walkway cross the channel side by side.
// Match the surveyed sections of terrain-estuary-mesh.js, including
// the slot of water between the cycleway and the 2020 footbridge.
import {estuaryRows,estuaryPoint,estuaryLevel,forelands} from './terrain-estuary.js'
import {pointResolutionOutlook} from './terrain-taurarua-mesh.js'

const walk=0x86837a,cycle=0x5a605e,edge=0x756f65,paint=0xbebdb2
function pt(u,v,k,h=0){
  const [x,z]=estuaryPoint(u,v)
  return [x,estuaryLevel(u,v,k)+h,z]
}
function estuary(b){
  // One street block owns both crossings, end piers and approach ramps.
  b.cell(3944.86,-679.1)
  const face=(rgb,a,c,d,e)=>b.face('paint',rgb,a,c,d,e)
  const beam=(rgb,a,c,w,t)=>b.line(...a,...c,w,t,rgb)
  const land=(u,v,y)=>{
    const [x,z]=estuaryPoint(u,v)
    return [x,y,z]
  }
  for(let j=1;j<estuaryRows.length;j++){
    const u=estuaryRows[j-1][0],v=estuaryRows[j][0]
    const slab=(a,c,k,colour,h=0,l=u,r=v)=>face(colour,pt(l,a,k,h),pt(r,a,k,h),pt(r,c,k,h),pt(l,c,k,h))
    slab(-10.037,-6.598,2,0x817c73)
    slab(-6.598,-.556,1,0x484649)
    slab(-.556,5.447,1,0x484649)
    slab(5.447,8.977,3,cycle)
    slab(9.214,10.99,4,walk)
    slab(10.99,12.769,4,walk)
    if(v<=0||u>=48.65)
      face(walk,pt(u,8.977,3),pt(v,8.977,3),pt(v,9.214,4),pt(u,9.214,4))
    // The road crown and footway have distinct crossfalls.
    for(const [a,k] of [[-6.598,2],[5.447,3]])
      face(edge,pt(u,a,1,-.074),pt(v,a,1,-.074),pt(v,a,k),pt(u,a,k))
    for(const [a,c,k,d,h] of [[-10.037,8.977,2,3,-1.154],[9.214,12.769,4,4,-1.104]]){
      face(0x4e4a41,pt(u,a,k,h),pt(u,c,d,h),pt(v,c,d,h),pt(v,a,k,h))
      for(const [x,t] of [[a,k],[c,d]])
        face(edge,pt(u,x,t),pt(v,x,t),pt(v,x,t,h),pt(u,x,t,h))
    }
    slab(-.62,-.49,1,paint,.045)
    for(let p=-7;p<53.69;p+=16.12){
      const l=Math.max(u,p),r=Math.min(v,p+3.05)
      if(r>l)for(const x of [-3.567,2.455])slab(x-.06,x+.06,1,paint,.044,l,r)
    }
    for(const [x,k] of [[-9.805,2],[8.77,3],[9.417,4],[12.55,4]]){
      const modern=k===4,l=Math.max(u,modern?-.941:.242),r=Math.min(v,modern?49.6:48.424)
      if(l>=r)continue
      const h=modern?1.093:.975
      beam(modern?0x626867:walk,pt(l,x,k,h),pt(r,x,k,h),modern?.093:.153,modern?.093:.246)
      beam(edge,pt(l,x,k),pt(l,x,k,h),.16,.16)
    }
  }
  for(const rows of forelands){
    const at=([u,l,r,h],side)=>land(u,side?r:l,h)
    for(let n=1;n<rows.length;n++){
      const p=rows[n-1],q=rows[n]
      face(walk,at(p,0),at(q,0),at(q,1),at(p,1))
    }
  }
  for(const u of [1.05,24.26,47.64]){
    beam(edge,land(u,-9.74,2.149),land(u,8.665,2.149),.825,1.292)
    beam(edge,land(u,9.27,2.249),land(u,12.69,2.249),.876,1.41)
    if(u===24.26){
      for(const v of [-8.57,-3.215,2.157,7.616,10.976])
        beam(edge,land(u,v,-1.912),land(u,v,2.118),1.56,1.56)
    }else{
      beam(edge,land(u,-9.849,.742),land(u,12.583,.742),3.643,1.241)
      for(const v of [-9.944,12.675])
        beam(edge,land(u,v,1.068),land(u+(u<10?-5.417:5.417),v,1.068),4.384,.359)
    }
  }
}

// Untextured far geometry receives a stronger solar term. Bring its
// painted aluminium and precast surfaces back to the walking values.
function finish(c){
  const v=x=>Math.round((x&255)*.697)
  return v(c>>16)<<16|v(c>>8)<<8|v(c)
}
export function inletOutlook(b,i,j){
  if(i!==3||j!==-1)return
  pointResolutionOutlook({
    level:3,
    cell:(x,z)=>b.cell(x,z),
    face:(m,c,...points)=>b.face(m,finish(c),...points),
    line:(x,y,z,u,h,v,w,d,c)=>b.line(x,y,z,u,h,v,w,d,finish(c))
  },i,j)
  estuary(b)
}
