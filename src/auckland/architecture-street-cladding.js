// Each measurement belongs to one oriented exterior wall. An address or a
// parallel edge cannot carry that observation around a corner or to a wing.
import {structureStamp} from './architecture-plan-stamp.js'
import {streetCladding} from './architecture-street-cladding-data.js'

const byHouse=new Map(),byCell=new Map()
function survey(raw){
  const [x,z,u,v,spans]=raw
  let last=0,centre,red=0,green=0,blue=0
  const bands=[]
  for(const [end,kind,body,mm] of spans){
    const brick=kind==='b'
    const finish={body,brick,material:brick?'archBrick':'siding',wallCourse:mm*.001}
    if(last<=500&&end>500)centre=finish
    const weight=(end-last)*.001
    red+=weight*(body>>16)
    green+=weight*(body>>8&255)
    blue+=weight*(body&255)
    bands.push({end:end*.001,finish})
    last=end
  }
  const tone=(Math.round(red)<<16)|(Math.round(green)<<8)|Math.round(blue)
  return {x:x*.1,z:z*.1,u:u*.1,v:v*.1,tone,centre,bands,gable:spans[0][1]==='g'}
}

for(const [id,stamp,i,j,salt,raw] of streetCladding){
  const walls=raw.map(survey)
  byHouse.set(id,{stamp,walls})
  const key=i*65536+j
  if(!byCell.has(key))byCell.set(key,[])
  byCell.get(key).push({salt,walls,x:Math.floor(i/20)*1200+600,z:Math.floor(j/20)*1200+600})
}

export function measuredSides(m){
  const row=byHouse.get(m.id)
  if(row&&structureStamp(m.r)===row.stamp)return row.walls
}

function face(sides,x,z,u,v,tolerance){
  for(const q of sides){
    if(Math.abs(q.x-x)<tolerance&&Math.abs(q.z-z)<tolerance&&
       Math.abs(q.u-u)<tolerance&&Math.abs(q.v-v)<tolerance)return q
  }
}

// Keep the original palette available to the next wall and the roof. A
// gable-only reading cannot paint an obscured ground floor or garage.
export function sideFinish(sides,e,base){
  const q=face(sides,e.x,e.z,e.u,e.v,.002)
  if(!q)return
  const p={...base,...q.centre}
  if(q.gable)return {gable:p}
  if(q.bands.length>1){
    p.claddingBands=q.bands.map(({end,finish})=>({end,paint:{...base,...finish}}))
    p.shellTone=q.tone
  }
  return {wall:p,gable:p}
}

// Legacy panoramas use absolute floats. AKV2 positions are signed 1/32 m
// from the sheet centre. Verify the tenant in the owner cell and both end
// points of a domestic quad before replacing its single distant tone.
export function measuredShell(city,k,salt){
  const j=k>>1
  const rows=byCell.get(city.owner[j]*65536+city.owner[j+1])
  if(!rows)return
  const p=city.position,t=k/4*3
  if(!p||t+5>=p.length)return
  const packed=p instanceof Int16Array
  for(const row of rows){
    if(row.salt!==salt)continue
    const q=packed?face(row.walls,row.x+p[t]/32,row.z+p[t+2]/32,row.x+p[t+3]/32,row.z+p[t+5]/32,.018):
      face(row.walls,p[t],p[t+2],p[t+3],p[t+5],.002)
    if(q&&!q.gable)return q.tone
  }
}
