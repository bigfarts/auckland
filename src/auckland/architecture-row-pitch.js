// A measured section on an ordinary, previously single-rise building.
// Revalidate the original roof height, style, level count and footprint
// before using absolute NZVD2016 centimetres. The same fold plan drives
// the wall returns, roof strips and distant envelope.
import {rowSections,rowRanges} from './architecture-row-pitch-data.js'
import {bayProfile} from './architecture-bay-roof.js'
import {ridgePlan} from './architecture-fold-plan.js'
import {pitchStamp} from './architecture-hips.js'

const rows=new Map(),colours=new Map()
for(const [key,page] of Object.entries(rowSections)){
  for(const record of page)rows.set(record[0],record)
  for(const [,,,r] of rowRanges[key].slice(2))if(r[9])colours.set(r[0],r[9])
}

export function measuredRow(m,skyline=false){
  const record=rows.get(m.id)
  if(!record)return bayProfile(m)
  if(skyline&&Array.isArray(m.r[9])){
    // The panorama carries a saved material where the walk has the
    // original empty name field. Accept only its exact archived palette.
    const tint=colours.get(m.id)
    if(!tint||m.r[9].length!==tint.length||!tint.every((q,k)=>m.r[9][k]===q))return
    const r=m.r.slice()
    r[9]=''
    return rowPitch({...m,r},record)
  }
  return rowPitch(m,record)
}

export function rowPitch(m,record){
  const {r,id}=m
  if(!record||record[0]!==id||r[0]!==id||r[9]||r[10]?.length||r[11]?.length||
     r[12]?.length||r[13]?.length||r[14]?.length||pitchStamp(r)!==record[1])return
  const [,,wall,peak,section]=record
  if(!Number.isInteger(wall)||!Number.isInteger(peak)||section?.length!==5||
     !section.every(Number.isInteger))return
  const [angle,period,shift,short,kind]=section
  if(angle<0||angle>628319||period<3500||period>28500||shift<0||shift>=period||
     (kind===3?short<80||short>=260:kind!==0&&kind!==1||short!==500))return
  if(kind&&r[6]!==6)return
  if(Math.abs(wall-(r[2]+r[3])*10)>55||Math.abs(peak-(r[2]+r[4])*10)>95)return
  const h=ridgePlan(m,wall*.01,peak*.01,section)
  if(h)h.section=section
  return h
}
