// node test/architecture-solar.mjs [--all] [--mesh]
//
// Exercise both surface builders on the actual published survey and
// packed skylines. The --all pass checks every accepted placement.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {raw} from './terrace-rays.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {inferredGroups,splitArrays} from '../src/auckland/architecture-inferred-groups-data.js'
import {hash,nearSegment,pathBounds,within} from '../src/auckland/world.js'
import {District} from '../src/auckland/batch.js'
import {withSeed} from '../src/mesh.js'
import {roofColour} from '../src/auckland/homes.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {workshopVents} from '../src/auckland/architecture-works.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {hallRoof} from '../src/auckland/architecture-podium.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {surveyedEaves} from '../src/auckland/architecture-eaves.js'
import {recoverRoof} from '../src/auckland/architecture-recovery.js'
import {hipEnds} from '../src/auckland/architecture-hips.js'
import {arrays} from '../src/auckland/architecture-solar-data.js'
import {storeySurvey} from '../src/auckland/architecture-stepped-plan.js'
import {solarPage,roofArrays,packedArrays,rooftopSolar} from '../src/auckland/architecture-solar.js'
import {arrayPlan,mount,solarPoint,solarCorners,supportPlane} from '../src/auckland/architecture-solar-plan.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {roofFixtures} from '../src/auckland/outlook-roof-fixtures.js'

{
  const q=arrayPlan(0,0,0,4,2)
  const h=supportPlane(q,(x,z)=>10+x*.25+z*.5)
  assert.deepEqual(h,{y:10,du:.25,dv:.5})
  assert(!supportPlane(q,(x,z)=>10-Math.abs(x)*.3)) // crosses a ridge
  assert(!supportPlane(q,(x,z)=>x>1?-Infinity:10))
  assert(!supportPlane(q,(x,z)=>x<-1&&z<0?NaN:12))
  assert(!supportPlane(q,(x,z)=>10+2*z))
  assert(!solarPage(1200000,1200000))
}

const everyMesh=process.argv.includes('--mesh')
const all=everyMesh||process.argv.includes('--all')
const world=district()
const measured=new Map([
  [-698191082906,[2,7,3.51,7.42]],[-698191159642,[1,7,1.64,7.09]]
])
const keys=[...new Set([...Object.keys(arrays),'-12_-1'])]
const probes=all?keys:keys.filter((k,i)=>!(i%31)||k==='-12_-1'||k==='-7_-6'||k==='0_-10'||k==='10_14'||splitArrays[k])
const stats={pages:0,homes:0,works:0,ventChecks:0,arrays:0,oldPlant:0,infill:0,hip:0,eaves:0,triangles:[0,0,0],
  worstBlock:[0,0,0],maxError:0,area:0,assembled:0}
const ownerBudget=new Map()
const same=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b)
function projected(a,b,c){
  return ((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))*.5
}

