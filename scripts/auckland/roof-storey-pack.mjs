// Register both the untouched walking row and its complete prior skyline.
// Validate using the browser's actual quantised roof, including fittings.
import assert from 'node:assert/strict'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {isDeepStrictEqual as same} from 'node:util'
import {district} from '../../test/district.mjs'
import {corners,edges,openingHeight,edgeLevel} from '../../src/auckland/roofs.js'
import {pathBounds,nearSegment,within} from '../../src/auckland/world.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {shelter} from '../../src/auckland/architecture-overhang.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import {dripMask} from '../../src/auckland/architecture-dripline.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {wingRoof,sectionPeak} from '../../src/auckland/architecture-wing-roof.js'
import {dualSteps} from '../../src/auckland/architecture-dual-steps.js'
import {gradedPages} from '../../src/auckland/architecture-graded-data.js'
import {asymmetricPages} from '../../src/auckland/architecture-asymmetric-data.js'
import {offsetPage} from '../../src/auckland/architecture-infill.js'
import {elevatedPages} from '../../src/auckland/architecture-upper-data.js'
import {steppedPages} from '../../src/auckland/architecture-stepped-data.js'
import {steppedRows,bindStep} from '../../src/auckland/architecture-stepped-plan.js'
import {oldEnvelopes} from '../../src/auckland/architecture-recovery-far.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {previous} from './roof-spans.mjs'
import {observations,roofComparison} from './roof-compound-surface.mjs'

const changes=process.argv.includes('--changes')
const graded=changes||process.argv.includes('--graded')
const asymmetric=graded||process.argv.includes('--asymmetric')
const supplement=asymmetric||process.argv.includes('--supplement')
for(const key of Object.keys(dualSteps))delete dualSteps[key]
if(!changes)for(const key of Object.keys(gradedPages))delete gradedPages[key]
if(!graded)for(const key of Object.keys(asymmetricPages))delete asymmetricPages[key]
if(!asymmetric)for(const key of Object.keys(elevatedPages))delete elevatedPages[key]
if(!supplement)for(const key of Object.keys(steppedPages))delete steppedPages[key]
const [fits,controls,dense,out,report]=process.argv.slice(2)
const points=observations(controls),returns=observations(dense)
const page=new Map(),accepted=[],declined=[],laser=[]
for(const line of readFileSync(fits,'utf8').trim().split('\n')){
  const [key,offer]=JSON.parse(line)
  if(!page.has(key))page.set(key,[])
  page.get(key).push(offer)
}
const {world,area,get}=district()
const data=changes?
  ['// Two-date checks of Auckland roof levels. See scripts/auckland/roof-dual-steps.md.',
    'export const dualSteps={']:graded?
  ['// Sloping sites from 2024 Auckland LiDAR. See scripts/auckland/roof-storey.md.',
    'export const gradedPages={']:asymmetric?
  ['// Independent eave fits. Auckland 2024 LiDAR. See scripts/auckland/roof-storey.md.',
    'export const asymmetricPages={']:supplement?
  ['// Auckland 2024 LiDAR surface and classified returns. See scripts/auckland/roof-storey.md.',
    'export const elevatedPages={']:
  ['// Two-storey roof changes from the 2024 Auckland DSM. See scripts/auckland/roof-storey.md.',
    'export const steppedPages={']
const ids=new Set(),shortSteps=new Set()
const stats={}
const reject=(id,reason)=>{
  declined.push([id,reason])
  stats[reason]=(stats[reason]||0)+1
}

