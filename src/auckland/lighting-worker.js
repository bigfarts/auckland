import {Region} from './world.js'
import {unpackSheet,keyOf} from './archive.js'
import {resetStreets} from './intersection.js'
import {Freeways} from './freeways.js'
import {Bridges} from './bridges.js'
import {lightGrid} from './light-grid.js'
import {daylightStrips} from './airport-irradiance.js'
import {orientSky} from './sky-transport.js'
import {solarVector} from './sky-samples.js'
import {openLightGPU} from './radiance-webgpu.js'

const region=new Region()
let state
function configure({module,bridges,freeways,angles,options}){
  region.motorways=new Freeways(freeways)
  region.bridges=new Bridges(bridges,region.motorways)
  const {exports:solver}=new WebAssembly.Instance(module)
  const {n,h,ratio,below}=options
  const pointer=solver.prepare(n,h,ratio,below)
  state?.gpu?.close()
  state={solver,options,pointer,angles,gpuStatus:'disabled'}
  if(options.webgpu===true&&solver.solve_lit)connect(state)
}
// Adapter discovery and asynchronous pipeline compilation must not hold
// up the first light field. Retain the live WASM grids as a warm fallback.
async function connect(owner){
  owner.gpuStatus='starting'
  try{
    const api=globalThis.navigator?.gpu
    if(!api){owner.gpuStatus='unsupported';return}
    const gpu=await openLightGPU(api,owner.options,owner.angles,e=>disable(owner,e))
    if(owner!==state||owner.gpuStatus!=='starting'){gpu.close();return}
    owner.gpu=gpu
    owner.gpuStatus='ready'
  }catch(error){disable(owner,error)}
}
function disable(owner,error){
  owner.gpu=null
  owner.gpuStatus='fallback'
  owner.gpuError=String(error.message||error).slice(0,256)
}
async function render(centre,id,source){
  const {solver,options,pointer,angles}=state
  const {n,h,first,last}=options,count=n*n*h
  const t=performance.now()
  const geometry=level=>new Uint32Array(solver.memory.buffer,solver.geometry(level),count)
  // Reuse both voxel volumes for a stationary time lapse.
  const old=state.cached
  const reused=!!old&&centre.x===old.x&&centre.z===old.z&&centre.y===old.y
  if(!reused){
    state.inner=geometry(0)
    state.outer=geometry(1)
    state.near=lightGrid(region,state.inner,options,false,centre)
    state.far=lightGrid(region,state.outer,options,true,centre)
    state.cached=centre
  }
  const {near,far}=state
  if(!source)source=[...solarVector,1,1,1,1,1,1,-1,0]
  const rays=new Float32Array(solver.memory.buffer,pointer,angles.length)
  orientSky(rays,angles,first,last,source)
  const m=performance.now()
  let pixels
  // A saturated display queue can delay a field for longer than the
  // entire CPU solve. During a fast move use the measured worker time
  // as the break-even point. Retry after the burst or once stationary.
  const ready=!state.retry||reused||m>=state.retry
  if(state.gpu&&state.rendered&&ready){
    try{
      pixels=await state.gpu.solve(state.inner,state.outer,rays,source,
        reused&&state.uploaded===state.cached)
      state.uploaded=state.cached
    }
    catch(error){disable(state,error)}
  }
  const backend=pixels?'webgpu':'wasm'
  if(!pixels){
    const ptr=solver.solve_lit?solver.solve_lit(first,last,...source):solver.solve(first,last,...solarVector)
    pixels=new Uint8Array(solver.memory.buffer,ptr,count*16).slice()
  }
  state.rendered=true
  daylightStrips(region,pixels,options,near,far,source[10])
  const ms=performance.now()-m
  if(backend==='wasm')state.cpu=state.cpu?state.cpu*.71+ms*.29:ms
  else if(options.adaptive&&state.cpu){
    const late=ms>Math.max(state.cpu*1.26,state.cpu+32)
    state.retry=late?performance.now()+Math.max(1800,ms*2.8):0
  }
  const {gpuStatus,gpuError}=state
  self.postMessage({id,centre,pixels,near,far,ms,reused,build:m-t,backend,gpuStatus,gpuError},[pixels.buffer])
}
// A mapped buffer yields the worker event loop. Keep later sheet edits
// in order so daylightStrips sees the same survey as the voxel builder.
const queue=[]
let busy=false
self.onmessage=async({data})=>{
  if(busy){queue.push(data);return}
  busy=true
  do{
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
      if(data.task==='light')await render(data.centre,data.id,data.source)
    }catch(e){self.postMessage({error:String(e.stack||e)})}
    data=queue.shift()
  }while(data)
  busy=false
}
