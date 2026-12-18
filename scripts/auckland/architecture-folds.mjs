// Generate an exact update for historical outlook exports, without
// modifying their measured terrain, plant returns or other building data.
// node scripts/auckland/architecture-folds.mjs /path/to/folds.json --write
import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {packRoofs} from './packed-roofs.mjs'
import {bridgeClearances,unpackSheet} from '../../src/auckland/archive.js'
import {pathBounds,hash} from '../../src/auckland/world.js'
import {roofPages} from '../../src/auckland/roof-levels.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {hallRoof} from '../../src/auckland/architecture-podium.js'
import {corners,edges} from '../../src/auckland/roofs.js'
import {ridgeProfiles,ridgePlan} from '../../src/auckland/architecture-fold-plan.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {roofColour} from '../../src/auckland/homes.js'
import {withSeed} from '../../src/mesh.js'

const input=JSON.parse(readFileSync(process.argv[2],'utf8'))
const source=(folder,cell)=>{
  const file='Auckland-data/'+folder+'/'+cell+'.js'
  if(!existsSync(file))return null
  return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}

function contiguous(block,p,n){
  const count=block.readUInt32LE(0)
  if(!count)return
  const coords=block.subarray(8,8+6*count)
  let start=-1
  outer:for(let k=0;k+count<=n;k++){
    if(p[k]!==coords[0]||p[n+k]!==coords[count])continue
    for(let a=0;a<6;a++){
      if(!p.subarray(a*n+k,a*n+k+count).equals(coords.subarray(a*count,(a+1)*count)))continue outer
    }
    assert(start===-1,'Ambiguous historical geometry')
    start=k
  }
  if(start>=0)return [start,count,shapeHash(p,n,start,count)]
}

// Compare to what a visitor sees now, including the existing measured
// planes. The median and upper tail of the errors must both improve.
const absBefore=[],absAfter=[]
const ascending=(a,b)=>a-b
const summary=errors=>{
  errors.sort(ascending)
  return [.5,.85].map(k=>Number(errors[Math.floor(k*errors.length)].toFixed(4)))
}
function improves(m,samples,params){
  const {r,id,s}=m
  const ring=corners(r[1],s),low=(r[2]+r[3])*.1,high=(r[2]+r[4])*.1
  const b={level:3,mode:19,face(){},line(){}}
  const h=hallRoof(b,m,ring,[],edges(ring),low,high,r[8],r[5])
  ridgeProfiles.set(id,{params,r})
  const q=ridgePlan(m,low,high)
  ridgeProfiles.delete(id)
  if(!q)return false
  const before=[],after=[]
  for(let k=0;k<samples.length;k+=3){
    const x=s.x+.5+samples[k],z=s.z+.5+samples[k+1]
    const y=samples[k+2]*.001
    before.push(Math.abs(h(x,z)-y))
    after.push(Math.abs(q(x,z)-y))
  }
  assert(before.length>=96)
  const prior=summary(before),next=summary(after)
  if(!next.every((v,i)=>v+.012<prior[i]))return false
  for(const v of before)absBefore.push(v)
  for(const v of after)absAfter.push(v)
  return true
}

const levels=new Set(Object.values(roofPages).flatMap(page=>page.slice(2).map(q=>q[0])))
const pages={},skipped=[],newer=[],missing=[],same=[]
let changed=0,before=0,after=0
ridgeProfiles.clear()

for(const cell of Object.keys(input).sort()){
  const [i,j]=cell.split('_').map(Number)
  const s=unpackSheet(source('sheets',cell),false,source('roofs',cell))
  const out=source('outlook',cell)
  const offset=16+14*out.readUInt32LE(8)
  const n=out.readUInt32LE(offset),size=out.readUInt32LE(offset+4)
  const p=out.subarray(offset+8),seen=new Uint8Array(n),entries=[]
  for(const [id,params,samples] of input[cell]){
    const row=s.b.find(r=>r[0]===id)
    // Roads and stations that postdate the DSM can retire a contour.
    if(!row){skipped.push(id); continue}
    const m={...pathBounds(row[1],.1,s.x,s.z),s,r:row,id}
    // Existing site-specific structures and measured plant corrections
    // have priority. An eligible span has just one exterior perimeter.
    if(id===4080002||id===-178293249135||bridgeClearances.has(id)||levels.has(id)||serviceRole(id)||
      publicShell(row)||terrace(m)||landmark(m.x,m.z,id)||row[3]>220||
      row[10]?.length||row[11]?.length||!improves(m,samples,params)){
      skipped.push(id)
      continue
    }
    // Unlabelled horticultural blocks often sit on land mapped only
    // as farmland. Accept repeated symmetric runs in the farm polygon
    // and the same 30-foot nursery spans on its unmapped margins.
    const [,,,eave,top,,kind,floors,,name]=row
    const zone=s.zone[Math.floor((m.x-s.x)*.25)+300*Math.floor((m.z-s.z)*.25)]
    const width=params[1]
    const farmland=zone===6&&width>=3480&&width<=12500
    const frame=zone===0&&Math.abs(width-9144)<108&&top-eave>=16
    if((farmland||frame)&&kind===6&&floors===1&&!name&&eave<=48&&
       params[3]===500&&params[4]===0)params[4]=1
    const old=row.slice(0,15)
    withSeed(hash(m.x,m.z,id),()=>{old[5]=roofColour(row[5])})
    const previous=packRoofs(i,j,[old])
    // The height sampler replaces old[12]. Keep existing plant and vents.
    const r=old.slice(0,10)
    if(old[13]?.length||old[14]?.length){
      r[10]=[]
      r[11]=[]
    }
    if(old[13]?.length)r[13]=old[13]
    if(old[14]?.length)r[14]=old[14]
    ridgeProfiles.set(id,{params,r})
    const updated=packRoofs(i,j,[r])
    if(updated.equals(previous)){
      same.push(id)
      continue
    }
    const span=contiguous(previous,p,n)
    if(!span){
      // A later full export can contain the measured geometry already.
      if(!contiguous(updated,p,n)){
        missing.push(id)
        continue
      }
      newer.push(id)
      entries.push([0,0,0,params,r])
    }else{
      const [first,count]=span
      assert(first+count<=n&&!seen.subarray(first,first+count).includes(1))
      seen.fill(1,first,first+count)
      entries.push([...span,params,r])
    }
    changed++
    before+=previous.readUInt32LE(0)
    after+=updated.readUInt32LE(0)
  }
  if(!entries.length)continue
  // Every archived triangle must lie wholly in or out of these spans.
  let k=0
  for(let t=0;t<size;t+=3){
    const a=seen[k+=p.readInt8(16*n+t)]
    const b=seen[k+=p.readInt8(16*n+t+1)]
    const c=seen[k+=p.readInt8(16*n+t+2)]
    assert(a===b&&b===c,'Mixed triangle in '+cell)
  }
  pages[cell]=[n,size,...entries.sort((a,b)=>a[0]-b[0])]
}
const rows=Object.entries(pages).map(([key,page])=>'  '+JSON.stringify(key)+':'+JSON.stringify(page))
const text='// Generated by scripts/auckland/architecture-folds.mjs.\nexport const foldPages={\n'+rows.join(',\n')+'\n}\n'
console.log({samples:absBefore.length,oldError:summary(absBefore),newError:summary(absAfter)})
console.log({changed,before,after,bytes:text.length,pages:rows.length,skipped,newer,same,missing})
if(process.argv.includes('--write')){
  assert(!missing.length,'Inspect unmatched historical sites first')
  writeFileSync('src/auckland/architecture-fold-pages.js',text)
}
