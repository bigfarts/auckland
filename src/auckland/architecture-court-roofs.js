// Measured overhead surfaces only. The original outline and every
// courtyard wall, opening and ground-level clearance stay in place.
import {courts} from './architecture-court-roof-data.js'
import {stepStamp} from './architecture-colour.js'
import {shapeHash} from './architecture-clearance.js'
import {surfaceFacets,drawSurveyRoof} from './architecture-roof-survey.js'
import {flashing} from './architecture-crimp.js'
import {edges,eaveCorners} from './roofs.js'

const cache=new WeakMap()
function surface(s,q){
  if(!cache.has(q)){
    const roof=surfaceFacets(s,q.points,q.tri,Math.cos(q.angle),Math.sin(q.angle))
    cache.set(q,{roof,colour:q.colour,wall:q.wall*.1})
  }
  return cache.get(q)
}

export function courtSurfaces({r,s}){
  if(!r[11]?.length||r[12]?.length||r[10]?.length)return
  const page=courts[s.x/1200+'_'+s.z/1200]
  if(!page)return
  const list=[]
  for(const q of page)if(r[0]===q.id&&stepStamp(r)===q.stamp)list.push(surface(s,q))
  return list
}

function roofOverCourt(b,{roof,colour,wall}){
  drawSurveyRoof(b,roof,{colour})
  const {points}=roof,skyline=b.level===3
  const rim=edges(points.map(([x,,z])=>[x,z]))
  eaveCorners(rim)
  // Turn the apron down behind the existing opening. The slight overlap
  // hides its outside edge and keeps it off the inner wall finish.
  const soffit=points.map(([x,y,z],k)=>{
    const [u,v]=rim[k].left
    return [x+u*.038,y-.09,z+v*.038]
  })
  const base=soffit.map(([x,y,z])=>[x,Math.min(wall-.04,y-.05),z])
  const trim=skyline?colour:flashing(colour,false)
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length
    b.face('paint',trim,soffit[i],soffit[j],points[j],points[i])
    b.face('paint',trim,base[i],base[j],soffit[j],soffit[i],null,[.56,.56,.9,.9])
    if(!skyline&&Math.max(soffit[i][1],soffit[j][1])>wall)
      b.face('paint',trim,base[j],base[i],soffit[i],soffit[j],null,[.52,.52,.64,.64])
  }
  if(!skyline)for(const f of roof.faces)
    b.face('paint',colour,...[f.c,f.b,f.a].map(p=>soffit[points.indexOf(p)]),null,null,[.46,.46,.46])
}

export function courtRoofs(b,m){
  const list=courtSurfaces(m)
  if(list)for(const q of list)roofOverCourt(b,q)
}

export function packedCourtRoofs(b,page,s,p,n,size,rows){
  for(const q of page){
    const [vertices,bytes,first,count,digest,i,j]=q.packed
    if(n!==vertices||size!==bytes||rows?.some(r=>r.first<first+count&&r.end>first))continue
    if(shapeHash(p,n,first,count)!==digest)continue
    if(p[6*n+first]!==i||p[7*n+first]!==j)continue
    b.cell(s.x+60*i,s.z+60*j)
    roofOverCourt(b,surface(s,q))
  }
}
