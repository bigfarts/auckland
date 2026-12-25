// node test/open-pitches.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {verifyRanges} from './open-paving-probes.mjs'
import bowls from '../scripts/auckland/open-pitches.json' with {type:'json'}
import tennis from '../scripts/auckland/tennis-pitches.json' with {type:'json'}
import {previousTerrace} from '../src/auckland/architecture-compact-terraces.js'
import {pitchPlans,pitchRanges} from '../src/auckland/architecture-pitch-data.js'
import {openFields,surfaceStamp} from '../src/auckland/architecture-paving.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {vicinityStamp} from '../src/auckland/architecture-passage-stamp.js'
import {roofHistory} from '../src/auckland/architecture-history.js'
import {stackRecords} from '../src/auckland/architecture-stack-survey.js'
import {roofJunctions} from '../src/auckland/architecture-stack-ridges.js'
import {surveyFacets} from '../src/auckland/architecture-roof-survey-data.js'
import {surveyTone} from '../src/auckland/architecture-colour.js'
import {appearanceFor} from '../src/auckland/architecture-appearance.js'
import {within} from '../src/auckland/world.js'
import {TENNIS,NETBALL,PAINT_ONLY,BOWLS,courts,courtPosition,onCourt} from '../src/auckland/streetscape-courts.js'
import {District} from '../src/auckland/batch.js'
import {frontageFixtures,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {foundationRuns} from '../src/auckland/boundary-light.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {courtKits,sportsGrounds} from '../src/auckland/streetscape-court-kit.js'
import {sportPaving} from '../src/auckland/streetscape-court-paint.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'

import hockey from '../scripts/auckland/hockey-pitches.json' with {type:'json'}
const review=[...bowls,...tennis,...hockey]
const {get,area,world}=district()
const read=key=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const seen=new Set(),stats={spans:0,greens:0,before:0,open:0,light:0,tennis:0,nets:0}
for(const [key,page] of Object.entries(pitchPlans)){
  const s=get(key),raw=read('sheets/'+key)
  const original=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
  stats.spans+=verifyRanges(read('outlook/'+key),key,s.i,s.j,pitchRanges[key],page.length)
  for(const entry of page){
    const [id,stamp,kind,,digest,source,signature,witness,proof,context]=entry
    const prior=original.b.find(r=>r[0]===id)
    const record=review.find(row=>row.id===id)
    assert(record&&prior&&!seen.has(id)&&!s.b.some(r=>r[0]===id))
    seen.add(id)
    assert.deepEqual([key,stamp,kind,digest,source,context],
      [record.key,record.stamp,record.kind,record.surface[1],record.surface[0],record.context])
    assert.deepEqual(prior.slice(3),signature)
    assert.equal(structureStamp(prior),stamp)
    assert.equal(vicinityStamp(original,[prior],3),context)
    assert(s.b.some(r=>r[0]===witness&&structureStamp(previousTerrace(key,r)??r)===proof))
    assert.deepEqual([witness,proof],record.witness)
    assert.deepEqual(s.d,original.d)
    assert(!s.d.some(([x,z])=>within(prior[1],x,z,.1)))
    assert(!roofHistory({s,r:prior})&&!appearanceFor(id)&&surveyTone(prior,s)==null)
    assert(!stackRecords(s)?.has(id)&&!roofJunctions[key]?.some(r=>r[0]===id)&&!surveyFacets[id])

    function kept(alter){
      const obj={...original,b:original.b.slice()}
      const r=structuredClone(prior)
      obj.b[obj.b.indexOf(prior)]=r
      alter(obj,r)
      openFields(s.i,s.j,obj)
      return obj.b.includes(r)
    }
    assert(!kept(()=>{}))
    assert(kept((o,r)=>r[1][0]++))
    assert(kept((o,r)=>r[2]++))
    assert(kept((o,r)=>r[3]++))
    assert(kept((o,r)=>r[9]='New survey'))
    assert(kept((o,r)=>r[12]=[1,2,3]))
    assert(kept(o=>o.b=o.b.filter(r=>r[0]!==witness)))
    assert(kept(o=>o.a=o.a.filter(a=>surfaceStamp(a,source)!==digest)))
    assert(kept((o,r)=>o.d=[...o.d,[r[1][0]*.1-1,r[1][1]*.1,'New address']]))
    assert(kept(o=>o.r=null))

    if(record.laser){
      const p=prior[1]
      const x=s.x+p[0]*.1,z=s.z+p[1]*.1
      area(x,z,130)
      const restored=Object.assign(Object.create(world),{tiles:new Map(world.tiles)})
      restored.tiles.set(key,{...s,b:[...s.b,prior],houses:null,houseMasks:null,lots:null})
      let reopened=0
      for(let u=-8;u<=8;u+=.4)for(let v=-8;v<=8;v+=.4){
        if(!within(p,x+u-s.x,z+v-s.z,.1))continue
        assert(restored.blocked(x+u,z+v,.06))
        assert(!world.blocked(x+u,z+v,.06))
        reopened++
      }
      assert(reopened>172)
      stats.before+=reopened
      stats.open+=reopened
      continue
    }
    const points=record.greens||record.courts.map(c=>[c.way,...c.frame])
    for(const [way,x,z,length,width] of points){
      area(x,z,140)
      const q=[...courts(world,x,z)].find(q=>q.id===way)
      assert(q)
      const b=new District(world,x-28,z-28,56,0,1)
      if(record.greens){
        const [pos,front,neg,back]=record.laserBanks?.[way]||[0,0,0,0]
        assert.equal(q.kind,BOWLS)
        assert(Math.abs(q.length-length-(pos+neg)*.01)<.006)
        assert(Math.abs(q.width-width-(front+back)*.01)<.006)
        const [u0,v0]=courtPosition(q,(neg-pos)*.005,(back-front)*.005)
        assert(Math.hypot(u0-x,v0-z)<.019)
        stats.greens++
      }else{
        painted(q,record.courts.find(c=>c.way===way))
        assert(![...correctedTrees(b)].some(t=>onCourt(q,t.x,t.z,-.2)))
      }
      const crossing=({ax,az,bx,bz})=>{
        const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)))
        for(let i=0;i<=n;i++)if(onCourt(q,ax+(bx-ax)*i/n,az+(bz-az)*i/n,-.2))return true
        return false
      }
      if(record.courts)assert(!survey(b,10).lines.some(crossing),way+' fence')
      for(const lines of [boundaryRuns(b,0),foundationRuns(b,0),accessPaths(b)])
        assert(!lines.some(crossing),way+' garden, path or foundation')
      assert(!frontageFixtures(b).some(p=>onCourt(q,p.x,p.z,-.2)))
      const restored=Object.assign(Object.create(world),{tiles:new Map(world.tiles)})
      restored.tiles.set(key,{...s,b:[...s.b,prior],houses:null,houseMasks:null,lots:null})
      const [reach,span]=record.greens?[14,14]:[11,5]
      let missed=0
      for(let i=-reach;i<=reach;i++)for(let j=-span;j<=span;j++){
        const [u,v]=courtPosition(q,i,j+(q.tennisShift||0))
        if(restored.blocked(u,v,.26))stats.before++
        else missed++
        assert(!world.blocked(u,v,.26))
        stats.open++
      }
      // The old Whitford rectangle does not extend to one doubles line.
      assert(missed<=(record.greens?0:10))
      function occupancy(w){
        const a=new Uint32Array(12*16*16)
        lightGrid(w,a,{n:16,h:12,below:4,spacing:1,ratio:1,quality:1},false,{x,z,y:prior[2]*.1})
        return a
      }
      const now=occupancy(world),then=occupancy(restored)
      const n=then.filter((v,i)=>v&&!now[i]).length
      assert(n>0,way+' old shell must intercept light')
      stats.light+=n
    }
  }
}
assert.equal(seen.size,review.length)
assert.equal(stats.spans,seen.size)
assert.equal(stats.greens,4)
assert.equal(stats.tennis,7)
assert.equal(stats.nets,5)
assert.equal(stats.before,stats.open-10)
console.log(stats)

