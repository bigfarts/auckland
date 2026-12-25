// Freestanding steel bins. Signed survey centres stay independent of the
// offsets in old roof outlines. The twin drums share a loading building.
import {bins} from './architecture-silo-data.js'
import {bins as grain} from './architecture-grain-data.js'
import {shapeHash} from './architecture-clearance.js'
import {pitchStamp} from './architecture-hips.js'

export const siloSites={}
const cases=new Map()
const axis=-1.2206
const boot=[[-14.46,-3.12],[-14.46,3.12],[-8.88,3.12],[-8.88,6.18],
  [8.82,6.18],[8.82,-5.58],[-8.88,-5.58],[-8.88,-3.12]]
for(const [key,page] of Object.entries({...bins,...grain})){
  const {origin:[x,z],rings,warehouse,original}=page
  const [i,j]=key.split('_').map(Number)
  const angle=page.grounded?-.4073:i===2?axis:i===0?.638:.665
  const rows=new Map(),added=[]
  siloSites[key]={...page,rows,added}
  function point(X,Z){
    return [Math.round((X-1200*i)*10),Math.round((Z-1200*j)*10)]
  }
  for(const [id,...cm] of rings){
    const [u,v,r,lip,peak,neck,start,end]=cm.map(v=>v*.01)
    const base=original.find(q=>q[0]===id)?.[2]??102
    const spec={port:i===2,x:x+u,z:z+v,angle,r,lip,peak,neck,start,end,base:base*.1,
      lift:page.grounded?null:i===2?(neck?10.44:10.63):i===0?(r<3?13.27:16.82):53.72}
    if(page.grounded)Object.assign(spec,{grounded:true,power:1,family:0,
      tint:r>6?0xb9c4c6:0xb5c0c1,wall:0xabb4b7})
    if(rows.has(id)){
      const first=cases.get(id)
      spec.mate=first
      spec.x=(spec.x+first.x)*.5
      spec.z=(spec.z+first.z)*.5
      spec.twin={...spec,x:x+u,z:z+v,mate:null}
    }
    const path=spec.mate?boot.flatMap(([a,b])=>point(spec.x+a*Math.cos(angle)-b*Math.sin(angle),
      spec.z+a*Math.sin(angle)+b*Math.cos(angle))):Array.from({length:24},(_,k)=>{
        const theta=k*Math.PI/12
        return point(spec.x+r*Math.cos(theta),spec.z-r*Math.sin(theta))
      }).flat()
    const row=[id,path,base,Math.round(lip*10)-base,Math.round(peak*10)-base,spec.tint??0xe1e0d9,6,1,0]
    rows.set(id,row)
    if(id<0)added.push(row)
    cases.set(id,{...spec,stamp:pitchStamp(row)})
  }
  if(warehouse){
    const revised=warehouse.slice()
    revised[1]=warehouse[1].slice()
    revised[1].splice(32,4,...page.wall)
    rows.set(warehouse[0],revised)
  }
}

export function siloSurvey(r){
  const q=cases.get(r?.[0])
  if(q&&r.length===9&&pitchStamp(r)===q.stamp)return q
}

function matches(site,r,stamp){
  if(!r||r[10]?.length)return false
  const plant=site.warehouse?.[0]===r[0]
  if(!plant)return r.length===9&&pitchStamp(r)===stamp
  // Workers may deserialize the bare sheet without its separate roof page.
  if(r[9]!==site.warehouse[9]||r.length>14)return false
  return pitchStamp(r)===(r.length<13?pitchStamp(site.warehouse.slice(0,12)):stamp)
}

// Apply only complete sites. Added rings have reserved survey IDs and do
// not claim an absent LINZ feature. A reloaded page is a no-op.
export function applySilos(i,j,rows){
  const site=siloSites[i+'_'+j]
  if(!site||site.added.some(r=>rows.some(q=>q[0]===r[0])))return
  const change=[]
  for(const [id,stamp] of site.original){
    const index=rows.findIndex(r=>r[0]===id)
    if(!matches(site,rows[index],stamp))return
    const revised=site.rows.get(id)
    const next=id===site.warehouse?.[0]?rows[index].slice():revised.slice()
    next[1]=revised[1].slice()
    change.push([index,next])
  }
  for(const [index,next] of change)rows[index]=next
  for(const r of site.added)rows.push([r[0],r[1].slice(),...r.slice(2)])
}

// Some bins are present on the direct skyline page beside packed neighbours.
export function siloDirect(i,j,rows){
  const site=siloSites[i+'_'+j]
  if(site)for(const [id,stamp,,first] of site.original){
    if(first!=null)continue
    const k=rows.findIndex(q=>q[0]===id)
    if(matches(site,rows[k],stamp))rows[k]=site.rows.get(id).slice()
  }
}

export function siloRanges(i,j,p,n,size,prior){
  const site=siloSites[i+'_'+j]
  if(site?.n!==n||site.size!==size)return prior
  const records=[]
  for(const [id,,,first,count,digest] of site.original){
    if(first==null)continue
    const end=first+count
    if(first<0||end>n||shapeHash(p,n,first,count)!==digest||
      prior?.some(q=>q.first<end&&q.end>first))return prior
    const q={first,end,r:site.rows.get(id)}
    if(id===site.warehouse?.[0])q.parts=site.added
    records.push(q)
  }
  return [...prior??[],...records].sort((a,b)=>a.first-b.first)
}
