// Each measurement belongs to one oriented exterior wall. An address or a
// parallel edge cannot carry that observation around a corner or to a wing.
import {noise} from './world-math.js'
import {entranceModel} from './architecture-entry-facets.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {elevatedPages} from './architecture-upper-data.js'
import {steppedRows} from './architecture-stepped-plan.js'
import {steppedFaces} from './architecture-wing-math.js'
import {observedFaces,fittedTints,fittedPanels} from './architecture-band-plan.js'
import {fittedPages} from './architecture-tint-volumes-data.js'
import {wallRepeats} from './architecture-wall-repeats-data.js'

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
    interval:lights?.interval,slats:lights?.slats,shutter:lights?.shutter,under:lights?.under,
    entry:lights?.entry,companion:lights?.companion,inset:lights?.inset,
    returnCm:lights?.returnCm,gable:spans[0][1]==='g'}
}

for(const [id,stamp,i,j,salt,raw] of observedFaces){
  const walls=raw.map(survey)
  const display=walls.find(q=>q.entry?.display)?.entry.display
  byHouse.set(id,{stamp,walls,display})
  const key=i*65536+j
  if(!byCell.has(key))byCell.set(key,[])
  const a=Math.floor(i/20),b=Math.floor(j/20)
  const page=elevatedPages[a+'_'+b]
  const roof=page&&steppedRows(a,b,page).get(id)
  const parts=[]
  if(roof)for(const q of walls){
    if(q.gable||q.inset||q.bands.length!==1||q.bands[0].upper)continue
    const sides=steppedFaces(roof.sections,q)
    if(sides.length>1)for(const {x,z,u,v} of sides)parts.push({x,z,u,v,tone:q.tone})
  }
  byCell.get(key).push({salt,walls,parts,x:a*1200+600,z:b*1200+600})
}

// A colour alone supplies no material or joinery. A separate three-view
// check may identify a physical repeat on that exact plane. Keep both
// out of measuredSides(), including its use in access plans.
const repeats=new Map(wallRepeats.map(row=>[row[0],row]))
export function wallRepeat(raw){
  const q=repeats.get(raw[0])
  if(q&&q[1]===raw[1]&&q[2].slice(0,4).every((v,j)=>v===raw[7+j]))return q
}
const tints=new Map()
for(const raw of [...fittedTints,...fittedPanels]){
  const [id,stamp,i,j,salt,kind,height,x,z,u,v,tone]=raw
  // A different wall on the same house may already have measured
  // cladding. Never cover its openings or its graded colour bands.
  const other=byHouse.get(id)
  if(tints.has(id)||other&&(other.stamp!==stamp||other.display||
     face(other.walls,x*.1,z*.1,u*.1,v*.1,.002)))continue
  const walls=[{x:x*.1,z:z*.1,u:u*.1,v:v*.1,tone}]
  const repeat=wallRepeat(raw)
  if(repeat){
    const [,,ends,type,pitch,phase,lights]=repeat
    const finish=paint(type==='s'?'p':type,tone,pitch)
    if(type==='s')finish.jointHeight=phase*.001
    walls[0].profile={finish,base:ends[4],lights}
  }
  tints.set(id,{stamp,i,j,kind,height,walls})
  const key=i*65536+j
  if(!byCell.has(key))byCell.set(key,[])
  const page=fittedPages[Math.floor(i/20)+'_'+Math.floor(j/20)]
  const plan=page?.plans.find(q=>q.id===id&&q.stamp===stamp)
  const parts=plan?steppedFaces(plan.sections,walls[0]).map(({x,z,u,v})=>({x,z,u,v,tone})):[]
  for(const {ends:[x,z,u,v],tone} of Object.values(plan?.sections.capture.returns??{})){
    const q={x:x*.1,z:z*.1,u:u*.1,v:v*.1,tone}
    parts.push(q)
    const split=steppedFaces(plan.sections,q)
    if(split.length>1)for(const {x,z,u,v} of split)parts.push({x,z,u,v,tone})
  }
  byCell.get(key).push({salt,walls,parts,tintOnly:true,
    x:Math.floor(i/20)*1200+600,z:Math.floor(j/20)*1200+600})
}