function verifyRow(q,height,s,r,lines,prior=false){
  const h=supportPlane(q,height)
  assert(h&&Math.abs(h.y-r[2]*.1-q.rise)<.092)
  const columns=Math.ceil(q.w/.23),rows=Math.ceil(q.d/.23)
  const profile=measured.has(r[0])&&storeySurvey(r).sections
  for(let i=0;i<=columns;i++)for(let j=0;j<=rows;j++){
    const [x,y,z]=solarPoint(q,h,q.w*(i/columns-.5),q.d*(j/rows-.5))
    assert(Math.abs(y-mount-height(x,z))<.0361,'Row spans more than one roof pitch')
    if(i&&i<columns&&j&&j<rows)continue
    if(profile){
      // The two observed frames project beyond their walls. Require
      // an uninterrupted roof and a margin inside the real drips.
      const {base:[ox,oz,c,a],roofs}=profile
      const u=(x-ox)*c+(z-oz)*a,w=(x-ox)*a-(z-oz)*c
      for(const dx of [-.28,0,.28])for(const dz of [-.28,0,.28]){
        assert(roofs.some(([[l,r,b,t]])=>u+dx>=l&&u+dx<=r&&w+dz>=b&&w+dz<=t))
      }
    }else{
      assert(within(r[1],x-s.x,z-s.z,.1))
      assert(lines.every(e=>nearSegment(x,z,e.x,e.z,e.u,e.v)>.111**2))
    }
  }
  const plant=r[13]
  for(let k=1;k+4<(plant?.length||0);k+=5){
    const dx=s.x+plant[k]*.1-q.x,dz=s.z+plant[k+1]*.1-q.z
    const a=Math.max(0,Math.abs(dx*q.c+dz*q.s)-q.w*.5)
    const b=Math.max(0,Math.abs(dz*q.c-dx*q.s)-q.d*.5)
    assert(Math.hypot(a,b)>.777,'Clipped flue')
    stats.oldPlant++
  }
  if(!prior){stats.arrays++;stats.area+=q.w*q.d}
  return solarCorners(q,h)
}
function walking(m,rows,height){
  const area=rows.reduce((sum,q)=>sum+q.w*q.d,0)
  const count=rows.reduce((sum,q)=>sum+q.cols*q.rows,0)
  const compact=m.r[6]>=3&&(count>72||rows.length>10)
  const owner=Math.floor(m.x/60)+'_'+Math.floor(m.z/60)
  const title=ownerBudget.get(owner)||[0,0,0]
  ownerBudget.set(owner,title)
  for(let level=0;level<3;level++){
    let cover=0,cells=0,triangles=0
    const face=(type,tint,a,b,c,d,uv)=>{
      const n=projected(a,b,c)+projected(a,c,d)
      assert(Number.isFinite(n))
      if(n>0){
        cover+=n
        for(const [x,y,z] of [a,b,c,d])assert(Math.abs(y-height(x,z)-mount)<.0361)
      }
      if(type==='glass'){
        assert(n>0&&uv.length===8&&uv.every(t=>Number.isFinite(t)&&t< -3.5))
        const centre=[(a[0]+c[0])*.5,0,(a[2]+c[2])*.5]
        function module(q,[x,,z]){
          const dx=x-q.x,dz=z-q.z
          return [((dx*q.c+dz*q.s)/q.w+.5)*q.cols,((dz*q.c-dx*q.s)/q.d+.5)*q.rows]
        }
        const row=rows.find(q=>{
          const [u,v]=module(q,centre)
          return u>0&&u<q.cols&&v>0&&v<q.rows
        })
        assert(row)
        for(const [k,p] of [a,b,c,d].entries()){
          const [u,v]=module(row,p)
          same(uv[2*k],-4-(row.longU?v:u))
          same(uv[2*k+1],-4-(row.longU?u:v))
        }
        cells++
      }
      triangles+=2
    }
    rooftopSolar({level,face},m,height)
    same(cover,area)
    if(level===1)assert.equal(cells,compact?0:count)
    if(level===2||compact&&level===1)assert.equal(triangles,2*rows.length)
    if(compact&&!level)assert(cells>0&&cells<=count&&triangles<=1600)
    stats.triangles[level]+=triangles
    title[level]+=triangles
    stats.worstBlock[level]=Math.max(stats.worstBlock[level],title[level])
  }
}

function assembled(m,rows){
  // Exercise the actual worker context. This also checks the late hook
  // sees the same absolute NZVD roof after any envelope correction.
  world.area(m.x,m.z,155)
  const outline=corners(m.r[1],m.s)
  for(let level=0;level<3;level++){
    const b=new District(world.world,m.x-30,m.z-30,60,level,1)
    const build=b.face
    let cover=0
    b.face=function(type,tint,a,b,c,d,...tail){
      if((level>=1&&type==='metal'&&tint===0x29394c)||
         (level<2&&((type==='metal'&&tint===0x81898b)||(type==='glass'&&tint===0x7a89a2)))){
        cover+=projected(a,b,c)+projected(a,c,d)
      }
      return build.call(this,type,tint,a,b,c,d,...tail)
    }
    const buildHouse=m.r[6]<3?residence:commercial
    withSeed(hash(m.x,m.z,m.id),()=>buildHouse(b,m,outline,edges(outline),m.r[2]*.1,null,roofColour(m.r[5])))
    same(cover,rows.reduce((s,q)=>s+q.w*q.d,0))
    assert(b.finish().parts.every(q=>q.p.every(Number.isFinite)))
    stats.assembled++
  }
}

