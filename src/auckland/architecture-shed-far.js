// Only unsurveyed, single-storey ancillary roofs. A 2.6 m-wide
// garage often sits beside a tall house or under a mature tree. Where
// the high return would force an implausible gable, retain the eave
// and fit a moderate pitch to the actual shorter roof span.
import {edges,shedHeight} from './roofs.js'
import {shapeHash} from './architecture-clearance.js'
import {applyOutbuilding} from './architecture-service-use.js'

// The early Puhi Huia amenity block follows the adjacent trees. Match
// only its original 54 vertices and rebuild the corrected roof from
// the same footprint used for pedestrians and the surface survey.
export function oldOutbuilding(i,j,p,n,len,prior){
  if(i!==1||j!==1||n!==107347||len!==140517)return prior
  const first=105279,end=first+54
  if(shapeHash(p,n,first,54)!==2100920577||
     prior?.some(row=>first<row.end&&end>row.first))return prior
  const r=[-906971178]
  applyOutbuilding(r)
  if(!r[1])return prior
  return [...prior||[],{first,end,r}].sort((a,b)=>a.first-b.first)
}

// Older packed skyline cells contain the same shape. Recover just its
// small wall ring from the 10 cm survey grid. Strictly require the four
// tagged corners of every one-storey shed side, a closed outline and a
// preceding unmeasured roof. Scale only vertices above the eave. No
// additional draw, index change or loading of the matching street sheet.
export function correctSheds(position,p,n,audit){
  const form=p.subarray(11*n,12*n),row=p.subarray(14*n,15*n)
  let changed=0
  for(let start=form.indexOf(138,3);start>=0;start=form.indexOf(138,start+4)){
    if(form[start-1]!==19||row[start+3]!==60)continue
    const floor=position[3*start+1]
    const wall=position[3*start+10]
    const height=Math.round((wall-floor)*.3125-68.6)
    if(height<21||height>52)continue
    const ring=[]
    let last=start,closed=false
    const x=position[start*3],z=position[start*3+2]
    let minX=x,maxX=x,minZ=z,maxZ=z
    while(last+3<n&&ring.length<48){
      if(form[last]!==138&&form[last]!==146||form[last+1]!==form[last]+32||
        form[last+2]!==form[last]+96||form[last+3]!==form[last]+64||
        position[last*3+1]!==floor||position[last*3+10]!==wall||
        row[last+3]!==60)break
      const u=position[last*3],v=position[last*3+2]
      minX=Math.min(minX,u)
      maxX=Math.max(maxX,u)
      minZ=Math.min(minZ,v)
      maxZ=Math.max(maxZ,v)
      ring.push([Math.round(u*.3125)*.1,Math.round(v*.3125)*.1])
      closed=position[last*3+3]===x&&position[last*3+5]===z
      last+=4
      while(last+3<n&&form[last]===18)last+=4
      if(closed)break
    }
    if(!closed||ring.length<3||last-start>ring.length*28)continue
    // A canopy on another site can precede this roof without any
    // intervening wall tag. Read only whole triangles on this lot.
    let first=start,top=wall
    outer:while(first>=3&&form[first-1]===19&&start-first<411){
      for(let j=first-3;j<first;j++){
        const u=position[j*3],v=position[j*3+2]
        if(form[j]!==19||u<minX-1||u>maxX+1||v<minZ-1||v>maxZ+1||
          p[6*n+j]!==p[6*n+start]||p[7*n+j]!==p[7*n+start])break outer
      }
      for(let j=first-3;j<first;j++)top=Math.max(top,position[j*3+1])
      first-=3
    }
    if(start-first<6||start-first>=411||top-wall>221)continue
    const rise=Math.round((top-wall)*.3125)
    if(rise<24||height+rise<49)continue
    const summit=shedHeight(height,rise,ring,edges(ring))
    if(summit===null)continue
    const scale=32*(summit-height*.1)/(top-wall)
    const drop=top-wall
    let ok=true
    for(let j=first;j<last;j++){
      if(position[j*3+1]-wall>drop||j>=start&&
         (position[j*3]<minX-1||position[j*3]>maxX+1||
          position[j*3+2]<minZ-1||position[j*3+2]>maxZ+1)){ok=false;break}
    }
    if(!ok)continue
    for(let j=first;j<last;j++){
      const at=j*3+1
      if(position[at]>wall)position[at]=wall+Math.round((position[at]-wall)*scale)
    }
    changed++
    if(audit)audit(first,start,last,x,z,wall,top,summit)
  }
  return changed
}
