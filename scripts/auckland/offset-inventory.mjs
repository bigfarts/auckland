// Register the same aerial additions against an explicitly reviewed set
// of translations. Never change a stored shape or the skyline checksum.
// node scripts/auckland/offset-inventory.mjs --baseline=APP --work=WORK
import {registerHooks} from 'node:module'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {inventory} from '../../src/auckland/architecture-renewed.js'
import {readRegistration,offsetPage} from '../../src/auckland/architecture-infill.js'
import {offsetPages} from '../../src/auckland/architecture-offset-data.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'

const args=Object.fromEntries(process.argv.slice(2).map(q=>q.replace(/^--/,'').split('=')))
assert(args.baseline&&args.work)
const baseline=resolve(args.baseline)
const load=p=>import(pathToFileURL(join(baseline,'src/auckland',p+'.js')).href)
// Record the exact three inventory boundaries in the historical loader.
// Later paving, passage and frontage changes make the final sheet an
// unsuitable input for these checks. The baseline stays read-only.
const target=pathToFileURL(join(baseline,'src/auckland/architecture-renewed.js')).href
const observer=registerHooks({
  load(url,context,next){
    if(url!==target)return next(url,context)
    let source=readFileSync(new URL(url),'utf8')
    for(const name of ['renewed','residual','neighbours']){
      const call='replaceSites(rows,page('+name+'Pages[key]))'
      assert.equal(source.split(call).length,2)
      source=source.replace(call,'inputs.'+name+'=rows.map(r=>r.slice());'+call)
    }
    return {format:'module',shortCircuit:true,source:source+'\nexport const inputs={}\n'}
  }
})
const {unpackSheet}=await load('archive')
const {inputs}=await load('architecture-renewed')
observer.deregister()
const {renewedPages}=await load('architecture-renewed-data')
const {residualPages}=await load('architecture-residual-data')
const {neighboursPages}=await load('architecture-neighbours-data')
function sample(id,key){
  const path=join(baseline,'Auckland-data',id,key+'.js')
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
function separation(a,b){
  // Minimum gap between bounding boxes in metres, a lower bound on
  // the actual ring separation. A nearby addition needs a fresh survey.
  const axis=(ring,k)=>ring.filter((_,i)=>i%2===k)
  const gap=(x,y)=>Math.max(0,Math.min(...x)-Math.max(...y),Math.min(...y)-Math.max(...x))
  return .1*Math.hypot(...[0,1].map(k=>gap(axis(a,k),axis(b,k))))
}
const clear=[]
for(const [group,tables] of [['renewed',renewedPages],['residual',residualPages],['neighbours',neighboursPages]]){
  const name='architecture-'+group+'-data.js'
  let text=readFileSync(join(baseline,'src/auckland',name),'utf8')
  for(const [key,raw] of Object.entries(tables)){
    if(!(key in offsetPages))continue
    const [i,j]=key.split('_').map(Number)
    const [, , ...edits]=offsetPage(i,j)
    const page=structuredClone(readRegistration(raw))
    const extras=page.slice(2).filter(([previous])=>!previous.length)
    if(!extras.length)continue
    assert.equal(extras.length,1)
    const [[,houses,,old]]=extras
    const s=unpackSheet(sample('sheets',key),false,sample('roofs',key))
    const rows=inputs[group]
    assert(houses.every(q=>s.b.some(r=>r[0]===q[0])))
    assert.equal(inventory(rows),old,'Unexpected registration order on '+key)
    for(const [,,,source,path,stamp] of edits){
      const r=rows.find(q=>q[0]===source[0])
      assert.equal(structureStamp(r),stamp)
      r[1]=path
      for(const q of houses){
        assert(separation(r[1],q[1])>100,'Check nearby addition on '+key)
        clear.push([key,r[0],r[1],q[0],q[1]])
      }
    }
    extras[0][3]=inventory(rows)
    assert.notEqual(extras[0][3],old)
    const body=typeof raw==='string'?gzipSync(JSON.stringify(page),{level:9}).toString('base64'):page
    const prefix=JSON.stringify(key)+':'
    const target=prefix+JSON.stringify(raw)
    assert.equal(text.split(target).length,2,'Cannot locate '+key)
    text=text.replace(target,prefix+JSON.stringify(body))
    console.log(group,key,houses.length,old,extras[0][3])
  }
  writeFileSync(join(args.work,name),text)
}
writeFileSync(join(args.work,'gaps.json'),JSON.stringify(clear)+'\n')
