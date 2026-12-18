// Run after sidewalk_tags.py. OSM tags belong to their source way.
// The other side, crossing geometries and mapped footways stay intact.
// node scripts/auckland/sidewalk-tags.mjs /tmp/side-tags.json src/auckland [audit.json]
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {District} from '../../src/auckland/batch.js'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import {district} from '../../test/district.mjs'
import {unpackSheet} from '../../src/auckland/archive.js'
import {measuredWalks} from '../../src/auckland/streetscape-measured-walks.js'
import {medianWalks} from '../../src/auckland/streetscape-medians.js'
import {footwayOffset,vergeLanes} from '../../src/auckland/streetscape-verge.js'
import {separateWidths} from '../../src/auckland/streetscape-widths.js'
import {walkSection} from '../../src/auckland/streetscape-sections.js'
import {returnPaths} from '../../src/auckland/streetscape-turns.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {nearSegment} from '../../src/auckland/world.js'

const {world}=district()
const input=JSON.parse(readFileSync(process.argv[2]))
const pages=[...new Set(Object.values(input).flatMap(v=>v.sheets))].sort()
const byId=new Map()
const read=file=>gunzipSync(Buffer.from(readFileSync(file,'ascii').split('"')[3],'base64'))
const data=key=>new URL('../../Auckland-data/'+key+'.js',import.meta.url)
function load(key){
  if(world.tiles.has(key))return world.tiles.get(key)
  const file=data('sheets/'+key)
  if(!existsSync(file))return
  const raw=read(file)
  const roads=JSON.parse(raw.subarray(raw.length-raw.readUInt32LE(16)).toString()).r
  measuredWalks(roads)
  medianWalks(roads)
  const baseline=new Map(roads.map(r=>[r[0],r[4]]))
  const s=unpackSheet(raw,false,null,read(data('earth/'+key)))
  // Use the original archive for deterministic repeat builds.
  for(const r of s.r)if(input[r[0]]||input[-r[0]]){
    if(baseline.has(r[0]))r[4]=(r[4]&~768)|(baseline.get(r[0])&768)
  }
  world.tiles.set(key,s)
  return s
}
const keyAt=(x,z)=>Math.floor(x/1200)+'_'+Math.floor(z/1200)

