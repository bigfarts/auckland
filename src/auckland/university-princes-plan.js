import {axis,bay} from './university-clock-plan.js'
import {houses} from './university-princes-sites.js'
export {houses}

export const houseSite=(b,s)=>bay(b,s.u,s.v,s.angle)
const near=(x,z)=>x>=1689&&x<=1754&&z>= -825&&z<= -698

export function atLanding(x,z,r=0,id=null){
  if(!near(x,z))return null
  const [u,v]=axis(x,z)
  for(const s of houses){
    if((id&&id!==s.id)||Math.abs(v-s.v)>s.gallery+1.007)continue
    const a=u-s.u,b=v-s.v
    const d=b*s.c-a*s.s
    if(d<s.door-.037||d>s.step+s.count*s.run+.078)continue
    const dx=Math.abs(a*s.c+b*s.s-s.entry)
    if(dx<s.gallery-r&&d<=s.step+.017){
      if(d>s.door+r*.98)return s.floor
      return null
    }
    if(dx<s.w*.5-r&&d>s.step&&d<s.step+s.run*s.count){
      return s.floor-Math.floor((d-s.step)/s.run)*s.rise
    }
  }
  return null
}

export function entrance(f,s){
  const wall=0xbcb7a8,stone=0xd2cdc0,cap=0xe1ded5
  const {w,floor,step,run,door,entry,gallery,count,rise}=s
  // Threshold above the masonry foot. Build real nosings and end-grain
  // timber fascia at each landing, including the curved bay return.
  f.box(entry,floor-1.691,(door+step)*.5,2*gallery,1.66,step-door,wall)
  f.box(entry,floor-.139,(door+step)*.5,2*gallery+.081,.139,step-door+.074,cap,stone)
  if(f.far)return
  if(!f.coarse){
    const n=Math.round((step-door)/.139)
    for(let i=1;i<n;i++){
      const d=door+(step-door)*i/n
      f.line([entry-gallery,floor,d],[entry+gallery,floor,d],.008,0x635f55,.008)
    }
  }
  for(let j=0;j<count;j++){
    const h=floor-j*rise,d=step+(j+.5)*run
    f.box(entry,floor-2.21,d,w,h-floor+2.203,run+.011,wall)
    f.box(entry,h-.048,d+.013,w+.041,.048,run+.017,cap,stone)
  }
  if(f.coarse)return
  const start=step+count*run-.031,n=Math.max(2,Math.ceil((s.walk-start)/.358)),m=5
  const vertex=(j,k)=>{
    const d=start+j*(s.walk-start)/n
    const turn=s.id===3973008?-1.144*(j/n)**1.32:0
    const x=entry+turn+(k/m-.5)*w*.969
    const [a,,c]=f.xyz(x,0,d)
    const h=f.b.ground(a,c)+.162
    return [x,j===0?Math.max(floor-count*rise+.01,h):h,d]
  }
  // Subdivide across the path as well as along. The kerb at the south
  // end is markedly higher than the park edge a few metres away.
  let last=Array.from({length:m+1},(_,k)=>vertex(0,k))
  for(let j=1;j<=n;j++){
    const row=Array.from({length:m+1},(_,k)=>vertex(j,k))
    for(let k=1;k<=m;k++){
      f.face(0xbdb8ae,row[k-1],row[k],last[k],last[k-1])
      if(j<n&&j%3===0)f.line(row[k-1],row[k],.011,0x807c70,.011)
    }
    for(const [p,q] of [[last[0],row[0]],[row[m],last[m]]]){
      f.face(wall,p,q,[q[0],q[1]-.238,q[2]],[p[0],p[1]-.238,p[2]])
    }
    last=row
  }
}
