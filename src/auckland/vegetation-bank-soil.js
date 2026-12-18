// Cut a sloping planting bed along the same triangle diagonals and
// 120 m skirts as the ground. The clip ring has positive x/z area.
import {groundStep} from './streetscape-height.js'

function mulchFace(site,polygon,clip){
  for(let i=0;i<clip.length;i++){
    const [x,z]=clip[i],[u,v]=clip[(i+1)%clip.length]
    const inside=([a,b])=>(b-z)*(u-x)-(a-x)*(v-z)
    const next=[]
    let p=polygon.at(-1),lo=inside(p)
    for(const q of polygon){
      const hi=inside(q)
      if((lo>0)!==(hi>0)){
        const t=lo/(lo-hi)
        next.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])
      }
      if(hi>0)next.push(q)
      p=q
      lo=hi
    }
    if(next.length<3)return
    polygon=next
  }
  const points=polygon.map(([x,z])=>[x,site.elevation(x,z)+.149,z])
  const uv=[.417,.144,.417,.144,.417,.144]
  for(let i=2;i<points.length;i++){
    const a=points[0],p=points[i-1],q=points[i]
    const area=(p[2]-a[2])*(q[0]-a[0])-(q[2]-a[2])*(p[0]-a[0])
    if(area>1e-5)site.block.face('plantBed',0xffe0bc,a,p,q,null,uv)
  }
}

export function bankSoil(site,ring){
  const b=site.block,d=groundStep(b)
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
  const l=Math.min(...xs),r=Math.max(...xs),a=Math.min(...zs),end=Math.max(...zs)
  if(l>=b.ox+b.size||a>=b.oz+b.size||r<=b.ox||end<=b.oz)return
  for(let x=Math.max(b.ox,d*Math.floor(l/d));x<r&&x<b.ox+b.size;x+=d){
    for(let z=Math.max(b.oz,d*Math.floor(a/d));z<end&&z<b.oz+b.size;z+=d){
      mulchFace(site,[[x,z],[x,z+d],[x+d,z]],ring)
      mulchFace(site,[[x+d,z+d],[x+d,z],[x,z+d]],ring)
    }
  }
}