export function sampledTones(m){
  const q=tints.get(m.id)
  // An entry-preserving roof fit retains the original facade survey.
  // Check the live footprint and use only its registered source height.
  if(q&&q.kind===m.r[6]&&(q.height===m.r[3]||q.height===entranceModel(m).r[3])&&
     q.i===Math.floor(m.x/60)&&q.j===Math.floor(m.z/60)&&
     structureStamp(m.r)===q.stamp)return q.walls
}

// Preserve the underlying house palette and every unobserved edge.
// A stepped or resized wall cannot borrow the front's upper openings.
export function panelFinish(samples,e,p,base){
  const q=face(samples,e.x,e.z,e.u,e.v,.002)
  const a=q?.profile
  if(!a||base!==a.base||p.mappedWall||p.observedWindows)return
  const wall={...p,...a.finish,body:q.tone,accent:q.tone}
  if(a.lights)wall.observedWindows={x:q.x,z:q.z,u:q.u,v:q.v,...a.lights}
  return {wall}
}

export function panelPaint(samples,e,p){
  const line=e.surveyEdge??e
  const q=face(samples,line.x,line.z,line.u,line.v,.002)
  return q?{...p,body:q.tone,accent:q.tone}:p
}

// Keep a photographed display window, its doors and the court under
// the same guard if an archived roof or a shop classification changes.
export function displayFrontage(r){
  const row=byHouse.get(r[0])
  if(row?.display&&row.stamp===structureStamp(r)&&
     row.display.source.every((value,i)=>r[i<2?i+3:i+4]===value)&&
     !r[9]&&!r[10]?.length&&!r[11]?.length&&!r[13]?.length&&!r[14]?.length)return row.display
}

export function measuredSides(m){
  const row=byHouse.get(m.id)
  if(row&&(row.display?displayFrontage(m.r):structureStamp(m.r)===row.stamp))return row.walls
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
  if(!q||q.inset)return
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
  return {wall:p,gable:p,display:q.entry?.display}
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
  const shaded=lower&&entry===q?.entry&&entry?.shaded
  if(shaded)slots=shaded.slots
  if(lower&&q?.visible?.repeat)slots=[q.visible.repeat]
  if(!slots||p.roomSalt!=null||p.old||p.cottage||!face([q],e.x,e.z,e.u,e.v,.002))return
  // Keep a partially obscured companion out of the survey inventory.
  // Check the fit of the entire row together at both walking levels.
  if(!lower&&q.companion)slots=[...slots,q.companion]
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
    // Two lower lights and a box hood form one estimated run. Keep
    // both out of the complete survey when only the heads were clear.
    if(shaded){
      const u=entry.u*.01,margin=.954
      if(left*.01<u+margin&&right*.01>u-margin)return
      if(!result.length){
        const [l,r,depth,a,c,tint]=shaded.box
        if(l<5||r>=u*100-70||l>left-10||r<right+10||a<top*100+9||c>100*high+3)return
        win.boxHood=[l*.01-e.w*.5,r*.01-e.w*.5,depth*.01,a*.01,c*.01,tint]
      }
    }
    if(q.trim!=null)win.measuredFrame=q.trim
    if(divider)win.postHalf=divider*.01
    if(rails.length)win.rails=rails.map(t=>t*.01)
    if(sideRail)win.sideRail=sideRail*.01
    if(!detail&&p.material==='siding')win.fold={l:win.l-.076,r:win.r+.076,a:win.a,c:win.c+.065}
    result.push(win)
  }
  return result
}

