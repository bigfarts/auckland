import {clamp,hash,jitterSeed} from './world.js'
import {parkingStrips} from './vegetation-parking-layout.js'
import {druryBeds,druryLotAt,druryMasts} from './station-drury-bays.js'
import {lotPoint} from './station-drury-grade.js'

// Loose row bounds accelerate queries. The exact sides are interpolated
// from the measured transverse offsets so a bending swale remains narrow.
const pages=new Map()
const page=(x,z)=>Math.floor(x/1200)*4096+Math.floor(z/1200)
const empty=[]
// The station was under construction at the time of the aerial survey.
// Share the car park row envelopes with the bay and aisle layout.
const medians=druryBeds().map(({start,end,a,b})=>{
  const [x,z]=lotPoint(...start),[u,v]=lotPoint(...end)
  return [100*x,100*z,100*u,100*v,2,[-a*100,a*100,-b*100,b*100],{start,end}]
})
for(const [x0,z0,x1,z1,style,row,drury] of parkingStrips.concat(medians)){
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
  if(drury){
    const {start,end}=drury
    p.along=v=>length*((v-start[1])/(end[1]-start[1])-.5)
    p.clear=druryMasts().filter(q=>Math.abs((q.x-x)*tz-(q.z-z)*tx)<width*.5)
      .map(q=>(q.x-x)*tx+(q.z-z)*tz)
  }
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
        if(p.along&&!druryLotAt(b,pad))continue
        seen??=new Set()
        seen.add(p)
        yield p
      }
    }
  }
}

// Young broadleaf plantings are inferred. Restrict them to the wider
// parts of the islands, preserving sightlines and clear light bases.
export function* drurySaplings(site,r){
  const b=site.block
  if(!druryLotAt(b,r-b.size*.5))return
  for(const p of stripsIn(b,r-b.size*.5)){
    if(!p.along)continue
    const rand=jitterSeed(p.key^6143)
    for(const v of [38,67]){
      const u=p.along(v+rand(-1.38,1.38)),room=stripSide(p,u,1)
      if(room<.85)continue
      const x=p.x+p.tx*u,z=p.z+p.tz*u
      if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
      const key=hash(x,z,4591),random=jitterSeed(key)
      const radius=Math.min(room-.139,random(.803,1.013))
      const t={x,z,key,deck:true,inferred:true,form:'verge',raised:true,
        y:site.elevation(x,z)+.074,h:random(2.934,3.958),light:random(8.55,10.32),
        rx:radius,rz:radius*random(.861,.994),dx:random(-.08,.08),dz:random(-.08,.08)}
      site.reserve(t)
      yield t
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
