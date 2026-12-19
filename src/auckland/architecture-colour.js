// One record serves a dwelling in the walking mesh, diffuse light grid,
// direct skyline and packed AKV2 pages. Each consumer decodes the sheet
// it has loaded. The two representations have independent geometry stamps.
import {tonePages} from './architecture-colour-data.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {shapeHash} from './architecture-clearance.js'

const pages=new WeakMap()
function records(page){
  let rows=pages.get(page)
  if(rows)return rows
  rows=new Map()
  const data=atob(page[2])
  let i=0,id=0
  const byte=()=>data.charCodeAt(i++)
  const rgb=()=>byte()<<16|byte()<<8|byte()
  const stamp=()=>(byte()|byte()<<8|byte()<<16|byte()<<24)>>>0
  function variable(){
    let n=0,b,k=0
    do{
      b=byte()
      n|=(b&127)<<k
      k+=7
    }while(b&128)
    return n
  }
  while(i<data.length){
    id+=variable()
    rows.set(id,{tone:rgb(),plan:stamp(),first:variable(),count:variable(),shape:stamp()})
  }
  pages.set(page,rows)
  return rows
}

export function surveyTone(r,s){
  if(!s||r[0]<=0||r[6]!==1&&r[6]!==2)return
  const page=tonePages[(s.x/1200)+'_'+(s.z/1200)]
  if(!page)return
  const q=records(page).get(r[0])
  if(q&&q.plan===structureStamp(r))return q.tone
}

export function finishPackedTones(i,j,p,n,size,colour,replaced){
  const page=tonePages[i+'_'+j]
  if(!page||n!==page[0]||size!==page[1])return
  for(const {first,count,shape,tone} of records(page).values()){
    const end=first+count
    if(end>n||replaced?.some(row=>row.first<end&&row.end>first))continue
    if(shapeHash(p,n,first,count)!==shape)continue
    for(let k=first;k<end;k++){
      const j=k*4
      if((colour[j+3]&31)!==19)continue
      colour[j]=tone>>16
      colour[j+1]=tone>>8
      colour[j+2]=tone
    }
  }
}
