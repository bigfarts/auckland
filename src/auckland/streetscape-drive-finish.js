// Detail, medium and outlook use the same decision. The original two-bit
// group and way type must still match. Keep parking aisles and elevated or
// underground routes separate from the private surfaces here.
import {noise} from './world-math.js'
import data,{count} from './streetscape-drive-data.js'

const styles=[
  null,
  {group:0,blue:8,ink:0,mask:'#00db08',far:'#009800'},
  {group:0,blue:8,ink:9,mask:'#09db08',far:'#008900'},
  {group:0,blue:8,ink:22,mask:'#16db08',far:'#006900'},
  {group:0,blue:48,ink:0,mask:'#00db30',far:'#d70000',asphalt:true},
  {group:0,blue:8,ink:0,mask:'#00db08',far:'#007900',centre:'#005600'},
  {group:1,blue:38,ink:0,mask:'#00db26',far:'#006900',setts:true},
  {group:2,mask:'#002000',far:null,grass:true},
  {group:0,blue:8,ink:0,mask:'#00db08',far:'#006900',centre:'#002000'}
]
let ways,finishes
function decode(){
  // The low three bits encode (surface - 1). The high bits encode the
  // positive way-number difference minus one. Arithmetic instead of an
  // unsigned shift keeps the first large OSM number exact.
  const bytes=atob(data)
  ways=new Uint32Array(count)
  finishes=new Uint8Array(count)
  let i=0,id=0
  for(let j=0;j<count;j++){
    let n=0,scale=1,b
    do{
      b=bytes.charCodeAt(i++)
      n+=(b&127)*scale
      scale*=128
    }while(b>=128)
    id+=Math.floor(n/8)+1
    ways[j]=id
    finishes[j]=(n&7)+1
  }
}

export function driveFinish(id,k,flags,aisle){
  if(k!==21||aisle||flags&6)return null
  if(!ways)decode()
  let left=0,right=count-1
  while(left<=right){
    const m=(left+right)>>>1
    if(ways[m]===id){
      const q=styles[finishes[m]]
      return (flags>>10&3)===q.group?q:null
    }
    if(ways[m]>id)right=m-1
    else left=m+1
  }
  return null
}

// The narrow mapped line and a measured shoulder are one continuous
// slab. Estimate colour and transverse joints once from the same way.
export const drivePitch=(id,finish)=>finish?.setts ? .231 : 2.78+noise(id,48)*.83
export const driveBlue=(id,flags,sealed,finish)=>
  finish?.blue??(sealed?48:(flags>>10&3)!==1&&noise(id,107)<.231?18:8)
