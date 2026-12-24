// node test/centre-traces.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {centreSurvey,surveyedDivider} from '../src/auckland/streetscape-centre-gaps.js'
import {roadTrace} from '../src/auckland/streetscape-traces.js'
import data from '../src/auckland/streetscape-trace-data.js'

let ways=0,lines=0,bars=0,clips=0,opens=0,draws=0
const controls=new Set()
for(const id of Object.keys(data).map(Number)){
  const row=roadTrace(id)
  ways++
  clips+=row.parts.length
  lines+=row.lines.length
  bars+=row.bars.length
  if(!row.lines.length)opens++
  assert(row.parts.length&&row.coverage.length>0&&row.coverage.length%2===0)
  for(let i=1;i<row.coverage.length;i++)assert(row.coverage[i]>row.coverage[i-1])
  for(const p of row.lines){
    assert(p.length>=4&&p.length%2===0)
    for(let i=2;i<p.length;i+=2)assert(p[i]!==p[i-2]||p[i+1]!==p[i-1])
  }
  for(const p of row.bars){
    assert.equal(p.length,8)
    let area=0
    for(let i=0,j=6;i<8;j=i,i+=2)area+=p[j]*p[i+1]-p[i]*p[j+1]
    assert(Math.abs(area)/800>.409&&Math.abs(area)/800<7.901)
  }
  if(ways%37===0||row.bars.length>5&&ways%7===0||id===28462659)controls.add(id)
}
assert(ways>1400&&lines>17000&&bars>200&&opens>0)

function draw(item,local,drawn=new Set()){
  let n=0
  const lines=[],polygons=[]
  let points
  function point(x,z){
    points.push(Math.round((x+(local?item.x:0))*20),Math.round((z+(local?item.z:0))*20))
  }
  const g={
    save(){},restore(){},setLineDash(w){assert.deepEqual(w,[])},
    beginPath(){++n},stroke(){},closePath(){},fill(){},
    moveTo(x,z){
      points=[]
      if(n===2)lines.push(points)
      if(n===3)polygons.push(points)
      point(x,z)
    },
    lineTo:point
  }
  assert(surveyedDivider(g,item,local?.149:.104,'white',local,drawn))
  return [lines,polygons]
}

const sheets=new Map()
for(const id of controls){
  const trace=roadTrace(id)
  const expected=[trace.lines,trace.bars].map(records=>records.map(p=>
    Array.from(p,(a,i)=>a+(i%2?trace.z:trace.x)*20)))
  const projected=new Set()
  for(const [x,z] of trace.parts){
    const key=x/1200+'_'+z/1200
    if(!sheets.has(key)){
      const source=readFileSync(new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url),'utf8')
      const sheet=unpackSheet(gunzipSync(Buffer.from(source.split('"')[3],'base64')))
      sheets.set(key,sheet.r.filter(r=>controls.has(r[0])))
    }
    const row=sheets.get(key).find(r=>r[0]===id)
    const [,k,width,lanes,flags,speed,name,p]=row
    const item={id,k,w:width*.01,lanes,flags,speed,name,p,x,z}
    const plan=centreSurvey(item)
    assert(plan?.trace===trace)
    assert(!centreSurvey({...item,lanes:3}))
    assert(!centreSurvey({...item,flags:flags|1}))
    assert(!centreSurvey({...item,p:[p[0]+1,...p.slice(1)]}))
    assert.deepEqual(draw(item,true),expected,name+' distant')
    assert.deepEqual(draw(item,false),expected,name+' projected')
    const first=!projected.has(id)
    assert.deepEqual(draw(item,false,projected),first?expected:[[],[]])
    draws++
  }
}
console.log({ways,clips,lines,bars,opens,draws})
