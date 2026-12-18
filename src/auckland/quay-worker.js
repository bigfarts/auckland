import {buildPier} from './quays.js'
self.onmessage=({data})=>{
  try{
    const {parts}=buildPier(data)
    const transfers=[]
    for(const {p,n,u,c,i} of parts)transfers.push(p.buffer,n.buffer,u.buffer,c.buffer,i.buffer)
    self.postMessage({key:data.key,parts},transfers)
  }catch(error){
    self.postMessage({key:data.key,error:error.stack||String(error)})
  }
}
