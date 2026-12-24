// node test/arterial-lines.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {centreSurvey,surveyedDivider,openReflector} from '../src/auckland/streetscape-centre-gaps.js'
import {roadTrace,tracedReflectors} from '../src/auckland/streetscape-traces.js'
import data from '../src/auckland/streetscape-arterial-data.js'
import previous from '../src/auckland/streetscape-trace-data.js'

function frame(item,local,drawn){
  const lines=[],bars=[]
  let n=0,q
  function point(x,z){
    q.push(Math.round((x+(local?item.x:0))*20),Math.round((z+(local?item.z:0))*20))
  }
  const ctx={
    save(){},restore(){},beginPath(){n++},closePath(){},setLineDash(v){assert.deepEqual(v,[])},
    stroke(){},fill(){},moveTo(x,z){
      q=[]
      if(n===2)lines.push(q)
      if(n===3)bars.push(q)
      point(x,z)
    },lineTo:point
  }
  assert(surveyedDivider(ctx,item,local?.149:.104,'white',local,drawn))
  return [lines,bars]
}

let ways=0,clips=0,lines=0,bars=0,reflectors=0,checked=0
for(const id of Object.keys(data).map(Number)){
  assert(!previous[id])
  const plan=roadTrace(id)
  assert(plan.parts.length&&plan.coverage.length%2===0)
  for(let i=1;i<plan.coverage.length;i++)assert(plan.coverage[i]>plan.coverage[i-1])
  clips+=plan.parts.length
  lines+=plan.lines.length
  bars+=plan.bars.length
  reflectors+=tracedReflectors(plan).length
  if(++ways%13&&id!==132604887)continue
  const expected=[plan.lines,plan.bars].map(group=>group.map(p=>
    Array.from(p,(q,i)=>q+(i%2?plan.z:plan.x)*20)))
  const seen=new Set()
  for(const [x,z] of plan.parts){
    const path=new URL('../Auckland-data/sheets/'+x/1200+'_'+z/1200+'.js',import.meta.url)
    const sheet=unpackSheet(gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64')))
    const [,k,w,lanes,flags,speed,name,p]=sheet.r.find(r=>r[0]===id)
    assert(k===4&&lanes===2)
    const item={id,k,w:w*.01,lanes,flags,speed,name,p,x,z}
    const match=centreSurvey(item)
    assert(match&&match.trace===plan)
    assert(!centreSurvey({...item,p:[p[0]+1,...p.slice(1)]}))
    assert(!centreSurvey({...item,k:5}))
    assert(!centreSurvey({...item,lanes:3}))
    assert(!centreSurvey({...item,flags:flags|1}))
    const first=!seen.has(id)
    assert.deepEqual(frame(item,true,new Set()),expected)
    assert.deepEqual(frame(item,false,seen),first?expected:[[],[]])
    assert.deepEqual(frame(item,false,seen),[[],[]])
    for(let i=0;i<plan.coverage.length;i+=2){
      const mid=(plan.coverage[i]+plan.coverage[i+1])*.05
      assert(openReflector(match,mid-match.start))
    }
    if(id===132604887){
      assert.equal(w,1365)
      assert(!centreSurvey({...item,w:9.78}))
      // Two observed dashes here were previously joined to one
      // 13 m solid by the neighbouring shoulder. Preserve the gap
      // and the lateral displacement of the real paint from the way.
      const along=q=>(plan.x+q[0]*.05-14583.75)*.9714+(plan.z+q[1]*.05-13300.55)*.2373
      const pair=plan.lines.filter(p=>along(p)>71&&along(p)<90)
      assert.equal(pair.length,2)
      for(const p of pair){
        const lateral=(plan.x+p[0]*.05-14583.75)*.2373-(plan.z+p[1]*.05-13300.55)*.9714
        assert(lateral<-.46&&lateral>-.97)
        const length=along(p.slice(-2))-along(p)
        assert(length>2.5&&length<3.5)
      }
      assert(along(pair[1])-along(pair[0].slice(-2))>6)
    }
    checked++
  }
}
assert(ways>240&&lines>3000&&bars>100&&reflectors>300)
console.log({ways,clips,lines,bars,reflectors,checked})
