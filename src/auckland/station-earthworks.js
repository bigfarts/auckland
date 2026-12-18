import {nearCut} from './streetscape-retaining.js'
import {connections} from './station-routes.js'
import {trackNear} from './streetscape-track-grade.js'

// Measured openings where bridge seats or the bare-earth raster rise
// above a surveyed ramp or stair. Use the approach coordinates in
// the platform frame, including the grade at all turns and landings.
const surveyed=new Set(['Drury','Ellerslie','Glen Innes','Greenlane','Henderson',
  'Kingsland','Manurewa','Maungawhau','Morningside','Orakei','Otahuhu','Paerata',
  'Panmure','Papakura','Papatoetoe','Parnell','Penrose','Puhinui','Swanson',
  'Takaanini','Te Mahia','The Strand'])
const stationSmooth=t=>t>=1?1:t<=0?0:t*t*(3-2*t)
const surfaceRoad=r=>r.k<10&&!(r.flags&6)
// Each 6 m cell holds only the short flight or ramp crossing it.
// Compact sparse columns keep the height lookup flat for ordinary
// terrain samples, including points in the same sheet as a station.
function indexApproaches(){
  const bands=new Map(),beds=new Map()
  for(const q of connections){
    if(q.indoor||q.hidden||q.void||q.subway||!surveyed.has(q.s.name))continue
    // A shared layout lets the terrain sampler read landings and
    // stair profiles without inspecting their furnishing options.
    const start=q.miter?.[0]||0
    const run={x:q.x,z:q.z,tx:q.tx,tz:q.tz,span:q.span,half:q.half,y:q.y,
      rise:q.rise,start,change:(q.miter?.[1]||0)-start,cross:q.crossGrade||0,
      exit:q.exit===0?0:q.exit===1?1:-1}
    const margin=q.half+2.31
    const x=q.x+q.span*q.tx,z=q.z+q.span*q.tz
    const l=Math.min(x,q.x)-margin,r=Math.max(x,q.x)+margin
    const a=Math.min(z,q.z)-margin,b=Math.max(z,q.z)+margin
    for(let i=Math.floor(l/6);i<=Math.floor(r/6);i++){
      if(!bands.has(i))bands.set(i,new Map())
      const band=bands.get(i)
      for(let j=Math.floor(a/6);j<=Math.floor(b/6);j++){
        // A diagonal bridge crosses only a narrow band of its box.
        if(Math.abs((j*6+3-q.z)*q.tx-(i*6+3-q.x)*q.tz)>margin+4.243)continue
        if(!band.has(j))band.set(j,[])
        band.get(j).push(run)
      }
    }
    // A terrain paint job is at most 120 m wide. Index the centre
    // cells once, with the same 2 m apron as the worker raster.
    for(let i=Math.floor((l-62)/120);i<=Math.floor((r+62)/120);i++)
      for(let j=Math.floor((a-62)/120);j<=Math.floor((b+62)/120);j++){
        const k=i*65536+j
        if(!beds.has(k))beds.set(k,[])
        beds.get(k).push(q)
      }
  }
  const left=Math.min(...bands.keys()),columns=new Array(1+Math.max(...bands.keys())-left)
  for(const [i,band] of bands){
    if(!band.size)continue
    const top=Math.min(...band.keys()),cells=new Array(1+Math.max(...band.keys())-top)
    for(const [j,items] of band)cells[j-top]=items
    columns[i-left]={top,cells}
  }
  return {columns,left,beds}
}
const {columns,left,beds}=indexApproaches()

export const parnellApproach=(x,z)=>x>2401&&x<2462&&z> -282&&z< -204
export function approachGrade(world,x,z,raw,toe=false){
  const band=columns[Math.floor(x/6)-left]
  if(!band)return raw
  const set=band.cells[Math.floor(z/6)-band.top]
  if(!set)return raw
  // A cut vertex lands slightly farther out than its neighbouring
  // terrain samples. Match the lower return without disturbing the
  // upper ledge of the Parnell retaining wall.
  const reach=toe?2.31:1.816
  let y=raw
  for(const q of set){
    const u=x-q.x,v=z-q.z
    const t=v*q.tx-u*q.tz
    if(Math.abs(t)>q.half+reach)continue
    const w=Math.max(.053,q.span+q.change*t)
    const d=u*q.tx+v*q.tz-t*q.start
    const margin=Math.max(-d,d-w,Math.abs(t)-q.half)
    if(margin>reach)continue
    // Connect the nosings with a continuous slope. A 39 mm cover
    // clears the pavement offset while preserving the final step.
    const slope=Math.max(0,Math.min(1,d/w))
    const top=q.y+slope*q.rise+q.cross*t
    const diff=raw+.132-top
    // A higher surface may span the route on another level.
    if(diff<-.039||diff>1.963)continue
    // At the foot of a descent the terrain triangles would cut
    // diagonally across the change from grade to level. Allow a
    // small rebate only where the lower landing meets the bank.
    const foot=q.rise<0&&q.exit===1?w-d:q.rise>0&&q.exit===0?d:Infinity
    const lip=foot<1.35?.041*stationSmooth((1.35-foot)/.88)*stationSmooth((diff+.039)/.12):0
    y=Math.min(y,raw-(diff+.039+lip)*stationSmooth((reach-margin)/.727))
  }
  if(y===raw)return raw
  // Do these queries only inside a conflicting footprint. Seal and
  // rail formation take precedence even at the edge of the bank.
  if(world.roadAt(x,z,.37,surfaceRoad)||trackNear(world,x,z,2.46))return raw
  if(!toe&&parnellApproach(x,z)&&nearCut(world,x,z,2)?.upper)return raw
  return y
}

// Vegetation reads this same pavement mask. The bit beneath a
// near-grade concrete slab must remain sealed, but a ramp crossing
// high above a bank must still allow turf and paths underneath.
export function stationBed(g,b,path){
  const spans=beds.get(Math.floor(b.cx/120)*65536+Math.floor(b.cz/120))
  if(!spans)return
  const r=b.size*.5+2
  for(const q of spans){
    const l=q.span*.5
    if(Math.abs(b.cx-q.x-l*q.tx)>r+l+q.half||Math.abs(b.cz-q.z-l*q.tz)>r+l+q.half)continue
    const n=Math.ceil(q.span/1.07),ds=q.span/n
    const parts=[]
    let start=-1
    for(let j=0;j<=n;j++){
      const d=(j+.5)*ds
      const delta=j<n?b.ground(q.x+q.tx*d,q.z+q.tz*d)+.132-q.y-q.rise*d/q.span:Infinity
      if(delta>=-.315&&delta<=.117){
        if(start<0)start=j
      }else if(start>=0){
        parts.push([start*ds,(j-start)*ds])
        start=-1
      }
    }
    if(!parts.length)continue
    g.save()
    g.transform(q.tx,q.tz,-q.tz,q.tx,q.x,q.z)
    g.fillStyle=path
    for(const [x,w] of parts)g.fillRect(x-.09,-q.half-.12,w+.18,q.width+.24)
    g.restore()
  }
}
