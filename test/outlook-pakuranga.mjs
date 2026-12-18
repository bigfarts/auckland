// node test/outlook-pakuranga.mjs
// Every street block is activated independently. Both sides of a seam
// must meet their exact station, even at the 1,200 m packed page edge.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {outlook} from '../src/auckland/outlook-build.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {pakurangaOutlook,pakurangaApron} from '../src/auckland/outlook-pakuranga.js'
import {pakurangaPoint as at,pakurangaRows as rows,pakurangaStart as begin,
  pakurangaEnd as end,pakurangaAxes,pakurangaBarrier} from '../src/auckland/terrain-pakuranga.js'

const stats={sections:0,cells:0,verts:0,aprons:0,probes:0}
const read=path=>gunzipSync(Buffer.from(readFileSync(new URL(
  '../Auckland-data/'+path+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const parts=new Map()
for(const i of [8,9]){
  const key=i+'_5'
  const raw=read('outlook/'+key)
  const native=raw.readUInt32LE(16+14*raw.readUInt32LE(8))
  const {position,owner,index}=outlook(raw,false).city
  const verts=new Set()
  for(const k of index)if(k>=native)verts.add(k)
  // Other historic roof corrections also append vertices to these
  // pages. Measure the flyover by itself and verify the full suffix.
  let count=0
  pakurangaOutlook({cell(){},face(){count+=4},line(){count+=16}},i,5)
  stats.verts+=count
  for(let k=position.length/3-count;k<position.length/3;k++)assert(verts.has(k))
  for(const k of verts){
    assert(k<position.length/3)
    const x=owner[k*2],z=owner[k*2+1]
    const cell=x+'_'+z
    if(!parts.has(cell))parts.set(cell,new Set())
    parts.get(cell).add([position[k*3]+(1200*i+600)*32,position[k*3+1],position[k*3+2]+6600*32].join())
  }
  const sheet=unpackSheet(read('sheets/'+key))
  const canvas={
    beginPath(){this.points=[]},
    moveTo(){},
    lineTo(x,z){this.points.push([x+sheet.x,z+sheet.z])},
    closePath(){},
    fill(){
      stats.aprons++
      for(const [x,z] of this.points){
        const p=pakurangaAxes(x,z)
        assert(p&&Math.abs(p.v)<p.half+.35,'shoulder exceeds corridor')
        assert(Math.abs(p.u-(i===8?end:begin))<28.1,'apron crosses junction')
      }
    }
  }
  pakurangaApron(canvas,sheet)
  pakurangaApron(canvas,{...sheet,r:[]})
}
const cells=new Set()
for(let k=1;k<rows.length;k++){
  const a=rows[k-1],d=rows[k]
  if(a.u<begin-.001||d.u>end+.001)continue
  const cell=Math.floor((a.x+d.x)/120)+'_'+Math.floor((a.z+d.z)/120)
  cells.add(cell)
  const points=parts.get(cell)
  assert(points,cell)
  for(const p of [a,d])for(const s of [-1,0,1]){
    for(const h of [0,pakurangaBarrier(p.u)]){
      const q=at(p,s*p.half,h).map(x=>Math.round(Math.fround(x)*32)).join()
      assert(points.has(q),cell+' station '+p.u+' offset '+s+' cap '+h)
    }
  }
  stats.sections++
}
stats.cells=cells.size
assert(stats.cells>12&&stats.sections>250)
assert(stats.verts<30000)
assert.equal(stats.aprons,4)
for(const u of [begin,end])assert(pakurangaBarrier(u)<.1)
for(const u of [begin+6,end-6])assert.equal(pakurangaBarrier(u),1.042)

// Sample the actual coarse terrain triangles before the proximity bias
// is applied. A retained approach must never expose a mound on the deck.
let ground
globalThis.self={postMessage(data){if(data.error)throw Error(data.error);ground=data.layers}}
await import('../src/auckland/distance-worker.js')
for(const [path,id] of [['freeways','freeways'],['landform/2_1','2_1']]){
  self.onmessage({data:{id,raw:Uint8Array.from(read(path))}})
}
delete globalThis.self
let clearance=Infinity
for(const start of [begin,end]){
  const i=start===begin?9:8
  const h=ground.find(q=>q.i===i&&q.j===5).ground.position
  for(let d=0;d<82;d+=.25)for(let j=-20;j<=20;j++){
    const [x,y,z]=at(start+(i===9?d:-d),j*.5)
    const u=x/12-i*100,v=z/12-500
    const p=Math.floor(u),q=Math.floor(v),a=u-p,b=v-q
    const k=3*(p+101*q)+1
    const t=a+b<=1?h[k]*(1-a-b)+h[k+3]*a+h[k+303]*b:
      h[k+306]*(a+b-1)+h[k+3]*(1-b)+h[k+303]*(1-a)
    clearance=Math.min(clearance,y-(t-.091))
    stats.probes++
  }
}
assert(clearance>.09,clearance)
stats.minClearance=clearance.toFixed(3)
console.log(stats)
