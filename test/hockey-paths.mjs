// node test/hockey-paths.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {boundaries} from '../src/auckland/streetscape-fronts.js'
import {hockeyPanels,hockeyPaths} from '../src/auckland/streetscape-hockey-paths.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,unpackSheet} from '../src/auckland/archive.js'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'

const {world,area,get}=district()
area(-3682,-12409,420)
const expected=new Map(),key=(x,z,u,v)=>[x,z,u,v].map(x=>Math.round(x*10)).join()
const grid=(level=0,region=world)=>new District(region,-3840,-12600,420,level,1)
const aprons=[]
function loops(b,s){
  const out=[]
  const probe={
    save(){},restore(){},beginPath(){this.loop=[]},closePath(){},
    transform(c,d,e,f,x,z){this.axis=[x+(s?.x||0),z+(s?.z||0),c,d]},
    moveTo(u,v){this.loop.push(u,v)},lineTo(u,v){this.loop.push(u,v)},
    rect(...bounds){this.hole=bounds},
    fill(rule){
      assert.equal(rule,'evenodd')
      assert.equal(this.fillStyle,'concrete')
      out.push({axis:this.axis,loop:this.loop,hole:this.hole})
    }
  }
  hockeyPaths(probe,'concrete',b,0,s)
  return out
}

for(const name of ['-4_-11','-3_-11']){
  const s=get(name),features=[]
  const old=structuredClone(s.l)
  for(const [i,[k,h,spec,p]] of s.l.entries()){
    const panel=hockeyPanels(s,p)
    if(!panel)continue
    features.push(i)
    assert(k===4&&!h&&!spec)
    assert(!hockeyPanels(s,p.map((v,k)=>k?v:v+1)))
    for(let j=panel[1]*2;j<panel[2]*2;j+=2){
      const id=key(...p.slice(j,j+4).map((v,i)=>v*.1+(i%2?s.z:s.x)))
      if(expected.has(id))assert.equal(expected.get(id),panel[3])
      expected.set(id,panel[3])
    }
  }
  const source=readFileSync(new URL('../Auckland-data/sheets/'+name+'.js',import.meta.url),'utf8')
  const coarse=unpackSheet(gunzipSync(Buffer.from(source.split('"')[3],'base64')))
  const painted=loops(null,s)
  assert.equal(features.length,name==='-4_-11'?8:1)
  assert.equal(painted.length,name==='-4_-11'?4:1)
  assert.deepEqual(loops(null,coarse),painted)
  if(name==='-4_-11')aprons.push(...painted)
  else assert.deepEqual(painted[0],aprons.at(-1))
  for(const kind of ['height','material','pitch']){
    const tile={...s,l:structuredClone(s.l)}
    if(kind==='pitch'){
      tile.a=s.a.filter(r=>r[0]!==4)
      assert(!loops(null,tile).length)
    }else for(const i of features)tile.l[i][kind==='height'?1:2]=kind==='height'?21:'wood'
    const region=Object.assign(Object.create(world),{*near(){yield tile}})
    assert(!survey(grid(0,region)).lines.some(q=>selected(q)&&q.spec==='wire_mesh'))
  }
  assert.deepEqual(s.l,old)
}
function selected(q){return expected.has(key(q.ax,q.az,q.bx,q.bz))}
const all=survey(grid())
const rows=all.lines.filter(selected)
assert.equal(rows.length,35)
assert.equal(expected.size,35)
for(const q of rows){
  assert(q.spec==='wire_mesh'&&!q.stop&&!q.record)
  assert.equal(q.h,expected.get(key(q.ax,q.az,q.bx,q.bz)))
}
const length=rows.reduce((a,b)=>a+b.length,0)
assert(Math.abs(length-1067.550)<.01)

if(process.argv.includes('--survey')){
  console.log(JSON.stringify({rows,aprons}))
  process.exit(0)
}
function obstacles(solids){
  const viewer=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
    traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{rebuild(){}},
    stats:{compile:0},ready:[],reindex:true,groups:new Map([[1,{solids}]])})
  viewer.apply(1)
  return (x,z)=>viewer.blocked(...toVilla(x,z).slice(0,2))
}
let clear=0,blocked=0
for(const level of [0,1]){
  assert.deepEqual(loops(grid(level)),aprons)
  function emit(lines){
    const b=grid(level)
    boundaries(b,{...all,lines})
    const {parts,solids}=b.finish()
    assert(parts.every(q=>q.p.every(Number.isFinite)))
    return {solid:obstacles(solids),triangles:parts.reduce((a,q)=>a+q.i.length/3,0)}
  }
  const before=emit(all.lines.map(q=>selected(q)?{...q,h:0,spec:''}:q))
  const after=emit(all.lines)
  assert(after.triangles<before.triangles)
  console.log(level,before.triangles,after.triangles)
  if(level)continue
  for(const {length,tx,tz,ax,az} of rows)for(let t=.22;t<length;t+=.41){
    const u=ax+t*tx,v=az+t*tz
    if(after.solid(u,v))blocked++
    const lane=world.roadAt(u,v,3.35,r=>r.k<=14&&!(r.flags&6))
    if(!lane||before.solid(lane.x,lane.z))continue
    assert(!after.solid(lane.x,lane.z))
    clear++
  }
}
assert(clear>500&&blocked>1000)
console.log(clear,'path samples stayed open,',blocked,'fence samples solid')
