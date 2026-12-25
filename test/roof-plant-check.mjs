// node test/roof-plant-check.mjs [--all]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {measureSheet} from '../scripts/auckland/mesh-heights.mjs'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {byronOffice} from '../src/auckland/architecture-byron-plan.js'
import {plateEnvelope} from '../src/auckland/architecture-plate-plan.js'
import {plantChecks,packedPlant} from '../src/auckland/architecture-plant-check-data.js'
import {checkedPlant,packedPlantChecks} from '../src/auckland/architecture-plant-check.js'
import {coverTypes} from '../src/auckland/roof-levels.js'

const read=name=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+name+'.js','utf8').split('"')[3],'base64'))
const all=process.argv.includes('--all')
const atlas=district(),remaining=new Set(Object.keys(plantChecks).map(Number))
const keys=new Set(Object.keys(packedPlant))
let sampled=0,removed=0,closed=0,packed=0

for(const [i,j,rows] of JSON.parse(read('skyline')).skyline){
  for(const r of surveyBuildings(i,j,rows))if(remaining.has(r[0])){
    assert(checkedPlant(r))
    keys.add(i+'_'+j)
  }
}

function guard(key){
  const page=packedPlant[key]
  if(!page)return
  const [i,j]=key.split('_').map(Number)
  const raw=read('outlook/'+key)
  const start=16+14*raw.readUInt32LE(8)
  assert.equal(raw.toString('ascii',0,4),'AKV2')
  const n=raw.readUInt32LE(start),len=raw.readUInt32LE(start+4)
  const p=raw.subarray(start+8),colours=new Uint8Array(n*4)
  const update=rows=>packedPlantChecks(i,j,p,n,len,rows,colours)
  assert.equal(packedPlantChecks(i,j,p,n,len+1,null,colours),null)
  const ranges=update([])
  const wanted=page.slice(2).filter(q=>!q[2]).map(q=>q[0])
  assert.deepEqual(ranges.map(r=>r.first),wanted.sort((a,b)=>a-b))
  for(const [first,,tone] of page.slice(2)){
    packed++
    if(tone){
      const k=(first+16)*4
      assert.equal((colours[k]<<16)+(colours[k+1]<<8)+colours[k+2],tone)
    }
    p[first]^=1
  }
  colours.fill(0)
  assert(!update([]).length)
  for(const [first] of page.slice(2)){
    p[first]^=1
    assert(!colours[(first+16)*4])
  }
  const prior=[{first:0,end:n}]
  assert.equal(update(prior),prior)
  for(const [first] of page.slice(2))assert(!colours[(first+16)*4])
}

function points(r,s){
  const checks=checkedPlant(r)
  assert(checks)
  for(const k of [1,2,3,10,13]){
    const stale=r.slice()
    stale[k]=Array.isArray(r[k])?[...r[k],1]:r[k]+1
    assert(!checkedPlant(stale))
  }
  const a=plateEnvelope(r),g=r[13]
  const t=g[0]*Math.PI/720,c=Math.cos(t),sn=Math.sin(t)
  const probes=[]
  for(const [slot,wall,tint] of checks.slice(1)){
    const label=coverTypes(s,r)[slot]
    assert(!label||label==='.')
    const [x,z,w,d,h]=g.slice(1+slot*5,6+slot*5).map(v=>v*.1)
    assert(wall===a[3]||a[10]?.some(([y])=>y===wall))
    assert(h>=.8&&Math.min(w,d)>=3.1&&Math.max(w,d)>=4.8)
    if(tint)closed++
    else removed++
    const y=(a[2]+wall)*.1+(tint?h:0)
    // The original bright registration at 5–7 Byron is the fourth
    // glazed hip. Keep all five signed probes. Check the fitted faces
    // at those same points, including the fall to the public pavement.
    const hip=byronOffice(r)&&slot===4
    if(hip)assert.deepEqual([wall,tint,h],[46,13817300,1.3])
    const levels=hip?[25.683,24.973,24.956,24.827,24.854]:null
    for(const [i,[u,v]] of [[0,0],[-.23,-.23],[.23,-.23],[.23,.23],[-.23,.23]].entries())
      probes.push([x+c*w*u-sn*d*v-.5,z+sn*w*u+c*d*v-.5,levels?.[i]??y,slot])
  }
  return probes
}

// These real installations have lower surrounding decks even where
// the archived tier was set to their top. Leave their plans available
// for a future correction that also lowers the supporting surface.
for(const [key,id,slots] of [['1_-1',3973060,[0]],['7_12',4040618,[0,1]],['1_-7',3788511,[0]]]){
  const r=atlas.get(key).b.find(row=>row[0]===id)
  for(const slot of slots){
    assert(r[13][5+slot*5]>0)
    assert(!checkedPlant(r)?.slice(1).some(v=>v[0]===slot&&!v[2]),'surveyed rise '+id)
  }
}

for(const key of keys){
  guard(key)
  const s=atlas.get(key),group=[]
  for(const r of s.b){
    const id=r[0]
    if(!remaining.delete(id))continue
    const probes=points(r,s)
    if(all||[3885197,4090975,3788511,3883837,3964166].includes(id))
      group.push({key,id,stamp:structureStamp(r),probes,interior:probes.length})
  }
  if(!group.length)continue
  for(const [i,q] of measureSheet(atlas,group).entries()){
    for(const [j,views] of q.levels.entries()){
      if(q.excluded.includes(j))continue
      const [,,expected,slot]=group[i].probes[j]
      assert(views.every(x=>x!=null&&Math.abs(x*.001-expected)<.04),
        'height '+[q.id,slot,expected,...views])
      sampled++
    }
  }
}
assert(!remaining.size&&sampled&&closed&&removed&&packed)
console.log({sampled,removed,closed,packed})
