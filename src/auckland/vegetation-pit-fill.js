// Append only the measured roadside entries absent from this copy of
// the horizon page. Regenerated AKV2 pages already contain their records.
// Compare in the two-centimetre grid used in the page, before a
// Float32 centre loses precision across a long distance from the origin.
import {hash} from './world.js'
import {pitSurvey} from './vegetation-pit-survey.js'

export function missingStems(i,j,count,view){
  const row=pitSurvey[i+'_'+j]
  if(!row)return
  return row.filter(([u,v])=>{
    const x=(u-12000*i+240)*5,z=(v-12000*j+240)*5
    for(let k=0,o=16;k<count;k++,o+=14){
      if(Math.abs(view.getUint16(o,true)-x)<=1&&Math.abs(view.getUint16(o+2,true)-z)<=1)return false
    }
    return true
  })
}

export function appendStems(trees,count,extra){
  const {stem,spread,kind}=trees
  let k=count*4
  for(const [u,v,h,rx,rz,yaw,light,,y] of extra){
    const x=u/10,z=v/10
    stem.set([x,y/32,z,Math.round(.4*h)*.25],k)
    spread.set([rx,rz,128,128],k)
    const seed=Math.floor(x*9.371)*37+Math.floor(z*7.373)*11
    kind.set([1,light|64,Math.round(yaw*.128/Math.PI)+(hash(x,z,68237)&1?128:0),seed],k)
    k+=4
  }
}
