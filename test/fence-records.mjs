// node test/fence-records.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {fenceRecord,fenceKind,fenceTint,fenceHeight} from '../src/auckland/streetscape-fence-record.js'
import {stockSpan,mappedPanel,palisade} from '../src/auckland/streetscape-stock-fence.js'

const {get,area,world}=district()
const observed=[
  // Point at the beginning of a surveyed chord, expected style, height
  // and paint. Includes walls, paddocks, a rail on a grade and an
  // unqualified line adjacent to an excluded residential land use.
  [-8041.1,2920.3,4,'stock',1.125],
  [-3727.6,2517.8,5,'basalt',1.121],
  [199,14138.2,5,'basalt',.8],
  [7510.8,6101.8,4,'timber',1.8],
  [-5633.4,4463.6,4,'post_and_rail',1,0xe7e6df],
  [1803.6,-1387.8,4,'palisade',2,0x97332a],
  [-27228.1,-37540.8,4,'electric',1.011],
  [14284.9,25512.8,4,'timber',1.278]
]
for(const [x,z,k,kind,height,paint=0] of observed){
  area(x,z,61)
  const b=new District(world,x-24,z-24,48,0,1)
  const row=survey(b).lines.find(t=>t.k===k&&Math.hypot(t.ax-x,t.az-z)<.01)
  assert(row,[x,z])
  const {spec,record}=row
  assert.equal(fenceKind(k,spec,record),kind)
  assert.equal(fenceTint(record),paint)
  assert.equal(fenceHeight(k,row.h,kind,record),height)
  // Existing mapped heights and independently measured court enclosures
  // come before the optional surface estimate.
  assert.equal(fenceHeight(k,2.1,kind,record),2.1)
  assert.equal(fenceHeight(k,0,kind,record,{sport:true,h:3.22}),3.22)
  if(!record)continue
  const sheet=get(Math.floor(x/1200)+'_'+Math.floor(z/1200))
  const path=sheet.l.find(([v,,,q])=>v===k&&fenceRecord(k,q,sheet.x,sheet.z)===record&&
    q.some((u,i)=>!(i%2)&&Math.hypot(sheet.x+u/10-x,sheet.z+q[i+1]/10-z)<.01))[3]
  const move=path.map((u,i)=>i%2?u+12000:u-12000)
  assert.equal(fenceRecord(k,move,sheet.x+1200,sheet.z-1200),record)
  move[move.length-1]++
  assert.equal(fenceRecord(k,move,sheet.x+1200,sheet.z-1200),0)
  assert.equal(fenceRecord(k===4?5:4,path,sheet.x,sheet.z),0)
}
assert.equal(fenceKind(4,'wood',128),'timber')
assert.equal(fenceKind(4,'net',0),'net')
assert.equal(fenceKind(4,'slatted',0),'slat')
assert.equal(fenceKind(4,'metal_bars',0),'steel')
assert.equal(fenceKind(6,'concrete_block',0),'block')

const grade=x=>5+.072*x,edge={ground:grade}
function inspect(b){
  let area=0,tris=0,top=-Infinity
  for(const {p,n,c,i} of b.batches.values()){
    for(const buffer of [p,n,c])assert(buffer.every(Number.isFinite))
    for(let j=0;j<p.length;j+=3)top=Math.max(top,p[j+1]-grade(p[j]))
    for(let j=0;j<i.length;j+=3){
      const l=3*i[j],m=3*i[j+1],r=3*i[j+2]
      area+=.5*Math.abs((p[m]-p[l])*(p[r+1]-p[l+1])-(p[r]-p[l])*(p[m+1]-p[l+1]))
      tris++
    }
  }
  assert(tris&&Number.isFinite(area))
  return {area,tris,top}
}
for(const kind of ['stock','barbed_wire','electric','knee_rail','post_and_rail','split_rail']){
  const height=fenceHeight(4,0,kind,0)
  for(const level of [0,1,2]){
    const b=new District(world,0,0,12,level,1)
    stockSpan(b,edge,0,10,kind,height,0x817369,234,false)
    const q=inspect(b)
    // Conservatively add both sides of every projected face. A solid
    // ribbon at any detail level would exceed even the rail threshold.
    assert(q.area<10*height*(kind.includes('rail')?.92:.36),[kind,level,q.area])
    assert(Math.abs(q.top-height)<.024)
    assert(q.tris<[352,129,43][level],[kind,level,q.tris])
    if(level<2)assert.deepEqual(b.obstacles,[[5,0,5,.0595,0]])
  }
}
for(const kind of ['glass','sheet','sleeper','palisade']){
  for(const level of [0,1]){
    const b=new District(world,0,0,4,level,1)
    if(kind==='palisade')palisade(b,0,2.5,grade(0),grade(2.5),0x97332a,2)
    else mappedPanel(b,0,2.5,grade(0),grade(2.5),kind,0xa5a6a3,1.3,grade)
    const q=inspect(b)
    if(kind==='palisade')assert(q.area<3.2&&q.tris<291)
  }
}
console.log('Mapped fence profile, page identity, height priority, open geometry and collision checks passed')
