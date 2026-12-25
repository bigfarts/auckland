// node test/roof-sections.mjs [frontage-checks.json [prior project root]]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {height,skyline,prior,raw} from './terrace-rays.mjs'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {volumeSurvey} from '../src/auckland/architecture-band-plan.js'
import {sectionData} from '../src/auckland/architecture-section-data.js'
import {alignmentPage} from '../src/auckland/architecture-infill.js'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {wingRoof} from '../src/auckland/architecture-wing-roof.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {footprint} from '../src/survey/geometry.js'

const {world,area}=district()
const checks=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):{}
const errors={prior:[],walking:[],direct:[],packed:[]}
const counts={houses:0,meshes:0,portals:0,probes:0,edges:0,seams:0}
const pages=new Map()
for(const group of sectionData){
  const {id,sections:{base:[x,z,c,s],peakHeight,roofs,joints,material}}=group
  const i=Math.floor(x/1200),j=Math.floor(z/1200),key=i+'_'+j
  if(!pages.has(key))pages.set(key,outlook(raw('outlook',key)).city)
  area(x,z,180)
  const m=[...world.houses(x,z,60)].find(p=>p.id===id)
  assert(m&&volumeSurvey(m.r)?.sections===group.sections,'Unregistered '+id)
  assert.equal(footprint(m.r,m.s).height,peakHeight)
  counts.houses++
  for(const k of [0,1,2,3,4,6,7,8,10,11,12,13,14]){
    const r=structuredClone(m.r)
    if(k===1||k===12)r[k][0]++
    else if(k>9)r[k]=[[0,0,1,1]]
    else r[k]++
    assert(!volumeSurvey(r),'Stale section '+[id,k])
  }
  const owner=[Math.floor(m.x/60),Math.floor(m.z/60)]
  const source=alignmentPage(i,j).byId.get(id)[3]
  const plans=surveyBuildings(i,j,[source.slice()])
  assert(volumeSurvey(plans[0]))
  const direct=skyline(blocks([[i,j,plans]]),m.s,owner)
  const packed=skyline(pages.get(key),m.s,owner)
  const line=()=>edges(corners(m.r[1],m.s)),datum=m.r[2]*.1
  const h=openingHeight(m,line())
  const old=process.argv[3]&&await prior(key,id,world,process.argv[3])
  const walking=[]
  for(const level of [0,1,2]){
    const b=new District(world,m.x-.05,m.z-.05,.1,level,1)
    const layout=frontage(b,m)
    assert(layout.door&&(layout.garage||layout.wing?.garage),'Lost approach '+id)
    counts.portals+=2
    homes(b)
    const data=b.finish()
    for(const part of data.parts){
      for(const q of [part.p,part.c,part.n,part.u])assert(q.every(Number.isFinite))
      assert(part.i.every(k=>k>=0&&k*3<part.p.length))
    }
    const cover=data.parts.filter(q=>q.id===material)
    assert(cover.length,'No roof '+[id,level])
    const pane=data.parts.find(q=>q.id==='housePane')
    if(level<2&&group.sections.levels===2)assert(pane&&pane.p.some((v,k)=>k%3===1&&v>datum+4))
    walking.push((X,Z)=>height(cover,X-b.ox,Z-b.oz))
    counts.meshes++
  }

  // Test a front-facing panel for every exposed upper return. Inward
  // winding would let sky or grass show through above the garage.
  const walls=[]
  const cap=wingRoof({level:3,face(){}},volumeSurvey(m.r),line(),0)
  cap.join({face(_,colour,A,D,C,B){walls.push([A,D,C,B])}},0)
  for(const [upper,lower,a,b,u,w] of joints){
    const U=(a+u)*.5,W=(b+w)*.5
    const measure=k=>Math.min(...roofs[k][1].map(([h,r,t])=>h+r*U+t*W))
    const X=x+U*c+W*s,Z=z+U*s-W*c
    const dx=c*(u-a)+s*(w-b),dz=s*(u-a)-c*(w-b)
    assert(measure(upper)>measure(lower)+.18)
    assert(walls.some(([A,D,C,B])=>{
      const e=D[0]-A[0],f=D[2]-A[2],n=e*e+f*f
      const t=((X-A[0])*e+(Z-A[2])*f)/n
      if(t<-.001||t>1.001||Math.hypot(X-A[0]-t*e,Z-A[2]-t*f)>.002||e*dx+f*dz<=0)return false
      return A[1]+t*(D[1]-A[1])<=datum+measure(lower)&&
        B[1]+t*(C[1]-B[1])>=datum+measure(upper)-.005
    }),'Unclosed wall '+[id,upper,lower])
    counts.seams++
  }
  for(const e of cap.sides){
    const cuts=e.tier.bends(e)
    assert.equal(cuts[0],0)
    assert.equal(cuts.at(-1),1)
    for(const t of cuts)assert(Number.isFinite(e.tier(e.x+(e.u-e.x)*t,e.z+(e.v-e.z)*t)))
    counts.edges++
  }

  for(const [[l,r,a,d]] of roofs){
    for(let u=l+.089;u<r-.04;u+=.26)for(let w=a+.141;w<d-.04;w+=.24){
      const X=x+c*u+s*w,Z=z+s*u-c*w
      const planes=roofs.filter(([[l,r,a,d]])=>l<=u&&u<=r&&a<=w&&w<=d)
      const expected=datum+Math.max(...planes.map(([,fs])=>Math.min(...fs.map(([a,b,c])=>a+b*u+c*w))))
      assert(Math.abs(datum+h(X,Z)-expected)<.002)
      for(const sample of walking)assert(Math.abs(sample(X,Z)-expected)<.003,'Roof '+[id,u,w,sample(X,Z),expected])
      const gap=Math.min(...roofs.map(([[l,r,a,d]])=>Math.min(Math.abs(u-l),Math.abs(u-r),Math.abs(w-a),Math.abs(w-d))))
      if(gap>.003)assert(Math.abs(height(direct,X,Z)-expected)<.012,'Direct '+[id,u,w,expected,height(direct,X,Z)])
      if(gap>.036)assert(Math.abs(height(packed,X,Z)-expected)<.058,'Packed '+[id,u,w,expected,height(packed,X,Z)])
      counts.probes++
    }
  }
  for(const [X,Z,measured,estimate] of checks[id]||[]){
    if(old)errors.prior.push(Math.abs(old(X,Z)-measured))
    for(const sample of walking)assert(Math.abs(sample(X,Z)-estimate)<.003,
      'Return '+[id,X,Z,measured,estimate,sample(X,Z)])
    errors.walking.push(Math.abs(walking[0](X,Z)-measured))
    errors.direct.push(Math.abs(height(direct,X,Z)-measured))
    errors.packed.push(Math.abs(height(packed,X,Z)-measured))
  }
}
console.log('Stepped houses',counts)
for(const [name,all] of Object.entries(errors)){
  if(!all.length)continue
  const samples=all.filter(Number.isFinite).sort((a,b)=>a-b),n=samples.length
  const q=t=>samples[Math.floor(n*t)]
  console.log(name,{hits:n,total:all.length,median:q(.5),mean:samples.reduce((a,b)=>a+b)/n,
    p90:q(.9),p95:q(.95),within15:samples.filter(v=>v<.15).length})
  if(name!=='prior')assert(n===all.length&&q(.5)<.04&&q(.9)<.15)
}
