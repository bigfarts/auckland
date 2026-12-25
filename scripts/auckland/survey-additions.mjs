// Join the selected surface fits to the current walking and skyline pages.
// See survey-additions.md for elevation, point cloud and imagery controls.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {unpackSheet} from '../../src/auckland/archive.js'
import {pathSurveys} from '../../src/auckland/streetscape-measured-paths.js'
import {canopyCRC as positionCRC} from '../../src/auckland/canopy-changes.js'
import {surveyAdditions} from '../../src/auckland/architecture-survey-additions.js'
import {inferredGroups} from '../../src/auckland/architecture-inferred-groups-data.js'
import {vicinityStamp} from '../../src/auckland/architecture-passage-stamp.js'
import {dwelling,housePeriod} from '../../src/auckland/architecture-front.js'
import {finishes} from '../../src/auckland/architecture-residence.js'
import {roofColour} from '../../src/auckland/homes.js'
import {pathBounds,hash,within,nearSegment} from '../../src/auckland/world.js'
import {withSeed} from '../../src/mesh.js'

const [,,input,output]=process.argv
const fit=JSON.parse(readFileSync(input))
const sources=JSON.parse(readFileSync(new URL('./survey-additions.json',import.meta.url)))
const read=(type,key)=>gunzipSync(Buffer.from(readFileSync(
  new URL('../../Auckland-data/'+type+'/'+key+'.js',import.meta.url),'ascii'
).split('"')[3],'base64'))
// Both sets of fits sign the same pre-edit inventory. Path surveys
// run after the housing checks in the viewer.
for(const key of Object.keys(pathSurveys))delete pathSurveys[key]
for(const key of Object.keys(surveyAdditions))delete surveyAdditions[key]
for(const key of Object.keys(inferredGroups))delete inferredGroups[key]
const ids=new Set(),table=[]

function distance(r,x,z){
  const p=r[1]
  if(within(p,x,z,.1))return 0
  let min=Infinity
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    min=Math.min(min,nearSegment(x,z,p[j]*.1,p[j+1]*.1,p[i]*.1,p[i+1]*.1))
  }
  return Math.sqrt(min)
}

function record(s,r,local,pulseHips,lowerWing,pulsePlan,pulseProfile){
  const id=r[0],m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
  assert(dwelling(r)&&[6,11,16,21].includes(r[12]?.length)&&!r[10]?.length&&!r[11]?.length)
  let palette
  withSeed(hash(m.x,m.z,id),()=>{
    const tone=roofColour(r[5])
    const p=finishes(m,local?housePeriod(null,m):'modern',tone,true)
    palette=[tone,p.body,p.salt,p.brick?15:12]
  })
  const plan=[...r.slice(0,9),palette,r[12]]
  if(r[15]?.sections){
    const {sections,edge}=r[15]
    assert.equal(edge.length,r[1].length/2)
    const valid=n=>Number.isInteger(n)&&sections.roofs[n]
    if(pulseProfile){
      const {bands}=pulseProfile
      const count=band=>band.drips.length*(band.ridges?.length??1)
      const screen=pulseProfile.screen,shade=sections.lightRoof
      assert.equal(Boolean(screen),Boolean(shade))
      if(screen){
        const [a,b,l,r]=screen.edge,t=Math.sign(b-a)
        assert.equal(shade.turn,t)
        assert.equal(shade.to,b*t)
        assert.deepEqual(shade.from,[a*t])
        assert.deepEqual(shade.ends,t>0?[l,r]:[-r,-l])
        assert.deepEqual(shade.bars,screen.bars)
        assert.deepEqual(shade.pad,screen.pad)
        assert.deepEqual(shade.deck,screen.deck)
        assert(shade.plane[2]<0&&shade.plane.every(Number.isFinite))
      }
      const wings=bands.reduce((n,b)=>n+count(b),0)
      assert.equal(sections.roofs.length,wings+(pulseProfile.eave?1:0))
      if(pulseProfile.eave){
        const {drip:[l,t,r,b],parent:[k,side]}=pulseProfile.eave
        const [box,planes]=sections.roofs[wings]
        assert(k<wings&&planes.length===2)
        assert.deepEqual(box,[l,r,-b,-t])
        assert.deepEqual(planes[0],sections.roofs[k][1][side])
        assert(sections.underlap.some(([a,b])=>a===k&&b===wings))
      }
      assert.equal(sections.levels,r[7])
      assert.equal(Boolean(sections.joints.length),bands.length>1)
      assert.equal(sections.levels===1,Boolean(pulseProfile.sharedSlope)||bands.length===1)
      for(const [a,b] of sections.joints)assert(a<count(bands[0])&&b>=count(bands[0])&&valid(a)&&valid(b))
      assert(edge.every(q=>Array.isArray(q)?q.length>1&&q.every(valid):valid(q)))
    }else if(pulsePlan){
      const count=pulsePlan.ridges?.length??1
      assert.equal(sections.roofs.length,count*pulsePlan.drips.length)
      assert.equal(sections.levels,r[7])
      assert.equal(Boolean(sections.joints.length),Boolean(pulsePlan.divide))
      assert(edge.every(q=>Array.isArray(q)?q.length>1&&q.every(valid):valid(q)))
    }else if(pulseHips){
      // The existing wing renderer resolves continuous shared roofs
      // at the intersections of their hip planes. No step walls here.
      assert(sections.roofs.length===pulseHips.ridges.length&&sections.levels===r[7])
      assert(!sections.joints.length)
      assert(edge.every(q=>Array.isArray(q)?q.length>1&&q.every(valid):valid(q)))
    }else{
      assert(edge.every(q=>valid(q)||lowerWing?.drips&&Array.isArray(q)&&q.length>=2&&q.every(valid)))
      assert(sections.joints.length&&sections.levels===2)
    }
    plan.push({id,stamp:pitchStamp(r),edge,sections})
  }
  return plan
}

