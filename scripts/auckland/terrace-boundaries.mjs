// Build measured setbacks for public-facing ground-floor courtyards.
// node scripts/auckland/terrace-boundaries.mjs /path/to/city-cache [sheet IDs]
// Requires the indexed LINZ NZ Primary Parcels geometry (layer 50772,
// CC BY 4.0) from property_lines.py --index and the current house archive.
// The exported table contains only pairs of distances and hashed opening
// coordinates. A setback is measured. Choice of garden boundary is inferred.
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {district} from '../../test/district.mjs'
import {hash,within,clamp} from '../../src/auckland/world.js'
import {attachedSides} from '../../src/auckland/architecture-attached.js'
import {terracePattern} from '../../src/auckland/architecture-terrace-pattern.js'

function load(file){
  const data=gunzipSync(readFileSync(file)),result=[]
  for(let i=0;i<data.length;){
    const n=data.readUInt16LE(i)
    i+=2
    const ring=[]
    let a=1e6,b=1e6,c=-1e6,d=-1e6
    for(let j=0;j<n;j++,i+=8){
      const x=data.readInt32LE(i)*.01,z=data.readInt32LE(i+4)*.01
      ring.push(x,z)
      a=Math.min(x,a);b=Math.min(z,b)
      c=Math.max(x,c);d=Math.max(z,d)
    }
    result.push({a,b,c,d,ring})
  }
  return result
}

// Exclude contours on the far side of a shared service lane or garage.
// The garden should face a public walking route or a residential street.
function facesStreet(world,e){
  const {cx,cz,nx,nz}=e
  for(const r of world.segments(cx,cz,17)){
    if(r.flags&6||!(r.k>=3&&r.k<=8||r.k===12||r.k===13))continue
    if(Math.abs(r.tx*nz-r.tz*nx)<.605)continue
    const dx=cx-r.ax,dz=cz-r.az,t=clamp(r.tx*dx+r.tz*dz,0,r.len)
    const x=r.tx*t-dx,z=r.tz*t-dz
    const d=x*nx+z*nz
    if(d>1.22&&d<15.62&&Math.abs(x*nz-z*nx)<.953+d*.433)return true
  }
  return false
}

function distances(parcels,e){
  const {cx,cz,nx,nz,w}=e
  const x=cx-nx*.42,z=cz-nz*.42
  const match=parcels.find(p=>x>=p.a&&x<=p.c&&z>=p.b&&z<=p.d&&within(p.ring,x,z))
  if(!match)return
  const ring=match.ring
  const end=w*.5-.119
  const stops=new Array(5).fill(1e3)
  let a=(ring.at(-2)-cx)*nz-(ring.at(-1)-cz)*nx
  let b=(ring.at(-2)-cx)*nx+(ring.at(-1)-cz)*nz
  for(let i=0;i<ring.length;i+=2){
    const dx=ring[i]-cx,dz=ring[i+1]-cz
    const c=dx*nz-dz*nx,d=dx*nx+dz*nz
    for(let j=0;j<5;j++){
      const u=(j*.5-1)*end
      if((a>u)===(c>u))continue
      const v=b+(d-b)*(u-a)/(c-a)
      if(v>-.42)stops[j]=Math.min(stops[j],v)
    }
    a=c;b=d
  }
  const left=stops[0],right=stops[4]
  if(stops.some(t=>t<1.285||t>6.33)||Math.abs(left-right)>w*.394)return
  if(stops.some((v,j)=>left+(right-left)*j*.25-v>.103))return
  return [Math.round(left*40),Math.round(right*40)]
}

const [root,...ids]=process.argv.slice(2)
if(!root)throw Error('Pass the city cache path to the parcel-rings index')
const {world,keys,sheet}=district()
const output=[],seen=new Set()
const all=(ids.length?ids:keys).map(key=>({key,t:key.split('_').map(Number)}))
  .sort((a,b)=>a.t[1]-b.t[1]||a.t[0]-b.t[0])
let sheets=0,dwellings=0,buildings=0
for(const {key} of all){
  const file=join(root,'parcel-rings',key+'.gz')
  if(!existsSync(file))continue
  const stats=join(root,'status',key+'.json')
  if(existsSync(stats)&&!JSON.parse(readFileSync(stats))[2])continue
  const {cx,cz}=sheet(key)
  let parcels
  for(const m of world.houses(cx,cz,600)){
    const walls=attachedSides(world,m)
    if(!walls)continue
    buildings++
    for(const q of walls){
      if(q.side||q.w<3.05||q.h-q.y<2.31)continue
      const e=q.e,h=hash(e.cx,e.cz,m.id)
      if(seen.has(h))throw Error('Opening collision '+h)
      seen.add(h)
      dwellings++
      if(!terracePattern(m,q).openings.some(o=>o.slide&&o.storey===0))continue
      if(!facesStreet(world,e))continue
      parcels??=load(file)
      const d=distances(parcels,e)
      if(!d)continue
      output.push([h,...d])
      if(ids.length)console.log(JSON.stringify([m.id,walls.indexOf(q),...d]))
    }
  }
  if(++sheets%200===0)console.error(sheets,buildings,dwellings,output.length)
}
console.error({sheets,buildings,dwellings,measured:output.length})
if(!ids.length){
  output.sort((a,b)=>a[0]-b[0])
  const lines=output.map(([h,a,b])=>'['+h+','+(a*256+b)+']')
  const header='// LINZ NZ Primary Parcels CC BY 4.0. Rebuild using terrace-boundaries.mjs.\n'
  const text=header+'export default new Map([\n'+lines.join(',\n')+'\n])\n'
  writeFileSync(new URL('../../src/auckland/streetscape-terrace-lines.js',import.meta.url),text)
}
