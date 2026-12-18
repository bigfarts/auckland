// The archived vectors store paired coordinates in 5 cm units relative
// to a 1,200 m page. Preserve the exact width, all mapped junctions and
// the original node order. A changed survey is authoritative and skips
// the adjustment. Shared segments on adjacent pages get the same knots.
import {landings} from './vegetation-landings.js'

const pages=new Map()
for(const row of landings){
  const [,,x,z]=row
  for(let i=Math.floor((x-2400)/24000);i<=Math.floor((x+2400)/24000);i++)
    for(let j=Math.floor((z-2400)/24000);j<=Math.floor((z+2400)/24000);j++){
      const key=i*65536+j
      let page=pages.get(key)
      if(!page)pages.set(key,page=new Map())
      let list=page.get(row[0])
      if(!list)page.set(row[0],list=[])
      list.push(row)
    }
}

export function fitSurveyLandings(roads,i,j){
  const page=pages.get(i*65536+j)
  if(!page)return
  const x=i*24000,z=j*24000
  for(const [id,k,width,,flags,,,p] of roads){
    if(k!==12||flags&6)continue
    const list=page.get(id)
    if(!list)continue
    for(let n=p.length-4;n>=0;n-=2)
      for(const [,w,ax,az,bx,bz,x1,z1,x2,z2] of list){
        if(width!==w||x+p[n]!==ax||z+p[n+1]!==az||x+p[n+2]!==bx||z+p[n+3]!==bz)continue
        p.splice(n+2,0,x1-x,z1-z,x2-x,z2-z)
        break
      }
  }
}
