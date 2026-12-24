// Keep compact street-level observations on unchanged survey plans.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {bridgeClearances} from '../../src/auckland/archive.js'
import {pathBounds,within,nearSegment} from '../../src/auckland/world.js'
import {dripPages} from '../../src/auckland/architecture-drip-data.js'
import {dripMask,innerWalls,serviceFree} from '../../src/auckland/architecture-dripline.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {dwelling,frontage} from '../../src/auckland/architecture-front.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {measuredRow} from '../../src/auckland/architecture-row-pitch.js'
import {shelter} from '../../src/auckland/architecture-overhang.js'
import {partyLevel} from '../../src/auckland/architecture-household.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import {crownProfiles} from '../../src/auckland/architecture-roof-crowns.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'

const pages=JSON.parse('['+readFileSync(process.argv[2],'utf8').trim().replaceAll('\n',',')+']')
const stats={registered:0,edges:0,metres:0,pages:0,proposed:0,unmatched:0,protected:0,access:0,unsafe:0}
const {world,area,get}=district()
for(const key of Object.keys(dripPages))delete dripPages[key]
const log=[]
function pack(rows){
  const bytes=[]
  const variable=n=>{
    assert(Number.isInteger(n)&&n>0&&n<0x80000000)
    while(n>127){bytes.push((n&127)|128);n>>>=7}
    bytes.push(n)
  }
  let id=0
  for(const [fid,stamp,mask] of rows){
    variable(fid-id)
    id=fid
    for(let i=0;i<32;i+=8)bytes.push(stamp>>i&255)
    variable(mask)
  }
  return Buffer.from(bytes).toString('base64')
}

// Inspect affected corners and the whole wall recess. Keep existing
// approaches well clear and exclude close neighbouring structures.
function clearance(m,lines,i){
  const n=lines.length,e=lines[i]
  const previous=lines[(i+n-1)%n],next=lines[(i+1)%n]
  for(const side of [previous,next]){
    if(Math.abs(e.nx*side.nx+e.nz*side.nz)>.135||side.w<1.62)return false
  }
  if(e.w<4.2)return false
  const count=Math.ceil(e.w/.63)
  for(let j=0;j<=count;j++){
    const x=e.x+(e.u-e.x)*j/count,z=e.z+(e.v-e.z)*j/count
    for(const f of lines)if(f!==e&&f!==previous&&f!==next&&nearSegment(x,z,f.x,f.z,f.u,f.v)<1.17)return false
    if(world.blocked(x,z,.754,other=>other.id!==m.id))return false
  }
  return true
}

function verify(m,lines,mask){
  const plan=innerWalls(lines,mask)
  if(!plan)return false
  const level=openingHeight(m,lines)
  const path=lines.flatMap(e=>[e.x,e.z])
  for(let i=0;i<lines.length;i++){
    const e=plan.sides[i],before=lines[i]
    if(Math.abs(e.w-before.w)<.0001&&e.x===before.x&&e.z===before.z)continue
    if(e.w<1.05||e.nx*before.nx+e.nz*before.nz<.999999)return false
    const count=Math.ceil(e.w/.71)
    for(let j=0;j<=count;j++){
      const t=j/count,x=e.x+(e.u-e.x)*t,z=e.z+(e.v-e.z)*t
      // A shortened return may land on any original boundary. Ray
      // crossing alone gives different answers on opposite wall edges.
      if(!within(path,x,z)&&lines.every(f=>nearSegment(x,z,f.x,f.z,f.u,f.v)>1e-6))return false
      const ground=world.terrain(x,z),high=level(x,z)
      if(m.r[2]*.1+high-ground<2.56)return false
      const u=before.x+t*(before.u-before.x),v=before.z+t*(before.v-before.z)
      if(Math.abs(ground-world.terrain(u,v))>.152||Math.abs(high-level(u,v))>.184)return false
    }
  }
  return true
}

for(const [key,rows] of pages){
  const s=get(key),byId=new Map(s.b.map(r=>[r[0],r])),solar=solarPage(s.x,s.z)
  let ready=false
  const accepted=[]
  for(const [id,stamp,original,metrics] of rows){
    stats.proposed++
    const r=byId.get(id)
    if(!r||pitchStamp(r)!==stamp){stats.unmatched++;continue}
    const m={s,r,id,...pathBounds(r[1],.1,s.x,s.z)}
    const outline=corners(r[1],s),lines=edges(outline)
    if(id<=0||r[6]!==1||!dwelling(r)||r[9]||r[10]?.length||r[11]?.length||!r[12]?.length||
       r[13]?.length||r[14]?.length||lines.length*2!==r[1].length||solar?.has(id)||
       crownProfiles(r)||nativeRoofs[id]||appearanceFor(id)||measuredSides(m)||serviceRole(id)||
       tierRecord(m,outline)||setbackRecord(m,outline)||measuredRow(m)||bridgeClearances.has(id)||
       landmark(m.x,m.z,id)){
      stats.protected++
      continue
    }
    if(!ready){area(s.x+600,s.z+600,750);ready=true}
    const layout=frontage({region:world},m,lines)
    let mask=serviceFree(lines,layout,original)
    if(!mask||schoolBuilding(m,world)||shelter(m,world,lines,layout)||lines.some(e=>partyLevel(e,layout.neighbours)!=null)){
      stats.access++
      continue
    }
    for(let j=0;j<lines.length;j++)if(mask&1<<j&&!clearance(m,lines,j))mask&=~(1<<j)
    if(!mask||!verify(m,lines,mask)){
      stats.unsafe++
      continue
    }
    accepted.push([id,stamp,mask])
    let k=0
    for(let j=0;j<lines.length;j++)if(original&1<<j){
      const data=metrics[k++]
      if(mask&1<<j){
        stats.edges++
        stats.metres+=lines[j].w
        if(process.argv[4])log.push([key,id,j,...data])
      }
    }
    stats.registered++
  }
  if(accepted.length){
    accepted.sort((a,b)=>a[0]-b[0])
    dripPages[key]=pack(accepted)
    for(const [id,,mask] of accepted)assert.equal(dripMask({id,r:byId.get(id),s}),mask)
    stats.pages++
  }
  if(stats.proposed%500<rows.length)console.error(stats.proposed,stats.registered,stats.edges)
}
const code=['// Estimated wall returns from 2024 surface transitions. See eave-lines.md.',
  'export const dripPages={',...Object.keys(dripPages).sort().map(key=>'  "'+key+'":"'+dripPages[key]+'",'),'}',''].join('\n')
console.log({...stats,bytes:code.length,gzip:gzipSync(code).length})
writeFileSync(process.argv[3],code)
if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(log))
