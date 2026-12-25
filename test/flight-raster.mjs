// Deterministic, offline exercise of the optional source. Fabricate tiny
// directories with the same layout. Never fetch aerials in the unit test.
import assert from 'node:assert/strict'
import {flightEdition,flightSheet,flightWindow,flightDirectory,FlightImages,strips,pitch} from '../src/auckland/flight-raster.js'
import {flightPlans,flightField} from '../src/auckland/flight-projection.js'
import {FlightDetail} from '../src/auckland/flight-detail.js'
import {DataUtils} from '../vendor/three/three.module.js'

function directory(i,j){
  const buffer=new ArrayBuffer(8192)
  const v=new DataView(buffer)
  const s=(p,n)=>v.setUint16(p,n,true),w=(p,n)=>v.setUint32(p,n,true),d=(p,n)=>v.setFloat64(p,n,true)
  w(0,0x2a4949);w(4,192)
  const table=[[256,6400],[257,9600],[259,50001],[262,2],[277,4],[322,512],[323,512],
    [33550,500,3,12],[33922,600,6,12],[324,1024,247,4],[325,2048,247,4]]
  s(192,table.length)
  table.forEach(([tag,value,n=1,type=3],k)=>{
    const p=194+12*k
    s(p,tag);s(p+2,type);w(p+4,n);w(p+8,value)
  })
  d(500,pitch);d(508,pitch)
  d(624,1756000+480*i);d(632,5946000-720*j)
  for(let k=0;k<247;k++){
    w(1024+4*k,8192+264*k)
    w(2048+4*k,256)
  }
  return buffer
}

assert.equal(flightSheet(35,42),'BA32_1000_4336')
assert.equal(flightSheet(-1,36),'BA31_1000_3750')
assert.equal(flightSheet(10125,36),undefined)
assert.equal(flightWindow(NaN,0,3),undefined)
assert.equal(flightWindow(600,0,1),undefined)
assert.equal(flightWindow(0,-135000,2).blocks.length,0)

for(const count of [2,3]){
  for(const [x,z] of [[0,0],[16800,3840],[-13.2,722.5],[-1357,71],[14383,13222]]){
    const a=flightWindow(x,z,count)
    assert.equal(a.blocks.length,count**2)
    assert.equal(new Set(a.blocks.map(q=>q.id)).size,count**2)
    assert.equal(a.blocks.reduce((s,b)=>s+b.w*b.h,0),a.w*a.h)
    assert(a.x<x&&a.z<z&&a.x+a.w*pitch>x&&a.z+a.h*pitch>z)
    for(const b of a.blocks){
      assert(Math.abs(a.x+b.x*pitch-b.i*480-(b.index%13)*512*pitch)<.00001)
      assert(Math.abs(a.z+b.y*pitch-b.j*720+26400-b.row*512*pitch)<.00001)
      assert(b.w===512||b.w===256)
      assert(b.h===512||b.h===384)
    }
  }
}
const a=flightWindow(16800,3840,3)
assert.equal(new Set(a.blocks.map(b=>b.key)).size,4)
const {i,j}=a.blocks[0]
const raw=directory(i,j)
assert.throws(()=>flightDirectory(raw,i+1,j))
assert.throws(()=>flightDirectory(raw,i,j-1))
assert.throws(()=>flightDirectory(raw.slice(0,210),i,j))
new DataView(raw).setUint32(2048,99999999,true)
assert.throws(()=>flightDirectory(raw,i,j))
const area=flightWindow(527,450,3)
const b=area.blocks[0]
const ranges=flightDirectory(directory(b.i,b.j),b.i,b.j)
const dict=new Map([[b.key,ranges]])
assert.equal(strips(area.blocks,dict).length,3)
const edition=flightEdition(b.key,ranges)
assert(edition)
assert.notEqual(edition,flightEdition(b.key,ranges,'changed'))
assert.notEqual(edition,flightEdition('adjacent',ranges))
ranges[b.index+1]=[0,0]
assert.equal(strips(area.blocks,dict).length,4)
assert.notEqual(edition,flightEdition(b.key,ranges))

