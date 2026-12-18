import {roadPage} from './outlook-routes.js'
import {outlook} from './outlook-build.js'
import {readCanopyChanges} from './canopy-changes.js'

let changes
self.onmessage=({data})=>{
  if(data.changes){
    try{changes=readCanopyChanges(data.changes)}
    catch(error){console.warn('Auckland canopy updates',error)}
    return
  }
  const {id,raw}=data
  try{
    if(data.size){
      const lines=roadPage(raw,data.size)
      self.postMessage({id,lines,size:data.size},lines?[lines.buffer]:[])
      return
    }
    const result=outlook(raw,id==='skyline',changes)
    const transfers=[]
    for(const layer of [result.city,result.trees])if(layer)
      for(const a of Object.values(layer))transfers.push(a.buffer)
    self.postMessage({id,...result},transfers)
  }catch(error){
    self.postMessage({id,error:error.stack||String(error)})
  }
}
