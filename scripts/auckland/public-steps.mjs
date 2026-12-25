// Fit equal risers above both resolutions of the triangulated ground.
// Preserve the public path edges, grade, count (where mapped) and landings.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {gardenTerrain} from '../../src/auckland/streetscape-garden.js'
import {groundAt} from '../../src/auckland/streetscape-height.js'
import {nearCut} from '../../src/auckland/streetscape-retaining.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'

const [input,output]=process.argv.slice(2)
const {area,get,world}=district()
const pages={}
let mapped=0,flights=0,risers=0
function fit([key,id,dir,start,length,count,rail,low,high]){
  const tile=get(key),rows=tile.r.filter(r=>r[0]===id)
  if(rows.length!==1)return
  const r=rows[0]
  if(r[1]!==14||r[4]&14||r[7].length!==4)return
  const half=r[2]*.005-.041
  const [a,b,c,d]=r[7],len=Math.hypot(c-a,d-b)
  if(len*.05<start+length-.002)return
  const tx=dir*(c-a)/len,tz=dir*(d-b)/len
  const x=tile.x+(dir>0?a:c)*.05+start*tx
  const z=tile.z+(dir>0?b:d)*.05+start*tz
  const u=x+tx*length,v=z+tz*length
  area((x+u)*.5,(z+v)*.5,270)
  if(trunkInPath(x,z,u,v,half+.15,world))return
  const mesh=size=>gardenTerrain(new District(world,
    Math.floor(x/size)*size,Math.floor(z/size)*size,size,size===60?0:1,1))
  const near=mesh(60),far=mesh(120)
  const m=Math.ceil(length/.087),rim=[]
  for(let j=0;j<=m;j++){
    const t=j*length/m,X=x+t*tx,Z=z+t*tz
    const h=world.terrain(X,Z)
    if(world.blocked(X,Z,half+.142)||nearCut(world,X,Z,half+1.22)||world.bridges.at(X,Z,h))return
    if(world.roadAt(X,Z,half+.258,o=>o.id!==id&&(o.k<=9||o.k===21||o.k===17)))return
    let min=h,max=h
    for(const w of [-half,-half*.5,0,half*.5,half]){
      const a=X+tz*w,b=Z-tx*w
      const floor=world.terrain(a,b)
      min=Math.min(min,floor)
      max=Math.max(max,floor,groundAt(near,a,b),groundAt(far,a,b))
    }
    rim.push({min,max,h})
  }
  if(Math.abs(rim[0].h-low)>.283||Math.abs(rim[m].h-high)>.283)return
  let best
  // A 1 m terrain cell straddles the toe or the final landing. Allow
  // up to 35 cm of that sample to remain part of the adjacent paving.
  for(const startIndex of [0,1,2,3,4])for(const stopIndex of [m,m-1,m-2,m-3,m-4]){
    const distance=length*(stopIndex-startIndex)/m,climb=rim[stopIndex].h-rim[startIndex].h
    if(distance<1.1||climb<.326)continue
    for(let n=3;n<=25;n++){
      if(count&&n!==count||distance/n<.243||distance/n>.683||climb/n<.098||climb/n>.185)continue
      // Each tread needs support on both landing edges. Evaluate all
      // cross-sections, interpolating the two shared boundaries as well.
      const bounds=[]
      for(let i=0;i<n;i++){
        const a=startIndex+(stopIndex-startIndex)*i/n,b=startIndex+(stopIndex-startIndex)*(i+1)/n
        const between=(t,k)=>{
          const j=Math.min(m-1,Math.floor(t))
          return rim[j][k]+(t-j)*(rim[j+1][k]-rim[j][k])
        }
        const samples=rim.slice(Math.ceil(a),Math.floor(b)+1)
        const top=Math.max(between(a,'max'),between(b,'max'),...samples.map(p=>p.max))
        const toe=Math.min(between(a,'min'),between(b,'min'),...samples.map(p=>p.min))
        const limit=i===0 ? .193 : rail===3 ? .298 : .207
        bounds.push([Math.ceil((top+.014)*1000),Math.floor((toe+limit)*1000)])
      }
      for(let rise=106;rise<=181;rise++){
        let floor=-Infinity,ceiling=Infinity
        for(let i=0;i<n;i++){
          floor=Math.max(floor,bounds[i][0]-rise*i)
          ceiling=Math.min(ceiling,bounds[i][1]-rise*i)
        }
        if(floor>ceiling)continue
        const top=(floor+(n-1)*rise)*.001
        if(top-rim[stopIndex].h>.125||Math.abs(top-high)>.278)continue
        const cost=83*(length-distance)+Math.abs(rise-149)+427*(top-rim[stopIndex].h)+Math.abs((high-low)*1000/n-rise)*.32
        if(!best||cost<best.cost)best={cost,floor,rise,n,distance,toe:start+length*startIndex/m}
      }
    }
  }
  if(!best)return
  const {floor,rise,n,distance,toe}=best
  const row=[id,laneStamp(r),Math.round(toe*1000),Math.round(distance*1000),dir*n,floor,rise,rail]
  ;(pages[key]??=[]).push(row)
  if(count)mapped++
  flights++
  risers+=n
}

for(const site of JSON.parse(readFileSync(input)))fit(site)
console.log({flights,risers,mapped,sheets:Object.keys(pages).length})
const text=Object.keys(pages).sort().map(key=>"  '"+key+"':"+JSON.stringify(pages[key]))
writeFileSync(output,`// Concrete steps from OpenStreetMap and Auckland LiDAR 2024.
// See scripts/auckland/public-steps.md. Distances in millimetres.
// Way, stamp, start uphill, length, signed count, first level, rise, rail.
export default {
${text.join(',\n')}
}
`)
