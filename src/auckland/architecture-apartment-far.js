// Skyline towers use the same survey-oriented room stacks as the near
// facades. At a few hundred metres a pier is usually narrower than a
// pixel. Fold it into adjacent bays, letting the wall shader integrate
// windows and rails, and merge contiguous runs of equal rooms.
import {clamp} from './world.js'
import {apartmentSpan} from './architecture-apartment-plan.js'

function plate(b,e,base,start,height,rows,foot,q){
  const {l,r,columns,material,colour,salt}=q
  const a=e.cx+e.nz*l,c=e.cz-e.nx*l
  const u=e.cx+e.nz*r,v=e.cz-e.nx*r
  const low=base+foot,high=base+height
  const i=b.p.length/3
  const row=clamp(rows*(foot-start)/(height-start),-48,0)
  const token=(1+salt%59)/60
  b.vertex([a,low,c],colour,material+128,token,row)
  b.vertex([u,low,v],colour,material+160,columns+token,row)
  b.vertex([u,high,v],colour,material+224,columns+token,rows)
  b.vertex([a,high,c],colour,material+192,token,rows)
  b.tri.push(i,i+1,i+2,i,i+2,i+3)
}

export function apartmentOutlook(b,e,p,base,start,height,rows,foot){
  const span=apartmentSpan(e,p,start,height,rows)
  if(!span)return false
  const {parts}=span
  let previous
  for(let i=0;i<parts.length;i++){
    const q=parts[i]
    if(q.type==='post')continue
    let {l,r}=q
    const before=parts[i-1],after=parts[i+1]
    if(before?.type==='post')l=i===1?before.l:(l+before.l)*.5
    if(after?.type==='post')r=i+2===parts.length?after.r:(r+after.r)*.5
    const full=q.type==='balcony'||q.type==='picture'||q.type==='sweep'
    const light=q.type==='landing'||q.type==='window'
    const material=full?5:light?6:q.type==='service'?7:18
    const colour=q.type==='balcony'?p.suite.surround:q.paint
    if(previous&&previous.colour===colour&&previous.material===material){
      previous.r=r
      previous.columns+=q.columns
      continue
    }
    if(previous)plate(b,e,base,start,height,rows,foot,previous)
    previous={l,r,columns:q.columns,material,colour,salt:q.salt}
  }
  if(previous)plate(b,e,base,start,height,rows,foot,previous)
  return !!previous
}
