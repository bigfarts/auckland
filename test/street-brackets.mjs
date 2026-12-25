// node test/street-brackets.mjs
// Build the real owning sections on both sides of a 1200 m seam.
// Compare the ends of each wire against the transformed metal fittings.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {survey,junctions} from '../src/auckland/streetscape-survey.js'
import {signposts} from '../src/auckland/streetscape-signs.js'
import {utilities,supportData} from '../src/auckland/streetscape-power.js'
import {streetSpan,streetWires} from '../src/auckland/streetscape-conductors.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
const {area,world}=district()
area(16890,4440,530)
const core=new District(world,16740,4290,300,0,2)
const all=survey(core,0)
const pins=[[],[],[]],wires=[],heads=[],hits=[],signs=[]
const surveyed=all.points.filter(p=>p.fixture)
const key=p=>p.map(v=>v.toFixed(5)).join('_')
const close=([x,y,z])=>surveyed.some(p=>Math.hypot(x-p.x,z-p.z)<3.8)
class Recording extends District{
  constructor(x,z,level){
    super(world,x,z,60,level,2)
  }
  hit(x,z,w,d){
    const p=this.worldPoint(x,0,z).toArray()
    if(close(p))hits.push([...p,w,d])
  }
  box(x,y,z,w,h,d,col,id){
    const p=this.worldPoint(x,y,z).toArray()
    if(w===.138&&h===.082&&d===.068&&close(p))pins[this.level].push(p)
    if(col===0xd5d9ce&&h===.016&&close(p))heads.push(p)
  }
  line(){}
  face(){}
  pipe(a,c,r,col,id){
    if(id==='conductor')wires.push([a,c])
    else if(r===.044||r===.023||r===.04){
      const p=this.worldPoint(...c).toArray()
      if(close(p))pins[this.level].push(p)
    }
  }
}
const visible=[]
for(const level of [0,1,2]){
  const start=wires.length
  for(let z=4380;z<4560;z+=60)for(let x=16740;x<17040;x+=60){
    const b=new Recording(x,z,level),q=survey(b,31)
    q.nodes=junctions(b)
    signposts(b,q)
    utilities(b,q)
    if(!level)for(const [face,u,y,v] of b.labels)
      if(Math.abs(x+u-16907.7)<5&&Math.abs(z+v-4419.2)<5)signs.push([face,x+u,y,z+v])
  }
  if(!level){
    for(const p of surveyed){
      assert.equal(hits.filter(([x,,z])=>Math.hypot(x-p.x,z-p.z)<.88).length,1)
      assert(!world.blocked(p.x,p.z,.27))
    }
    assert.equal(signs.length,1)
    const [face,x,y,z]=signs[0]
    assert.equal(face.type,'warn')
    assert(Math.hypot(x-16907.698,y-19.43,z-4419.164)<.121)
    for(const [x,y,z] of [[16908.63,22.7,4420.43],[16880.65,25.48,4454.12]])
      assert(heads.some(([u,h,v])=>Math.hypot(u-x,h-y,v-z)<.6))
  }
  const rows=wires.slice(start).map(([a,c])=>key(a)+' '+key(c))
  visible.push(new Set(rows))
  assert.equal(visible[level].size,rows.length,'duplicate span')
  if(level)for(const row of rows)assert(visible[0].has(row),'wire moved at distance')
}
const sockets=pins.map(set=>new Set(set.map(key)))
let spans=0,contacts=0,samples=0,length=0
let min=100,overRoad=100
for(const line of all.lines)if(line.k===15){
  const a=supportData(core,line.ax,line.az),c=supportData(core,line.bx,line.bz)
  if(!a?.fixture&&!c?.fixture)continue
  const q=streetSpan(core,a,c,line)
  assert(q)
  spans++
  length+=q.span
  const end=new Set()
  let pieces=0
  function touch(p){
    const k=key(p)
    if(end.has(k))end.delete(k)
    else end.add(k)
  }
  streetWires({
    level:0,covers(){return true},
    pipe(p,r){
      assert(visible[0].has(key(p)+' '+key(r)),'missing section')
      touch(p);touch(r)
      pieces++
      for(let i=0;i<=16;i++){
        const [x,y,z]=p.map((v,j)=>v+i/16*(r[j]-v))
        const gap=y-core.ground(x,z)
        min=Math.min(min,gap)
        assert(!world.blocked(x,z,.25))
        if(sealDistance(world,x,z,1)<.6)overRoad=Math.min(overRoad,gap)
        samples++
      }
    }
  },a,c,q)
  const steps=2*pieces/end.size
  assert(Number.isInteger(steps)&&q.sag/steps**2<=(q.side||q.cross?.005001:.015001))
  contacts+=end.size
  for(const level of [0,1,2]){
    if(level){
      end.clear()
      streetWires({level,covers(){return true},pipe(p,r){touch(p);touch(r)}},a,c,q)
    }
    for(const k of end)assert(sockets[level].has(k),'detached wire at '+k+' level '+level)
  }
}
assert.equal(spans,13)
assert.equal(contacts,156)
assert(min>4.13&&overRoad>5.79)
console.log({spans,length,contacts,samples,min,overRoad,levels:visible.map(s=>s.size)})
