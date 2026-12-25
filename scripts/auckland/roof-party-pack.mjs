// Recheck the actual access, previous skyline packet and rendered
// surfaces on the points held out of the individual roof fits.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {isDeepStrictEqual} from 'node:util'
import {district} from '../../test/district.mjs'
import {corners,edges,edgeLevel} from '../../src/auckland/roofs.js'
import {nearSegment,pathBounds,within} from '../../src/auckland/world.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {shelter} from '../../src/auckland/architecture-overhang.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {bindStep} from '../../src/auckland/architecture-stepped-plan.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {wingRoof} from '../../src/auckland/architecture-wing-roof.js'
import {partyGables} from '../../src/auckland/architecture-party-gables.js'
import {straightPages} from '../../src/auckland/architecture-straight-roof-data.js'
import {linkedPages} from '../../src/auckland/architecture-link-roof-data.js'
import {partyPages} from '../../src/auckland/architecture-party-data.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {oldEnvelopes} from '../../src/auckland/architecture-recovery-far.js'
import {previous} from './roof-spans.mjs'
import {roofComparison} from './roof-compound-surface.mjs'

const linked=process.argv.includes('--linked'),straight=process.argv.includes('--straight')
for(const key of Object.keys(straightPages))delete straightPages[key]
if(!straight)for(const key of Object.keys(linkedPages))delete linkedPages[key]
if(!straight&&!linked)for(const key of Object.keys(partyPages))delete partyPages[key]
const {get,world,area}=district()
const pages=new Map(),points=new Map(),units=new Map()
for(const line of readFileSync(0,'utf8').trim().split('\n')){
  if(!line)continue
  const [key,record,checks]=JSON.parse(line)
  if(!pages.has(key))pages.set(key,[])
  pages.get(key).push(record)
  const [id,,,[base],[x,z]]=record
  const cells=[],groups=[]
  for(const unit of checks){
    groups.push([])
    for(const [dx,dz,y,held] of unit)if(held){
      groups.at(-1).push(cells.length)
      cells.push([Math.round(x*.1+dx-.5)+.5,Math.round(z*.1+dz-.5)+.5,base*.1+y])
    }
  }
  units.set(id,groups)
  points.set(id,cells)
}

function layout(m,lines){
  const f=frontage({region:world},m,lines)
  if(!f?.front||f.units||f.court||f.shutters||shelter(m,world,lines,f))return
  const s=stepPlan(world,m,f)
  if(f.door&&(!s||s.room<1.98))return
  const door=q=>q&&[q.x,q.z,q.y,q.w,q.nx,q.nz]
  const front=lines.indexOf(f.front)
  if(front<0)return
  return [front,f.period,door(f.door),door(f.garage||f.wing?.garage),door(f.service),
    s&&[s.y,s.depth,s.width,s.l,s.r,s.run,s.rise,s.turn,s.count]]
}

function check(m,copy,group){
  const {s,r}=m,outline=corners(r[1],s),lines=edges(outline)
  const before=layout(m,edges(outline)),after=layout({...m,r:copy},lines)
  if(!before||!after)return 'layout'
  if(!isDeepStrictEqual(before,after))return 'access'
  if(r[13]?.length){
    const x=s.x+r[13][1]*.1,z=s.z+r[13][2]*.1
    const {base:[ox,oz],joints}=group.sections
    if(!within(r[1],x-s.x,z-s.z,.1)||lines.some(e=>nearSegment(x,z,e.x,e.z,e.u,e.v)<.91)||
      joints.some(([,,a,b,c,d])=>nearSegment(x-ox,oz-z,a,b,c,d)<.04))return 'stack'
  }
  const roof=wingRoof({level:3,face(){}},group,lines,r[5])
  if(straight){
    const [front,,door,garage,service,steps]=after
    if(!steps||service)return 'entry'
    const datum=r[2]*.1,partition=(steps[0]+r[3]*.1)*.5
    // A single ground floor still carries the original approach.
    // Do not let the lowest eave push the partition into its head.
    if(door&&partition-steps[0]<2.25||garage&&partition-garage[2]<2.05)return 'lintel'
    for(const e of lines[front].pieces)if(edgeLevel(e,e.tier)-datum<partition+1.62)return 'head'
  }
  for(const line of lines)for(const e of line.pieces){
    const tier=e.tier
    const minimum=group.sections.storeys?.[tier.index]===1?2.05:3.85
    for(let k=0;k<=10;k++){
      const x=e.x+(e.u-e.x)*k*.1,z=e.z+(e.v-e.z)*k*.1
      const head=tier(x,z)-world.terrain(x,z)
      if(!(head>=minimum&&head<=9.4&&roof(x,z)>=tier(x,z)-.001))return 'grade'
    }
  }
}

