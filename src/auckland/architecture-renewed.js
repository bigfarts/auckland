// A replacement is a whole site. Validate all previous footprints or
// leave every one intact. The corrected homes keep their own mapped IDs.
// Walking sheets and AKV2 pages arrive separately and check their own data.
import {canopyCRC as positionCRC} from './canopy-changes.js'
import {renewedPages} from './architecture-renewed-data.js'
import {residualPages} from './architecture-residual-data.js'
import {neighboursPages} from './architecture-neighbours-data.js'
import {passagePages} from './architecture-passage-data.js'
import {passageStamp,bindPassageStep} from './architecture-passage-stamp.js'
import {applyFlatSheds} from './architecture-eaves.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {shapeHash} from './architecture-clearance.js'
import {readRegistration} from './architecture-infill.js'

export function originalStamp(r){
  if(!r||r.length!==9)return
  let h=structureStamp(r)
  for(let k=3;k<9;k++)h=Math.imul(h^r[k],16777619)
  return h>>>0
}

// A completely unrepresented building has no old ID to test. Pin the
// whole footprint inventory for additions while allowing new roof details.
export function inventory(rows){
  let h=2166136261
  for(const r of rows){
    h=Math.imul(h^r[0],16777619)
    h=Math.imul(h^structureStamp(r),16777619)
  }
  return h>>>0
}

// An early mapped home replaced by a materially different development
// is stronger age evidence than the style of its older neighbours.
const developments=new WeakSet()
export function newDevelopment(r){
  return developments.has(r)
}

const cache=new Map()
function page(source){
  if(!source)return
  if(!cache.has(source)){
    if(cache.size>=24)cache.delete(cache.keys().next().value)
    cache.set(source,readRegistration(source))
  }
  return cache.get(source)
}

// These replaced lots have their surviving dwellings in the base
// sheet already. Only retire the old pair, together. The two plan
// signatures, named street, neighbours and addresses gate the walk.
// Both unoccupied source spans must also match in the packed page.
const formerCourts={
  '2_-6':[199327,261681,[
    [[3902377,3649964417,97535,66,1870958065,2786128520],
     [3902379,3188691351,97601,107,2257299276,1180572992]],
    [],false,[816877008,2698126077,4162469063]
  ]]
}

export function formerSites(i,j){
  const key=i+'_'+j
  const records=[]
  for(const source of [renewedPages[key],passagePages[key],formerCourts[key]]){
    const data=page(source)
    if(data)for(let k=2;k<data.length;k++)records.push(...data[k][0])
  }
  return records
}

export function installSites(i,j,rows){
  const key=i+'_'+j
  replaceSites(rows,page(renewedPages[key]))
  // Aerial fits are checked against the inventory after mapped changes.
  replaceSites(rows,page(residualPages[key]))
  // Closely spaced houses must still have a measured gap to every
  // existing plan, including those inferred from the aerial imagery.
  replaceSites(rows,page(neighboursPages[key]))
  applyFlatSheds(i,j,rows)
}

// Street replacements depend on the final nearby plans and mapped ways.
// Check all members against this same snapshot before replacing any of them.
export function installPassages(i,j,objects){
  const key=i+'_'+j
  replaceSites(objects.b,page(passagePages[key]),objects)
  replaceSites(objects.b,formerCourts[key],objects)
}

function replaceSites(rows,data,objects){
  if(!data)return
  const source=new Map(rows.map(r=>[r[0],r]))
  const replacements=new Map()
  let extra
  for(let k=2;k<data.length;k++){
    const [previous,houses,recent,stamp]=data[k]
    if(!previous.length&&inventory(rows)!==stamp)continue
    if(previous.some(([id,,,,,stamp])=>originalStamp(source.get(id))!==stamp))continue
    if(houses.some(r=>source.has(r[0])))continue
    if(objects){
      const old=previous.map(([id])=>source.get(id))
      if(passageStamp(objects,old,houses,stamp)!==stamp[2])continue
    }
    for(const [id] of previous)replacements.set(id,[])
    const group=houses.map((r,index)=>{
      const q=copyPlan(r)
      // A page of standalone fits can contain several unrelated sites.
      if(Array.isArray(recent)?recent[index]:recent)developments.add(q)
      return q
    })
    if(previous.length)replacements.set(previous[0][0],group)
    else extra=group
  }
  if(!replacements.size&&!extra)return
  const result=[]
  for(const r of rows){
    const group=replacements.get(r[0])
    if(!group)result.push(r)
    else result.push(...group)
  }
  if(extra)result.push(...extra)
  rows.length=0
  for(const r of result)rows.push(r)
}

function copyPlan(r){
  const q=r.slice(0,9)
  q[1]=q[1].slice()
  const profile=r[10]
  if(profile?.length===6)q.push('',[],[],profile.slice())
  if(profile?.length===5)bindPassageStep(q,profile)
  return q
}

function distant(r){
  const q=copyPlan(r)
  const [tone,...paint]=r[9]
  q[5]=tone
  if(paint.length)q[9]=paint
  return q
}

export function renewOutlook(i,j,p,n,size,prior){
  const key=i+'_'+j
  const current=appendOutlook(page(renewedPages[key]),p,n,size,prior)
  const fits=appendOutlook(page(residualPages[key]),p,n,size,current)
  return appendOutlook(page(neighboursPages[key]),p,n,size,fits)
}

export function passageOutlook(i,j,p,n,size,prior){
  const key=i+'_'+j
  const current=appendOutlook(page(passagePages[key]),p,n,size,prior)
  return appendOutlook(formerCourts[key],p,n,size,current)
}

function appendOutlook(data,p,n,size,prior){
  if(!data||n!==data[0]||size!==data[1])return prior
  let rows
  next:for(let k=2;k<data.length;k++){
    const [previous,houses,,,checksum]=data[k]
    if(!previous.length){
      // No triangle is removed. Only append to the matching city page.
      if(positionCRC(p.subarray(0,n*6))!==checksum)continue
      rows??=prior?.slice()||[]
      rows.push({first:n,end:n,r:distant(houses[0]),parts:houses.slice(1).map(distant)})
      continue
    }
    for(const [,,first,count,digest] of previous){
      const end=first+count
      if(first<0||!count||end>n||shapeHash(p,n,first,count)!==digest||
         prior?.some(q=>q.first<end&&q.end>first))continue next
    }
    // Remove each old span, then append the replacement group only
    // once even when several buildings occupied this part of the site.
    rows??=prior?.slice()||[]
    for(let h=0;h<previous.length;h++){
      const [,,first,count]=previous[h]
      const change={first,end:first+count,r:h===0&&houses.length?distant(houses[0]):null}
      if(h===0&&houses.length>1)change.parts=houses.slice(1).map(distant)
      rows.push(change)
    }
  }
  return rows?rows.sort((a,b)=>a.first-b.first):prior
}
