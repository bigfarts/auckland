import {Region} from './world.js'
import {unpackSheet,keyOf} from './archive.js'
import {resetStreets} from './intersection.js'
import {Freeways} from './freeways.js'
import {Bridges} from './bridges.js'
import {lightGrid} from './light-grid.js'

const region=new Region()
let state
function configure({module,bridges,freeways,sun,angles,options}){
  region.motorways=new Freeways(freeways)
  region.bridges=new Bridges(bridges,region.motorways)
  const {exports:solver}=new WebAssembly.Instance(module)
  const {n,h,ratio,below}=options
  const pointer=solver.prepare(n,h,ratio,below)
  new Float32Array(solver.memory.buffer,pointer,angles.length).set(angles)
  state={solver,options,sun}
}
function render(centre,id){
  const {solver,options,sun}=state
  const {n,h,first,last}=options,count=n*n*h
  const t=performance.now()
  const geometry=level=>new Uint32Array(solver.memory.buffer,solver.geometry(level),count)
  const near=lightGrid(region,geometry(0),options,false,centre)
  const far=lightGrid(region,geometry(1),options,true,centre)
  const m=performance.now()
  const ptr=solver.solve(first,last,...sun)
  const pixels=new Uint8Array(solver.memory.buffer,ptr,count*16).slice()
  const ms=performance.now()-m
  self.postMessage({id,centre,pixels,near,far,ms,build:m-t},[pixels.buffer])
}
self.onmessage=({data})=>{
  try{
    if(data.task==='setup'){
      configure(data)
    }
    if(data.task==='insert'){
      const tile=unpackSheet(data.raw,true,data.roofData,data.gradeData)
      region.tiles.set(keyOf(tile.i,tile.j),tile)
      resetStreets(region)
    }
    if(data.task==='free'){region.tiles.delete(data.key);resetStreets(region)}
    if(data.task==='light')render(data.centre,data.id)
  }catch(e){self.postMessage({error:String(e.stack||e)})}
}
