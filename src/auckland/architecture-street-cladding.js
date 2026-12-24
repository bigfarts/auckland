// Each measurement belongs to one oriented exterior wall. An address or a
// parallel edge cannot carry that observation around a corner or to a wing.
import {noise} from './world-math.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {observedFaces} from './architecture-band-plan.js'

const byHouse=new Map(),byCell=new Map()
function paint(kind,body,mm){
  const brick=kind==='b'
  const material=brick?'archBrick':kind==='p'?'plaster':kind==='v'?'batten':'siding'
  return {body,brick,material,wallCourse:mm*.001}
}

function survey(raw){
  const [x,z,u,v,spans,lights]=raw
  const windows=Array.isArray(lights)?lights:lights?.upper
  const ground=lights?.ground
  let last=0,centre,red=0,green=0,blue=0
  const bands=[]
  const mix=(tint,weight)=>{
    red+=weight*(tint>>16)
    green+=weight*(tint>>8&255)
    blue+=weight*(tint&255)
  }
  for(const [end,kind,body,mm,top] of spans){
    const finish=paint(kind,body,mm)
    const weight=(end-last)*.001
    let upper
    if(top){
      const [line,wall,type,tint,pitch]=top
      upper={line:line*.01,finish:paint(type,tint,pitch)}
      // The skyline has a single tint per surveyed wall quad.
      mix(body,weight*line/wall)
      mix(tint,weight*(1-line/wall))
    }else mix(body,weight)
    if(last<=500&&end>500)centre=upper?.finish??finish
    bands.push({end:end*.001,finish,upper})
    last=end
  }
  const tone=(Math.round(red)<<16)|(Math.round(green)<<8)|Math.round(blue)
  return {x:x*.1,z:z*.1,u:u*.1,v:v*.1,tone,centre,bands,windows,ground,trim:lights?.trim,visible:lights?.visible,
    entry:lights?.entry,gable:spans[0][1]==='g'}
}

for(const [id,stamp,i,j,salt,raw] of observedFaces){
  const walls=raw.map(survey)
  byHouse.set(id,{stamp,walls})
  const key=i*65536+j
  if(!byCell.has(key))byCell.set(key,[])
  byCell.get(key).push({salt,walls,x:Math.floor(i/20)*1200+600,z:Math.floor(j/20)*1200+600})
}

export function measuredSides(m){
  const row=byHouse.get(m.id)
  if(row&&structureStamp(m.r)===row.stamp)return row.walls
}

function face(sides,x,z,u,v,tolerance){
  for(const q of sides){
    if(Math.abs(q.x-x)<tolerance&&Math.abs(q.z-z)<tolerance&&
       Math.abs(q.u-u)<tolerance&&Math.abs(q.v-v)<tolerance)return q
  }
}

// Keep the original palette available to the next wall and the roof. A
// gable-only reading cannot paint an obscured ground floor or garage.
export function sideFinish(sides,e,base){
  const q=face(sides,e.x,e.z,e.u,e.v,.002)
  if(!q)return
  const p={...base,...q.centre}
  if(q.gable)return {gable:p}
  if(q.windows||q.ground||q.entry?.repeat)p.observedWindows=q
  if(q.bands.length>1||q.bands[0].upper){
    p.claddingBands=q.bands.map(({end,finish,upper})=>({
      end,paint:{...base,...finish},
      upper:upper&&{line:upper.line,paint:{...base,...upper.finish}}
    }))
    p.shellTone=q.tone
  }
  return {wall:p,gable:p}
}

// An observed entry is tied to the same pair of surveyed corners as
// its cladding. A porch on the next wall cannot supply a door here.
export function measuredEntry(sides,e){
  return face(sides,e.x,e.z,e.u,e.v,.002)?.entry
}

// Keep an inferred entrance and its landing clear of the measured glass.
// The same wall test applies again if a recorded entrance or garage was
// fitted later. Those take priority over a conflicting window row.
export function windowBlocksEntry(sides,e,t,width=1.628){
  const windows=face(sides,e.x,e.z,e.u,e.v,.002)?.ground
  const x=t+e.w*.5,d=width*.5+.14
  return windows?.some(([l,r])=>l*.01<x+d&&r*.01>x-d)
}

