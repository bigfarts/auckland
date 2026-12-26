// Section distances and heights above the original datum are in cm.
// Each bay has its own pair of eaves. A continuous join shares one
// height, a discontinuity needs a vertical face between the two.
import {bayRanges} from './architecture-bay-data.js'
import {refitRanges} from './architecture-refit-data.js'
import {fallRanges} from './architecture-fall-data.js'
import {pitchStamp} from './architecture-hips.js'

export function baySurvey(s,r){
  if(!s||r[6]<3||r[6]>8)return
  const key=(s.x/1200)+'_'+(s.z/1200)
  if(r[12]?.length)return sectionAt(refitRanges[key],r,false,true)
  const bay=sectionAt(bayRanges[key],r)
  if(bay)return bay
  if(r[6]>=4&&r[8]<=2&&r[4]-r[3]<=19&&!r[13]?.length)return sectionAt(fallRanges[key],r,true)
}

function sectionAt(page,r,shallow=false,refit=false){
  if(!page)return
  for(let k=2;k<page.length;k++){
    const [,,,source,stamp,section]=page[k]
    if(source[0]!==r[0])continue
    if(r[10]?.length||r[11]?.length||!!r[12]?.length!==refit||r[14]?.length||
      (r[9]||'')!==(source[9]||'')||pitchStamp(r)!==stamp)return
    if(section.length<5||section.length%3!==2||!section.every(Number.isInteger))return
    if(shallow&&(section.length>8||section[0]<0||section[0]>628319||
      section.length===5&&section[4]-section[1]<450))return
    // The existing low parapet is above the sheet on retail fronts.
    // Keep the actual shop wall datum independent of the lower roof toe.
    const inset=shallow&&!r[8]&&(r[6]===4||r[6]===5)
    let toe=Infinity,peak=0,step=false
    for(let j=2;j<section.length;j+=3){
      const run=section[j+2]-section[j-1]
      if(run<295||Math.abs(section[j]-section[j+1])>(shallow?.14:.61)*run)return
      toe=Math.min(toe,section[j],section[j+1])
      peak=Math.max(peak,section[j],section[j+1])
      if(j>2&&section[j]!==section[j-2])step=true
    }
    const wall=Math.min(toe,r[3]*10)
    if(shallow&&(step||peak-toe<28||wall<r[3]*10-130||peak>r[4]*10+100))return
    if(inset&&(peak>r[3]*10+21||wall<r[3]*10-47))return
    if(wall>=264&&peak>wall)return {wall:wall*.01,peak:peak*.01,step,section,inset}
  }
}

export function bayProfile(m){
  const result=baySurvey(m.s,m.r)
  if(!result)return
  const {section}=result,base=m.r[2]*.1
  const wall=base+result.wall,peak=base+result.peak
  const nx=Math.cos(section[0]*.00001),nz=Math.sin(section[0]*.00001)
  const u=(x,z)=>(x-m.x)*nz-(z-m.z)*nx
  const v=(x,z)=>(x-m.x)*nx+(z-m.z)*nz
  const point=(a,y,t)=>[m.x+nz*a+nx*t,y,m.z-nx*a+nz*t]
  const strips=[],cuts=[],returns=[]
  for(let j=2;j<section.length;j+=3){
    const a=section[j-1]*.01,d=section[j+2]*.01
    const lo=base+section[j]*.01,hi=base+section[j+1]*.01
    if(j>2){
      cuts.push(a)
      const end=strips.at(-1).end
      if(end!==lo)returns.push([a,Math.min(lo,end),Math.max(lo,end),lo>end])
    }
    const slope=(hi-lo)/(d-a)
    strips.push({d,end:hi,slope,y:q=>lo+(q-a)*slope})
  }
  const strip=t=>strips.find(q=>q.d>=t)??strips.at(-1)
  const top=(t,side=t)=>strip(side).y(t)
  const h=(x,z)=>top(v(x,z))
  const creases=(a,d)=>cuts.filter(q=>q>a+.00001&&q<d-.00001)
  const crest=t=>strip(t).slope>strip(t+.001).slope
  const bends=e=>{
    const a=v(e.x,e.z),d=v(e.u,e.v)
    const points=creases(Math.min(a,d),Math.max(a,d))
    if(a>d)points.reverse()
    return [0,...points.map(q=>(q-a)/(d-a)),1]
  }
  // Do not lower every wall and loading bay to the level of the
  // shortest projection. Keep the previous wall wherever the measured
  // eave above this edge has enough clearance, including at each joint.
  if(m.r[6]===6&&wall<base+m.r[3]*.1){
    h.wallAt=e=>{
      const a=v(e.x,e.z),d=v(e.u,e.v)
      const limits=bends(e)
      let plate=base+m.r[3]*.1
      for(let i=1;i<limits.length;i++){
        const start=a+(d-a)*limits[i-1],end=a+(d-a)*limits[i]
        const side=strip((start+end)*.5)
        plate=Math.min(plate,side.y(start),side.y(end))
      }
      return Math.max(wall,plate)
    }
  }
  if(returns.length){
    h.returns=returns
    h.sideAt=(e,t)=>{
      const section=strip(v(e.x+t*(e.u-e.x),e.z+t*(e.v-e.z)))
      return (x,z)=>section.y(v(x,z))
    }
  }
  return Object.assign(h,{u,v,point,bends,top,creases,crest,wall,peak,rise:peak-wall,
    nx,nz,folded:true,style:result.inset?0:2,skin:'roof',inset:result.inset})
}