function pack(offers,hashes){
  const raw=[]
  const byte=n=>{
    assert(Number.isInteger(n)&&n>=0&&n<256)
    raw.push(n)
  }
  const short=n=>{
    assert(Number.isInteger(n)&&n>=-32768&&n<32768)
    byte(n&255);byte(n>>8&255)
  }
  const word=n=>{
    assert(Number.isInteger(n)&&n>=0&&n<2**32)
    short(n<<16>>16);short(n>>16)
  }
  for(const [id,stamp,[x,z],[base,wall,peak,kind,n,shape,prior],[angle,boxes,,planes]] of offers){
    word(id);short(x);short(z);short(base)
    word(stamp);word(hashes?.get(id)??0)
    byte(wall);byte(peak)
    byte(kind-1+2*(n-1)+4*shape+(prior?.length?0:16)+(shortSteps.has(id)?32:0)+(graded?64:0))
    short(angle)
    byte(planes.length)
    for(const set of planes){
      byte(set.length)
      for(const plane of set)for(const value of plane)short(Math.round(value*1000))
    }
    byte(boxes.length)
    const ordered=graded?boxes.slice().sort((a,b)=>a[0]-b[0]):boxes
    for(const [k,...rect] of ordered){
      byte(k)
      for(const value of rect)short(Math.round(value*100))
    }
  }
  return Buffer.from(raw).toString('base64')
}

function layout(m,lines){
  const f=frontage({region:world},m,lines)
  if(!f||!f.front||f.units||f.court||f.shutters||shelter(m,world,lines,f))return
  const step=stepPlan(world,m,f)
  const openings=[f.door,f.garage||f.wing?.garage,f.service]
  const door=q=>q&&[q.x,q.z,q.y,q.w,q.nx,q.nz]
  const stair=step&&[step.y,step.depth,step.width,step.l,step.r,step.run,step.rise,step.turn,step.count]
  const front=lines.indexOf(f.front)
  if(front<0||f.door&&!step)return
  return {f,step,openings,signature:[front,f.period,...openings.map(door),stair]}
}

function access(m,row,shape,group,direct){
  const {r}=m,datum=r[2]*.1,lines=edges(shape)
  const before=layout(m,edges(shape)),after=layout({...m,r:row},lines)
  if(!before||!after)return 'layout'
  if(!same(before.signature,after.signature))return 'threshold'
  if(after.step&&after.step.room<1.98)return 'head'
  const old=openingHeight(m,lines)
  const roof=wingRoof({level:3,face(){}},group,lines,r[5])
  // A measured stack needs its full flashing clear of both the eave
  // and any change of roof level. Keep the original shaft position.
  if(r[13]?.length){
    if(!supplement||r[13].length!==6)return 'stack'
    const x=m.s.x+r[13][1]*.1,z=m.s.z+r[13][2]*.1
    const {base:[ox,oz,c,s],joints}=group.sections
    const a=c*(x-ox)+s*(z-oz),b=s*(x-ox)-c*(z-oz)
    if(!within(r[1],x-m.s.x,z-m.s.z,.1)||lines.some(e=>nearSegment(x,z,e.x,e.z,e.u,e.v)<.94)||
       joints.some(([,,x,z,u,v])=>nearSegment(a,b,x,z,u,v)<.94))return 'flashing'
  }
  const peak=sectionPeak(group.sections.roofs)
  if(peak>10.37||Math.abs(.1*r[4]-peak)>1.62)return 'peak'
  // On hillsides the central datum need not correspond to either
  // storey. Measure the two runs around the actual range of eaves.
  const levels=graded&&lines.flatMap(e=>e.pieces.map(side=>edgeLevel(side,side.tier)-datum))
  const mid=graded&&(Math.max(...levels)+Math.min(...levels))*.5
  let raised=0,low=0,split=0
  for(const e of lines){
    if(e.pieces.length>1)split++
    for(const side of e.pieces){
      const foot=edgeLevel(side,side.tier)-datum
      if(side.w<.065)return 'sliver'
      if(!graded&&foot<2.318)return 'eave'
      if(foot>(graded?mid+.16:4.68))raised+=side.w
      if(foot<(graded?mid-.16:4.36))low+=side.w
      const intervals=Math.ceil(side.w/.5)
      const tests=graded?(side.tier.bends?.(side)??[]):[]
      const positions=graded?[...tests,...Array.from({length:intervals+1},(_,k)=>k/intervals)]:[0,.5,1]
      for(const t of [...positions,...(side.pitchBreaks||[])]){
        const x=side.x+t*(side.u-side.x),z=side.z+t*(side.v-side.z)
        const h=side.tier(x,z)-datum
        // A low outbuilding can be well below the central datum.
        // Keep the standard margin on every lowered grid-only eave.
        const lowered=h<old(x,z)-.04
        const margin=graded&&(direct||!lowered)?2.03:2.153
        if((graded||lowered)&&h+datum-world.terrain(x,z)<margin)return 'grade'
      }
    }
  }
  if(raised<4.46||low<3.5)return 'extent'
  for(const [index,q] of after.openings.entries())if(q){
    const threshold=index===0?Math.max(after.step?.y??q.y,q.y):q.y
    for(const t of [-.5,-.25,0,.25,.5]){
      const x=q.x+t*q.w*q.nz,z=q.z-t*q.w*q.nx
      if(!(roof(x,z)-datum-threshold>=(index===0?2.262:2.137)))return 'head'
    }
    const face=index===1&&after.f.wing?.garage===q?after.f.wing.front:after.f.front
    const lintel=Math.min(...face.pieces.map(side=>edgeLevel(side,side.tier)))-datum
    if(!(lintel-threshold>=(index===0?2.153:2.083)))return 'lintel'
  }
  return {raised,low,split,peak,entry:after.signature}
}

