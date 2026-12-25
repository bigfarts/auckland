import {plateStamp} from './architecture-plate-plan.js'
import {highBayFinish} from './architecture-high-bay.js'
import {shapeHash} from './architecture-clearance.js'
import {supports,supportedRanges} from './architecture-support-data.js'

// A deck height can describe the very top of a core already listed as
// a separate return. Preserve the original plan for the facade and for
// the ground-level openings. Move only the level that carries the plant.
export function supportedTier(r){
  const entry=supports[r[0]]
  if(entry&&plateStamp(r)===entry[0])return entry
}

// The raised east return and the recessed conveyor opening at MainFeeds
// follow the side returns of BB32 1221. The 48 m gallery is suspended
// above the 32 m roof. Keep the western connection to the adjoining plan.
// highBayFinish verifies the entire archived outline, tiers and fittings.
export function millEnvelope(r){
  if(r[0]!==4079174||!highBayFinish(r))return r
  const [[h,base],[top,wall]]=r[10]
  const copy=r.slice()
  copy[10]=[
    [h,[...base.slice(0,28),1402,9530,...base.slice(28)]],
    [top,[...wall.slice(0,10),1331,9668,1321,9643,1407,9609,1379,9539,1402,9530,1378,9471,1355,9480]]
  ]
  return copy
}

export function supportedEnvelope(r){
  const entry=supportedTier(r)
  if(!entry)return millEnvelope(r)
  const slot=entry[1]-1
  const copy=r.slice()
  copy[10]=r[10].slice()
  copy[10][slot]=[entry[2],r[10][slot][1]]
  return copy
}

// The packer compares both generated envelopes vertex by vertex. A
// supported range has identical plan coordinates and triangle indices.
export function packedSupports(i,j,p,n,len,rows,position,uv){
  const page=supportedRanges[i+'_'+j]
  if(!page||page[0]!==n||page[1]!==len)return
  for(let k=2;k<page.length;k++){
    const [first,count,digest,levels,facade]=page[k],end=first+count
    if(end>n||shapeHash(p,n,first,count)!==digest||rows?.some(q=>q.first<end&&q.end>first))continue
    for(let v=first;v<end;v++){
      const y=v*3+1
      for(let a=0;a<levels.length;a+=2)if(position[y]===levels[a]){
        position[y]=levels[a+1]
        break
      }
    }
    for(let a=0;a<facade.length;a+=2)uv[(first+facade[a])*2+1]=facade[a+1]
  }
}
