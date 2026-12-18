// node scripts/auckland/roof-levels.mjs /tmp/levels.json [--out=path] [--write]
// The input is the audit produced by roof-levels.py. Read the immutable
// survey sheets directly so repeated runs can never adopt earlier deltas.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {packRoofs} from './packed-roofs.mjs'
import {roofCovers} from './roof-covers.mjs'
import {pathBounds,hash,within,nearSegment} from '../../src/auckland/world.js'
import {withSeed} from '../../src/mesh.js'
import {roofColour} from '../../src/auckland/homes.js'
import {corners,edges,roof} from '../../src/auckland/roofs.js'
import {profile} from '../../src/auckland/architecture-elevation.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {surveyedAwnings} from '../../src/auckland/architecture-awning-data.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import {bridgeClearances} from '../../src/auckland/archive.js'
import {roofIdentity} from '../../src/auckland/roof-levels.js'

const args=process.argv.slice(2)
const input=JSON.parse(readFileSync(args[0],'utf8'))
const output=args.find(a=>a.startsWith('--out='))?.slice(6)||
  (args.includes('--write')?'src/auckland/roof-levels-data.js':null)
const read=(folder,key)=>gunzipSync(Buffer.from(
  readFileSync('Auckland-data/'+folder+'/'+key+'.js','utf8').split('"')[3],'base64'))

// Require a unique match across all three coordinates of every vertex.
// Store the same position hash as the worker's stale-page guard.
function locate(block,p,n){
  const count=block.readUInt32LE(0)
  if(!count)return
  const coords=block.subarray(8)
  let start=-1
  outer:for(let k=0;k+count<=n;k++){
    if(p[k]!==coords[0]||p[k+n]!==coords[count])continue
    for(let a=0;a<6;a++){
      if(!p.subarray(k+a*n,k+a*n+count).equals(coords.subarray(a*count,(a+1)*count)))continue outer
    }
    if(start!==-1)throw Error('Ambiguous skyline sequence')
    start=k
  }
  if(start>=0)return [start,count,shapeHash(p,n,start,count)]
}

const stats={pages:0,proposed:0,matches:0,splits:0,vents:0,cowls:0,closed:0,sites:0,points:0,
  old:0,after:0,removed:0,inserted:0,skipped:0}
function evaluate(m,skin,plan){
  const [lo,hi,upper,checks]=plan
  const {s}=m
  let before=0,after=0,points=0,a=0,b=0,above=0
  for(let k=0;k<checks.length;k+=3){
    const x=checks[k]+.5,z=checks[k+1]+.5
    const high=within(upper,x*10,z*10)
    const measured=checks[k+2]*.01
    const prev=skin(s.x+x,s.z+z)
    const next=(high?hi:lo)*.1
    // Cap individual outliers from trees and aerials at five metres.
    const original=Math.min(5,Math.abs(measured-prev))
    const changed=Math.min(5,Math.abs(measured-next))
    if(!Number.isFinite(original))return
    before+=original
    after+=changed
    a+=original*original
    b+=changed*changed
    points++
    if(high)above++
  }
  // Hold-out improvement is required on absolute and squared error. A
  // few large residuals or a thin elevated strip alone are insufficient.
  if(Math.min(above,points-above)<6||points<42||after>before*.725||
     after>points*.714||before-after<points*.392||b>a*.607)return
  return {points,before,after}
}

function measured(m,skin,plan,units){
  const {r,s}=m
  const original=r[13]
  if(!units||original&&original[0]!==units[0])return
  const result=[units[0]]
  for(let k=1;k<units.length;k+=6){
    const x=units[k],z=units[k+1]
    const upper=plan?.[2]
    const high=upper&&within(upper,x,z)
    const top=plan?plan[high?1:0]*.1:skin(s.x+x*.1,s.z+z*.1)
    if(Math.abs(top-units[k+5]*.1)>.97)continue
    if(upper){
      let edge=false
      for(let a=0,b=upper.length-2;a<upper.length;b=a,a+=2)
        if(nearSegment(x,z,upper[a],upper[a+1],upper[b],upper[b+1])<188)edge=true
      if(edge)continue
    }
    result.push(...units.slice(k,k+5))
  }
  if(result.length>=16)return result
}

