// Check the near, light and archived roof evidence. --all covers every page.
// Supply --report=<generator JSON> to independently replay each packed span.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {shapeHash} from '../src/auckland/architecture-clearance.js'
import {appearanceFor} from '../src/auckland/architecture-appearance.js'
import {regionalPages} from '../src/auckland/architecture-regional-colour-data.js'
import {shedPages} from '../src/auckland/architecture-shed-colour-data.js'
import {surveyTone,finishPackedTones,interiorPlan,interiorShape,shedPlan} from '../src/auckland/architecture-colour.js'
import {interiorPages} from '../src/auckland/architecture-interior-data.js'
import {tonePages as priorPages} from '../src/auckland/architecture-colour-data.js'
import {finishes} from '../src/auckland/architecture-residence.js'
import {dwelling,housePeriod} from '../src/auckland/architecture-front.js'
import {hash,pathBounds} from '../src/auckland/world.js'
import {roofColour} from '../src/auckland/homes.js'
import {withSeed} from '../src/mesh.js'

// Exercise each independent report by disabling the other tables.
const regional=process.argv.includes('--regional')
const sheds=regional||process.argv.includes('--sheds')
const interior=sheds||process.argv.includes('--interior')
const tonePages=regional?regionalPages:sheds?shedPages:interior?interiorPages:priorPages
for(const disabled of [regionalPages,shedPages,interiorPages,priorPages]){
  if(disabled!==tonePages)for(const key of Object.keys(disabled))delete disabled[key]
}
// Later roof geometry can replace a recorded AKV2 range. In that case
// its former vertices are inactive. Independently rebuild the stand-alone
// roof and locate *every* appended triangle by exact packed coordinates.
function liveRoof(entry,row,s,city,original,n){
  const {tone,r,id}=row
  const live=entry.r
  assert.equal(live[0],id)
  assert.equal(live[2],r[2])
  assert.equal(live[6],r[6])
  const flip=[]
  for(let i=r[1].length-2;i>=0;i-=2)flip.push(r[1][i],r[1][i+1])
  if(sheds){
    assert.equal(surveyTone(live,s),undefined)
    assert.deepEqual(live[1],live[1][0]===flip[0]&&live[1][1]===flip[1]?flip:r[1])
    const repaint=live.slice()
    repaint[5]++
    assert.equal(surveyTone(repaint,s,true),undefined)
  }else if(surveyTone(live,s)==null)assert.deepEqual(live[1],flip)
  else assert.deepEqual(live[1],r[1])
  assert.equal(surveyTone(live,s,true),tone)
  const changed=live.slice()
  changed[1]=live[1].slice()
  changed[1][2]++
  assert.equal(surveyTone(changed,s,true),undefined)
  const direct=blocks([[s.i,s.j,[live]]])
  const points=[]
  for(let t=0;t<direct.position.length/3&&(direct.colour[4*t+3]&31)===19;t++){
    points.push(Math.round((direct.position[t*3]-s.x-600)*32),
      Math.round(direct.position[t*3+1]*32),Math.round((direct.position[t*3+2]-s.z-600)*32))
  }
  assert(points.length>=9)
  let first=-1
  outer:for(let a=n*3;a<=city.position.length-points.length;a+=3){
    if(city.position[a]!==points[0])continue
    for(let b=1;b<points.length;b++)if(points[b]!==city.position[a+b])continue outer
    assert.equal(first,-1,'duplicate replacement '+id)
    first=a/3
  }
  const count=points.length/3
  assert(first>=n,'missing replacement '+id)
  const rgb=(c,k)=>c[k*4]<<16|c[k*4+1]<<8|c[k*4+2]
  for(let k=first;k<first+count;k++){
    assert.equal(city.colour[k*4+3]&31,19)
    assert.equal(rgb(original.colour,k),live[5])
    assert.equal(rgb(city.colour,k),tone)
    assert.notEqual(tone,live[5])
  }
  stats.replacements++
  stats.liveVertices+=count
  return {first,count}
}