function witness(way,side,x,z,y){
 const {tx,tz,half}=way
 let hit
 for(const p of world.segments(x,z,12)){
  if(p.k<11||p.k>13||p.flags&14||Math.abs(p.tx*tx+p.tz*tz)<.852)continue
  const t=Math.min(p.len,Math.max(0,(x-p.ax)*p.tx+(z-p.az)*p.tz))
  const a=p.ax+p.tx*t,b=p.az+p.tz*t
  const depth=side*((a-x)*tz-(b-z)*tx)-half
  if(depth<-.14||depth>7.47||Math.abs((a-x)*tx+(b-z)*tz)>1.365||hit&&depth>=hit.depth)continue
  load(keyAt(a,b))
  const free=sealDistance(world,a,b,8)
  if(free<.117||free<depth-2.2||Math.abs(world.terrain(a,b)-y)>.43+.135*depth)continue
  if(world.blocked(a,b,.25))continue
  hit={depth,id:p.id,ax:a,az:b,half:p.half}
 }
 return hit
}
function observe(tile,r,sign,token,tags){
 const {ax,az,tx,tz,len,half,flags,k,id}=r
 const result=byId.get(token)||{token,name:r.name,k,flags,tags,length:0,steep:0,parallel:0,
   other:0,overlap:0,cross:0,steps:0,traffic:0,stops:0,spur:0,otherRoute:0,
   sheets:new Set(tags.sheets),collar:new Set(),paths:new Set(),ramps:[],sample:[],maxMissing:0}
 byId.set(token,result)
 const q=result,gap=footwayOffset(r,sign)
 if(!(flags&(sign>0?256:512))||flags&94||gap!==(k<5?1.27:2.23)||
   walkSection(r,sign,gap)||returnPaths(k,flags,half,r.r[7])){q.skip='reserved';return}
 const lane=vergeLanes(r).find(l=>((l.ax-ax)*tz-(l.az-az)*tx)*sign>0)
 if(!lane){q.skip='unknown';return}
 const n=Math.ceil(len/.981),ds=len/n
 let missing=0
 for(let i=0;i<n;i++){
  const t=(i+.5)/n,u=ax+tx*len*t,v=az+tz*len*t
  if(u<tile.x||u>=tile.x+1200||v<tile.z||v>=tile.z+1200)continue
  const x=lane.ax+(lane.bx-lane.ax)*t,z=lane.az+(lane.bz-lane.az)*t
  if(!load(keyAt(x,z))){q.skip='edge';continue}
  q.length+=ds
  const nx=tz*sign,nz=-tx*sign
  const height=(d,t=0)=>world.terrain(x+nx*d+tx*t,z+nz*d+tz*t)
  const tilt=Math.abs(height(-.677)-height(.677))/1.354
  const step=Math.abs(height(0,.47)-height(0,-.47))/.94
  const grade=world.terrain(u,v),free=sealDistance(world,x,z,4)
  if(tilt>.205)q.steep+=ds
  if(step>.25)q.steps+=ds
  if(free<.36)q.traffic+=ds
  const match=witness(r,sign,u,v,grade),other=witness(r,-sign,u,v,grade)
  if(match){
    q.parallel+=ds
    q.paths.add(match.id)
    if(Math.hypot(match.ax-x,match.az-z)<match.half+1.36)q.overlap+=ds
    missing=0
  }else{
    missing+=ds;q.maxMissing=Math.max(q.maxMissing,missing)
  }
  if(other)q.other+=ds
  if(other||flags&(sign>0?512:256))q.otherRoute+=ds
  for(const e of world.segments(x,z,6)){
    if(e.k<11||e.k>17||e.flags&14||Math.abs(tx*e.tx+tz*e.tz)>.849)continue
    const d=Math.sqrt(nearSegment(x,z,e.ax,e.az,e.bx,e.bz))
    if(d>e.half+.994)continue
    q.cross+=ds
    if(match&&nearSegment(match.ax,match.az,e.ax,e.az,e.bx,e.bz)<(e.half+match.half)**2)continue
    for(const [a,b]of [[e.ax,e.az],[e.bx,e.bz]]){
      if(Math.hypot(x-a,z-b)>1.38)continue
      if(sealDistance(world,a,b,3)<.44)continue
      const linked=world.roadAt(a,b,.41,f=>f.id!==e.id&&f.k>=10&&f.k<=14&&!(f.flags&6))
      if(linked)continue
      q.spur+=ds
      if(q.ramps.length<5)q.ramps.push([e.id,a,b,e.k])
    }
  }
  for(const p of world.transport.stops(x,z,4)){
    if(Math.hypot(x-p.x,z-p.z)<2.35)q.stops+=ds
  }
  if(!q.sample.length||tilt>q.sample[4])q.sample=[x,z,tx,tz,tilt,step]
  for(let i=Math.floor((x-45)/1200);i<=Math.floor((x+45)/1200);i++){
    for(let j=Math.floor((z-45)/1200);j<=Math.floor((z+45)/1200);j++){
      q.collar.add(i+'_'+j)
      if(x>i*1200-4&&x<i*1200+1204&&z>j*1200-4&&z<j*1200+1204)q.sheets.add(i+'_'+j)
    }
  }
 }
}
for(const key of pages){
 world.tiles.clear()
 const s=load(key)
 const roads=[...world.segments(s.x+600,s.z+600,600)]
 for(const r of roads)for(const sign of [1,-1]){
    const token=r.id*sign
    if(input[token])observe(s,r,sign,token,input[token])
 }
}
// The OSM side tag is necessary, but insufficient by itself. Require
// either visible grass on the old line and an alternative on the other
// side, or a continuous separately mapped path on this side.
function supported(q){
  const n=q.length,t=q.tags
  if(q.skip||n<Math.max(7.5,t.length*.957)||t.alignment<=.987||t.seen<=.85)return false
  if(q.spur||q.stops||q.cross>=Math.max(n*.12,3.3))return false
  if(t.tag==='separate')
    return q.parallel>.845*n&&q.maxMissing<3.14&&q.overlap>.69*n
  return (t.other==='yes'||t.other==='separate'||q.otherRoute>.87*n)&&
    t.green>.27&&t.bright<.13&&t.grey<.246&&q.parallel<.18*n&&q.otherRoute>.541*n
}
const supportedRows=[...byId.values()].filter(supported).sort((a,b)=>a.token-b.token)
const present=new Map(supportedRows.map(q=>[q.token,q]))
const keys=(rows,name)=>[...new Set(rows.flatMap(q=>[...q[name]]))].sort().filter(k=>existsSync(data('sheets/'+k)))
const trial=district()
const doors=new Set()
for(const key of keys(supportedRows,'sheets')){
  const [i,j]=key.split('_').map(Number)
  const x=i*1200+600,z=j*1200+600
  trial.area(x,z,791)
  for(const sheet of trial.world.tiles.values()){
    for(const r of sheet.r){
      if(present.has(r[0]))r[4]&=~256
      if(present.has(-r[0]))r[4]&=~512
    }
    sheet.segments=null
  }
  const streets=[...trial.world.segments(x,z,600)]
  for(const r of streets){
    if(!present.has(r.id)&&!present.has(-r.id))continue
    const n=Math.ceil(r.len/26)
    for(let k=0;k<n;k++){
      const d=(k+.5)*r.len/n
      for(const m of trial.world.houses(r.ax+d*r.tx,r.az+d*r.tz,61)){
        if(doors.has(m.id))continue
        doors.add(m.id)
        const b=new District(trial.world,Math.floor(m.x/60)*60,Math.floor(m.z/60)*60,60,0,1)
        const q=frontagePlan(b,m)
        if(!q?.road||q.path||q.shared||!q.foot||q.foot.joined)continue
        const token=q.road.id*Math.sign(q.nx*q.road.tz-q.nz*q.road.tx)
        const row=present.get(token)
        if(!row)continue
        const gap=sealDistance(trial.world,q.foot.bx,q.foot.bz,2)
        if(gap>.267)(row.curved??=[]).push(m.id)
      }
    }
  }
}
const ready=supportedRows.filter(q=>!q.curved||process.argv.includes('--fit-contacts'))
const sheets=keys(ready,'sheets'),collar=keys(ready,'collar')
console.log('OSM side candidates',supportedRows.length,'angled contact cases',supportedRows.filter(q=>q.curved).map(q=>[q.token,q.curved]))
console.log('Verified sides',ready.length,'m',ready.reduce((n,q)=>n+q.length,0),'m of steep terrain',ready.reduce((n,q)=>n+q.steep,0))
console.log('Relief --keys='+sheets.join(','))
console.log('Placement sheets',collar.join(','))
const absent=ready.filter(q=>q.tags.tag!=='separate').map(q=>q.token)
const separate=[...new Set([...separateWidths,...ready.filter(q=>q.tags.tag==='separate').map(q=>q.token)])]
const output=[
  '// Generated by scripts/auckland/sidewalk-tags.mjs from OSM and LINZ.',
  '// Signed OSM way IDs in node order, positive left and negative right.'
]
function append(name,ids){
  output.push('const '+name+'=new Set([')
  for(let i=0;i<ids.length;i+=8)output.push('  '+ids.slice(i,i+8).join(',')+',')
  output.push('])')
}
append('absent',absent)
append('separate',separate)
output.push('export const noSidewalk=(id,sign)=>absent.has(id*sign)',
  'export const separateSidewalk=(id,sign)=>separate.has(id*sign)',
  'export function taggedSides(roads){',
  '  for(const r of roads){',
  '    if(!(r[4]&768))continue',
  '    if(absent.has(r[0])||separate.has(r[0]))r[4]&=~256',
  '    if(absent.has(-r[0])||separate.has(-r[0]))r[4]&=~512',
  '  }','}','')
if(!ready.length)throw Error('No corroborated OSM side tags')
mkdirSync(process.argv[3],{recursive:true})
writeFileSync(join(process.argv[3],'streetscape-tags.js'),output.join('\n'))
if(process.argv[4]&&!process.argv[4].startsWith('--')){
  writeFileSync(process.argv[4],JSON.stringify({sheets,collar,ready},
    (k,v)=>v instanceof Set?[...v]:v))
}