// A tree or a corner can hide the rest of the elevation. Replace only
// the verified upper interval. A low stair light may straddle the
// estimated floor, in which case reserve the same bay downstairs.
export function intervalWindows(p,e,bottom,high,grade,detail,rows=2){
  const q=p.observedWindows
  if(!q?.levels)return rows===2?upperInterval(p,e,bottom,high,grade,detail):undefined
  if(rows<2||rows!==q.levels.length+1)return
  // Verify each storey against its own ceiling before cutting any of
  // them. The same horizontal interval must be visible on every tier.
  const storey=(high-bottom)/rows,windows=[]
  let extent
  for(const [index,slots] of q.levels.entries()){
    const face={...p,observedWindows:{...q,windows:slots}}
    const floor=bottom+index*storey
    const fit=upperInterval(face,e,floor,floor+2*storey,grade,detail)
    if(!fit?.upperOnly)return
    extent=fit
    windows.push(...fit.windows)
  }
  return {...extent,windows}
}

function upperInterval(p,e,bottom,high,grade,detail){
  const q=p.observedWindows
  if(!q?.interval||!q.windows?.length)return
  const [left,right]=q.interval
  if(left<0||right>e.w*100+.51||q.windows.some(([l,r])=>l<left||r>right))return
  // A matching light in only one view is an estimate. Preserve the
  // paired unit's size and check that both rectangles fit the interval.
  if(q.companion){
    const [l,r,a,c]=q.windows[0],[u,v,b,d]=q.companion
    if(q.windows.length!==1||u<left||v>right||v-u!==r-l||a!==b||c!==d||
       u<r+28&&v>l-28)return
  }
  const sill=Math.min(...q.windows.map(s=>s[2]))*.01
  const head=Math.max(...q.windows.map(s=>s[3]))*.01
  const split=(bottom+high)*.5
  // A rake may rise above the projected head. Allow a short band of
  // solid wall while retaining the full sill and eave guards.
  const floor=Math.min(split,sill-.27)
  if(split-floor>.87||floor-bottom<1.57||high-head>1.34)return
  // A tall stair window can have a different lintel from the neighbouring
  // clerestory. Respect the existing maximum gap above each head.
  const ceiling=q.under?Math.min(...q.windows.map(s=>s[3]))*.01:head
  const windows=measuredWindows(p,e,floor,Math.min(high,ceiling+1.09),grade,detail)
  if(!windows)return
  if(q.slats)for(const [i,pitch] of q.slats.entries())if(pitch)windows[i].slats=pitch
  if(q.under){
    // The lower opening has a clear head, jambs and centre post in both
    // views. The hedge hides its sill. Estimate a 1.30 m sash, subject
    // to the same grade, floor and full-width checks as a lower trace.
    const [l,r,post,cap,tint]=q.under,[a,b,y]=q.windows[0]
    if(q.shutter||q.companion||q.ground||q.levels||l<left||r>right||
       l>=a||r<=b||cap>y-32||post<=l+24||post>=r-24||Math.abs(post-(a+b)/2)>=30||
       q.windows.length<2||r+28>q.windows[1][0])return
    const ground=[[l,r,cap-130,cap,[post],[]]]
    const lower=measuredWindows({...p,observedWindows:{...q,ground}},e,bottom,floor,grade,detail,true)
    if(!lower)return
    windows[0].measuredFrame=lower[0].measuredFrame=tint
    windows.push(lower[0])
  }
  if(q.shutter){
    const [index,right,mm]=q.shutter
    const win=windows[index]
    if(!win||win.panes.length<3)return
    const width=win.w*(right?1-win.panes.at(-2):win.panes[1])
    if(width<.23||width>.75||win.h<1.1)return
    // The two light-coloured end stops are close to the adjacent
    // panel. Use that panel as the tone reference for the screen.
    const band=q.bands.find(b=>b.end*.001>.5+win.x/e.w)
    const tone=band?.paint.body??q.centre.body
    win.screen={right,width,mm,tone}
    win.measuredFrame=tone
  }
  return {windows,l:left*.01-e.w*.5,r:right*.01-e.w*.5,upperOnly:!q.under&&sill>=split-.09}
}

