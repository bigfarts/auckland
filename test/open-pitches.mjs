// node test/open-pitches.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {verifyRanges} from './open-paving-probes.mjs'
import review from '../scripts/auckland/open-pitches.json' with {type:'json'}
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
import {BOWLS,courts,courtPosition,onCourt} from '../src/auckland/streetscape-courts.js'
import {District} from '../src/auckland/batch.js'
import {frontageFixtures,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {foundationRuns} from '../src/auckland/boundary-light.js'
import {lightGrid} from '../src/auckland/light-grid.js'

const {get,area,world}=district()
const read=key=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const seen=new Set(),stats={spans:0,greens:0,before:0,open:0,light:0}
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
    assert(s.b.some(r=>r[0]===witness&&structureStamp(r)===proof))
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

    for(const [way,x,z,length,width] of record.greens){
      area(x,z,140)
      const q=[...courts(world,x,z)].find(q=>q.id===way)
      const [pos,front,neg,back]=record.laserBanks?.[way]||[0,0,0,0]
      assert(q&&q.kind===BOWLS)
      assert(Math.abs(q.length-length-(pos+neg)*.01)<.006)
      assert(Math.abs(q.width-width-(front+back)*.01)<.006)
      const [u0,v0]=courtPosition(q,(neg-pos)*.005,(back-front)*.005)
      assert(Math.hypot(u0-x,v0-z)<.019)
      stats.greens++
      const b=new District(world,x-28,z-28,56,0,1)
      const crossing=({ax,az,bx,bz})=>{
        const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)))
        for(let i=0;i<=n;i++)if(onCourt(q,ax+(bx-ax)*i/n,az+(bz-az)*i/n,-.2))return true
        return false
      }
      for(const lines of [boundaryRuns(b,0),foundationRuns(b,0),accessPaths(b)])
        assert(!lines.some(crossing),way+' garden, path or foundation')
      assert(!frontageFixtures(b).some(p=>onCourt(q,p.x,p.z,-.2)))
      const restored=Object.assign(Object.create(world),{tiles:new Map(world.tiles)})
      restored.tiles.set(key,{...s,b:[...s.b,prior],houses:null,houseMasks:null,lots:null})
      for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){
        const [u,v]=courtPosition(q,i,j)
        if(restored.blocked(u,v,.26))stats.before++
        assert(!world.blocked(u,v,.26))
        stats.open++
      }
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
assert.equal(stats.before,stats.open)
console.log(stats)
