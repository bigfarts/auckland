// Join ground-level residential fronts to NZ Primary Parcels (LINZ,
// layer 50772 CC BY 4.0) and public NZ Addresses already on the sheets.
// Run property_lines.py --index first, then
// node scripts/auckland/architecture-parcel-fronts.mjs CACHE
// The intersection of a cadastral line with a long elevation can help
// locate a division between units. The threshold itself is inferred.
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {resolve,join} from 'node:path'
import {district} from '../../test/district.mjs'
import {within} from '../../src/auckland/world.js'
import {frontage,dwelling,addresses} from '../../src/auckland/architecture-front.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {isAttached} from '../../src/auckland/architecture-attached.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import garageSides from '../../src/auckland/architecture-garage-data.js'
import {parcelPages} from '../../src/auckland/architecture-parcel-data.js'
import driveways from '../../src/auckland/architecture-driveway-data.js'
import {edges,corners} from '../../src/auckland/roofs.js'
// Always compare with the uncorrected joins, even on a regeneration.
for(const key in parcelPages)delete parcelPages[key]
const {world,get,keys,area}=district()
const root=resolve(process.argv[2])
const counts={},rows=[],labels=[]
function add(k){counts[k]=(counts[k]||0)+1}
const owns=(p,x,z)=>x>=p.a&&x<=p.c&&z>=p.b&&z<=p.d&&within(p.ring,x,z,1)
function parcels(file){
  const bytes=gunzipSync(readFileSync(file)),lots=[]
  for(let i=0;i<bytes.length;){
    const n=bytes.readUInt16LE(i)
    i+=2
    let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
    const ring=[]
    for(let j=0;j<n;j++,i+=8){
      const x=bytes.readInt32LE(i)*.01,z=bytes.readInt32LE(i+4)*.01
      a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)
      ring.push(x,z)
    }
    if(c-a<2.6||d-b<2.6||Math.max(c-a,d-b)>113)continue
    lots.push({a,b,c,d,ring})
  }
  return lots
}
function points(p){
  if(p.points)return p.points
  const r=.5*Math.max(p.c-p.a,p.d-p.b)+1
  p.points=[]
  for(const a of addresses(world,(p.a+p.c)*.5,(p.b+p.d)*.5,r)){
    if(a.number&&owns(p,a.x,a.z))p.points.push(a)
  }
  return p.points
}
function oneNumber(p){
  const list=points(p)
  const a=list[0]
  if(a&&list.every(q=>q.street===a.street&&q.number===a.number))return a
}
function otherHome(m,a){
  return world.blocked(a.x,a.z,0,h=>h.id!==m.id&&dwelling(h.r))
}
function competingHome(m,p){
  for(const h of world.houses((p.a+p.c)*.5,(p.b+p.d)*.5,.51*Math.max(p.c-p.a,p.d-p.b))){
    if(h.id!==m.id&&dwelling(h.r)&&owns(p,h.x,h.z))return true
  }
  return false
}
function anchor(m,a){
  return [Math.round(10*(a.x-m.s.x)),Math.round(10*(a.z-m.s.z))]
}
function supported(m){
  if(isAttached(world,m)||schoolBuilding(m,world))return false
  for(const a of addresses(world,m.x,m.z,26))
    if(Math.hypot(a.x-m.x,a.z-m.z)<=25)return true
  return false
}
function single(m,f,lots){
  if(f.units)return
  // A complete outline must be inside exactly one parcel. Exclude
  // secondary homes sharing the parcel, flats and ambiguous numbers.
  const q=m.r[1]
  let lot
  for(const p of lots){
    if(!owns(p,m.x,m.z))continue
    if(lot)return
    lot=p
  }
  if(!lot)return
  const a=oneNumber(lot)
  if(!a||a.street!==f.street||a.number===f.number)return
  if(Math.hypot(a.x-m.x,a.z-m.z)>32||otherHome(m,a))return
  for(let i=0,j=q.length-2;i<q.length;j=i,i+=2){
    const dx=q[j]-q[i],dz=q[j+1]-q[i+1]
    const n=Math.ceil(Math.hypot(dx,dz)/25)
    for(let k=0;k<n;k++)
      if(!owns(lot,m.s.x+.1*(q[i]+dx*k/n),m.s.z+.1*(q[i+1]+dz*k/n)))return
  }
  if(competingHome(m,lot)||!supported(m))return
  add(f.number?'correct':'complete')
  labels.push([m.s.i+'_'+m.s.j,m.id,structureStamp(m.r),-1,...anchor(m,a)])
}
// Cross the same parcels on the front wall and further inside the row.
// Reject gaps, irregular clusters and boundaries cutting across a unit.
function split(p,e,depth){
  const q=p.ring,hits=[]
  let a=0,b=0
  for(let i=-2;i<q.length;i+=2){
    const k=i<0?q.length-2:i
    const x=q[k]-e.cx,z=q[k+1]-e.cz
    const u=x*e.nz-z*e.nx,v=x*e.nx+z*e.nz+depth
    if(i>=0&&(v>0)!==(b>0)){
      hits.push(a+(u-a)*b/(b-v))
    }
    a=u;b=v
  }
  hits.sort((a,b)=>a-b)
  let piece
  for(let i=1;i<hits.length;i+=2){
    const l=Math.max(-.5*e.w,hits[i-1]),r=Math.min(.5*e.w,hits[i])
    if(r-l<.054)continue
    if(piece)return
    piece={l,r,p}
  }
  return piece
}
function terrace(m,f,lots,lines){
  const e=f.front
  if(e.w<7.2||e.w>94||!f.near||hasEntry(m)||f.court||f.wing||garageSides.has(m.id)||driveways.has(m.id))return
  const road=f.near.road
  if(road.name!==f.street||Math.abs(road.tx*e.nz-road.tz*e.nx)<.721)return
  const units=[]
  for(const p of lots){
    const q=split(p,e,0)
    if(q)units.push(q)
  }
  const n=units.length
  if(n<2||n>12||e.w/n>11.7||f.units&&n<f.units.length)return
  units.sort((a,b)=>a.l-b.l)
  const face=lines.indexOf(e)
  if(face<0||face>=255)return
  const numbers=new Set(),data=[m.s.i+'_'+m.s.j,m.id,structureStamp(m.r),face]
  let prev=-e.w*.5
  for(let i=0;i<n;i++){
    const {l,r,p}=units[i]
    if(Math.abs(prev-l)>.064||r-l<3.22||r-l>12.8||Math.abs((r-l)*n/e.w-1)>.42)return
    prev=r
    const mid=(l+r)*.5
    for(const depth of [1.7,4.1]){
      const other=split(p,e,depth)
      if(!other||Math.max(Math.abs(other.l-l),Math.abs(other.r-r))>.51)return
      const x=e.cx+mid*e.nz-e.nx*depth,z=e.cz-mid*e.nx-e.nz*depth
      if(!within(m.r[1],x-m.s.x,z-m.s.z,.1))return
    }
    const a=oneNumber(p)
    if(!a||a.street!==f.street||numbers.has(a.number)||otherHome(m,a)||competingHome(m,p))return
    const x=a.x-e.cx,z=a.z-e.cz
    if(Math.abs(x*e.nz-z*e.nx-mid)>(r-l)*.5+.52||Math.abs(x*e.nx+z*e.nz)>23)return
    numbers.add(a.number)
    data.push(...anchor(m,a),Math.round(100*r))
  }
  if(Math.abs(prev-e.w*.5)>.064||!supported(m))return
  // Never discard a fitted driveway in order to force the split.
  const g=f.garage
  if(g&&!units.some(({l,r})=>g.t-g.w*.5>l+.151&&g.t+g.w*.5<r-.151&&
      Math.max(g.t-l,r-g.t)>g.w*.5+2.035))return
  add(f.units?'refine':'new')
  add('n'+n)
  rows.push(data)
}
const order=k=>{const [i,j]=k.split('_').map(Number);return Math.floor(i/3)*60000+j*10+(i+600)%3}
keys.sort((a,b)=>order(a)-order(b))
const t0=Date.now()
for(const key of keys){
  const file=join(root,'parcel-rings',key+'.gz')
  if(!existsSync(file))continue
  const s=get(key)
  if(!s||!s.b.length)continue
  const sites=parcels(file)
  if(!sites.length)continue
  area(s.x+600,s.z+600,790)
  const b={region:world}
  for(const m of world.houses(s.x+600,s.z+600,600.1)){
    const {r}=m
    if(m.s!==s||!dwelling(r)||r[7]>3||r[3]>107||r[11]?.length)continue
    const lines=edges(corners(r[1],s)),f=frontage(b,m,lines)
    if(!f?.door||!f.street)continue
    add('checked')
    const near=sites.filter(p=>p.a<m.c&&p.c>m.a&&p.b<m.d&&p.d>m.b)
    single(m,f,near)
    terrace(m,f,near,lines)
  }
  add('sheets')
  if(!(counts.sheets%150))console.error(key,counts.sheets,counts.checked,counts.correct,counts.complete,counts.new,counts.refine,Math.round((Date.now()-t0)/1000))
}
console.error(counts)
// Encode one short packet per sheet. IDs are signed, variable length.
// Address anchors use the sheet's original decimetres. The end of each
// unit is measured in cm along the façade, relative to its centre.
const packets=new Map()
for(const [key,id,stamp,face,...values] of [...labels,...rows]){
  if(!packets.has(key))packets.set(key,[])
  const bytes=packets.get(key)
  let v=id<0?-2*id-1:2*id
  if(!Number.isSafeInteger(v))throw Error('Bad ID '+id)
  while(v>=128){
    bytes.push((v&127)|128)
    v=Math.floor(v/128)
  }
  bytes.push(v,stamp,stamp>>8,stamp>>16,stamp>>24,face+1)
  if(face>=0)bytes.push(values.length/3)
  for(const a of values){
    if(Math.abs(a)>32767)throw Error('Coordinate outside sheet '+id)
    bytes.push(a,a>>8)
  }
}
const text=[
  '// LINZ NZ Primary Parcels and NZ Addresses (CC BY 4.0).',
  '// Generated by scripts/auckland/architecture-parcel-fronts.mjs.',
  'export const parcelPages={'
]
for(const key of [...packets.keys()].sort())
  text.push("  '"+key+"':'"+Buffer.from(packets.get(key)).toString('base64')+"',")
text.push('}','')
writeFileSync('src/auckland/architecture-parcel-data.js',text.join('\n'))
writeFileSync(join(root,'parcel-joins.json'),JSON.stringify({labels,rows}))
