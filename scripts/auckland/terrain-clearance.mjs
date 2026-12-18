// Shared by the profile fitter and the rendered geometry audit. Each
// clipped vertex is [fraction along rail, offset from rail, altitude
// relative to ballast, optional fraction along the overhead span].
import {tracks} from '../../src/auckland/streetscape-tracks-data.js'
import {trackIndex,TRAM,TUNNEL} from '../../src/auckland/streetscape-track-grade.js'

export function* trackSections(){
  const seen=new Set()
  for(const key of Object.keys(tracks)){
    const [i,j]=key.split('_').map(Number)
    for(const e of trackIndex({i,j,x:i*1200,z:j*1200}).sections){
      if(e.mask&(TRAM|TUNNEL))continue
      const id=[e.id,e.a.x,e.a.z,e.b.x,e.b.z].join('_')
      if(seen.has(id))continue
      seen.add(id)
      yield e
    }
  }
}

export function clip(points,coordinate,limit,sign){
  if(!points.length)return points
  const out=[]
  let prev=points.at(-1),d=(prev[coordinate]-limit)*sign
  for(const p of points){
    const q=(p[coordinate]-limit)*sign
    if((q>=0)!==(d>=0)){
      const t=d/(d-q)
      out.push(prev.map((value,i)=>value+(p[i]-value)*t))
    }
    if(q>=0)out.push(p)
    prev=p
    d=q
  }
  return out
}
export function projected(e,triangle){
  const {a,b,dx,dz,len}=e
  const poly=triangle.map(([x,z,y,f=0])=>{
    const u=x-a.x,v=z-a.z,t=(u*dx+v*dz)/(len*len)
    return [t,(u*dz-v*dx)/len,y-a.y-(b.y-a.y)*t,f]
  })
  return clip(clip(poly,0,0,1),0,1,-1)
}
export function gauge(poly,w){
  return clip(clip(poly,1,-w,1),1,w,-1)
}

// Identify the spans whose footprints can approach a passing train.
// Each segment is owned by one scenery block but can project across
// several. Query the spatial indexes from the track side of the crossing.
export function* nearTrack(bridges,fw){
  for(const e of trackSections()){
    const n=Math.ceil(e.len/2),seen=new Set()
    for(let i=0;i<=n;i++){
      const t=i/n,x=e.a.x+e.dx*t,z=e.a.z+e.dz*t,y=e.a.y+(e.b.y-e.a.y)*t
      const key=Math.floor(x/60)*32768+Math.floor(z/60)
      const sides=[bridges.cells.get(key),fw.near(x,z)]
      for(let side=0;side<2;side++){
        for(const s of sides[side]||[]){
          if(s.street||seen.has(s))continue
          const {a,b,tx,tz,d,route:r}=s
          const u=(x-a.x)*tx+(z-a.z)*tz,v=(x-a.x)*tz-(z-a.z)*tx
          if(u< -4||u>d+4)continue
          const w=side?Math.max(a.right,b.right,a.left,b.left):r.half*Math.max(1,a.scale||1,b.scale||1)
          if(Math.abs(v)>w+4||Math.max(a.y,b.y)-y<1.25||Math.min(a.y,b.y)-y>20)continue
          seen.add(s)
          yield {s,e,motorway:!!side}
        }
      }
    }
  }
}