function measure(list,xyz){
  const [n,...errors]=list
  const cells=new Map()
  for(let k=0;k<n;k++){
    const [x,z]=xyz[k],key=Math.floor(x*2)*4096+Math.floor(z*2)
    if(!cells.has(key))cells.set(key,[0,0,0,0,0])
    const row=cells.get(key)
    row[0]++
    for(let t=0;t<4;t++)row[t+1]+=errors[t][k]
  }
  const total=errors.map(a=>a.reduce((a,b)=>a+b,0))
  const balanced=[0,0,0,0]
  for(const [count,...values] of cells.values())for(let t=0;t<4;t++)balanced[t]+=values[t]/count
  return [[n,...total],[cells.size,...balanced]]
}

function improves([n,a,b,c,d],gain,limit){
  return Number.isFinite(a+b+c+d)&&b+gain*n<a&&d+gain*n<c&&Math.max(b,d)<n*limit
}

const rawFile=key=>'Auckland-data/outlook/'+key+'.js'
const spans=(i,j,p,n,table)=>oldEnvelopes(i,j,p,n,undefined,undefined,undefined,undefined,undefined,table)??[]
for(const key of [...page.keys()].sort()){
  const offers=page.get(key).sort((a,b)=>a[0]-b[0])
  const [i,j]=key.split('_').map(Number)
  const s=get(key)
  const reserved=asymmetric&&offsetPage(i,j)?.byId
  assert(s&&existsSync(rawFile(key)))
  const raw=gunzipSync(Buffer.from(readFileSync(rawFile(key),'utf8').split('"')[3],'base64'))
  assert.equal(raw.readUInt32BE(0),0x414b5632)
  const offset=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(offset),size=raw.readUInt32LE(offset+4),p=raw.subarray(offset+8)
  const old=new Map(s.b.map(r=>[r[0],r]))
  const table=steppedRows(i,j,pack(offers))
  for(const [id,,ring] of offers)table.get(id).ring=ring
  const prior=previous(i,j,p,n,size)
  const found=spans(i,j,p,n,table).filter(v=>table.has(v.r?.[0]))
  const test=roofComparison(points,world,s,raw,found)
  const compare=offers.some(([id])=>returns.has(id))&&roofComparison(returns,world,s,raw,found,true)
  const hashes=new Map()
  for(const offer of offers){
    const [id,stamp,ring,fields,,scores,edge]=offer
    const r=old.get(id)
    const m=r&&{id,r,s,...pathBounds(r[1],.1,s.x,s.z)}
    const paint=m&&measuredSides(m)
    if((reserved&&reserved.has(id))||!r||r[9]||pitchStamp(r)!==stamp||!dwelling(r)||nativeRoofs[id]||dripMask(m)||
       paint&&(asymmetric||!supplement||paint.some(q=>q.windows||q.inset||q.gable||q.ground||q.entry||q.visible||
         q.bands.length!==1||q.bands[0].upper))||bandSurvey(r)) {reject(id,'reserved');continue}
    const shape=corners(r[1],s)
    const local=shape.flatMap(([x,z])=>[Math.round((x-s.x)*10),Math.round((z-s.z)*10)])
    assert.deepEqual(local,ring)
    const q=table.get(id)
    const span=found.find(v=>v.r[0]===id)
    if(!span){reject(id,'missing');continue}
    if(prior.some(item=>item.first<span.end&&item.end>span.first)){reject(id,'overlap');continue}
    const row=r.slice()
    bindStep(s,row,q)
    const group=bandSurvey(row)
    assert(group?.volumes&&bandSurvey(span.r)?.volumes)
    const width=group.sections.joints.reduce((n,[,,x,z,u,w])=>n+Math.hypot(x-u,z-w),0)
    assert(Math.abs(width-edge[0])<.02)
    area(m.x,m.z,138)
    let cloud
    if(offer.at(-1)==='first'&&!returns.has(id)){reject(id,'cloud');continue}
    if(returns.has(id)){
      cloud=measure(compare(r,row,span.r),returns.get(id))
      if(graded&&!cloud.every(row=>row.every(Number.isFinite))){reject(id,'incomplete');continue}
      laser.push([id,cloud])
      if(!cloud.every(q=>improves(q,.031,.36))){reject(id,'controls');continue}
    }
    if(schoolBuilding(m,world)){reject(id,'school');continue}
    const direct=offer.at(-1)==='first'
    let profile=access(m,row,shape,group,direct)
    if(supplement&&profile==='threshold'){
      // The extra headroom could grow a veranda. Try retaining the
      // original doorstep and recheck the entire landing and stair.
      const previous=layout(m,edges(shape))?.f.door
      if(previous?.reach===.704){
        const copy=r.slice()
        bindStep(s,copy,{...q,shortStep:true})
        profile=access(m,copy,shape,bandSurvey(copy),direct)
        if(typeof profile!=='string'){
          shortSteps.add(id)
          bindStep(s,row,{...q,shortStep:true})
        }
      }
    }
    if(typeof profile==='string'){reject(id,profile);continue}
    const held=scores[2]
    if(held[2]>=held[1]-.067||held[2]>.337){reject(id,'held');continue}
    const result=test(r,row,span.r)
    if(!improves(result,.075,.358)){reject(id,'geometry');continue}
    const packed=shapeHash(p,n,span.first,span.end-span.first)
    assert(!ids.has(id))
    ids.add(id)
    hashes.set(id,packed)
    accepted.push({key,id,x:m.x,z:m.z,prior:fields[4],profile,scores,edge,result,cloud})
  }
  if(!hashes.size)continue
  const bytes=pack(offers.filter(([id])=>hashes.has(id)),hashes)
  const check=steppedRows(i,j,bytes)
  const verified=new Set(spans(i,j,p,n,check).filter(q=>q.r&&check.has(q.r[0])&&bandSurvey(q.r)?.volumes).map(q=>q.r[0]))
  assert.deepEqual(verified,new Set(hashes.keys()))
  data.push('  '+JSON.stringify(key)+':'+JSON.stringify(bytes)+',')
  if(process.env.VERBOSE&&!(data.length%50))console.error(key,accepted.length,stats)
}
const code=data.join('\n')+'\n}\n'
writeFileSync(out,code)
writeFileSync(report,JSON.stringify({accepted,declined,laser}))
console.log({accepted:accepted.length,declined:declined.length,laser:laser.length,stats,pages:data.length-2,
  bytes:code.length,gzip:gzipSync(code).length})
