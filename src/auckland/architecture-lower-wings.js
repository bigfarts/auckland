// Direct skyline plans whose source height resolves to a different
// building or part of the same complex. Both views retain the original
// plan, grade, tint and use. See scripts/auckland/lower-wings.md.
import {structureStamp} from './architecture-plan-stamp.js'

const wings={
  '1_-2':[
    {
      source:[3972874,[4816,11735,4712,12017,4642,11992,4746,11709],35,501,501,13290441,3,16,0,'SO/ Auckland',[],[]],
      skyline:12040374,
      adjacent:[[3972876,3210927641,648,648,16]],
      wall:96,storeys:3,
      levels:[
        [134,[4807,11756,4711,12015,4644,11990,4740,11731]],
        [153,[4805,11757,4771,11848,4707,11824,4740,11733]],
        [153,[4744,11923,4711,12013,4646,11989,4679,11899]]
      ],
      // Common pitch of the two upper roofs in viewer coordinates.
      plane:[153,1681.6,-1226.5,19.845,.11979,.04169]
    }
  ]
}

const covers=new Map(Object.values(wings).flat().filter(w=>w.plane).map(w=>[w.source[0],w]))
export function wingCover(r){
  const w=covers.get(r[0])
  return w&&r[3]===w.wall&&structureStamp(r)===structureStamp(w.source)&&
    JSON.stringify(r[10])===JSON.stringify(w.levels)?w.plane:null
}

// Close the small vertical returns above a level eave. The LAZ fit
// includes the fall across each roof as well as between the two runs.
export function wingRoof(b,m,ring,h,wall,colour){
  const plane=wingCover(m.r)
  if(!plane||Math.abs(h*10-plane[0])>.01||ring.length!==4)return false
  const [,u,v,y,c,s]=plane
  const points=ring.map(([x,z])=>[x,y+c*(x-u)+s*(z-v),z])
  if(points.some(q=>q[1]<=wall||q[1]-wall>2))return false
  for(let k=0;k<4;k++){
    const a=points[k],d=points[(k+1)%4]
    b.face('paint',colour,[a[0],wall-.01,a[2]],[d[0],wall-.01,d[2]],d,a)
  }
  b.face('roof',colour,...points,points.flatMap(([x,,z])=>
    [(z-v)*.944-(x-u)*.33,(x-u)*.944+(z-v)*.33]))
  return true
}

export function lowerWings(i,j,rows,sky=false){
  const entries=wings[i+'_'+j]
  if(!entries)return
  for(const {source,skyline,adjacent,wall,storeys,levels} of entries){
    const k=rows.findIndex(q=>q[0]===source[0])
    if(k<0)continue
    const r=rows[k],before=source.slice()
    if(sky)before[5]=skyline
    if(JSON.stringify(r)!==JSON.stringify(before))continue
    if(adjacent?.some(([id,stamp,eave,peak,count])=>{
      const other=rows.find(q=>q[0]===id)
      return !other||structureStamp(other)!==stamp||other[3]!==eave||
        other[4]!==peak||other[7]!==count
    }))continue
    const q=r.slice()
    q[3]=q[4]=wall
    q[7]=storeys
    q[8]=0
    if(levels)q[10]=levels.map(([h,ring])=>[h,ring.slice()])
    rows[k]=q
  }
}
