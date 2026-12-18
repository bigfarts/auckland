import {clamp,hash} from './world.js'
import {parkingStrips} from './vegetation-parking-layout.js'

// Loose row bounds accelerate queries. The exact sides are interpolated
// from the measured transverse offsets so a bending swale remains narrow.
const pages=new Map()
const page=(x,z)=>Math.floor(x/1200)*4096+Math.floor(z/1200)
const empty=[]
for(const [x0,z0,x1,z1,style,row] of parkingStrips){
  const norm=Math.hypot(x1-x0,z1-z0),length=norm*.01
  const tx=(x1-x0)/norm,tz=(z1-z0)/norm
  const lo=Math.min(...row)*.01,hi=Math.max(...row)*.01
  const centre=(lo+hi)*.5,width=hi-lo
  const x=(x0+x1)*.005-centre*tz,z=(z0+z1)*.005+centre*tx
  const profile=row.map(v=>v*.01-centre)
  let narrow=width
  for(let i=0;i<row.length;i+=2)narrow=Math.min(narrow,profile[i+1]-profile[i])
  const p={x,z,length,width,tx,tz,corner:Math.min(.392,narrow*.317),
    strip:true,style,profile,key:hash(x,z,17122),pair:true,
    rx:(Math.abs(tx)*length+Math.abs(tz)*width)*.5,
    rz:(Math.abs(tz)*length+Math.abs(tx)*width)*.5}
  for(let i=Math.floor((x-p.rx-12)/1200);i<=Math.floor((x+p.rx+12)/1200);i++){
    for(let j=Math.floor((z-p.rz-12)/1200);j<=Math.floor((z+p.rz+12)/1200);j++){
      const k=i*4096+j
      if(!pages.has(k))pages.set(k,[])
      pages.get(k).push(p)
    }
  }
}

export function* stripsIn(b,pad=0){
  const r=b.size*.5+pad
  let seen
  for(let i=Math.floor((b.cx-r)/1200);i<=Math.floor((b.cx+r)/1200);i++){
    for(let j=Math.floor((b.cz-r)/1200);j<=Math.floor((b.cz+r)/1200);j++){
      for(const p of pages.get(i*4096+j)||empty){
        if(Math.abs(b.cx-p.x)>r+p.rx||Math.abs(b.cz-p.z)>r+p.rz||seen?.has(p))continue
        seen??=new Set()
        seen.add(p)
        yield p
      }
    }
  }
}

export function stripSide(p,u,side){
  const q=p.profile,end=q.length*.5-1
  const s=clamp((u/p.length+.5)*end,0,end),i=Math.min(end-1,Math.floor(s))
  const j=i*2+side
  return q[j]+(s-i)*(q[j+2]-q[j])
}

// Keep the kerb width invariant even where the centre path bends.
export function stripAcross(p,u,v){
  const l=stripSide(p,u,0),r=stripSide(p,u,1)
  const d=p.width*.5,edge=.168
  if(v<=edge-d)return l+d+v
  if(v>=d-edge)return r-d+v
  return l+edge+(.5+.5*v/(d-edge))*(r-l-2*edge)
}

export function localGap(p,u,v){
  const a=Math.abs(u)-p.length*.5
  let c
  if(p.strip){
    const q=p.profile,end=q.length*.5-1
    const s=clamp((u/p.length+.5)*end,0,end),i=Math.min(end-1,Math.floor(s)),j=2*i
    const left=q[j]+(s-i)*(q[j+2]-q[j])
    const right=q[j+1]+(s-i)*(q[j+3]-q[j+1])
    c=Math.max(left-v,v-right)
  }else c=Math.abs(v)-p.width*.5
  if(Math.min(a,c)<-p.corner)return Math.max(a,c)
  return Math.hypot(a+p.corner,c+p.corner)-p.corner
}
export function parkingDistance(p,x,z){
  x-=p.x;z-=p.z
  return localGap(p,x*p.tx+z*p.tz,z*p.tx-x*p.tz)
}

export function stripAt(x,z,margin){
  for(const p of pages.get(page(x,z))||empty){
    if(Math.abs(x-p.x)>p.rx+margin||Math.abs(z-p.z)>p.rz+margin)continue
    if(parkingDistance(p,x,z)<margin)return p
  }
}

// The painter has already turned the canvas into the aisle frame.
export function parkingOutline(g,p,margin){
  const a=p.length*.5+margin,d=p.width*.5+margin
  if(!p.strip){
    g.roundRect(-a,-d,a*2,d*2,p.corner+margin)
    return
  }
  const count=p.profile.length*.5
  g.moveTo(-a,p.profile[0]-margin)
  for(let i=1;i<count-1;i++){
    const u=(i/(count-1)-.5)*p.length
    g.lineTo(u,p.profile[i*2]-margin)
  }
  g.lineTo(a,p.profile.at(-2)-margin)
  g.lineTo(a,p.profile.at(-1)+margin)
  for(let i=count-2;i>0;i--){
    const u=(i/(count-1)-.5)*p.length
    g.lineTo(u,p.profile[i*2+1]+margin)
  }
  g.lineTo(-a,p.profile[1]+margin)
  g.closePath()
}
