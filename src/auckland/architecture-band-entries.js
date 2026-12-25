// Join captured thresholds to the matching elevation, even when several
// addresses are attached to a single roof. All public paths and walking
// tests consume the same set of landings as the detailed mesh.
import {bandSurvey} from './architecture-band-plan.js'
import {entryCourt} from './architecture-entry-courts.js'
import {stairRun} from './architecture-steps.js'

import {entryPositions} from './architecture-threshold.js'
import {hasEntry} from './architecture-entrances.js'
import {laneStamp} from './architecture-plan-stamp.js'

// A measured approach can distinguish a projecting lobby from a wider
// garage bay. The doors themselves remain estimates. Keep surveyed
// thresholds and check both fits before moving either opening.
function separateBay(world,m,lines,f,{lane,door,bay}){
  const road=f.near?.road
  if(!f.door||f.units||f.wing||f.court||f.service||f.slab||f.approach||
     f.garage&&!f.garage.inferred||hasEntry(m)||road?.id!==lane[0]||!lane.includes(laneStamp(road.r),1))return
  function fit([i,t,w],vehicle){
    const e=lines[i]
    if(!e||Math.abs(t)+w*.5+.224>e.w*.5)return
    const {nx,nz}=e,x=e.cx+t*nz,z=e.cz-t*nx
    const at={x,z,nx,nz,t,w,inferred:true}
    const run=entryPositions(world,m,lines,e,vehicle?null:at,vehicle?at:null,f.period,f.neighbours)
    const q=vehicle?run.garage:run.door
    if(q&&e===run.front&&Math.abs(q.t-t)<.005&&q.w===w)return run
  }
  const main=fit(door,false),wing=fit(bay,true)
  if(!main||!wing)return
  wing.driveway=road.id
  Object.assign(f,main,{wing})
}

export function tracedEntries(world,m,layout,lines){
  const group=bandSurvey(m.r)
  const approach=group?.sections?.approach
  if(approach)return separateBay(world,m,lines,layout,approach)
  if(!group?.trace?.length)return
  if(group.volumes){
    // The photograph rules out an entrance on the side wall. On a
    // different downhill elevation, a measured open slab can provide
    // less headroom than the roof. Keep inferred steps under its lip.
    const face=e=>lines.findIndex(q=>e&&q.x===e.x&&q.z===e.z)
    const seen=e=>group.trace.some(([index])=>index===face(e))
    const {front,door,garage,wing}=layout
    if(seen(front)){
      layout.door=layout.garage=null
      delete layout.units
    }
    if(wing&&seen(wing.front))delete layout.wing
    const ledges=group.sections.ledges?.[face(front)]
    if(!ledges||!door||door.observed||layout.units)return
    if(garage?.inferred)layout.garage=null
    const h=ledges[0]-.162
    layout.door={...door,y:Math.min(door.y,h-2.318),head:Math.min(door.head,h)}
    return
  }
  const units=[],base=m.r[2]*.1
  for(const [index,row] of group.trace){
    const e=lines[index]
    const {cx,cz,nx,nz}=e
    const grade=(x,z)=>{
      const u=cx+nz*x+nx*z,v=cz-nx*x+nz*z,h=world.terrain(u,v)
      return (world.motorways?.cut(u,v,h)??h)-base
    }
    for(const [k,opening] of row.entries()){
      if(!opening.door)continue
      const [a,d,sill,,head]=opening.door
      const t=(opening.x+(a+d)/2)*.01,y=(opening.y+sill)*.01-base-.037
      const w=(d-a)*.01
      const x=cx+nz*t,z=cz-nx*t
      const door={x,z,t,y,nx,nz,w,reach:1.03,head:(opening.y+head)*.01-base}
      const l=k===0?-e.w*.5:(row[k-1].x+opening.x)*.005
      const r=k===row.length-1?e.w*.5:(opening.x+row[k+1].x)*.005
      const mid=(l+r)*.5
      const deck=opening.veranda
      const width=deck?.stair[1]??Math.min(1.273,2*Math.min(t-l,r-t)-.078)
      if(width<w||!Number.isFinite(y))return
      // The gap in the railing can be offset by several metres from
      // the doorway. Use the actual stair axis for all ground tests.
      const depth=deck?.depth??opening.porchDepth??(opening.post!=null?.697:.882)
      const at=deck?l+deck.stair[0]:t
      const ax=cx+nz*at,az=cz-nx*at
      let limit=3.74
      for(let reach=depth;reach<=depth+limit;reach+=.25){
        if(world.blocked(ax+nx*reach,az+nz*reach,width*.45,q=>q.id!==m.id)){
          limit=Math.max(0,reach-depth-width*.5)
          break
        }
      }
      const steps={e,x:at,y,base,l:t-width*.5,r:t+width*.5,width,depth,room:door.head-y,
        ...stairRun(grade,at,y,width,depth,limit)}
      if(deck){
        Object.assign(steps,{l,r:r+deck.extension,veranda:deck})
        const [, ,count,run]=deck.stair
        const toe=depth+count*run+.038
        const low=Math.min(...[-.5,0,.5].map(s=>grade(at+s*width,toe)))
        const rise=(y-low)/(count+1)
        if(count*run<=limit&&rise>.081&&rise<.188)Object.assign(steps,{count,run,rise})
      }else if(opening.turnDeck){
        // A door on the return opens across the porch. The stair runs
        // perpendicular to it, between the post and the balustrade.
        const [turn,depth,station,width,count,run,rail,stairSide]=opening.turnDeck
        const edge=turn>0?r:l
        const across=(u,v)=>grade(edge+turn*v,station-u*turn)
        const low=Math.min(...[-.5,0,.5].map(u=>across(u*width,count*run+.035)))
        const rise=(y-low)/(count+1)
        const flight=rise>.081&&rise<.188?{count,run,rise}:stairRun(across,0,y,width,0,2)
        Object.assign(steps,{turn,originX:edge,originZ:station,l,r,width,depth,deckRail:rail,stairSide,...flight})
      }else entryCourt(group,index,opening,steps,grade,limit,lines)
      // Preserve only a previously supported, nearby address. A photograph
      // of a coloured door doesn't establish a street number.
      const prior=layout.units?.find(q=>Math.hypot(x-q.door.x,z-q.door.z)<.49)
      const number=prior?.number||''
      const front={...e,x:cx+nz*l,z:cz-nx*l,u:cx+nz*r,v:cz-nx*r,
        cx:cx+nz*mid,cz:cz-nx*mid,w:r-l}
      const local={front,door:{...door,t:t-mid},number,garage:null,period:layout.period}
      const localSteps={...steps,e:front,x:steps.x-mid,l:steps.l-mid,r:steps.r-mid}
      if(steps.turn)localSteps.originX-=mid
      units.push({door,number,steps,localSteps,local,l,r,mid,garage:null,opening})
    }
  }
  if(!units.length)return
  const distance=unit=>Math.hypot(unit.door.x-layout.front.cx,unit.door.z-layout.front.cz)
  const chosen=units.find(q=>q.number&&q.number===layout.number)||
    units.reduce((a,q)=>distance(a)<distance(q)?a:q)
  Object.assign(layout,{front:chosen.steps.e,door:chosen.door,number:chosen.number,garage:null,units})
}
