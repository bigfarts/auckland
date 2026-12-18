// Turn the measured jump candidates into a sparse supplement for ordinary
// houses. Run against the same street archives used by the app:
// python -B scripts/auckland/architecture-tiers.py CACHE --out=/tmp/jumps.jsonl
// node scripts/auckland/architecture-tiers.mjs /tmp/jumps.jsonl OUTPUT.js
// Use the native frontage solver here. test/architecture-tiers.mjs
// separately checks the existing AKV2 result and newly packed pages.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {bridgeClearances} from '../../src/auckland/archive.js'
import {pathBounds} from '../../src/auckland/world.js'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'
import {dwelling,frontage} from '../../src/auckland/architecture-front.js'
import {attachedCandidate} from '../../src/auckland/architecture-attached.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import {shelter} from '../../src/auckland/architecture-overhang.js'
import {recovered} from '../../src/auckland/architecture-recovery-data.js'
import {divideRoof,tierHeight,tierStamp} from '../../src/auckland/architecture-tier-plan.js'

const samples=new Map()
const {world,get,area}=district()
const [source,target]=process.argv.slice(2)
assert(source&&target,'Specify input and output files')
for(const line of readFileSync(source,'utf8').trim().split('\n')){
  const [page,id,params,test]=JSON.parse(line)
  if(!samples.has(page))samples.set(page,new Map())
  samples.get(page).set(id,{params,test})
}
const full={}
const rejected={}
let total=0,bytes=0,existing=0,held=0,oldError=0,newError=0
const skip=(id,reason)=>{
  if(process.env.VERBOSE)console.log(id,reason)
  rejected[reason]=(rejected[reason]||0)+1
}
const unsigned=id=>id<0?-2*id-1:2*id
for(const [page,probes] of samples){
  const s=get(page)
  s.tierRecords=new Map()
  const candidates=new Map()
  for(const r of s.b){
    const id=r[0],data=probes.get(id)
    if(!data)continue
    probes.delete(id)
    if(!dwelling(r)||attachedCandidate(r)||bridgeClearances.has(id)||r[10]?.length||r[11]?.length||
       r[14]||recovered[id]||r[9]||r[6]!==1&&r[6]!==2){
      skip(id,'reserved')
      continue
    }
    const m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
    const outline=corners(r[1],s),lines=edges(outline)
    const clockwise=r[1].map((v,k)=>v*.1+(k&1?s.z:s.x))
    if(clockwise[0]!==outline[0][0]||clockwise[1]!==outline[0][1]){
      clockwise.reverse()
      for(let i=0;i<clockwise.length;i+=2)[clockwise[i],clockwise[i+1]]=[clockwise[i+1],clockwise[i]]
    }
    if(lines.length*2!==clockwise.length||outline.flat().some((v,k)=>v!==clockwise[k])){
      skip(id,'untangled')
      continue
    }
    const [a,b,angle,upper,lower]=data.params
    function wing([wall,slope,peak,u,v,k]){
      return {wall:wall*.1,peak:peak*.1,survey:slope?[angle,slope,peak-wall,u,v,k]:null}
    }
    const key=Math.round((outline[0][0]-s.x)*10)*32768+Math.round((outline[0][1]-s.z)*10)
    const row={id,key,base:r[2],n:r[7],shape:r[8],stamp:tierStamp(outline,s),a,b,high:wing(upper),low:wing(lower)}
    const measure=openingHeight({r},lines)
    const predict=tierHeight(row,outline)
    let old=0,fresh=0,bounded=0
    for(let k=0;k<data.test.length;k+=3){
      const x=m.a+data.test[k]*.01,z=m.b+data.test[k+1]*.01,y=data.test[k+2]*.01
      old+=Math.abs(y-measure(x,z))
      const error=Math.abs(y-predict(x,z))
      fresh+=error
      bounded+=Math.min(1.5,error)
    }
    const count=data.test.length/3
    // Surface returns can include a single tree branch or chimney.
    // Use both bounded and raw error and require a substantial gain
    // over the exact current mesh at untouched validation pixels.
    if(bounded/count>.335||fresh/count>.516||fresh>old*.761||old-fresh<count*.109){
      skip(id,'fit')
      continue
    }
    area(m.x,m.z,126)
    // The ordinary entrance solver also searches alternate walls on a
    // steep block. Exclude a step if it would relocate a public approach.
    const original=frontage({region:world},m,lines)
    s.tierRecords.set(id,row)
    const f=frontage({region:world},m,lines)
    const moved=(a,b)=>a?.x!==b?.x||a?.z!==b?.z||a?.y!==b?.y
    if(original.front!==f.front||moved(original.door,f.door)||moved(original.garage,f.garage)){
      skip(id,'moved')
      continue
    }
    const front=lines.indexOf(f.front)
    const split=k=>(k&255)!==0&&(k>>8)===front
    if(front<0||split(a)||split(b)||f.units||schoolBuilding(m,world)||shelter(m,world,lines,f)){
      skip(id,'frontage')
      continue
    }
    const tooLow=(o,need)=>{
      if(!o)return false
      const e=f.front
      for(const t of [o.t-o.w*.5,o.t,o.t+o.w*.5]){
        if(predict(e.cx+e.nz*t,e.cz-e.nx*t)-o.y<need)return true
      }
      return false
    }
    if(tooLow(f.door,2.159)||tooLow(f.garage,2.136)){
      skip(id,'clearance')
      continue
    }
    const divide=divideRoof(row,outline)
    for(const p of [divide.high,divide.low])assert.equal(edges(p).length,p.length)
    candidates.set(id,{...row,data,count,old,fresh,measured:!!r[12]?.length})
  }
  delete s.tierRecords
  for(const id of probes.keys())skip(id,'obsolete')
  if(!candidates.size)continue
  const out=[]
  function word(x){
    assert(Number.isInteger(x)&&x>=-32768&&x<=32767)
    out.push(x&255,(x>>8)&255)
  }
  function surface([wall,slope,peak,a,b,k]){
    assert(wall>0&&wall<256&&peak>=wall&&peak<256&&Math.abs(slope)<128)
    out.push(wall,slope&255)
    if(!slope)return
    out.push(peak)
    word(a);word(b);word(k)
  }
  let prior=0
  for(const row of [...candidates.values()].sort((a,b)=>unsigned(a.id)-unsigned(b.id))){
    const {id,key,base,stamp,a,b,n,shape,old,fresh,count,measured}=row
    if(process.env.VERBOSE)console.log(id,page,'verified',count,old/count,fresh/count)
    const code=unsigned(id)
    let delta=code-prior
    assert(delta>0&&Number.isSafeInteger(delta))
    while(delta>=128){out.push(delta%128+128);delta=Math.floor(delta/128)}
    out.push(delta)
    prior=code
    const x=Math.round(key/32768)
    word(x);word(key-x*32768);word(base);word(stamp)
    assert(a<8192&&b<8192&&shape>=1&&shape<=3&&n>=1&&n<=3)
    word(a|(n<<13));word(b|(shape<<13));word(row.data.params[2])
    surface(row.data.params[3])
    surface(row.data.params[4])
    total++
    held+=count
    oldError+=old
    newError+=fresh
    if(measured)existing++
  }
  if(!out.length)continue
  bytes+=out.length
  full[(s.i+128)*256+s.j+128]=Buffer.from(out).toString('base64')
}
const records=Object.keys(full).map(k=>"  "+k+":'"+full[k]+"'")
const text="// Generated by scripts/auckland/architecture-tiers.mjs from the LINZ survey.\nexport const tiers={\n"+records.join(',\n')+"\n}\n"
console.log({rejected,total,existing,pages:records.length,held,oldMAE:oldError/held,newMAE:newError/held,
  bytes,encoded:text.length,gzip:gzipSync(text).length})
writeFileSync(target,text)
