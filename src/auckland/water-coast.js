import * as T from '../../vendor/three/three.module.js'
import {surfaceAt,toVilla} from './archive.js'
import {datum,edge,nativeGrid} from './contours.js'
import {openTasman} from './water-coast-sites.js'
import {shorePosts,shoreStep} from './water-shore-grid.js'

// Sample the same metre posts used to build the walking surface. The
// upper terrain band is 132 mm above the underlying survey. The DTM
// stops at low water, so never extrapolate those depths offshore.
const n=shorePosts,count=n*n
const datumOffset=.271-.132
function loadBed(world,x,z,bed,types,areas,step){
  const radius=(n-1)*step*.5
  bed.fill(3)
  types.fill(0)
  let wet=false,land=false
  for(const tile of world.near(x+radius,z+radius,radius)){
    const {mesh,zone}=tile,full=nativeGrid(mesh)
    const left=Math.max(0,(tile.x-x)/step),right=Math.min(n,(tile.x+1200-x)/step)
    const north=Math.max(0,(tile.z-z)/step),south=Math.min(n,(tile.z+1200-z)/step)
    for(let j=north;j<south;j++){
      const v=z+step*j-tile.z,base=j*n
      const row=v*edge,ty=(v>>2)*300
      for(let i=left;i<right;i++){
        const u=x+step*i-tile.x
        const y=full?mesh[row+u]/64+datum:surfaceAt(tile,x+step*i,z+step*j)
        bed[base+i]=datumOffset-y
        if(y>datumOffset)land=true
        else wet=true
        const area=zone[ty+(u>>2)]
        types[base+i]=area===8?8:area===13?9:0
      }
    }
  }
  if(!wet||!land)return false
  for(const tile of world.near(x+radius,z+radius,radius)){
    for(const [code,,p,holes] of tile.reefs||[])areas.push([tile.x-x,tile.z-z,p,code,holes])
    for(const [group,,p,code] of tile.a){
      if(group===8&&code&&code!==5)areas.push([tile.x-x,tile.z-z,p,code])
    }
  }
  return true
}

// The west coast is fully exposed, so the exposure byte can carry a
// second distance field. Sample already-resident tiles in a wider
// footprint. Missing survey remains unknown, including just after a
// teleport while adjoining terrain pages are arriving.
function broadWaterline(world,x,z){
  const step=shoreStep(true)*2
  const radius=(n-1)*step*.5
  let mask=0
  const flags=new Uint8Array(count)
  for(const tile of world.near(x,z,radius)){
    const {mesh}=tile,full=nativeGrid(mesh)
    const left=Math.max(0,(tile.x-x+radius)/step),right=Math.min(n,(tile.x+1200-x+radius)/step)
    const north=Math.max(0,(tile.z-z+radius)/step),south=Math.min(n,(tile.z+1200-z+radius)/step)
    for(let j=north;j<south;j++){
      const v=z-radius+step*j-tile.z,base=j*n,row=v*edge
      for(let i=left;i<right;i++){
        const u=x-radius+step*i-tile.x
        const y=full?mesh[row+u]/64+datum:surfaceAt(tile,tile.x+u,tile.z+v)
        const state=y>datumOffset?1:2
        flags[base+i]=state
        mask|=state
      }
    }
  }
  return mask===3?flags:null
}

export class ShoreMap{
  constructor(){
    const pixels=new Uint8Array(count*4)
    this.texture=new T.DataTexture(pixels,n,n)
    this.texture.minFilter=this.texture.magFilter=T.LinearFilter
    this.texture.needsUpdate=true
    this.patch=new T.Vector4(0,0,0,0)
    this.active=false
    this.x=this.z=Infinity
    this.uniforms={coastBed:{value:this.texture},coastBox:{value:this.patch}}
  }
  move(world,x,z){
    if(!world||!this.worker||!Number.isFinite(x)||!Number.isFinite(z))return
    if(Math.abs(x-this.x)<64&&Math.abs(z-this.z)<64)return
    if(Math.abs(x-this.x)>148||Math.abs(z-this.z)>148){
      this.active=false
      this.patch.z=0
    }
    const exposed=openTasman(x,z)
    const step=shoreStep(exposed),radius=(n-1)*step*.5
    // Keep every post aligned to the same NZTM grid as the eye moves.
    const anchor=16*step
    this.x=anchor*Math.round(x/anchor)
    this.z=anchor*Math.round(z/anchor)
    const bed=this.bed??new Float32Array(count)
    const types=this.types??new Uint8Array(count)
    const areas=[]
    const nearby=loadBed(world,this.x-radius,this.z-radius,bed,types,areas,step)
    const outer=exposed?broadWaterline(world,this.x,this.z):null
    if(!nearby&&!outer){
      this.patch.z=0
      this.active=false
      this.bed=bed
      this.types=types
      return
    }
    this.bed=this.types=null
    const buffers=[bed.buffer,types.buffer]
    if(outer)buffers.push(outer.buffer)
    this.worker.postMessage({x:this.x,z:this.z,bed,types,areas,exposed,outer},buffers)
  }
  complete({x,z,bed,types,pixels,exposed,active}){
    this.bed=bed
    this.types=types
    if(this.x!==x||this.z!==z)return false
    this.patch.z=0
    this.active=!!active
    if(pixels){
      const [a,b]=toVilla(x,z)
      this.texture.image.data=pixels
      this.patch.set(a,b,1/(n*shoreStep(exposed)),+exposed)
      this.texture.needsUpdate=true
    }
    return true
  }
}