const total=[0,0,0,0,0]
const results=['// Staggered rows from NZ Building Outlines and Auckland 2024 DSM/DEM.',
  '// See scripts/auckland/roof-party.md. Preserve original plans at all levels.',
  straight?'export const straightPages={':linked?'export const linkedPages={':'export const partyPages={']
const skip=(id,why)=>console.error('Skip',id,why)
for(const [key,records] of pages){
  const s=get(key),{i,j}=s
  const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/'+key+'.js','utf8').split('"')[3],'base64'))
  const offset=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(offset),size=raw.readUInt32LE(offset+4),p=raw.subarray(offset+8)
  const prior=previous(i,j,p,n,size)
  const table=partyGables(i,j,records)
  for(const [id,,,,ring] of records)table.get(id).ring=ring
  const spans=oldEnvelopes(i,j,p,n,undefined,undefined,undefined,undefined,undefined,table)??[]
  const compare=roofComparison(points,world,s,raw,spans,true)
  const accepted=[]
  for(const record of records){
    const [id,stamp]=record,r=s.b.find(q=>q[0]===id),span=spans.find(v=>v.r?.[0]===id)
    if(!span||!r||bandSurvey(r)||pitchStamp(r)!==stamp||prior.some(t=>t.first<span.end&&t.end>span.first)){
      skip(id,'registration');continue
    }
    const m={id,s,r,...pathBounds(r[1],.1,s.x,s.z)},copy=r.slice()
    area(m.x,m.z,158)
    bindStep(s,copy,table.get(id))
    const group=bandSurvey(copy)
    const error=group?check(m,copy,group):'footprint'
    if(error){skip(id,error);continue}
    const [count,...residuals]=compare(r,copy,span.r)
    const sum=a=>a.reduce((u,v)=>u+v,0)
    const scores=residuals.map(a=>sum(a)/count)
    const gains=units.get(id).map(cells=>[0,2].map(k=>
      sum(cells.map(t=>residuals[k][t]-residuals[k+1][t]))/cells.length))
    console.log(id,count,scores.map(q=>+q.toFixed(3)),Math.min(...gains.flat()).toFixed(3))
    if(!scores.every(Number.isFinite)||scores[1]>.165||scores[3]>.165||
       scores[0]-scores[1]<.085||scores[2]-scores[3]<.085||Math.min(...gains.flat())<-.024){
      skip(id,'held');continue
    }
    total[0]+=count
    scores.forEach((v,k)=>total[1+k]+=v*count)
    record[2]=shapeHash(p,n,span.first,span.end-span.first)
    accepted.push(record)
  }
  if(accepted.length){
    results.push('  '+JSON.stringify(key)+':[')
    for(const row of accepted)results.push('    '+JSON.stringify(row)+',')
    results.push('  ],')
  }
}
results.push('}','')
console.log('Held',total[0],total.slice(1).map(q=>q/total[0]))
const data=straight?'straight-roof':linked?'link-roof':'party'
const output='src/auckland/architecture-'+data+'-data.js'
if(process.argv.includes('--check')){
  if(results.join('\n')!==readFileSync(output,'utf8'))throw Error('Staggered roofs differ')
}else writeFileSync(output,results.join('\n'))