// A step can clear the glass while a wider landing crosses the jamb.
// Keep the full door span. A conflicting fixed door wins over this row.
export function windowLanding(sides,e,x,l,r){
  const slots=face(sides,e.x,e.z,e.u,e.v,.002)?.ground
  if(slots&&!windowBlocksEntry(sides,e,x))for(const [a,b] of slots){
    const left=a*.01-e.w*.5,right=b*.01-e.w*.5
    if(left>x)r=Math.min(r,left-.14)
    else l=Math.max(l,right+.14)
  }
  return [l,r]
}

// A trace describes a complete window run. If an updated roof, basement,
// subdivided frontage or raised ground no longer fits, keep the ordinary
// layout for that whole row. Never replay one window onto a shorter wing.
export function measuredWindows(p,e,floor,high,grade,detail,lower=false,entry=null){
  const q=p.observedWindows
  let slots=lower?q?.ground:q?.windows
  // A partially hidden repeat is an estimate tied to the surveyed
  // entrance layout. Keep it outside the inventory of measured glass.
  if(lower&&entry?.repeat&&entry===q?.entry)slots=[...(slots||[]),entry.repeat]
  if(lower&&q?.visible?.repeat)slots=[q.visible.repeat]
  if(!slots||p.roomSalt!=null||p.old||p.cottage||!face([q],e.x,e.z,e.u,e.v,.002))return
  const result=[]
  for(const [left,right,sill,head,posts,rails,divider,sideRail] of slots){
    const x=(left+right)*.005-e.w*.5,w=(right-left)*.01,d=w*.5+.176
    const bottom=sill*.01,top=Math.min(head*.01,high-.181)
    const ground=Math.max(grade(x-d,.148),grade(x,.127),grade(x+d,.148))
    // A surveyed low sill can sit just above the slab. The casing and
    // drip must clear the base of the wall and the highest ground sample.
    // A tall, narrowly divided stair light can cross a floor. Only
    // allow that when both levels of its visible run are checked.
    const stair=!lower&&q.visible&&head-sill>175&&right-left<125&&rails.length>=3
    const limit=lower?Math.max(floor+.08,ground+.37):Math.max(floor+(stair?-.42:.255),ground+.669)
    // The short height applies only to a measured, wide single light.
    // Clipping an ordinary opening cannot turn it into a clerestory.
    const narrow=head-sill<55&&!posts.length&&!rails.length&&right-left>=2.5*(head-sill)
    if(Math.abs(x)+w*.5>e.w*.5-.17||bottom<limit||
       top-bottom<(narrow?.42:.55)||head*.01-top>.215||high-head*.01>1.12||rails.some(t=>t*.01>top-.12))return
    const panes=[0,...posts.map(t=>(t-left)/(right-left)),1]
    const win={x,y:(bottom+top)*.5,w,h:top-bottom,l:x-w*.5-.046,r:x+w*.5+.046,
      a:bottom-.041,c:top+.043,base:floor,storey:high-floor,inset:true,compact:!detail,
      t:x,step:w+.39,seed:noise(e.cx+x,e.cz,p.id+371),panes}
    if(q.trim!=null)win.measuredFrame=q.trim
    if(divider)win.postHalf=divider*.01
    if(rails.length)win.rails=rails.map(t=>t*.01)
    if(sideRail)win.sideRail=sideRail*.01
    if(!detail&&p.material==='siding')win.fold={l:win.l-.076,r:win.r+.076,a:win.a,c:win.c+.065}
    result.push(win)
  }
  return result
}

// Legacy panoramas use absolute floats. AKV2 positions are signed 1/32 m
// from the sheet centre. Verify the tenant in the owner cell and both end
// points of a domestic quad before replacing its single distant tone.
export function measuredShell(city,k,salt){
  const j=k>>1
  const rows=byCell.get(city.owner[j]*65536+city.owner[j+1])
  if(!rows)return
  const p=city.position,t=k/4*3
  if(!p||t+5>=p.length)return
  const packed=p instanceof Int16Array
  for(const row of rows){
    if(row.salt!==salt)continue
    const q=packed?face(row.walls,row.x+p[t]/32,row.z+p[t+2]/32,row.x+p[t+3]/32,row.z+p[t+5]/32,.018):
      face(row.walls,p[t],p[t+2],p[t+3],p[t+5],.002)
    if(q&&!q.gable)return q.tone
  }
}
