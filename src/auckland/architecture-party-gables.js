// The opposing notches on a staggered terrace are shared party lines.
// The outer chords are always the original, directed survey edges.
import {partyPages} from './architecture-party-data.js'
import {straightPages} from './architecture-straight-roof-data.js'
import {linkedPages} from './architecture-link-roof-data.js'

export function partyGables(i,j,rows){
  if(rows===undefined){
    const key=i+'_'+j,a=partyPages[key],b=linkedPages[key]
    rows=a&&b?[...b,...a]:a??b
    const c=straightPages[key]
    if(c)rows=rows?[...c,...rows]:c
  }
  if(!rows)return
  const result=new Map()
  for(const [id,stamp,packed,[base,wall,peak,kind,n,shape,explicit],ring,plates,cuts] of rows){
    const [x,z]=ring,origin=[i*1200+x*.1,j*1200+z*.1,1,0]
    const points=[]
    for(let l=0;l<ring.length;l+=2)points.push([(ring[l]-x)*.1,(z-ring[l+1])*.1])
    // One or both outside walls can continue beneath several roof
    // heights. Add roof vertices only, keeping entrances on their
    // original edges. Insert from the last side towards the first so
    // each original endpoint is still at its survey index.
    const runs=[]
    if(cuts?.length){
      for(const [side,q] of cuts){
        if(side!==runs.at(-1)?.[0])runs.push([side,[]])
        runs.at(-1)[1].push(q/65535)
      }
      for(let i=runs.length-1;i>=0;i--){
        const [side,t]=runs[i]
        const [u,v]=points[side],[a,b]=points[(side+1)%points.length]
        points.splice(side+1,0,...t.map(k=>[u+(a-u)*k,v+(b-v)*k]))
      }
    }
    const count=points.length,edge=new Array(count),joints=[],roofs=[],grade=[]
    for(const [k,[a,b,c,d,p,q,s,t,h,,l,r,f,g]] of plates.entries()){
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
      // Paired homes can share a hipped roof over the middle block.
      if(l!=null)planes.push([l*.001,f*.0001,g*.0001],[r*.001,-f*.0001,-g*.0001])
      roofs.push([null,planes,boundary,exterior])
      grade.push(h*.01)
    }
    const sections={base:origin,levels:n,roofs,joints,grade}
    if(plates[0][9]){
      sections.storeys=plates.map(q=>q[9])
      sections.levels=Math.max(...sections.storeys)
    }
    if(runs.length)sections.splits={}
    for(const [side,t] of runs){
      const stops=[0,...t,1]
      const run=stops.slice(1).map((b,k)=>[stops[k],b,edge[side+k]])
      sections.splits[side]=run
      edge.splice(side,run.length,null)
    }
    result.set(id,{id,key:x*32768+z,base,stamp,packed,wall,peak,kind,n,shape,
      implicit:!explicit,edge,sections})
  }
  return result
}
