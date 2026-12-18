// node test/architecture-sheds.mjs [--all]
// Match every changed historical roof to its actual small-building use
// and extrusion. Assert that original roof edges and eaves are untouched.
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {corners,edges,housePeak} from '../src/auckland/roofs.js'
import {correctSheds,oldOutbuilding} from '../src/auckland/architecture-shed-far.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {unpackSheet} from '../src/auckland/archive.js'
const read=(folder,key)=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+folder+'/'+key+'.js','utf8').split('"')[3],'base64'))
const keys=process.argv.includes('--all')?
  readdirSync('Auckland-data/outlook').filter(name=>name.endsWith('.js')).map(name=>name.slice(0,-3)):
  ['0_-1','0_0','1_-1','-1_2','-6_4','-7_-6','1_-7','8_14','2_6','3_-4']
const now=()=>performance.now()
let near=0,selected=0,far=0,native=0,bad=0,total=0,time=0,verts=0,pages=0
const rejected=[]
for(const key of keys){
  if(!existsSync('Auckland-data/outlook/'+key+'.js'))continue
  pages++
  const raw=read('sheets',key)
  const rows=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  const [i,j]=key.split('_').map(Number)
  const origin={x:i*1200,z:j*1200}
  const records=new Map()
  for(const r of rows){
    if(r[6]!==9)continue
    near++
    const path=corners(r[1],origin),lines=edges(path)
    if(lines.length<3)continue
    const peak=housePeak(r,path,lines)
    const m=r[4]*.1
    if(m-peak<.000001)continue
    selected++
    assert.equal(r[8],2)
    assert.equal(r[7],1)
    assert(r[6]===9&&!r[12]&&r[3]*.1<peak&&peak<m)
    const x=Math.round((Math.fround(lines[0].x)-origin.x-600)*32)
    const z=Math.round((Math.fround(lines[0].z)-origin.z-600)*32)
    // Two sheds in a terrace can share a corner on different levels.
    records.set((x*65536+z)*65536+Math.round((r[2]+r[3])*3.2),{r,peak})
  }
  const pack=read('outlook',key)
  const start=16+14*pack.readUInt32LE(8)
  const n=pack.readUInt32LE(start),p=pack.subarray(start+8)
  const pos=new Int16Array(n*3)
  for(let k=0;k<n;k++)for(let q=0;q<3;q++)pos[3*k+q]=(p[2*q*n+k]|p[(2*q+1)*n+k]<<8)
  const before=pos.slice()
  const audit=(first,begin,end,x,z,wall,top,summit)=>{
    const candidate=records.get((x*65536+z)*65536+wall)
    const r=candidate?.r
    if(!candidate||Math.abs(summit-candidate.peak)>.037||Math.abs((r[2]+r[3])*3.2-wall)>1.01){
      rejected.push({key,x,z,y:wall/32,summit,expected:candidate?.peak,id:r?.[0]})
      bad++
      return
    }
    far++
    let max=-Infinity
    for(let k=first;k<end;k++){
      assert.equal(pos[k*3],before[k*3])
      assert.equal(pos[k*3+2],before[k*3+2])
      if(before[k*3+1]<=wall)assert.equal(pos[k*3+1],before[k*3+1])
      max=Math.max(max,pos[k*3+1])
    }
    const delta=r[2]*.1+summit-max/32
    assert(Math.abs(delta)<.04)
    native+=max<top
  }
  const t=now()
  total+=correctSheds(pos,p,n,audit)
  time+=now()-t
  verts+=n
  assert.equal(correctSheds(pos,p,n),0,'No repeated adjustments')
}
console.log({pages,near,selected,far,bad,total,verts,ms:Math.round(time)})
if(bad)console.log(rejected.slice(0,5))
assert.equal(bad,0)
assert.equal(far,total)
assert.equal(far,native)
assert(near>=100&&selected>=10&&far>=3)

// Puhi Huia's old obstruction was a tree. The revised outline and
// eaves have to agree regardless of which page arrives first.
const source=read('sheets','1_1'),bundle=read('outlook','1_1')
const amenity=unpackSheet(source).b.find(r=>r[0]===-906971178)
const start=16+14*bundle.readUInt32LE(8)
const n=bundle.readUInt32LE(start),len=bundle.readUInt32LE(start+4)
const p=bundle.subarray(start+8)
const rows=oldOutbuilding(1,1,p,n,len)
const [{first,end,r}]=rows
assert.deepEqual(amenity,r)
assert.equal(oldOutbuilding(1,1,p,n,len,rows),rows)
assert.equal(oldOutbuilding(0,1,p,n,len),undefined)
p[first]^=1
assert.equal(oldOutbuilding(1,1,p,n,len),undefined)
p[first]^=1
const city=outlook(bundle,false).city
const used=new Set(city.index)
for(let k=first;k<end;k++)assert(!used.has(k))
const peak=[],eave=(r[2]+r[3])*.1
for(const k of used){
  if(k<n)continue
  const x=1800+city.position[k*3]/32,z=1800+city.position[k*3+2]/32
  if(x>1244&&x<1256&&z>2040&&z<2049)peak.push(city.position[k*3+1]/32)
}
assert(peak.some(h=>Math.abs(h-eave)<.02))
assert(Math.abs(Math.max(...peak)-143.6)<=1/32)