const pages={}
for(const key of Object.keys(input).sort()){
  const [i,j]=key.split('_').map(Number)
  const s={x:1200*i,z:1200*j}
  const survey=read('sheets',key)
  const all=JSON.parse(survey.subarray(-survey.readUInt32LE(16)))
  const buildings=new Map(all.b.map(r=>[r[0],r]))
  const records=JSON.parse(read('roofs',key))
  const raw=read('outlook',key)
  const o=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(o),size=raw.readUInt32LE(o+4)
  const p=raw.subarray(o+8)
  const page=[n,size]
  for(const [id,proposed,vents,shift] of input[key]){
    const r=buildings.get(id)
    if(!r||r[10]?.length||r[11]?.length||records[id]||surveyedAwnings[id]||
       publicShell(r)||bridgeClearances.has(id))continue
    const m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
    const config=profile(m)
    if(landmark(m.x,m.z,id)||terrace(m)||config.special||config.residential||config.form===9)continue
    if(records.plant?.[id]){
      r[9]??=''
      r[10]=[]
      r[11]=[]
      r[13]=records.plant[id]
    }
    const source=roofIdentity(r)
    const ring=corners(r[1],s)
    const skin=roof({level:3,face(){}},ring,[],edges(ring),r[3]*.1,r[4]*.1,r[8],0,false)
    let plan=proposed
    const assessment=plan&&evaluate(m,skin,plan)
    if(!assessment)plan=null
    const [extra,covers]=roofCovers(id,measured(m,skin,plan,vents),shift)
    if(!plan&&!extra)continue
    const row=[id,source,extra||null]
    const colour=withSeed(hash(m.x,m.z,id),()=>roofColour(r[5]))
    if(plan){
      stats.proposed++
      // Preserve the installed roof palette and earlier measured plant.
      const old=r.slice()
      old[5]=colour
      const [lo,hi,upper]=plan
      const replacement=[id,r[1],r[2],lo,lo,colour,r[6],r[7],0,r[9]||'',
        [[hi,upper]],[],null,r[13]||null]
      if(extra)replacement[13]=r[13]?[...r[13],...extra.slice(1)]:extra
      const existing=locate(packRoofs(i,j,[old]),p,n)
      const next=packRoofs(i,j,[replacement])
      if(!existing&&!locate(next,p,n)){stats.skipped++;continue}
      stats.matches++
      row.push(...(existing||[0,0,0]),replacement)
      stats.old+=assessment.before
      stats.after+=assessment.after
      stats.points+=assessment.points
      stats.removed+=existing?.[1]||0
      stats.inserted+=next.readUInt32LE(0)
      stats.splits++
    }
    if(extra){
      stats.vents+=(extra.length-1)/5
      row[7]=[...shift,colour]
      if(covers){
        row[8]=covers
        stats.cowls+=covers.match(/[rt]/g)?.length||0
        stats.closed+=covers.match(/w/g)?.length||0
      }
    }
    stats.sites++
    page.push(row)
  }
  if(page.length>2)pages[key]=page
}
stats.pages=Object.keys(pages).length
const js='// Generated by scripts/auckland/roof-levels.mjs. NZTM heights and plans in dm.\n'+
  'export const roofPages={\n'+Object.entries(pages).map(([id,rows])=>
    JSON.stringify(id)+':'+JSON.stringify(rows)).join(',\n')+'\n}\n'
console.log({...stats,old:stats.old/stats.points,after:stats.after/stats.points,
  bytes:Buffer.byteLength(js),compressed:gzipSync(js,{level:9}).length})
if(output)writeFileSync(output,js)
