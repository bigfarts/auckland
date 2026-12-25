// node test/survey-evidence.mjs [--all]
// Decode the checked-in packets, then look each ID up on its actual current
// sheet, through the same archive and ring revision used by the browser.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {fittedTints as wallTints} from '../src/auckland/architecture-band-plan.js'
import {finishes} from '../src/survey/finishes.js'
import {houseWalls} from '../src/auckland/architecture-house-wall-data.js'
import {photographs,additionalWalls} from '../src/survey/photos.js'
import {decodeEvidence,recordedWalls} from '../src/survey/evidence.js'
import {footprint,interior} from '../src/survey/geometry.js'
import {unpackSheet} from '../src/auckland/archive.js'

const root=new URL('../',import.meta.url)
const bin=p=>new URL('survey-data/'+p+'.bin',root)
const archive=key=>new URL('Auckland-data/'+key,root)
const read=key=>{
  const path=archive(key+'.js')
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const all=process.argv.includes('--all')
const stats=JSON.parse(readFileSync(new URL('survey-data/coverage.json',root)))
const group=key=>key.split('_').map(q=>Math.floor(+q/5)).join('_')
const selection=all?readdirSync(archive('sheets/')).filter(n=>n.endsWith('.js')).map(n=>n.slice(0,-3)):
  ['0_0','2_6','3_-3','-8_-2','-8_-1','-7_-7','-12_-1','11_11','12_11','-7_-6','13_3','-1_-5','-4_-24','-1_0','-1_2','-1_3','14_3','-1_-16','-2_0','-8_5']
const totals={sheets:0,plans:0,interior:0,pairs:0,walls:0,windows:0}
const classes={source:{},outline:{},laser:{},roofs:{}}
function count(category,label){
  const group=classes[category]
  group[label]=(group[label]||0)+1
}
let packet,cache
const observed=new Map([[3728302,1],[3957460,10],[-156254832326,9],[-156254765136,6],[-886342452,6],[-886342453,7],[-1106772409,3],[-886342454,2],[-1106772411,3],[3977988,4],[3967222,6],[4032728,2],[4075709,3],[4075724,6],[-944458570,26]])
for(const [id,n] of [[3746505,1],[3746514,2],[3747001,2],[4075714,3],[4075722,1],[4100141,4],
                      [4100157,3],[4100222,2],[4100425,1],[4102683,2],[4102684,3],[3746509,2],[-176278670816,2]])observed.set(id,n)
observed.set(4100186,2)
observed.set(4100198,2)
observed.set(4100350,2)
observed.set(4100351,1)
observed.set(3965681,2)
observed.set(3965685,7)
observed.set(3744017,7)
observed.set(-948842806,8)
observed.set(3744280,3)
const finishesLeft=new Set([...houseWalls,...finishes].map(row=>row[0]))
const references=new Set(photographs.map(q=>q[0]))
assert.equal(references.size,photographs.length)
for(const {id,pages,credit,canopy} of additionalWalls)if(pages||credit||canopy)references.add(id)
for(const [id,stamp,,,,,,x,z,u,v] of wallTints){
  const direct=recordedWalls({id,stamp,evidence:{stamp}})
  assert.deepEqual(direct.lines[0],[x/10,z/10,u/10,v/10])
  assert.equal(direct.lines.length,id===-157243307433?2:1)
  assert.equal(direct.glass.length,({4100454:3,4100423:2,[-157243307433]:5,3746509:2,[-176278670816]:2})[id]??0)
  if(id===3746509)assert.deepEqual([...direct.photo.frames].sort(),[40,41,42,43])
  else assert.equal(direct.photo.frames.length,2)
}
const visited=new Set()
for(const key of selection.sort((a,b)=>group(a).localeCompare(group(b)))){
  const s=unpackSheet(read('sheets/'+key),false,read('roofs/'+key))
  totals.sheets++
  if(!s.b.length)continue
  if(packet!==group(key)){
    packet=group(key)
    cache=decodeEvidence(readFileSync(bin(packet)))
    visited.add(packet)
  }
  const lookup=cache.get(key)
  assert(lookup,key)
  for(const r of s.b){
    const q=lookup(r)
    assert(q&&q.id===r[0],'No current evidence for '+key+' '+r[0])
    assert(q.total>=q.valid&&q.valid>=q.high&&q.pairs>=q.edges)
    assert.equal(q.height==null,q.valid===0)
    if(r[10]?.length){
      const f=footprint(r,s)
      assert(f&&Number.isFinite(f.height))
      for(const [rise,path] of r[10])if(path.length>=6)assert(f.height+.0001>=rise*.1)
      if(q.id===-948842806){
        assert(Math.abs(f.lower-15.9)<.001)
        assert.equal(f.height,20.5)
      }
      if(q.id===-810172303)assert(Math.abs(f.height-178.6)<.001)
    }
    if(q.agreement==='unknown')assert(q.year===null&&q.iou===null)
    else if(q.agreement==='invalid')assert.equal(q.difference,null)
    else{
      assert(q.source==='linz'&&q.year>1900&&q.difference>=0&&q.iou>=0&&q.iou<=1)
      assert.equal(q.agreement,q.difference<=.3&&q.iou>=.95?'close':'different')
    }
    if(q.state==='edges')assert(q.edges>=.6*q.pairs&&q.pairs>=12&&q.high>=.8*q.valid)
    if(q.state==='low')assert(q.high<.22*q.valid)
    if(q.state!=='sparse')assert(q.total>=15&&q.valid>=.9*q.total)
    if(q.finish){
      assert(finishesLeft.delete(q.id))
      assert.equal(q.finish.stamp,q.stamp)
      assert(q.finish.ways.length>0&&q.finish.ways.every(n=>Number.isSafeInteger(n)&&n>0))
      assert(q.finish.material||Number.isInteger(q.finish.tone))
      const changed=r.slice()
      changed[6]++
      assert.equal(lookup(changed).finish,undefined)
    }
    if(q.id===3702140)assert.equal(q.finish.colour,'white')
    if(q.id===3702071)assert.equal(q.finish.material,'Brick')
    totals.plans++
    totals.interior+=q.valid
    totals.pairs+=q.pairs
    totals.walls+=q.walls
    if(q.id===3744717){
      const f=footprint(r,s),open=recordedWalls({...f,evidence:q})
      assert.equal(q.open,2)
      assert(!q.walls&&!q.windows&&!open.lines.length&&!open.glass.length)
      assert(Math.abs(f.height-4.146)<.001)
      assert.deepEqual(interior(f),[-8586.322,-1582.144])
      assert.equal(open.canopy.sequence,3590517)
      assert.deepEqual(open.canopy.frames,[118,119,120])
      assert(!/[<>]/.test(open.canopy.note))
      assert(open.canopy.spans.every(([x,z,u,v])=>Math.abs(Math.hypot(x-u,z-v)-5.02)<.002))
      assert(references.delete(q.id))
      assert.equal(recordedWalls({...f,evidence:{stamp:q.stamp+1}}),undefined)
    }
    if(q.walls){
      const f={id:q.id,stamp:q.stamp,evidence:q}
      const record=recordedWalls(f)
      if(q.id===4100186)assert.deepEqual(record.photo.frames,[35,36,38,39])
      if(q.id===4100198)assert.deepEqual(record.photo.frames,[31,32,33,34])
      if(q.id===4100351)assert.deepEqual(record.photo.frames,[31,32,33])
      if(q.id===4100350){
        assert.deepEqual(record.photo.frames,[30,31,32,33,34])
        const widths=record.glass.map(([x,z,u,v])=>Math.round(100*Math.hypot(x-u,z-v)))
        assert.deepEqual(widths,[117,98])
      }
      if(q.id===4075709){
        assert.deepEqual(record.lines,[[16847.63,4492.83,16838.88,4499.67]])
        for(const [x,z,u,v] of record.glass){
          assert(Math.abs((x-16847.63)*6.84+(z-4492.83)*8.75)<.001)
          assert(Math.hypot(x-u,z-v)>.65&&Math.hypot(x-u,z-v)<.73)
        }
      }
      if(q.id===4075724){
        const widths=record.glass.slice(-3).map(([x,z,u,v])=>Math.round(100*Math.hypot(x-u,z-v)))
        assert.deepEqual(widths,[152,153,287])
      }
      assert.equal(record.lines.length,q.walls)
      assert.equal(record.glass.length,q.windows)
      if(record.credit){
        assert(!record.photo&&!record.pages)
        assert(record.note&&!/[<>]/.test(record.credit+record.note))
        if(q.id===-948842806){
          assert.match(record.credit,/David Straight/)
          assert.equal(record.lines.length,1)
          const width=([x,z,u,v])=>Math.hypot(x-u,z-v)
          assert(Math.abs(width(record.lines[0])-35.96)<.002)
          assert(record.glass.every(g=>width(g)>3.37&&width(g)<4.1))
        }
      }else if(record.pages){
        assert.ok(record.pages.length)
        assert.equal(new Set(record.pages.map(q=>q[1])).size,record.pages.length)
        if(q.id===-1106772411)assert(record.single)
        if(q.id===-1106772409){
          assert.deepEqual(record.lines.at(-1),[-4225.297,-27705.38,-4227.045,-27708.777])
          const [x,z,u,v]=record.glass.at(-1)
          assert(Math.abs(Math.hypot(x-u,z-v)-2.62)<.001)
        }
        for(const [name,url] of record.pages)assert(name&&new URL(url).protocol==='https:')
        assert(!record.photo)
      }else assert(record.photo?.frames.length>0&&record.photo.frames.every(Number.isInteger))
      assert(references.delete(q.id))
      assert.equal(recordedWalls({...f,stamp:q.stamp+1}),undefined)
      assert.equal(recordedWalls({...f,evidence:undefined}),undefined)
      for(const [x,z,u,v] of [...record.lines,...record.glass]){
        assert(Math.hypot(x-u,z-v)>.05)
        assert(Math.hypot(x-s.x-600,z-s.z-600)<1010)
      }
    }
    totals.windows+=q.windows
    if(observed.has(r[0])){
      assert.equal(q.windows,observed.get(r[0]),'Count both storeys, excluding estimated windows on '+r[0])
      observed.delete(r[0])
    }
    count('outline',q.agreement)
    count('laser',q.state)
    count('roofs',q.roof)
    count('source',q.source)
  }
  const changed=s.b[0].slice()
  changed[1]=changed[1].slice()
  changed[1][0]++
  assert.equal(lookup(changed),undefined)
}
assert.equal(observed.size,0,'Missing photographic regression samples '+[...observed.keys()])
if(all){
  assert.equal(finishesLeft.size,0)
  assert.equal(references.size,0)
  assert.equal(visited.size,stats.groups)
  for(const key of ['sheets','plans','interior','pairs'])assert.equal(totals[key],stats[key],key)
  for(const key of Object.keys(classes))assert.deepEqual(classes[key],stats[key],key)
}
assert(totals.plans>0&&totals.walls>0)
assert.throws(()=>decodeEvidence(new Uint8Array([0])))
console.log('Building atlas',totals,classes)
