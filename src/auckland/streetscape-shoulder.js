import data from './streetscape-shoulder-data.js'
import {strokes} from './streetscape-shoulder-sections.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {decodeTrace} from './streetscape-traces.js'

const cache=new Map()
export function shoulderPlan({id,k,w,lanes,flags,speed,p,x,z}){
  if(k!==4&&k!==5||lanes!==2||speed>60||!(flags&128)||flags&95)return
  const encoded=data[id]??strokes[id]
  if(!encoded)return
  let plan=cache.get(id)
  if(!plan){
    const {parts,x,z,lines,bars}=decodeTrace(encoded)
    plan={parts,x,z,white:lines,amber:bars}
    if(cache.size>=128)cache.delete(cache.keys().next().value)
    cache.set(id,plan)
  }
  const stamp=laneStamp([id,k,Math.round(w*100),lanes,flags&255,speed,null,p])
  if(plan.parts.some(([a,b,h])=>a===x&&b===z&&h===stamp))return plan
}

// A clipped way can occur in multiple neighbouring sheets. Draw each
// surveyed stroke only once per canvas, in the same frame as its kerbs.
export function shoulderPaint(g,item,drawn,local=false){
  if(drawn.has(item.id))return
  const plan=shoulderPlan(item)
  if(!plan)return
  drawn.add(item.id)
  const x=plan.x-(local?item.x:0),z=plan.z-(local?item.z:0)
  g.save()
  g.lineJoin='round'
  g.lineCap='butt'
  g.setLineDash([])
  function batch(lines,colour,width){
    if(!lines.length)return
    g.beginPath()
    for(const p of lines){
      g.moveTo(x+p[0]*.05,z+p[1]*.05)
      for(let i=2;i<p.length;i+=2)g.lineTo(x+p[i]*.05,z+p[i+1]*.05)
    }
    g.lineWidth=width
    g.strokeStyle=colour
    g.stroke()
  }
  batch(plan.white,local?'#ffdf00':'#ff00ff',local?.157:.118)
  batch(plan.amber,local?'#ffda00':'#ffffff',local?.149:.116)
  g.restore()
}

// Inferred kerb slots face in their side's direction of travel, so
// (dz,-dx) points to the kerb. Sweep the whole parked body along that
// frame. A white line must leave room for it on the outside. Yellow
// dashes beside the slot rule out parking on that side independently.
export function shoulderConflict({road,x,z,dx,dz},reach){
  const {id,k,lanes,flags,speed,half,r,vertex}=road
  if(!r||!data[id]&&!strokes[id])return false
  const p=r[7]
  const ox=Math.round(road.bx-p[vertex]*.05),oz=Math.round(road.bz-p[vertex+1]*.05)
  const plan=shoulderPlan({id,k,lanes,flags,speed,w:half*2,p,x:ox,z:oz})
  if(!plan)return false
  function overlaps(lines,limit){
    for(const line of lines){
      let a,u
      for(let i=0;i<line.length;i+=2){
        const X=plan.x+line[i]*.05-x,Z=plan.z+line[i+1]*.05-z
        const b=X*dx+Z*dz,v=X*dz-Z*dx
        // A long folded way can also have a different arm in the same
        // longitudinal range. Intersect only the locally adjacent band.
        if(i&&Math.min(a,b)<=reach&&Math.max(a,b)>=-reach){
          const ratio=b===a?0:(v-u)/(b-a)
          const low=b===a?u:u+(Math.max(-reach,Math.min(a,b))-a)*ratio
          const high=b===a?v:u+(Math.min(reach,Math.max(a,b))-a)*ratio
          if(Math.max(low,high)>=-limit&&Math.min(low,high)<=1.5)return true
        }
        a=b
        u=v
      }
    }
    return false
  }
  return overlaps(plan.white,1.05)||overlaps(plan.amber,1.7)
}
