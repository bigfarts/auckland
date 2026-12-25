// One entry per surveyed metre and quality phase. Only consulted by the
// incidental understory pass, never from measured trees or signed beds.
import {openShrubs} from './vegetation-bank-shrubs-data.js'

const cache=new WeakMap()
function roots(sheet){
  if(cache.has(sheet))return cache.get(sheet)
  const text=openShrubs[sheet.x/1200+'_'+sheet.z/1200]
  const bytes=text?atob(text):''
  const records=new Uint32Array(bytes.length/3)
  for(let i=0,j=0;i<bytes.length;i+=3,j++)
    records[j]=bytes.charCodeAt(i)+256*bytes.charCodeAt(i+1)+65536*bytes.charCodeAt(i+2)
  cache.set(sheet,records)
  return records
}

// A large first return in the same 4 m cell can belong to the next tree.
// Require the exact 1 m seed pixel and phase that passed the surface test.
export function openRoot(site,t,x,z){
  if(t.h<1.4||t.fittedAxes||t.trim||t.deck||t.dx||t.dz)return
  const tile=site.world.at(x,z)
  if(!tile)return
  const records=roots(tile)
  const pixel=Math.floor(x-tile.x)+1200*Math.floor(z-tile.z)
  const target=pixel*8+(site.block.quality?0:4)
  let lo=0,hi=records.length
  while(lo<hi){
    const mid=(lo+hi)>>>1
    if(records[mid]<target)lo=mid+1
    else hi=mid
  }
  if(lo<records.length&&records[lo]<target+4){
    const jobs=site.lowRoots??=[]
    jobs.push(t,records[lo]-target)
  }
}

// Reserve the old clearance until all garden and verge planting is done.
// Keep its slot, key and ground contact. The low grass is an estimate,
// not a species identification from the survey.
export function lowGrowth(site){
  const jobs=site.lowRoots
  if(!jobs)return
  for(let i=0;i<jobs.length;i+=2){
    const t=jobs[i]
    t.form='fescue'
    t.h=.117+.042*jobs[i+1]
    t.rx=t.h*(.79+(t.key%7)*.061)
    t.rz=t.h*(.73+((t.key>>>6)%7)*.048)
  }
}
