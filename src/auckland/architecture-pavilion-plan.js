// A replacement retains the original building ID. Verify the prior
// use, original survey, public-space boundary and other buildings before
// fitting a measured pavilion. A changed site keeps its own geometry.
import {structureStamp} from './architecture-plan-stamp.js'
import {pathBounds,within} from './world-math.js'
import {padStamp} from './architecture-paving.js'
import {pavilionPages,marketHost} from './architecture-pavilion-data.js'

const records=new Map()
for(const page of Object.values(pavilionPages))for(const site of page.sites)records.set(site.r[0],site)

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)

export function pavilionSurvey(r){
  const site=records.get(r[0])
  if(site&&structureStamp(r)===site.stamp&&same(r.slice(2),site.r.slice(2)))return site
}

function source(r,site){
  if(!r||r[0]!==site.r[0]||structureStamp(r)!==site.before)return false
  // A coarse sheet can be unpacked without the separate roof payload.
  const coarse=site.awning?.glazed?r.length===9:r.length===10
  const fields=coarse&&site.original[10]?.length?site.original.slice(0,r.length-2):site.original
  return same(r.slice(2),fields)
}

function placement(objects,site){
  const bounds=pathBounds(site.r[1],.1)
  for(const r of objects.b){
    if(r[0]===site.r[0])continue
    const p=pathBounds(r[1],.1)
    if(p.a>=bounds.c+1||p.b>=bounds.d+1||p.c<=bounds.a-1||p.d<=bounds.b-1)continue
    const match=r[0]===site.neighbour?.[0]?site.neighbour:site.host
    if(r[0]!==match?.[0]||structureStamp(r)!==match[1])return false
  }
  if(site.host&&!objects.b.some(r=>r[0]===site.host[0]&&structureStamp(r)===site.host[1]))return false
  if(site.neighbour&&!objects.b.some(r=>r[0]===site.neighbour[0]&&structureStamp(r)===site.neighbour[1]))return false
  return !objects.d?.some(([x,z])=>within(site.r[1],x,z,.1))
}

export function applyPavilions(i,j,objects){
  const page=pavilionPages[i+'_'+j]
  if(!page)return
  for(const site of page.sites){
    const k=objects.b.findIndex(r=>r[0]===site.r[0])
    if(!source(objects.b[k],site)||!objects.a?.some(a=>padStamp(a)===site.pad))continue
    if(placement(objects,site))objects.b[k]=structuredClone(site.r)
  }
}

// Replacing an existing correction is safe only for an exact previous
// match. A newly surveyed span has to be free. applyRanges checks the
// original page dimensions and the packed positions independently.
export function pavilionRanges(i,j,prior){
  const page=pavilionPages[i+'_'+j]
  if(!page)return
  const ranges=page.size.slice()
  for(const site of page.sites){
    const [first,count]=site.span,end=first+count
    const old=prior?.find(q=>q.first<end&&q.end>first)
    if(site.prior){
      if(!old||old.first!==first||old.end!==end||old.parts||!source(old.r,site))continue
    }else if(old)continue
    ranges.push([...site.span,site.r])
    if(site.host?.[0]===marketHost.r[0]){
      const [start,length]=marketHost.span
      if(!prior?.some(q=>q.first<start+length&&q.end>start))ranges.push([...marketHost.span,marketHost.r])
    }
  }
  return ranges
}
