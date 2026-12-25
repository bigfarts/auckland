// One closed vessel per active plan. Keep original rings on small tanks
// where a 1 m cell cannot resolve an offset. Larger moves use the whole
// circumference and the source diameter, independent of roof brightness.
import {hockeyTanks,installHockeyTanks} from './architecture-hockey-tanks.js'
import {tankPages} from './architecture-tank-data.js'
import {pitchStamp} from './architecture-hips.js'
import {shapeHash} from './architecture-clearance.js'

const byID=new Map()
export function tankRecord(row,old){
  const [id,,base,,u,v,r,lip,peak,kind,tint]=row
  const count=Math.min(64,Math.max(16,4*Math.ceil(Math.sqrt(r*.01)*3)))
  const path=old&&(kind&16)?old[1]:Array.from({length:count},(_,k)=>{
    const a=k*Math.PI*2/count
    return [Math.round((u+r*Math.cos(a))*.1),Math.round((v-r*Math.sin(a))*.1)]
  }).flat()
  const next=[id,path,base,Math.round(lip*.1)-base,Math.round(peak*.1)-base,tint,6,1,0]
  if(row[15])next.push(row[15])
  return next
}

function remember(i,j,row,index=byID){
  const [id,,base,,u,v,r,lip,peak,kind,tint]=row
  const far=tankRecord(row)
  const fit={x:i*1200+u*.01,z:j*1200+v*.01,r:r*.01,lip:lip*.01,peak:peak*.01,base:base*.1,
    power:kind&3,family:(kind>>2)&3,tint,row,far,skyStamp:pitchStamp(far)}
  index.set(id,fit)
  return fit
}
for(const key of Object.keys(tankPages)){
  const [i,j]=key.split('_').map(Number)
  for(const row of tankPages[key][2])remember(i,j,row)
}

const measured=new Map()
for(const row of hockeyTanks){
  const fit=remember(-4,-11,row,measured)
  fit.cover=row[11].map(angle=>(angle+81.26944)*Math.PI/180)
}
export function serviceTanks(s){return installHockeyTanks(s,measured)}

export function tankSurvey(r){
  const revised=measured.get(r?.[0])
  if(revised&&r.length===9&&r[5]===revised.tint&&pitchStamp(r)===revised.skyStamp)return revised
  const q=byID.get(r?.[0])
  if(!q||r.length>10||r[5]!==q.tint||r[9]!==q.far[9])return
  const stamp=pitchStamp(r)
  if(stamp===q.row[11]||stamp===q.skyStamp)return q
}

export function applyTanks(i,j,rows){
  const page=tankPages[i+'_'+j]
  if(!page)return
  for(const row of page[2]){
    const index=rows.findIndex(q=>q[0]===row[0])
    const r=rows[index]
    if(!r||r[5]!==row[3]||(r[9]||'')!==(row[15]||'')||r[10]?.length||r[11]?.length||
      r[13]?.length&&!row[17]||r.length>14)continue
    const stamp=pitchStamp(r)
    if(stamp!==row[1]&&(r[12]?.length||r[13]?.length||stamp!==row[16]))continue
    const next=tankRecord(row,r)
    if(pitchStamp(next)===row[11])rows[index]=next
  }
}

export function tankRanges(i,j,p,n,size,prior){
  const page=tankPages[i+'_'+j]
  if(!page||page[0]!==n||page[1]!==size)return prior
  let edited
  for(const row of page[2]){
    const first=row[12],count=row[13],end=first+count
    if(first==null||first<0||!count||end>n||shapeHash(p,n,first,count)!==row[14]||
      (edited||prior)?.some(q=>q.first<end&&q.end>first))continue
    edited??=prior?.slice()||[]
    edited.push({first,end,r:byID.get(row[0]).far})
  }
  return edited?edited.sort((a,b)=>a.first-b.first):prior
}
