import {roadPage} from './outlook-routes.js'
import {outlook} from './outlook-build.js'
import {readCanopyChanges} from './canopy-changes.js'
import {roofFixtures} from './outlook-roof-fixtures.js'

// The packed sections have only static XYZ triples. Compute the same
// box centre and farthest-vertex radius as BufferGeometry while they
// are still with the worker. Transfer just 32 bytes per terrain sheet.
function sphere(p){
  if(!p.length)return new Float64Array(4)
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity,a=Infinity,c=-Infinity
  for(let i=0;i<p.length;i+=3){
    l=Math.min(l,p[i]);r=Math.max(r,p[i])
    b=Math.min(b,p[i+1]);t=Math.max(t,p[i+1])
    a=Math.min(a,p[i+2]);c=Math.max(c,p[i+2])
  }
  const x=(l+r)*.5,y=(b+t)*.5,z=(a+c)*.5
  let radius=0
  for(let i=0;i<p.length;i+=3){
    const u=p[i]-x,v=p[i+1]-y,w=p[i+2]-z
    radius=Math.max(radius,u*u+v*v+w*w)
  }
  return new Float64Array([x,y,z,Math.sqrt(radius)])
}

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
      const lines=roadPage(raw,data.size,data.integrated)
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
    if(result.city)result.city.bounds=sphere(result.city.position)
    if(result.fixtures)result.fixtures.bounds=sphere(result.fixtures.position)
    const transfers=[]
    for(const layer of [result.city,result.trees,result.fixtures])if(layer)
      for(const a of Object.values(layer))transfers.push(a.buffer)
    self.postMessage({id,...result},transfers)
  }catch(error){
    self.postMessage({id,error:error.stack||String(error)})
  }
}