// An upstairs photograph can be registered to the long outside wall
// even when the actual sash plane is recessed. Match both ends of the
// measured upper return. The 30 cm allowance is for camera depth only.
function insetExtent(q,x,z,u,v,tolerance=.002){
  if(!q.inset||!q.windows?.length||q.returnCm?.length!==4)return
  if([x,z,u,v].some((t,i)=>Math.abs(q.returnCm[i]*.01-t)>tolerance))return
  const w=Math.hypot(q.u-q.x,q.v-q.z),a=(q.u-q.x)/w,b=(q.v-q.z)/w
  const start=(x-q.x)*a+(z-q.z)*b,end=(u-q.x)*a+(v-q.z)*b
  const depth=(x,z)=>(x-q.x)*b-(z-q.z)*a
  const span=Math.hypot(u-x,v-z)
  if(start<-.024||end>w+.024||end-start<span*.999||span<1.2||
    Math.max(Math.abs(depth(x,z)-q.inset),Math.abs(depth(u,v)-q.inset))>.3)return
  if(q.windows.some(([l,r])=>l*.01<start+.17||r*.01>end-.17))return
  return {start,scale:span/(end-start)}
}

export function setbackFinish(sides,e,base){
  for(const q of sides){
    const range=insetExtent(q,e.x,e.z,e.u,e.v)
    if(!range)continue
    const local=t=>(t-100*range.start)*range.scale
    const windows=q.windows.map(([left,right,sill,head,posts,...rest])=>
      [local(left),local(right),sill,head,posts.map(local),...rest])
    const observedWindows={...q,x:e.x,z:e.z,u:e.u,v:e.v,windows}
    return {...base,...q.centre,observedWindows}
  }
}

// Only draw the portion of a measured surface which is visible in the
// model. In particular the upstairs windows do not lie on the eave line
// used to register the original photograph.
export function photoSegment(raw){
  const q=survey(raw)
  if(q.inset){
    const [x,z,u,v]=q.returnCm.map(t=>t*.01)
    const upper=setbackFinish([q],{x,z,u,v})?.observedWindows
    if(upper)return [x,z,u,v,upper.windows]
    return
  }
  const slots=[...(q.windows||[]),...(q.ground||[])]
  for(const [l,r,,,a,b] of q.entry?.display?.run||[]){
    // Fixed display bays only. A short door return or transom is part
    // of the entrance and not a second window on the primary wall.
    for(const [left,right] of [[l,a],[b,r]])if(right-left>=.15)
      slots.push([left*100,right*100])
  }
  return [q.x,q.z,q.u,q.v,slots]
}

// Legacy panoramas use absolute floats. AKV2 positions are signed 1/32 m
// from the sheet centre. Verify the tenant in the owner cell and both end
// points of a domestic quad before replacing its single distant tone.
export function measuredShell(city,k,salt,includeTints=false){
  const j=k>>1
  const rows=byCell.get(city.owner[j]*65536+city.owner[j+1])
  if(!rows)return
  const p=city.position,t=k/4*3
  if(!p||t+5>=p.length)return
  const packed=p instanceof Int16Array
  for(const row of rows){
    if(row.salt!==salt||row.tintOnly&&!includeTints)continue
    const x=packed?row.x+p[t]/32:p[t],z=packed?row.z+p[t+2]/32:p[t+2]
    const u=packed?row.x+p[t+3]/32:p[t+3],v=packed?row.z+p[t+5]/32:p[t+5]
    const q=face(row.walls,x,z,u,v,packed?.018:.002)??face(row.parts,x,z,u,v,packed?.016:.002)
    if(q&&!q.gable&&!q.inset)return q.tone
    for(const upper of row.walls)if(upper.inset&&insetExtent(upper,x,z,u,v,packed?.018:.002))return upper.tone
  }
}
