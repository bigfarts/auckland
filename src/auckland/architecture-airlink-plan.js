// The roof, pedestrian way and road below are independent features.
// Keep the registered footprint and owner. Only the enclosed volume
// moves off the ground. Open structures use class 11 for circulation.
import {airlinkPages} from './architecture-airlink-data.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {nearSegment,within} from './world-math.js'

const buildings=new Map(),walks=new Map()
for(const [key,page] of Object.entries(airlinkPages)){
  const [i,j]=key.split('_').map(Number)
  for(const site of page.sites){
    const [id,path,low,,,tone]=site.source
    const wall=Math.round(site.top*10)-low
    const row=[id,path,low,wall,wall,tone,11,1,0,site.source[9]||'']
    const info={...site,row,x:i*1200,z:j*1200}
    buildings.set(id,info)
    for(const [way,stamp] of site.walk||[])walks.set(way,{info,stamp})
  }
}

export function airlink(r){
  const site=buildings.get(r[0])
  if(site&&r[6]===11&&r[3]===site.row[3]&&r[4]===r[3]&&r[7]===1&&!r[8]&&
     !r[10]?.length&&!r[12]?.length&&!r[13]?.length&&!r[14]?.length&&structureStamp(r)===site.stamp)return site
}

export function applyAirlinks(i,j,rows){
  const page=airlinkPages[i+'_'+j]
  if(!page)return
  for(const {source,stamp} of page.sites){
    const k=rows.findIndex(r=>r[0]===source[0])
    if(k<0)continue
    const r=rows[k]
    if(structureStamp(r)!==stamp)continue
    // The overview can be loaded without the supplementary roof file.
    const prior=r.length===9&&!source[9]&&source[12]?.length?source.slice(0,9):source
    if(JSON.stringify(r)!==JSON.stringify(prior))continue
    const q=buildings.get(r[0]).row.slice()
    q[1]=r[1]
    rows[k]=q
  }
}

export function airlinkRanges(i,j){
  const page=airlinkPages[i+'_'+j]
  if(page)return [...page.size,...page.sites.map(q=>[...q.span,buildings.get(q.source[0]).row])]
}

// A detached span has no physical ramp to the roadway. Preserve the
// mapped route identifiers, shape and branch points at the upper floor.
export const galleryLevel=site=>site.soffit+.36

export function fitGallery(route,points){
  const walk=walks.get(route.id)
  if(!walk||route.k!==12||route.flags!==130)return
  let h=2166136261
  for(const p of points){
    h=Math.imul(h^Math.round(p.x*20),16777619)
    h=Math.imul(h^Math.round(p.z*20),16777619)
  }
  if((h>>>0)!==walk.stamp)return
  route.gallery=walk.info
  for(const p of points)p.y=galleryLevel(walk.info)-.052
}

export function galleryAt(segment,x,z,ground,prior,ceiling){
  const {a,tx,tz,d,route}=segment,site=route.gallery
  const level=galleryLevel(site),height=level-.052
  if(ceiling!=null?height<ground||height>ceiling:
     prior!=null?Math.abs(level-prior)>1.04:height<ground-.43)return
  const u=x-a.x,v=z-a.z,f=u*tx+v*tz
  if(f< -2.3||f>d+2.3||Math.abs(u*tz-v*tx)>3.26)return
  // The old way is narrower than the corridor. Use the glass returns
  // for the side clearance, including the turn into either short arm.
  const path=site.row[1],X=(x-site.x)*10,Z=(z-site.z)*10
  if(!within(path,X,Z))return
  let distance=Infinity
  for(let i=0,j=path.length-2;i<path.length;j=i,i+=2)
    distance=Math.min(distance,nearSegment(X,Z,path[j],path[j+1],path[i],path[i+1]))
  return {height,route,off:0,radius:Math.max(.01,Math.sqrt(distance)*.1-.191),dist:f,walk:true}
}