const original=globalThis.fetch
try{
  const requests=[]
  const source=new FlightImages()
  const {signal}=new AbortController()
  globalThis.fetch=async(url,opts)=>{
    assert.equal(opts.credentials,'omit')
    assert.equal(opts.referrerPolicy,'no-referrer')
    const tile=area.blocks.find(b=>url.endsWith('/'+b.key+'.tiff'))
    assert(tile)
    const [first,last]=opts.headers.Range.slice(6).split('-').map(Number)
    const length=last-first+1
    requests.push([first,last])
    const pix=first?new Uint8Array(length):new Uint8Array(directory(tile.i,tile.j))
    if(first)for(let p=0;p<length;p+=264){
      pix.set([82,73,70,70,248,0,0,0,87,69,66,80,86,80,56,76,236,0,0,0,47],p)
      new DataView(pix.buffer).setUint32(p+21,511|(511<<14),true)
    }
    return new Response(pix,{status:206,headers:{'Content-Length':length}})
  }
  assert.equal((await source.load(area,signal)).size,9)
  assert.equal(requests.length,4)
  assert.equal(source.stats.bytes,8192+9*256+6*8)
  await source.load(area,signal)
  assert.equal(requests.length,4)
  const next=flightWindow(527+38.4,450,3)
  await source.load(next,signal)
  assert.equal(requests.length,7)
  assert.equal(source.stats.hits,15)
  const cancelled=AbortSignal.abort()
  await assert.rejects(source.load(next,cancelled),{name:'AbortError'})
  for(const status of [200,206,403]){
    globalThis.fetch=async()=>new Response(new Uint8Array(400),{status})
    await assert.rejects(new FlightImages().load(area,signal),/range unavailable/)
  }
}finally{
  globalThis.fetch=original
}

const site={x:0,z:0,w:512,h:512}
const ring=[60,60,300,60,300,300,60,300],hole=[140,140,220,140,220,220,140,220]
const h={x:18,z:18,a:6,b:6,c:30,d:30,r:[89,ring,874,34,60],s:{x:0,z:0}}
h.r[11]=[hole]
const plans=flightPlans({houses:()=>[h,{...h,r:[90,ring,874,185,188]}]},site)
assert.equal(plans.length,1)
plans[0].slope=[.206,-.143,.85]
const field=flightField(site,plans)
const at=(x,z)=>Array.from(field.data.slice(4*(x+z*field.w),4*(x+z*field.w+1)),DataUtils.fromHalfFloat)
assert.equal(at(60,60)[3],0)
assert.equal(at(16,29)[3],0)
const [u,v,y,strength]=at(34,40)
assert(strength>.9&&Math.abs(u/strength-.206)<.001&&Math.abs(v/strength+.143)<.001)
assert(Math.abs(y/strength-(87.4-55.54))<.03)
// Exercise a verified eave separately from the regional fallback and
// from the live contrast fit. No camera fit for a changed acquisition.
const image={...site,blocks:[b]}
const imagePlans=[{...plans[0],slope:null,prior:[edition,-24,11,69]}]
const old=[...ranges]
old[b.index+1]=[8192+264*(b.index+1),256]
const source=new Map([[b.key,old]])
assert.equal(edition,flightEdition(b.key,old))
const projected=flightField(image,imagePlans,undefined,source)
assert.equal(projected.aligned,1)
const pos=4*(34+40*projected.w)
const channel=j=>DataUtils.fromHalfFloat(projected.data[pos+j])
assert(Math.abs(channel(0)/channel(3)+.24)<.001&&Math.abs(channel(1)/channel(3)-.11)<.001)
assert.equal(flightField(image,imagePlans,undefined,dict).aligned,0)
assert.equal(flightField(image,imagePlans).aligned,0)
assert.equal(flightField({...image,blocks:[]},imagePlans,undefined,source).aligned,0)
imagePlans[0].slope=plans[0].slope
assert.deepEqual(flightField(image,imagePlans,undefined,source).data,field.data)

const opt=new URLSearchParams('native=1&surface=0')
assert.equal(new FlightDetail(2,opt,()=>{}).active,false)
console.log('Flight coverage, seam cropping, offset and mask, bounded byte ranges, neighbour reuse and failure cases passed')
