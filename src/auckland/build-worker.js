import {buildRidge} from './ridge.js'
import {stokesWalk} from './stokes-boardwalk.js'
import {Transport} from './transport.js'
import {District} from './batch.js'
import {Region} from './world.js'
import {unpackSheet,keyOf} from './archive.js'
import {boundaryContact,boundaryShelter} from './boundary-light.js'
import {rootContact} from './root-contact.js'
import {paving,raster} from './paving.js'
import {groundSlabs} from './vegetation-slabs.js'
import {treesIn} from './forest.js'
import {Freeways} from './freeways.js'
import {motorwayMeshes} from './viaduct.js'
import {Bridges,bridgeMeshes} from './bridges.js'
import {resetStreets} from './intersection.js'
import {streetParking} from './parking.js'
import {trafficLights} from './traffic-lights.js'
import {streetscape} from './streetscape.js'
import {airportObjects} from './airport-build.js'
import {stationMeshes} from './station-build.js'
import {homes} from './homes.js'
const region=new Region()
self.onmessage=({data})=>{
  const {task,x,z,size,level,quality,id}=data
  try{
    if(task==='bridges'){
      region.transport=data.transport&&new Transport(data.transport)
      region.motorways=new Freeways(data.freeways)
      region.bridges=new Bridges(data.bridges,region.motorways)
      return
    }
    if(task==='insert'){
      const s=unpackSheet(data.raw,true,data.roofData,data.gradeData)
      if(data.pasture)s.pasture=data.pasture
      if(data.parcels)s.parcels=data.parcels
      if(data.reefs)s.reefs=data.reefs
      if(data.ledges)s.ledges=data.ledges
      region.tiles.set(keyOf(s.i,s.j),s)
      resetStreets(region)
      return
    }
    if(task==='free'){region.tiles.delete(data.key);resetStreets(region);return}
    const t=performance.now()
    const b=new District(region,x,z,size,level,quality)
    if(task==='detail'){
      const res=data.rapid?[832,1040,1560][quality]:[1536,2496,3328][quality]
      const {mask,width,pad}=raster(b,res,false)
      rootContact(b,mask,width,pad)
      boundaryContact(b,mask,width,pad)
      const obj={mask,width,pad,x,z,size,ms:performance.now()-t}
      self.postMessage({id,obj},[mask.buffer])
      return
    }
    let base,ridge,slabs
    if(task==='ridge')ridge=buildRidge(b)
    else if(task==='ground'){
      base=paving(b)
      if(level<2)boundaryShelter(b,base.mask,base.width,base.pad)
    }
    else{
      homes(b)
      streetscape(b)
      stationMeshes(b)
      airportObjects(b)
      slabs=groundSlabs(b)
      trafficLights(b)
      streetParking(b)
      bridgeMeshes(b)
      stokesWalk(b)
      motorwayMeshes(b)
      treesIn(b,true)
    }
    const obj=b.finish(),transfer=[]
    if(slabs){obj.slabs=slabs;transfer.push(slabs.buffer)}
    for(const cohort of obj.trees)transfer.push(cohort.data.buffer)
    for(const part of obj.parts)for(const array of Object.values(part))if(array?.buffer)transfer.push(array.buffer)
    if(ridge){
      obj.ridge=ridge
      for(const a of Object.values(ridge))transfer.push(a.buffer)
    }
    if(base){
      obj.base=base
      if(base.strand)transfer.push(base.strand.buffer)
      if(base.ledges)for(const a of Object.values(base.ledges))transfer.push(a.buffer)
      transfer.push(base.mask.buffer,base.heights.buffer,base.tint.buffer,base.slopes.buffer)
    }
    obj.ms=performance.now()-t
    self.postMessage({id,obj},transfer)
  }catch(e){
    self.postMessage({id,error:String(e.stack||e)})
  }
}
