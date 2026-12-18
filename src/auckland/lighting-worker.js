import {Region} from './world.js'
import {unpackSheet,keyOf} from './archive.js'
import {resetStreets} from './intersection.js'
import {Freeways} from './freeways.js'
import {Bridges} from './bridges.js'
import {lightGrid} from './light-grid.js'
import {daylightStrips} from './airport-irradiance.js'
import {orientSky} from './sky-transport.js'
import {solarVector} from './sky-samples.js'

const region=new Region()
let state
function configure({module,bridges,freeways,angles,options}){
  region.motorways=new Freeways(freeways)
  region.bridges=new Bridges(bridges,region.motorways)
  const {exports:solver}=new WebAssembly.Instance(module)
  const {n,h,ratio,below}=options
  const pointer=solver.prepare(n,h,ratio,below)
  state={solver,options,pointer,angles}
}
function render(centre,id,source){
  const {solver,options,pointer,angles}=state
  const {n,h,first,last}=options,count=n*n*h
  const t=performance.now()
  const geometry=level=>new Uint32Array(solver.memory.buffer,solver.geometry(level),count)
  // Reuse both voxel volumes for a stationary time lapse.
  const old=state.cached
  const reused=!!old&&centre.x===old.x&&centre.z===old.z&&centre.y===old.y
  if(!reused){
    state.near=lightGrid(region,geometry(0),options,false,centre)
    state.far=lightGrid(region,geometry(1),options,true,centre)
    state.cached=centre
  }
  const {near,far}=state
  if(!source)source=[...solarVector,1,1,1,1,1,1,-1,0]
  const rays=new Float32Array(solver.memory.buffer,pointer,angles.length)
  orientSky(rays,angles,first,last,source)
  const m=performance.now()
  const ptr=solver.solve_lit?solver.solve_lit(first,last,...source):solver.solve(first,last,...solarVector)
  const pixels=new Uint8Array(solver.memory.buffer,ptr,count*16).slice()
  daylightStrips(region,pixels,options,near,far,source[10])
  const ms=performance.now()-m
  self.postMessage({id,centre,pixels,near,far,ms,reused,build:m-t},[pixels.buffer])
}
self.onmessage=({data})=>{
  try{
    if(data.task==='setup'){
      configure(data)
    }
    if(state&&(data.task==='insert'||data.task==='free'))state.cached=null
    if(data.task==='insert'){
      const tile=unpackSheet(data.raw,true,data.roofData,data.gradeData)
      region.tiles.set(keyOf(tile.i,tile.j),tile)
      resetStreets(region)
    }
    if(data.task==='free'){region.tiles.delete(data.key);resetStreets(region)}
    if(data.task==='light')render(data.centre,data.id,data.source)
  }catch(e){self.postMessage({error:String(e.stack||e)})}
}
