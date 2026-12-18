// Survey voxels and measured sky shared by the CPU and browser checks.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {lightGrid} from '../src/auckland/light-grid.js'
import {unpackSky} from '../src/skylight.js'
import {parameters,skySamples} from '../src/auckland/sky-samples.js'
import {orientSky} from '../src/auckland/sky-transport.js'

const asset=file=>readFileSync(new URL('../public/assets/'+file,import.meta.url))
export const module=new WebAssembly.Module(asset('light/diffuse.wasm'))
const sky={image:{data:unpackSky(gunzipSync(asset('daylight.bin')),4096,2048,true),width:2048,height:1024}}
export const sources=[
  [.13,-.23,.964,1,1,1,1,1,1,-1,0],
  [-.92,.35,.066,.49,.32,.25,1.34,1.29,1.21,.35,0],
  [.22,-.71,.451,.07,.10,.11,1,1.01,1.1,.87,0],
  [0,1,0,0,0,0,.07,.05,.13,.94,1]
]
const {world,area}=district()
const centre={x:545,z:180,y:66}
area(centre.x,centre.z,260)
export function fixture(quality,small=false){
  const options={...parameters[quality],quality}
  if(small)Object.assign(options,{n:24,h:15,spacing:1,below:5})
  const {first,last,n,h,ratio,below}=options,count=n*n*h
  const {exports:wasm}=new WebAssembly.Instance(module)
  const ptr=wasm.prepare(n,h,ratio,below)
  const voxels=[0,1].map(level=>{
    const map=new Uint32Array(wasm.memory.buffer,wasm.geometry(level),count)
    lightGrid(world,map,options,!!level,centre)
    return map
  })
  const angles=skySamples(sky,first,last)
  const oriented=new Float32Array(wasm.memory.buffer,ptr,angles.length)
  function frame(source){
    orientSky(oriented,angles,first,last,source)
    const t=performance.now()
    const address=wasm.solve_lit(first,last,...source)
    const pixels=new Uint8Array(wasm.memory.buffer,address,count*16).slice()
    return {pixels,oriented:oriented.slice(),ms:performance.now()-t}
  }
  return {options,voxels,angles,frame}
}
