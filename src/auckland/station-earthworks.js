import {stations,groundPoint} from './station-index.js'
import {druryGreat,druryPark,gatePosition} from './station-drury-plan.js'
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
      rise:q.rise,fall:q.fall,inlay:!!q.inlay,start,change:(q.miter?.[1]||0)-start,cross:q.crossGrade||0,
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
    const top=q.y+slope*(q.rise+(q.fall?q.fall(t):0))+q.cross*t
    const diff=raw+.132-top
    // A higher surface may span the route on another level.
    // Exposed entry paving meets a continuous public footway at the
    // toe. A riser's full depth rebate would leave a lip there.
    const cover=q.inlay?.027:.039
    if(diff< -cover||diff>1.963)continue
    // At the foot of a descent the terrain triangles would cut
    // diagonally across the change from grade to level. Allow a
    // small rebate only where the lower landing meets the bank.
    const foot=q.rise<0&&q.exit===1?w-d:q.rise>0&&q.exit===0?d:Infinity
    const lip=!q.inlay&&foot<1.35?.041*stationSmooth((1.35-foot)/.88)*stationSmooth((diff+.039)/.12):0
    y=Math.min(y,raw-(diff+cover+lip)*stationSmooth((reach-margin)/.727))
  }
  if(y===raw)return raw
  // Do these queries only inside a conflicting footprint. Seal and
  // rail formation take precedence even at the edge of the bank.
  if(world.roadAt(x,z,.37,surfaceRoad)||trackNear(world,x,z,2.46))return raw
  if(!toe&&parnellApproach(x,z)&&nearCut(world,x,z,2)?.upper)return raw
  return y
}

// The new squares meet the existing cycle route and the public bus
// stop. Use the same control frame as the gate and leave the planting
// behind each bike rack. Roads are painted later so the surveyed kerb,
// crossings and circulation aisles keep their own surface treatments.
function druryPaving(g,b,path){
  const s=stations.get('Drury')[0]
  function seat(gate,ring){
    const [X,Z]=groundPoint(s,gate[0],gate[1])
    if(Math.abs(X-b.cx)>b.size*.5+38||Math.abs(Z-b.cz)>b.size*.5+38)return
    g.beginPath()
    for(let i=0;i<ring.length;i++){
      const [x,z]=groundPoint(s,...gatePosition(gate,...ring[i]))
      if(i)g.lineTo(x,z)
      else g.moveTo(x,z)
    }
    g.closePath()
    g.fillStyle=path;g.fill()
  }
  seat(druryPark,[[-22.49,6.03],[-14.61,4.81],[-6.32,4.45],[5.75,3.227],
    [14.61,3.201],[18.21,11.09],[7.45,16.35],[1.32,17.32],[-6.75,14.331],
    [-12.46,15.33],[-17.91,13.11],[-24.025,10.665]])
  seat(druryGreat,[[-22.072,5.27],[-4.97,6.075],[-3.75,5.75],[4.736,5.75],
    [5.419,8.561],[25.377,11.899],[25.703,19.22],[-4.238,14.506],
    [-17.783,12.515],[-23.255,11.824],[-23.571,7.09]])
}

// Vegetation reads this same pavement mask. The bit beneath a
// near-grade concrete slab must remain sealed, but a ramp crossing
// high above a bank must still allow turf and paths underneath.
export function stationBed(g,b,path){
  if(Math.abs(b.cx-1243)<b.size*.5+33&&Math.abs(b.cz+868)<b.size*.5+24){
    // Stone apron above the Victoria Street walk. Align the corner,
    // east footway and carpark boundary before painting the cycleway.
    const [s]=stations.get('Te Waihorotiu')
    g.beginPath()
    g.moveTo(...groundPoint(s,-107.54,-6.49))
    for(const [x,z] of [[-111.32,-7.16],[-111.36,-12.91],[-110.24,-15.16],
      [-109.94,-54.29],[-98.86,-54.29],[-98.71,-16.7],[-97.54,-14.71],
      [-90.89,-12.19],[-90.89,-7.31],[-98.16,-7.14]])g.lineTo(...groundPoint(s,x,z))
    g.closePath()
    g.fillStyle=path;g.fill()
  }
  if(Math.abs(b.cx-17431)<b.size*.5+84&&Math.abs(b.cz-27884)<b.size*.5+47)druryPaving(g,b,path)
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