// The playing area follows the line survey. Its run-off can be asymmetric.
// Check actual white rectangles, the optional second axis and collisions
// on generated nets separately from the removed building footprint.
function painted(q,c){
  const [x,z,length,width,angle]=c.frame
  assert(Math.hypot(q.x-x,q.z-z)<.019)
  assert(Math.abs(Math.atan2(q.tz,q.tx)-angle)<.00005)
  assert.equal(q.length,length*.01)
  assert.equal(q.width,width*.01)
  assert.equal(q.kind,c.netball?TENNIS|NETBALL|PAINT_ONLY:TENNIS)
  assert.equal(q.colour,c.colour)
  const offset=(c.shiftCm||0)*.01
  assert(Math.abs((q.tennisShift||0)-offset)<1e-6)
  const pads=[q.right,q.front,q.left,q.back]
  for(const [j,v] of c.margin.entries())
    assert(Math.abs(pads[j]-v*.32-(j%2?width:length)*.005)<.001)
  stats.tennis++
  if(!c.netball)stats.nets++
  for(const level of [0,1,2]){
    const b=new District(world,q.x-.5,q.z-.5,1,level,1)
    const kits=[...courtKits(b)]
    sportsGrounds(b)
    assert.equal(kits.length,c.netball?0:1)
    assert.equal(b.obstacles.length,kits.length)
    if(c.netball)assert.equal(b.batches.size,0)
    else{
      const [u,v,l,w]=b.obstacles[0]
      assert(kits[0].tennis&&Math.hypot(u-q.x,v-q.z)<.001)
      assert(l>5.5&&l<6.5&&w<.07)
      assert(b.batches.size>0)
    }
  }

  let current,dy=0
  const frames=[],stack=[]
  const pen={
    save(){stack.push([current,dy])},restore(){[current,dy]=stack.pop()},
    transform(a,b,c,d,tx,tz){
      if(current===undefined)current=Math.hypot(tx-q.x,tz-q.z)<.001
      else dy+=tz
    },
    setLineDash(){},moveTo(){},lineTo(){},arc(){},beginPath(){},stroke(){},fillRect(){},
    rect(u,v,l,w){if(current)frames.push([dy,l,w,this.strokeStyle])}
  }
  sportPaving(pen,new District(world,q.x-1,q.z-1,2,0,1),1)
  assert.equal(frames.length,c.netball?2:1)
  assert(Math.abs(frames[0][0]-offset)<.001)
  assert.deepEqual(frames[0].slice(1,3),[23.77,10.97])
  if(c.netball)assert.deepEqual(frames[1],[0,30.5,15.25,frames[0][3]])
}