function medium(key,s,expected){
  const raw=gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
  const {city}=outlook(raw)
  const solar=packedArrays(s)
  assert.equal(solar.length,expected.size)
  const result=roofFixtures({x:s.x,z:s.z,b:[],solar},city)
  assert(result,'No shell for '+key)
  const {position:p,owner,index,colour}=result
  assert.equal(p.length,solar.length*12)
  assert.equal(index.length,solar.length*6)
  for(let k=0;k<p.length;k+=12){
    const ring=Array.from({length:4},(_,i)=>[s.x+600+p[k+3*i]/32,p[k+3*i+1]/32,s.z+600+p[k+3*i+2]/32])
    const x=(ring[0][0]+ring[2][0])*.5,z=(ring[0][2]+ring[2][2])*.5
    const row=solar.find(({panel})=>Math.hypot(panel.x-x,panel.z-z)<.024)
    const near=expected.get(row?.panel)
    assert(near,'Wrong shell in '+key)
    for(let i=0;i<4;i++){
      const j=k/3+i
      assert.equal(owner[j*2],row.i)
      assert.equal(owner[j*2+1],row.j)
      assert.equal(colour[j*4+3],18)
      assert(Math.abs(near[i][0]-ring[i][0])<.016&&Math.abs(near[i][2]-ring[i][2])<.016)
      const delta=Math.abs(near[i][1]-ring[i][1])
      assert(delta<=.085,'Detail switch '+key+' '+delta)
      stats.maxError=Math.max(stats.maxError,delta)
    }
    assert(projected(...ring)>0)
    expected.delete(row.panel)
  }
  assert.equal(expected.size,0)
}
// The same mapped array on a formerly joined structure must retain
// every horizontal corner and module. Check its original roof and packed
// owner as well as the replacement surfaces in the normal pass below.
for(const [key,plans] of Object.entries(splitArrays)){
  const active=world.get(key)
  const group=inferredGroups[key]
  try{
    delete inferredGroups[key]
    const old=unpackSheet(raw('sheets',key),false,raw('roofs',key))
    const page=solarPage(old.x,old.z)
    const expected=new Map()
    for(const [name,[packet]] of Object.entries(plans)){
      const id=Number(name)
      const r=old.b.find(q=>q[0]===id),next=active.b.find(q=>q[0]===id)
      assert(r[6]>=3&&next[6]===1)
      const before=roofArrays(page,r),after=roofArrays(page,next)
      assert(before&&after&&before!==after)
      assert.deepEqual(after.map((q,i)=>({...q,rise:before[i].rise})),before)
      const ring=corners(r[1],old),lines=edges(ring)
      const m={s:old,r,id,...pathBounds(r[1],.1,old.x,old.z)}
      const fitted=surveyedEaves(old,recoverRoof(r))
      const roof=hallRoof(new District(null,0,0,60,2,1),m,ring,[],lines,fitted[3]*.1,fitted[4]*.1,r[8],0xffffff)
      for(const q of before)expected.set(q,verifyRow(q,(x,z)=>r[2]*.1+roof(x,z),old,r,lines,true))
      // A revised source stamp or placement cannot cross the handoff.
      const data=atob(arrays[key]),at=data.indexOf(atob(packet))
      assert(at>=0)
      for(const k of [at,at+5]){
        const changed=data.slice(0,k)+String.fromCharCode(data.charCodeAt(k)^1)+data.slice(k+1)
        const stale=solarPage(old.x,old.z,btoa(changed))
        assert(!roofArrays(stale,next))
      }
      const altered=next.slice()
      altered[2]++
      assert(!roofArrays(page,altered))
    }
    medium(key,{...old,b:old.b.filter(r=>plans[r[0]])},expected)
  }finally{
    inferredGroups[key]=group
  }
}
for(const key of probes){
  const s=world.get(key),page=solarPage(s.x,s.z)
  const hips=hipEnds(s.x/1200,s.z/1200)
  const expected=new Map()
  let checked=0
  for(const r of s.b){
    if(!page.has(r[0]))continue
    const rows=roofArrays(page,r)
    assert(rows,'Changed record '+r[0])
    const record=page.get(r[0])
    if(record.local){
      const [{cols,rows:n,w,d}]=rows
      assert.equal(rows.length,1)
      assert.deepEqual([cols,n,w,d],measured.get(r[0]))
      assert(!roofArrays(page,r.slice())) // Unbound copy, missing roof
      const stale=new Map([[r[0],{...record,frame:record.frame+1}]])
      assert(!roofArrays(stale,r))
      const tone=r[5]
      try{
        r[5]=0x888888
        assert.equal(roofArrays(page,r),rows)
      }finally{r[5]=tone}
    }else{
      const altered=r.slice()
      altered[5]=0x888888
      assert.equal(roofArrays(page,altered),rows)
    }
    for(const feature of [1,12,13,14]){
      const changed=r.slice()
      changed[feature]=[...(r[feature]||[]),1]
      assert(!roofArrays(page,changed))
    }
    const m={s,r,id:r[0],...pathBounds(r[1],.1,s.x,s.z)}
    const lines=edges(corners(r[1],s))
    const recovered=recoverRoof(r),fitted=surveyedEaves(s,recovered)
    // Commercial canopies may use a measured sequence of ridges instead
    // of the envelope used for ordinary homes. Verify actual fan clearances.
    const works=r[6]>=3
    const relative=works?
      hallRoof(new District(null,0,0,60,2,1),m,corners(r[1],s),[],lines,fitted[3]*.1,fitted[4]*.1,r[8],0xffffff):
      openingHeight({...m,r:fitted},lines)
    if(r[6]===6)workshopVents(m,relative,profile(m).seed,(x,z,a,cabinet)=>{
      for(const q of rows){
        const dx=x-q.x,dz=z-q.z
        const u=Math.max(0,Math.abs(dx*q.c+dz*q.s)-q.w*.5)
        const v=Math.max(0,Math.abs(dz*q.c-dx*q.s)-q.d*.5)
        assert(Math.hypot(u,v)>(cabinet?1.11:.324))
        stats.ventChecks++
      }
    })
    const height=(x,z)=>r[2]*.1+relative(x,z)
    for(const q of rows)expected.set(q,verifyRow(q,height,s,r,lines))
    walking(m,rows,height)
    if(m.id< -1e11)stats.infill++
    if(hips?.has(m.id))stats.hip++
    if(fitted!==recovered)stats.eaves++
    if(record.local||everyMesh||works||!checked&&stats.pages%9===0||fitted!==recovered||splitArrays[key]?.[m.id]||m.id===-157245031578)assembled(m,rows)
    if(record.local)measured.delete(m.id)
    if(works)stats.works++
    else stats.homes++
    checked++
  }
  assert.equal(checked,page.size)
  medium(key,s,expected)
  stats.pages++
}
assert.equal(measured.size,0)
assert(stats.pages>10&&stats.homes>10&&stats.arrays>=stats.homes)
if(everyMesh)assert.equal(stats.assembled,(stats.homes+stats.works)*3)
if(all)assert(stats.homes>800&&stats.works>45&&stats.ventChecks&&stats.arrays>1800&&stats.infill&&stats.hip&&stats.oldPlant)
console.log(stats)
