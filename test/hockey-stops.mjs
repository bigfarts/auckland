// node test/hockey-stops.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {hockeyRuns,hockeyStop} from '../src/auckland/streetscape-hockey-stops.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {localEdge} from '../src/auckland/streetscape-lot-lines.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {hockeyEdge,hockeyPoint} from '../src/auckland/architecture-hockey-centre-plan.js'
import {nearSegment} from '../src/auckland/world-math.js'
import {fieldTurfs} from '../src/auckland/streetscape-field-turfs.js'

const {world,area,get}=district()
area(-3682,-12409,390)
const grid=(x,z,size,level=0)=>new District(world,x,z,size,level,1)
const ends=survey(grid(-3830,-12580,360)).lines.filter(l=>l.stop)
assert.equal(ends.length,8)
const stops=[]
for(const key of ['-4_-11','-3_-11']){
  const sheet=get(key),runs=hockeyRuns(sheet)
  assert.equal(runs.size,key==='-4_-11'?6:1)
  for(const [old,{path,ends}] of runs){
    assert.notEqual(old,path)
    const p=sheet.l.findIndex(q=>q[3]===old)
    for(const change of ['ring','height','material']){
      const l=sheet.l.slice(),q=l[p]=l[p].slice()
      if(change==='ring'){
        q[3]=q[3].slice()
        q[3][q[3].length-1]++
      }else if(change==='height')q[1]=9
      else q[2]='timber'
      assert(hockeyRuns({...sheet,l}).size<runs.size)
    }
    if(key!=='-4_-11')continue
    for(const [j,{way,height,board}] of ends){
      const pair=p=>p.slice(j-2,j+2).map((v,i)=>v/10+(i%2?sheet.z:sheet.x))
      const pitch=fieldTurfs.find(([id])=>id===way)
      stops.push({pitch,height,old:pair(old),current:pair(path),board})
    }
  }
}
assert.equal(stops.length,8)
if(process.argv.includes('--model')){
  console.log(JSON.stringify(stops))
  process.exit(0)
}
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=>-Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})
const blocked=(x,z)=>path.blocked(...toVilla(x,z).slice(0,2))
// The southern end of TigerTurf 2 terminates beside the stand.
// Prove the full upper net clears the sloping canopy return. The
// footprint check alone only sees decimetre ground coordinates.
const lip=hockeyEdge.map(([u,v])=>hockeyPoint(u,v))
const canopyDistance=(x,z)=>Math.sqrt(Math.min(...lip.map(([a,b],i)=>
  nearSegment(x,z,a,b,...lip[(i+1)%lip.length]))))
let returns=0
const triangles=[]
let posts=0,apron=0
for(let level=0;level<3;level++){
  const vertices=[],hits=[]
  for(let i=-32;i<=-30;i++)for(let j=-105;j<=-103;j++){
    // Start the far pass in an empty district, with no nearby house
    // or vehicle to allocate a material batch before the boundaries.
    const b=grid(i*120,j*120,120,level)
    streetscape(b)
    const q=b.finish()
    if(level===0)path.groups.set(i*8192+j,{solids:q.solids})
    hits.push(...q.solids.filter(a=>a[3]===.066))
    for(const {id,p} of q.parts)if(id==='metal'||id==='far'){
      for(let k=0;k<p.length;k+=3){
        if(p[k+1]<28||p[k+1]>42)continue
        vertices.push([p[k]+b.ox,p[k+1],p[k+2]+b.oz])
      }
    }
  }
  if(!level)path.apply(1)
  const isolated=grid(-3840,-12600,420,level)
  for(const line of ends){
    const {length,tx,tz,ax,az,stop:{way,height}}=line
    const count=Math.round(length/2.41)
    assert.equal(height,way<999818138?6:7)
    const panels=[]
    for(const [x,z,r] of hits){
      const t=(x-ax)*tx+(z-az)*tz
      if(t>=0&&t<length&&Math.abs((z-az)*tx-(x-ax)*tz)<.01)panels.push([t-r,t+r])
    }
    panels.sort(([a],[b])=>a-b)
    assert.equal(panels.length,6)
    const lo=panels[0][0],hi=panels.at(-1)[1]
    assert(lo<.2&&length-hi<.2)
    for(let i=1;i<panels.length;i++)assert(Math.abs(panels[i-1][1]-panels[i][0])<.001)
    const b=grid(ax-100,az-100,200,level)
    for(let k=0;k<=count;k++){
      const t=Math.max(lo,Math.min(hi,k*length/count))
      const x=ax+t*tx,z=az+t*tz,y=groundAt(b,x,z)+.132
      const sample=vertices.filter(([a,,c])=>Math.hypot(a-x,c-z)<.085).map(p=>p[1])
      assert(Math.min(...sample)<=y+.01&&sample.some(h=>Math.abs(h-y-height)<.36),[level,way,k].join())
      assert(!world.blocked(x,z,.16))
      if(way===999818138){
        const [,X,Z,c,d]=fieldTurfs.find(q=>q[0]===way)
        const u=(x-X)*c+(z-Z)*d,v=(z-Z)*c-(x-X)*d
        if(u>0){
          assert(Math.abs(u-50.77)<.05)
          assert(Math.abs(v)<31.15)
          assert(canopyDistance(x,z)>.31)
          if(k===0||k===count){
            assert(Math.abs(v)>30.9)
            returns++
          }
        }
      }
      if(level)continue
      assert(blocked(x,z))
      const road=world.roadAt(x,z,2,r=>r.id===1228324230||r.id===1228324231)
      if(road&&k>1&&k<count-1){
        assert(road.d>.97&&!blocked(road.x,road.z))
        apron++
      }
      posts++
    }
    for(const [a,c] of panels){
      const start=(a+c)*.5,r=(c-a)*.5
      const e=localEdge(isolated,ax+tx*start,az+tz*start,tx,tz)
      isolated.at(e.x,0,e.z,e.yaw,()=>hockeyStop(isolated,e,-r,r,line,start,r))
    }
  }
  let count=0,cloth=0
  for(const {id,p,n,u,i} of isolated.finish().parts){
    count+=i.length/3
    assert(p.every(Number.isFinite)&&n.every(Number.isFinite))
    if(id==='twine'){
      cloth+=i.length/3
      assert(u.every((v,k)=>k%2===0||v>=16&&v<=22||v>=32&&v<=36))
    }
  }
  assert.equal(cloth,level===2?0:192)
  triangles.push(count)
}
assert(triangles.every((n,i)=>n<=[7200,4600,3300][i]))
assert.equal(returns,6)
assert.equal(posts,212)
assert(apron>=40)
console.log(ends.length,'ends',posts,'posts',apron,'clear path samples',triangles)
