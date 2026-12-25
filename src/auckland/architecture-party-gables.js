// The opposing notches on a staggered terrace are shared party lines.
// The outer chords are always the original, directed survey edges.
import {partyPages} from './architecture-party-data.js'

export function partyGables(i,j,rows=partyPages[i+'_'+j]){
  if(!rows)return
  const result=new Map()
  for(const [id,stamp,packed,[base,wall,peak,kind,n,shape,explicit],ring,plates] of rows){
    const [x,z]=ring,origin=[i*1200+x*.1,j*1200+z*.1,1,0]
    const points=[]
    for(let l=0;l<ring.length;l+=2)points.push([(ring[l]-x)*.1,(z-ring[l+1])*.1])
    const count=points.length,edge=new Array(count),joints=[],roofs=[],grade=[]
    for(const [k,[a,b,c,d,p,q,s,t,h]] of plates.entries()){
      const boundary=[],exterior=[]
      function wallRun(u,v){
        for(let l=u;;l=(l+1)%count){
          boundary.push(points[l])
          if(l===v)break
          edge[l]=k
          exterior.push([points[l],points[(l+1)%count]])
        }
      }
      wallRun(a,b)
      wallRun(c,d)
      if(!k){edge[d]=k;exterior.push([points[d],points[a]])}
      if(k+1===plates.length){edge[b]=k;exterior.push([points[b],points[c]])}
      else{
        // Adjacent pitches can cross between the two eaves. The
        // junction clipper keeps only positive height on each side.
        joints.push([k,k+1,...points[b],...points[c]],[k+1,k,...points[c],...points[b]])
      }
      const u=s*.0001,v=t*.0001
      const planes=[[p*.001,u,v],[q*.001,-u,-v]]
      roofs.push([null,planes,boundary,exterior])
      grade.push(h*.01)
    }
    const sections={base:origin,levels:n,roofs,joints,grade}
    result.set(id,{id,key:x*32768+z,base,stamp,packed,wall,peak,kind,n,shape,
      implicit:!explicit,edge,sections})
  }
  return result
}
