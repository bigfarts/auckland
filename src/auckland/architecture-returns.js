// Decimetre records sorted by LINZ ID. The near decoder and the AKV2
// worker read just the current page. Each record carries its original
// first wall vertex so the old skyline ring can be matched independently.
import {profiles} from './architecture-returns-data.js'

export function returns(i,j,source=profiles[i+'_'+j]){
  if(!source)return null
  const data=atob(source)
  let k=0,id=0
  const byte=()=>data.charCodeAt(k++)
  const short=()=>(byte()|byte()<<8)<<16>>16
  const rows=[]
  while(k<data.length){
    let delta=0,shift=0,b
    do{
      b=byte()
      delta|=(b&127)<<shift
      shift+=7
    }while(b&128)
    id+=delta
    const x=short(),z=short(),base=short(),code=short()&65535
    const n=code&3,shape=1+(code>>2&1),count=1+(code>>3&3)
    const plan=[byte(),(code>>5)-180]
    for(let t=0;t<count;t++)plan.push(byte()<<24>>24,byte(),short(),short(),short())
    rows.push({id,key:x*32768+z,base,n,shape,plan})
  }
  return rows
}

export function addReturns(i,j,buildings){
  const rows=returns(i,j)
  if(!rows)return
  const plans=new Map(rows.map(q=>[q.id,q.plan]))
  for(const r of buildings){
    if(r[12]?.length)continue
    const plan=plans.get(r[0])
    if(plan)r[14]=plan
  }
}
