// Rectangular roof sections above existing, unmodified wall coordinates.
// Both distance requests validate their own archived source. Neither
// depends on the other having finished or even been requested.
import {partyGables} from './architecture-party-gables.js'
import {linkedSteps} from './architecture-linked-steps.js'
import {dualSteps} from './architecture-dual-steps.js'
import {gradedPages} from './architecture-graded-data.js'
import {asymmetricPages} from './architecture-asymmetric-data.js'
import {elevatedPages} from './architecture-upper-data.js'
import {steppedPages} from './architecture-stepped-data.js'
import {pitchStamp} from './architecture-hips.js'
import {corners} from './architecture-rings.js'

const bound=new WeakMap()

// Infer each shared step from the two adjacent rectangles. The exposed
// face points towards the low side, (dw,-du) in the local frame.
function contact(joints,i,j,[x,u,z,w],[a,c,b,d]){
  const l=Math.max(x,a),r=Math.min(u,c),p=Math.max(z,b),q=Math.min(w,d)
  if(q>p){
    if(u===a)joints.push([i,j,u,p,u,q])
    if(x===c)joints.push([i,j,x,q,x,p])
  }
  if(r>l){
    if(w===b)joints.push([i,j,r,w,l,w])
    if(z===d)joints.push([i,j,l,z,r,z])
  }
}

export function steppedRows(i,j,source){
  const key=i+'_'+j
  const primary=source??steppedPages[key],extra=source==null&&elevatedPages[key]
  const other=source==null&&asymmetricPages[key]
  const grade=source==null&&gradedPages[key]
  const dual=source==null&&dualSteps[key]
  if(!primary&&!extra&&!other&&!grade&&!dual)return
  const data=(primary?atob(primary):'')+(extra?atob(extra):'')+(other?atob(other):'')+
    (grade?atob(grade):'')+(dual?atob(dual):'')
  let at=0
  const byte=()=>data.charCodeAt(at++)
  const short=()=>(byte()|byte()<<8)<<16>>16
  const word=()=>((short()&65535)|short()<<16)>>>0
  const rows=new Map()
  while(at<data.length){
    const id=word(),x=short(),z=short(),base=short(),stamp=word(),packed=word()
    const wall=byte(),peak=byte(),flags=byte(),angle=short()*Math.PI/18000
    const kind=1+(flags&1),n=1+(flags>>1&1),shape=flags>>2&3,implicit=flags>>4&1,shortStep=!!(flags&32)
    const graded=!!(flags&64)
    const origin=[i*1200+x*.1,j*1200+z*.1,Math.cos(angle),Math.sin(angle)]
    const planes=Array.from({length:byte()},()=>Array.from({length:byte()},
      ()=>[short()*.001,short()*.001,short()*.001]))
    const roofs=Array.from({length:byte()},()=>{
      const k=byte(),box=[short()*.01,short()*.01,short()*.01,short()*.01]
      return [box,planes[k]]
    })
    const joints=[]
    // Graded records order each touching pair from highest to lowest.
    // Old records only describe contacts with the single raised section.
    for(let a=0;a<roofs.length;a++){
      if(!graded&&roofs[a][1]!==planes[0])continue
      for(let b=graded?a+1:0;b<roofs.length;b++)if(roofs[b][1]!==roofs[a][1])
        contact(joints,a,b,roofs[a][0],roofs[b][0])
    }
    const sections={base:origin,levels:2,roofs,joints}
    rows.set(id,{id,key:x*32768+z,base,stamp,packed,wall,peak,kind,n,shape,implicit,shortStep,graded,sections})
  }
  return rows
}

// Preserve a continuous eave on a single plane set, even where the
// footprint required several adjacent spans. Split only at real jumps.
function coverage(s,r,{base:[x,z,c,d],roofs}){
  const points=corners(r[1],s).map(([u,v])=>[c*(u-x)+d*(v-z),d*(u-x)-c*(v-z)])
  return points.map(([a,b],index)=>{
    const [u,w]=points[(index+1)%points.length]
    const hits=[]
    for(let t=0;t<roofs.length;t++){
      const [l,h,p,q]=roofs[t][0]
      if(Math.min(a,u)<=h&&Math.max(a,u)>=l&&Math.min(b,w)<=q&&Math.max(b,w)>=p)hits.push(t)
    }
    return hits.length&&hits.every(k=>roofs[k][1]===roofs[hits[0]][1])?hits[0]:hits
  })
}

const matches=(r,stamp)=>!r[9]&&!r[10]?.length&&!r[14]?.length&&pitchStamp(r)===stamp

export function bindStep(s,r,q,far=false){
  if(!q||r[0]!==q.id||!far&&!matches(r,q.stamp))return
  const edge=q.edge??coverage(s,r,q.sections)
  if(edge.some(part=>Array.isArray(part)&&!part.length))return
  const model={id:q.id,r,edge,sections:q.sections,volumes:true,stepped:true,graded:q.graded,shortStep:q.shortStep}
  bound.set(r,{stamp:far?null:q.stamp,model})
}

export function storeySurvey(r){
  const record=bound.get(r)
  if(record&&(record.stamp===null||r[0]===record.model.id&&matches(r,record.stamp)))
    return record.model
}

export function storeyRows(i,j){
  const page=steppedRows(i,j),rows=partyGables(i,j)
  if(rows&&page)for(const [id,q] of rows)if(!page.has(id))page.set(id,q)
  const review=linkedSteps[i+'_'+j]
  if(!review)return page??rows
  // The general surface survey takes precedence if it acquires a
  // building previously seen only from the street and point cloud.
  const combined=page??new Map(rows)
  for(const q of review)if(!combined.has(q.id))combined.set(q.id,q)
  return combined
}

export function applyStoreys(i,j,buildings){
  const page=storeyRows(i,j)
  if(!page)return
  const s={x:i*1200,z:j*1200}
  for(const r of buildings)if(page.has(r[0]))bindStep(s,r,page.get(r[0]))
}
