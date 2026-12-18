import {roadPage} from './outlook-routes.js'
import {outlook} from './outlook-build.js'
import {readCanopyChanges} from './canopy-changes.js'
import {roofFixtures} from './outlook-roof-fixtures.js'

import {sphere} from './xyz-bounds.js'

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
    if(result.city){
      result.city.bounds=sphere(result.city.position)
      if(id==='skyline')result.city.ranges=landmarkRanges(result.city)
      else townRanges(result.city,result.i,result.j)
    }
    if(result.fixtures)result.fixtures.bounds=sphere(result.fixtures.position)
    const transfers=[]
    for(const layer of [result.city,result.trees,result.fixtures])if(layer)
      for(const a of Object.values(layer))transfers.push(a.buffer)
    self.postMessage({id,...result},transfers)
  }catch(error){
    self.postMessage({id,error:error.stack||String(error)})
  }
}

// Static landmarks already occur in contiguous 1.2 km groups. For larger
// town sheets, put the 300 m cells in Hilbert order to keep neighbouring
// streets together. Only sort the triangle indices, not the vertex data.
// Preserve original order within each cell, including all window trims.
function townRanges(city,i,j){
  const {owner,index,position:p}=city
  if(!(p instanceof Int16Array)||index.length<120000)return
  const order=[0,1,14,15,3,2,13,12,4,7,8,11,5,6,9,10]
  const cells=new Uint8Array(index.length/3),cursor=new Uint32Array(16)
  for(let k=0;k<index.length;k+=3){
    const v=index[k]*2
    const x=Math.max(0,Math.min(3,Math.floor((owner[v]-20*i)/5)))
    const z=Math.max(0,Math.min(3,Math.floor((owner[v+1]-20*j)/5)))
    const n=order[4*z+x]
    cells[k/3]=n
    cursor[n]+=3
  }
  if(Math.max(...cursor)===index.length)return
  const sorted=new index.constructor(index.length),ends=[]
  let at=0
  for(let n=0;n<cursor.length;n++){
    const count=cursor[n]
    cursor[n]=at
    if(count)ends.push(at+=count)
  }
  for(let k=0;k<index.length;k+=3){
    const n=cells[k/3],a=cursor[n]
    sorted[a]=index[k];sorted[a+1]=index[k+1];sorted[a+2]=index[k+2]
    cursor[n]+=3
  }
  city.index=sorted
  city.ranges=boundsByRange(city,ends)
}

function landmarkRanges(city){
  const {index,owner}=city,ends=[]
  let previous
  for(let k=0;k<index.length;k+=3){
    const v=index[k]*2
    const key=Math.floor(owner[v]/20)*65536+Math.floor(owner[v+1]/20)
    if(k&&key!==previous)ends.push(k)
    previous=key
  }
  ends.push(index.length)
  return boundsByRange(city,ends)
}

// Use the complete extent of all triangles, including any that cross
// their owner's cell boundary. No vertex may sit beyond the culling box.
function boundsByRange({index,position:p},ends){
  const rows=new Float32Array(ends.length*8)
  let at=0,k=0
  for(const end of ends){
    rows[at++]=k;rows[at++]=end
    let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity,a=Infinity,c=-Infinity
    for(;k<end;k++){
      const v=index[k]*3
      l=Math.min(l,p[v]);r=Math.max(r,p[v])
      b=Math.min(b,p[v+1]);t=Math.max(t,p[v+1])
      a=Math.min(a,p[v+2]);c=Math.max(c,p[v+2])
    }
    rows[at++]=l;rows[at++]=b;rows[at++]=a
    rows[at++]=r;rows[at++]=t;rows[at++]=c
  }
  return rows
}