for(const key of new Set(sources.map(q=>q.sheet))){
  const data=read('sheets',key)
  const s=unpackSheet(data,false,read('roofs',key)),bare=unpackSheet(data,false)
  const raw=read('outlook',key)
  assert.equal(raw.readUInt32BE(0),0x414b5632)
  const base=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(base),length=raw.readUInt32LE(base+4)
  const crc=positionCRC(raw.subarray(base+8,base+8+n*6))
  const page=[n,length]
  const occupied=new Set(),plans=s.b.slice()
  for(const {sheet,id,guard,period,lean,projection,pulseHips,lowerWing,pulsePlan,pulseProfile} of sources){
    if(sheet!==key)continue
    const [r]=fit[id]
    assert.equal(r[0],id)
    assert.equal(fit[id].length,1)
    assert(!ids.has(id)&&Number.isSafeInteger(id)&&id< -1e11)
    ids.add(id)
    const local=period==='local'
    const q=record(s,r,local,pulseHips,lowerWing,pulsePlan,pulseProfile)
    const stamp=vicinityStamp(s,[q],3)
    assert.equal(stamp,vicinityStamp(bare,[q],3))
    const address=s.d.filter(([x,z])=>distance(q,x,z)<.5)
    assert.equal(address.length,1,'Missing or ambiguous address '+id)
    assert(!occupied.has(address[0]))
    occupied.add(address[0])
    const [x,z]=address[0]
    assert.equal(id,-(640e9+(s.i+128)*5e8+(s.j+128)*15e5+Math.round(x)*1200+Math.round(z)))
    assert.deepEqual([stamp,n,length,crc,Math.round(distance(q,x,z)*100)],guard,'Recheck '+id)
    for(const other of plans){
      assert.notEqual(other[0],id)
      for(const [a,b] of [[q,other],[other,q]]){
        for(let k=0;k<a[1].length;k+=2)assert(distance(b,a[1][k]*.1,a[1][k+1]*.1)>1.5)
      }
    }
    plans.push(q)
    const card=[[],[q],stamp,+local,crc]
    if(projection){
      const [edition,plan,quality]=projection
      assert.equal(plan,pitchStamp(r),'Different eaves '+id)
      assert.equal(edition,edition>>>0)
      assert(Number.isInteger(quality)&&quality>0&&quality<=100)
      assert(lean.length===2&&Math.hypot(...lean)<.60)
      card.push([plan,edition,...lean.map(v=>Math.round(v*100)),quality])
    }
    page.push(card)
  }
  table.push('  '+JSON.stringify(key)+':['+n+','+length+',\n    '+page.slice(2).map(q=>JSON.stringify(q)).join(',\n    ')+'\n  ]')
}
assert.equal(ids.size,Object.keys(fit).length)
writeFileSync(output,'// Generated by scripts/auckland/survey-additions.mjs from Auckland 2024 elevation and aerial controls.\n'+
  '// Empty prior list, surveyed plan, local street signature, use local period, AKV2 position CRC and optional image fit.\n'+
  'export const surveyAdditions={\n'+table.join(',\n')+'\n}\n')
console.log({pages:table.length,additions:ids.size})
