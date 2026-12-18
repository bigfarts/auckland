import * as T from '../../vendor/three/three.module.js'
import {payload} from './archive.js'
import {geometrySignature} from './train-model.js'

// Per-side ambient visibility and ceiling-strip irradiance are each
// quantised to 6 bits. Keep zero in W for meshes without a bake.
export function railTransfer(bytes){
  const end=bytes.indexOf(10)
  const index=JSON.parse(new TextDecoder().decode(bytes.subarray(0,end)))
  const records=new Map()
  for(const [name,id,start,count] of index){
    const a=1+end+start
    records.set(name,{id,data:bytes.subarray(a,a+count)})
  }
  return records
}
export function applyTransfer(name,geometry,records){
  const entry=records.get(name)
  const {railLight}=geometry.attributes
  if(!entry||entry.data.length!==3*railLight.count||entry.id!==geometrySignature(geometry))return false
  const data=entry.data,target=railLight.array
  for(let i=0,j=0;i<data.length;i+=3){
    const v=data[i]|data[i+1]<<8|data[i+2]<<16
    target[j++]=Math.round((v&63)*255/63)
    target[j++]=Math.round((v>>6&63)*255/63)
    target[j++]=Math.round((v>>12&63)*255/63)
    target[j++]=1+Math.round((v>>18)*254/63)
  }
  railLight.needsUpdate=true
  return true
}

export class RailLighting{
  constructor(view,quality){
    if(!quality)return
    this.info=view.info.railLighting={ready:false,lit:0,stale:0}
    this.waiting=[]
    // No file request until a train has actually entered the stream.
    payload('rail-light').then(bytes=>{
      this.records=railTransfer(bytes)
      for(const [name,g] of this.waiting)this.fill(name,g)
      this.info.ready=true
      view.trafficActive=true
      view.invalidate()
    }).catch(error=>{this.info.error=String(error)}).finally(()=>{this.waiting=null})
  }
  register(name,lod,geometry){
    geometry.setAttribute('railLight',new T.Uint8BufferAttribute(geometry.attributes.position.count*4,4,true))
    if(lod!==0)return
    if(this.records)this.fill(name,geometry)
    else this.waiting?.push([name,geometry])
  }
  fill(name,g){
    if(applyTransfer(name,g,this.records))this.info.lit++
    else this.info.stale++
  }
}
