// One record serves a dwelling in the walking mesh, diffuse light grid,
// direct skyline and packed AKV2 pages. Each consumer decodes the sheet
// it has loaded. The two representations have independent geometry stamps.
import {regionalPages} from './architecture-regional-colour-data.js'
import {shedPages} from './architecture-shed-colour-data.js'
import {interiorPages} from './architecture-interior-data.js'
import {stepTones,stepPages} from './architecture-step-colour-data.js'
import {tonePages} from './architecture-colour-data.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {translatedSource} from './architecture-placement.js'
import {shapeHash} from './architecture-clearance.js'

const pages=new WeakMap()
function records(page,swatches=false){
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
    const entry={tone:rgb(),plan:stamp(),first:variable(),count:variable(),shape:stamp()}
    if(swatches){
      entry.raw=rgb()
      entry.prior=rgb()
    }
    rows.set(id,entry)
  }
  pages.set(page,rows)
  return rows
}

// A changed use or footprint invalidates the measured roof. Street rows
// and direct skyline rows have different palette encodings by design.
export function interiorPlan(r){
  return Math.imul(structureStamp(r)^r[6],16777619)>>>0
}

// Also reserve the packed swatch and surface tags. Geometry alone would
// allow a revised survey with new materials to inherit a stale colour.
export function interiorShape(p,n,first,count){
  let h=shapeHash(p,n,first,count)
  for(let a=8;a<=11;a++){
    const from=a*n+first
    for(let i=from;i<from+count;i++)h=Math.imul(h^p[i],16777619)
  }
  return h>>>0
}

// Replacement envelopes reconstruct their ring from the packed walls.
// Those walls are wound clockwise even when the recorded street ring
// ran the other way. Accept only that exact reversal on a skyline row.
function matches(r,s,stamp,digest,skyline){
  if(stamp===digest(r))return true
  const source=translatedSource(r,s)
  if(source&&stamp===digest(source))return true
  if(!skyline||r[11]?.length)return false
  const path=r[1],reversed=r.slice()
  reversed[1]=[]
  for(let i=path.length-2;i>=0;i-=2)reversed[1].push(path[i],path[i+1])
  return stamp===digest(reversed)
}

export function surveyTone(r,s,skyline=false){
  const kind=r[6]
  if(!s||r[0]<=0||kind!==1&&kind!==2&&kind!==4&&kind!==6&&kind!==9)return
  const key=(s.x/1200)+'_'+(s.z/1200)
  if(kind===1||kind===2){
    const page=tonePages[key]
    const q=page&&records(page).get(r[0])
    if(q&&matches(r,s,q.plan,structureStamp,skyline))return q.tone
  }
  const page=interiorPages[key]
  const q=page&&records(page).get(r[0])
  if(q&&matches(r,s,q.plan,interiorPlan,skyline))return q.tone
  if(kind===9){
    const list=shedPages[key]?.[2]
    const regional=regionalPages[key]
    const roof=list?.find(v=>v.id===r[0])??(regional&&records(regional,true).get(r[0]))
    if(roof&&!r[13]?.length&&!r[14]?.length&&r[5]===(skyline?roof.prior:roof.raw)&&matches(r,s,roof.plan,shedPlan,skyline))return roof.tone
  }
}

// A changed setback can exchange the dark and light regions of a
// stepped roof. Include its actual contour and both heights in the key.
export function stepStamp(r){
  let h=interiorPlan(r)
  const add=v=>{h=Math.imul(h^v,16777619)}
  add(r[3]);add(r[4]);add(r[8])
  for(const [height,ring] of r[10]||[]){
    add(height)
    for(const v of ring)add(v)
  }
  return h>>>0
}

// The visible strips depend on a specific roof plane. Keep the floor
// count and the full measured pitch in addition to the eave and peak.
export function shedPlan(r){
  let h=Math.imul(stepStamp(r)^r[7],16777619)
  for(const v of r[12]||[])h=Math.imul(h^v,16777619)
  return h>>>0
}

export function stepTone(r,h,colour){
  const q=stepTones[r[0]]
  if(q&&q[1]===colour&&r[10]?.length===1&&stepStamp(r)===q[0]){
    if(!h)return q[2]
    if(Math.abs(h*10-r[10][0][0])<.001)return q[3]
  }
  return colour
}

export function finishPackedTones(i,j,p,n,size,colour,replaced){
  const key=i+'_'+j
  apply(tonePages[key],p,n,size,colour,replaced,shapeHash)
  apply(interiorPages[key],p,n,size,colour,replaced,interiorShape)
  const sheds=shedPages[key]
  if(sheds)apply(sheds,p,n,size,colour,replaced,interiorShape,sheds[2])
  const regional=regionalPages[key]
  if(regional)apply(regional,p,n,size,colour,replaced,interiorShape,records(regional,true).values())
  const stepped=stepPages[key]
  if(stepped)apply(stepped,p,n,size,colour,replaced,interiorShape,stepped[2])
}

function apply(page,p,n,size,colour,replaced,digest,spans){
  if(!page||n!==page[0]||size!==page[1])return
  for(const {first,count,shape,tone,prior} of spans||records(page).values()){
    const end=first+count
    if(end>n||replaced?.some(row=>row.first<end&&row.end>first))continue
    if(digest(p,n,first,count)!==shape)continue
    for(let k=first;k<end;k++){
      const j=k*4
      if((colour[j+3]&31)!==19)continue
      if(prior!=null&&(colour[j]<<16|colour[j+1]<<8|colour[j+2])!==prior)continue
      colour[j]=tone>>16
      colour[j+1]=tone>>8&255
      colour[j+2]=tone
    }
  }
}
