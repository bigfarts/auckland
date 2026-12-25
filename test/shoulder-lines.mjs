// node test/shoulder-lines.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {fitShoulders} from '../src/auckland/streetscape-shoulder-archive.js'
import {shoulderPlan,shoulderPaint,shoulderConflict} from '../src/auckland/streetscape-shoulder.js'
import {decodeTrace} from '../src/auckland/streetscape-traces.js'
import data from '../src/auckland/streetscape-shoulder-data.js'
import widths from '../src/auckland/streetscape-shoulder-kerbs.js'

function bytes(key){
  const path=new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url)
  return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}

function render(item,local,drawn=new Set()){
  const paths=[]
  let line
  function point(x,z){
    line.push(Math.round((x+(local?item.x:0))*20),Math.round((z+(local?item.z:0))*20))
  }
  shoulderPaint({
    save(){},restore(){},beginPath(){},stroke(){},setLineDash(v){assert.deepEqual(v,[])},
    moveTo(x,z){line=[];paths.push(line);point(x,z)},lineTo:point
  },item,drawn,local)
  return paths
}

const controls=new Set([132604887,28462659,28462419,151179090])
let count=0,clips=0,white=0,amber=0,verified=0
for(const [id,encoded] of Object.entries(data)){
  const t=decodeTrace(encoded)
  assert(t.parts.length&&t.lines.length+t.bars.length)
  clips+=t.parts.length
  white+=t.lines.length
  amber+=t.bars.length
  for(const p of [...t.lines,...t.bars]){
    assert(p.length>=4&&p.length%2===0)
    for(let i=2;i<p.length;i+=2)assert(p[i]!==p[i-2]||p[i+1]!==p[i-1])
  }
  for(const p of t.bars){
    assert(p.length===4)
    const len=Math.hypot(p[2]-p[0],p[3]-p[1])*.05
    assert(len>.38&&len<2.01)
  }
  if(++count%19===0)controls.add(Number(id))
}
assert(count>700&&clips>1100&&white>4000&&amber>3500)

for(const id of controls){
  const t=decodeTrace(data[id])
  if(id===28462659)assert(!t.lines.length&&t.bars.length)
  if(id===151179090)assert(t.lines.length>10&&t.parts.length>1)
  const expected=[...t.lines,...t.bars].map(p=>Array.from(p,(q,i)=>q+20*(i%2?t.z:t.x)))
  const drawn=new Set()
  for(const [x,z] of t.parts){
    const s=unpackSheet(bytes(x/1200+'_'+z/1200))
    const row=s.r.find(([key])=>key===id)
    const [,k,w,lanes,flags,speed,name,p]=row
    const item={id,k,w:w*.01,lanes,flags,speed,p,x,z}
    assert(shoulderPlan(item),name)
    assert(!shoulderPlan({...item,p:[p[0]+1,...p.slice(1)]}))
    assert(!shoulderPlan({...item,w:item.w+.01}))
    assert(!shoulderPlan({...item,flags:flags|2}))
    assert(!shoulderPlan({...item,x:x+17}))
    assert(!shoulderPlan({...item,lanes:3}))
    assert.deepEqual(render(item,true),expected,name+' distant')
    const first=!drawn.has(id)
    assert.deepEqual(render(item,false,drawn),first?expected:[])
    assert.deepEqual(render(item,false,drawn),[])
    verified++
  }
}

// The undivided road before this median carries six more observed
// kerb dashes. No new line should run through the split itself.
{
  const s=unpackSheet(bytes('14_3'))
  const region={at:()=>s}
  const t=decodeTrace(data[28462419])
  const bars=t.bars.filter(p=>t.x+.05*p[0]>16900)
  assert.equal(bars.length,6)
  assert.equal(t.parts.length,2)
  for(const p of bars)for(let i=0;i<=8;i++){
    const x=t.x+.05*(p[0]+(p[2]-p[0])*i/8)
    const z=t.z+.05*(p[1]+(p[3]-p[1])*i/8)
    const edge=sealDistance(region,x,z)
    assert(edge>-.48&&edge<-.36)
  }
}

// A stale road or any one stale ring invalidates the entire width edit.
for(const [key,[id,,target,edits]] of Object.entries(widths)){
  const [i,j]=key.split('_').map(Number)
  const b=bytes(key)
  const load=()=>JSON.parse(b.subarray(-b.readUInt32LE(16)))
  const orig=load(),find=page=>page.r.find(r=>r[0]===id)
  const existing=find(orig)
  const page=load()
  assert(fitShoulders(page,i,j))
  assert.equal(find(page)[2],target)
  assert(!fitShoulders(page,i,j))
  assert.deepEqual(page.r,orig.r.map(r=>r===existing?[r[0],r[1],target,...r.slice(3)]:r))
  const altered=load()
  find(altered)[7][0]++
  assert(!fitShoulders(altered,i,j))
  assert.deepEqual(altered.c,orig.c)
  const stale=load()
  const [a,c]=edits.at(-1)
  stale.c[a][c][0]++
  const snapshot=structuredClone(stale.c)
  assert(!fitShoulders(stale,i,j))
  assert.deepEqual(stale.c,snapshot)
  assert.deepEqual(stale.r,orig.r)
}

// Check all four stripes and the ability to park outside them instead of
// on the narrow strip between the two. Reuse the actual archived way.
const s=unpackSheet(bytes('12_11'))
const r=s.r.find(r=>r[0]===132604887)
assert.equal(r[2],1365)
const [id,k,w,lanes,flags,speed,,p]=r
const road={id,k,lanes,flags,speed,r,half:w*.005,vertex:8,bx:s.x+p[8]*.05,bz:s.z+p[9]*.05}
const tx=.9714,tz=.2373
const x=s.x+p[6]*.05+31*tx,z=s.z+p[7]*.05+31*tz
function parked(d,sign=Math.sign(d)){
  return {road,x:x+d*tz,z:z-d*tx,dx:tx*sign,dz:tz*sign}
}
const region={at:()=>s}
for(const d of [-5.8,-4,2.45,4.25]){
  const spot=parked(d)
  assert(sealDistance(region,spot.x,spot.z)<-.72)
  assert(shoulderConflict(spot,2.6))
}
assert(!shoulderConflict(parked(5.72),2.6))
assert(!shoulderConflict(parked(12),2.6))
const stale=parked(-5.8)
stale.road={...road,half:4.89}
assert(!shoulderConflict(stale,2.6))
console.log({count,clips,white,amber,verified})
