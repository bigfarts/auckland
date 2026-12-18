import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {unpackSky} from '../src/skylight.js'
import {parameters,solarVector,skySamples} from '../src/auckland/sky-samples.js'

const file=path=>readFile(new URL('../public/assets/'+path,import.meta.url))
const sky={image:{data:unpackSky(gunzipSync(await file('daylight.bin')),4096,2048,true),width:2048,height:1024}}
const wasm=await file('light/diffuse.wasm')
for(const quality of process.argv.includes('--all')?[0,1,2]:[1]){
  const {instance:{exports:q}}=await WebAssembly.instantiate(wasm)
  const {n,h,first,last,below,ratio}=parameters[quality]
  const rays=skySamples(sky,first,last)
  const a=q.prepare(n,h,ratio,below),count=n*n*h
  new Float32Array(q.memory.buffer,a,rays.length).set(rays)
  const grid=l=>new Uint32Array(q.memory.buffer,q.geometry(l),count)
  const fine=grid(0),coarse=grid(1)
  fine.fill(0xff15181b,0,n*n*below);coarse.fill(0xff15181b,0,n*n*below)
  const at=(x,z,y)=>n/2+x+(n/2+z+(below+y)*n)*n
  const bake=()=>{
    const t=performance.now()
    const start=q.solve(first,last,...solarVector)
    const pixels=new Uint8Array(q.memory.buffer,start,count*16)
    const ms=Math.round(performance.now()-t)
    return (x,z,y,level=0)=>{
      const i=(at(x,z,y)+level*count*2)*4
      const [r,g,b,direct]=pixels.subarray(i,i+4)
      const [mx,mz,my,sky]=pixels.subarray(i+count*4,i+count*4+4)
      return {r,g,b,direct,mx,mz,my,sky,ms}
    }
  }
  const open=bake()(0,0,2)
  assert.ok(open.sky>120&&open.sky<137)
  assert.equal(open.direct,255)
  assert.ok(open.my>120)
  // A red screen should remove incident blue and reflect more red into
  // the observer, a dark enclosure should block most of the sky.
  for(let z=-11;z<=11;z++)for(let y=0;y<14;y++)fine[at(-2,z,y)]=0xfd0505ba
  const wall=bake()(0,0,2)
  assert.ok(wall.r>wall.b&&wall.b<open.b)
  for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++)fine[at(x,z,7)]=0xfd181818
  const closed=bake()(0,0,2)
  assert.ok(closed.sky<open.sky*.5&&closed.direct===0&&closed.g<open.g*.7)
  fine.fill(0);coarse.fill(0)
  for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++)coarse[at(x,z,8)]=0xfd181818
  // Geometry outside the inner grid must cast down into the inner samples.
  assert.ok(bake()(0,0,1).direct<15)
  console.log('Quality',quality,Math.round(q.memory.buffer.byteLength/1048576),'MiB')
  console.table({open,wall,closed})
}
