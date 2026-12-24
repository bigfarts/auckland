import {roadTrace,tracePaint} from './streetscape-traces.js'
import gaps from './streetscape-centre-gap-data.js'
import {laneStamp} from './architecture-plan-stamp.js'

// Only the automatic 3 m centre dash is eligible. Junctions, hydrants,
// directional dividers, turning pockets and measured strokes draw separately.
export function centreSurvey(item){
  const {x,z,p,k,w,lanes,flags,speed}=item
  if(k!==4&&k!==5||lanes!==2||speed>60||!(flags&128)||flags&95)return
  const row=gaps.get(item.id),trace=roadTrace(item.id)
  if(!row&&!trace)return
  const stamp=laneStamp([item.id,k,Math.round(w*100),lanes,flags&255,speed,null,p])
  const match=([u,v,expected])=>u===x&&v===z&&stamp===expected
  const old=row?.[1].find(match)
  const part=trace?.parts.find(match)
  if(part)return {start:part[3],gaps:old?row[0]:[],trace}
  if(old)return {start:old[3],gaps:row[0]}
}

function inside(runs,d){
  let lo=0,hi=runs.length/2
  while(lo<hi){
    const m=(lo+hi)>>1
    if(d<runs[2*m])hi=m
    else if(d>runs[2*m+1])lo=m+1
    else return true
  }
  return false
}

function open(plan,d){
  return inside(plan.gaps,d*10)||!!plan.trace&&inside(plan.trace.coverage,d*10)
}

// The lens at 6.5 m sits 5 m past the middle of a 3 m stroke.
export function openReflector(plan,d){
  return open(plan,plan.start+d)||open(plan,plan.start+d-5)
}

// Centre decisions apply to whole strokes. Anchor the surviving dashes
// to the full survey, even where two clipped copies begin in different
// phases or a 3 m stroke turns at a vertex.
export function surveyedDivider(g,item,width,colour,local=false,drawn=null){
  const plan=centreSurvey(item)
  if(!plan)return false
  const {p}=item
  const x=local?0:item.x,z=local?0:item.z
  let d=plan.start,last=-1
  g.save()
  g.beginPath()
  g.lineWidth=width
  g.strokeStyle=colour
  g.lineCap='butt'
  g.setLineDash([])
  for(let i=2;i<p.length;i+=2){
    const ax=x+p[i-2]*.05,az=z+p[i-1]*.05
    const dx=(p[i]-p[i-2])*.05,dz=(p[i+1]-p[i-1])*.05
    const length=Math.hypot(dx,dz)
    const end=d+length
    for(let start=Math.floor(d/10)*10;start<end;start+=10){
      const a=Math.max(d,start),b=Math.min(end,start+3)
      if(b<=a||open(plan,start+1.5))continue
      const u=(a-d)/length,v=(b-d)/length
      if(a!==last)g.moveTo(ax+dx*u,az+dz*u)
      g.lineTo(ax+dx*v,az+dz*v)
      last=b
    }
    d=end
  }
  g.stroke()
  // Neighbouring collars may both supply this way in the same clip.
  if(plan.trace&&!drawn?.has(item.id)){
    drawn?.add(item.id)
    tracePaint(g,plan.trace,item,colour,local)
  }
  g.restore()
  return true
}