const read=(kind,key)=>{
  const url=new URL('../Auckland-data/'+kind+'/'+key+'.js',import.meta.url)
  if(existsSync(url))return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}
const file=process.argv.find(x=>x.startsWith('--report='))?.slice(9)
const expected=file?new Map(JSON.parse(readFileSync(file)).map(r=>[r.id,r])):null
const full=sheds||!!file||process.argv.includes('--all')
const bytes=v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength)
const stats={pages:0,roofs:0,vertices:0,shapes:0,replacements:0,liveVertices:0}
const seen=new Set(),keys=Object.keys(tonePages)
assert(keys.length)
const same=(a,b)=>bytes(a).equals(bytes(b))
for(const key of keys.filter((_,i)=>full||!(i%Math.max(1,Math.floor(keys.length/10))))){
  const page=tonePages[key]
  const s=unpackSheet(read('sheets',key),false,read('roofs',key))
  const raw=read('outlook',key)
  const head=16+14*raw.readUInt32LE(8),n=raw.readUInt32LE(head),size=raw.readUInt32LE(head+4)
  assert.equal(n,page[0])
  assert.equal(size,page[1])
  const p=raw.subarray(head+8)
  const tinted=outlook(raw).city
  const changes=[]
  for(const r of s.b){
    const id=r[0],tone=surveyTone(r,s)
    if(tone==null)continue
    assert((dwelling(r)||interior&&[4,6,9].includes(r[6]))&&!seen.has(id)&&!appearanceFor(id))
    seen.add(id)
    const moved=r.slice()
    moved[1]=r[1].slice()
    moved[1][1]++
    assert.equal(surveyTone(moved,s),undefined)
    if(sheds){
      assert.equal(r[6],9)
      for(const field of [2,3,4,5,7,8,12,13,14]){
        const altered=r.slice()
        if(field>=12)altered[field]=[...(r[field]||[]),37]
        else altered[field]++
        assert.equal(surveyTone(altered,s),undefined,id+' field '+field)
      }
    }
    const m={...pathBounds(r[1],.1,s.x,s.z),id,r,s}
    if(r[6]===4||r[6]===6){
      changes.push({id,r,tone})
      continue
    }
    const period=housePeriod(null,m)
    const paint=()=>{
      let palette
      withSeed(hash(m.x,m.z,id),()=>{palette=finishes(m,period,roofColour(r[5]))})
      return palette
    }
    const palette=paint()
    assert.equal(palette.roof,tone)
    changes.push({id,r,tone,paint,palette})
  }
  assert(changes.length,key+' empty page')
  let original
  try{
    delete tonePages[key]
    original=outlook(raw).city
    for(const {paint,tone,palette} of changes){
      if(!paint)continue
      const prior=paint()
      assert.notEqual(prior.roof,tone)
      assert.deepEqual({...prior,roof:tone},palette)
    }
  }finally{tonePages[key]=page}
  for(const k of ['owner','position','index','uv'])assert(same(original[k],tinted[k]),key+' '+k)
  const replaced=new Map(previous(s.i,s.j,p,n,size).filter(q=>q.r).map(q=>[q.r[0],q]))
  let extra=0
  for(const row of changes){
    const entry=replaced.get(row.id)
    if(!entry)continue
    row.live=liveRoof(entry,row,s,tinted,original,n)
    extra+=row.live.count
  }
  if(expected){
    const stale=Buffer.from(p)
    for(const {id,r,tone,live} of changes){
      const q=expected.get(id)
      assert(q&&q.key===key&&q.tone===tone)
      if(interior){
        assert.equal(!!q.replacement,!!live)
        if(live){
          const e=replaced.get(id)
          assert.equal(e.first,q.first)
          assert(e.end>q.first+q.count&&!e.parts)
          assert.equal(e.r[5],q.swatch)
          assert.deepEqual(e.r[12],r[12])
        }
        assert.equal(q.raw,r[5])
        assert.equal(q.plan,sheds?shedPlan(r):interiorPlan(r))
        assert.equal(q.shape,interiorShape(p,n,q.first,q.count))
        if(sheds){
          const {controls,matched,bands}=q.observations
          if(regional){
            assert(q.resolution===.6&&q.reason==='page')
            assert(matched>=8&&matched>=controls*.8)
            const {fitted,checked}=q.observations
            assert(fitted>=13&&Math.min(...bands)>=4&&checked>=3&&fitted+checked>=17)
          }else{
            const {native,withheld}=q.observations
            assert(q.resolution===.075||q.resolution===.15)
            const coarse=q.resolution===.15,area=coarse?4:1
            assert(!coarse||q.reason==='strip'&&bands.length===7)
            assert(matched>=7&&matched>=controls*(coarse?.8:.7))
            assert(native*area>=600&&Math.min(...bands)*area>=90&&withheld*area>=150)
          }
          assert.equal(roofColour(q.colour[0]<<16|q.colour[1]<<8|q.colour[2]),tone)
        }else{
          const [a,b]=q.observations
          assert(a[0]>=18&&a[0]===a[1])
          if(q.reason!=='narrow')assert(b[0]>=18&&b[0]===b[1])
        }
        assert(Math.max(...[0,8,16].map(k=>Math.abs((q.swatch>>k&255)-(tone>>k&255))))>=7)
      }else{
        assert.equal(q.previous,r[5])
        assert.equal(q.plan,structureStamp(r))
        assert.equal(q.stamp,shapeHash(p,n,q.first,q.count))
        assert(q.delta>=12&&q.delta<=42&&q.fraction>=.73&&q.spread<68&&q.change>=8)
        const [red,green,blue]=q.rgb
        assert.equal(roofColour(red<<16|green<<8|blue),tone)
      }
      const {first,count}=live??q
      for(let k=first;k<first+count;k++){
        assert.equal(original.colour[k*4+3]&31,19)
        original.colour.set([tone>>16,tone>>8&255,tone&255],k*4)
        stats.vertices++
      }
      stale[q.first+(interior&&stats.shapes%2?8*n:0)]^=1
      stats.shapes++
    }
    assert(same(original.colour,tinted.colour),key+' unexpected surface change')
    const flags=new Uint8Array(4*n).fill(19)
    if(sheds)for(const {id} of changes){
      const {first,count,swatch:prior}=expected.get(id)
      for(let k=first;k<first+count;k++)flags.set([prior>>16,prior>>8&255,prior&255],k*4)
    }
    const unchanged=sheds?flags.slice():null
    finishPackedTones(s.i,s.j,stale,n,size,flags)
    finishPackedTones(s.i,s.j,p,n,size,flags,[{first:0,end:n}])
    finishPackedTones(s.i,s.j,p,n,size+1,flags)
    if(sheds)assert(same(flags,unchanged))
    else assert(flags.every(t=>t===19))
  }else{
    let count=0,appended=0
    for(let i=0;i<original.colour.length;i+=4){
      assert.equal(original.colour[i+3],tinted.colour[i+3])
      const rgb=c=>c[i]<<16|c[i+1]<<8|c[i+2]
      if(rgb(original.colour)===rgb(tinted.colour))continue
      assert.equal(original.colour[i+3]&31,19)
      count++
      if(i>=n*4)appended++
    }
    assert.equal(appended,extra,key+' unexpected replacement tint')
    assert(count>=changes.length*3)
    stats.vertices+=count
  }
  stats.roofs+=changes.length
  stats.pages++
}
if(expected)assert.equal(expected.size,seen.size)
if(sheds&&expected){
  let before=0,after=0,better=0
  for(const {swatch,tone,observations:{reference}} of expected.values()){
    const loss=rgb=>reference.reduce((e,v,k)=>e+Math.abs(v-(rgb>>(16-8*k)&255)),0)/3
    const a=loss(swatch),b=loss(tone)
    before+=a
    after+=b
    if(b<a)better++
  }
  assert(after<before&&better>expected.size*.8)
  console.log('Strip consistency', {before:before/expected.size,after:after/expected.size,better})
}
console.log('Roof colour and unaffected geometry verified',stats)
