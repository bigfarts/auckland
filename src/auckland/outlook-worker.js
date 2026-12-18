import {roadPage} from './outlook-routes.js'
import {outlook} from './outlook-build.js'
import {readCanopyChanges} from './canopy-changes.js'
import {roofFixtures} from './outlook-roof-fixtures.js'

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
    const result=data.shell?{}:outlook(raw,id==='skyline',changes)
    if(data.roofs){
      // A late street page can refine an existing shell independently.
      // Never lose buildings and terrain over optional rooftop details.
      result.fixtures=null
      try{result.fixtures=roofFixtures(data.roofs,data.shell||result.city)}
      catch(error){console.warn('Auckland roof survey',error)}
    }
    const transfers=[]
    for(const layer of [result.city,result.trees,result.fixtures])if(layer)
      for(const a of Object.values(layer))transfers.push(a.buffer)
    self.postMessage({id,...result},transfers)
  }catch(error){
    self.postMessage({id,error:error.stack||String(error)})
  }
}
