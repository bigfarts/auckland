// A low commercial roof and an attached taller wing can look like a
// single broad hip when sampled as one height range. Restore both levels
// only on independently matched walking sheets and historical silhouettes.
import {warehouseRanges} from './architecture-warehouse-data.js'
import {roofPages as generated} from './roof-levels-data.js'
import {pakurangaRoof} from './roof-pakuranga.js'
import {shapeHash} from './architecture-clearance.js'

// Retain separately fitted public works while the survey still uses
// the original pages. Give a newer generated sheet precedence.
export const roofPages={'8_5':pakurangaRoof,...generated}

export function roofIdentity(r){
  const code=JSON.stringify([r.slice(0,9),r[9]||'',r[13]||null])
  let h=2166136261
  for(let k=0;k<code.length;k++)h=Math.imul(h^code.charCodeAt(k),16777619)
  return h>>>0
}

export function applyRoofLevels(i,j,buildings){
  const key=i+'_'+j,page=roofPages[key],wings=warehouseRanges[key]
  if(!page&&!wings)return
  const updates=new Map()
  if(page)for(let k=2;k<page.length;k++)updates.set(page[k][0],page[k])
  // Reuse the upper contours already registered on the skyline.
  // The fifth range field identifies the unchanged walking record.
  if(wings)for(let k=2;k<wings.length;k++){
    const [,,,shape,source]=wings[k],id=shape[0]
    if(!updates.has(id))updates.set(id,[id,source,null,0,0,0,shape])
  }
  for(const r of buildings){
    const change=updates.get(r[0])
    if(!change||r[10]?.length||r[11]?.length||r[12]?.length||r[14]?.length||
       roofIdentity(r)!==change[1])continue
    const units=change[2],shape=change[6]
    r[9]??=''
    r[10]??=[]
    r[11]??=[]
    if(shape){
      r[3]=r[4]=shape[3]
      r[8]=0
      r[10]=shape[10].map(([y,path])=>[y,path.slice()])
    }
    if(units)r[13]=r[13]?[...r[13],...units.slice(1)]:units.slice()
  }
}

// Keep the visual survey aligned to its exact suffix. A roof may already
// have had older plant, so never address the additions by absolute index.
export function coverTypes(sheet,r){
  const plant=r[13]
  if(!sheet||!plant||plant.length<16)return ''
  const page=roofPages[sheet.x/1200+'_'+sheet.z/1200]
  const change=page?.find((v,k)=>k>1&&v[0]===r[0])
  if(!change?.[8])return ''
  const units=change[2],start=plant.length-units.length
  if(start<0||start%5||units[0]!==plant[0])return ''
  for(let k=1;k<units.length;k++)if(plant[start+k]!==units[k])return ''
  return change[8].padStart((plant.length-1)/5,'.')
}

export function splitLevel(sheet,row){
  if(!sheet||!row[10]?.length||row[8])return false
  const key=sheet.x/1200+'_'+sheet.z/1200
  const same=q=>q?.[0]===row[0]&&q[3]===row[3]&&q[10].length===row[10].length&&
    q[10].every(([h],i)=>h===row[10][i][0])
  return roofPages[key]?.some((entry,k)=>k>1&&same(entry[6]))||
    warehouseRanges[key]?.some((entry,k)=>k>1&&same(entry[3]))
}

// The source worker appends all replacement spans in one batch. If a
// page was freshly packed, or another correction already owns the old
// vertices, keep its current roof. No second envelope is introduced.
export function oldRoofLevels(i,j,p,n,size,prior){
  const page=roofPages[i+'_'+j]
  if(!page||page[0]!==n||page[1]!==size)return prior
  let rows
  for(let k=2;k<page.length;k++){
    const [,,,first,count,hash,r]=page[k]
    if(!count||first+count>n||shapeHash(p,n,first,count)!==hash)continue
    const end=first+count
    if(prior?.some(q=>q.first<end&&q.end>first))continue
    rows??=prior?.slice()||[]
    rows.push({first,end,r})
  }
  return rows?rows.sort((a,b)=>a.first-b.first):prior
}
