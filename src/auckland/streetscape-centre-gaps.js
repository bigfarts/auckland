import gaps from './streetscape-centre-gap-data.js'
import {laneStamp} from './architecture-plan-stamp.js'

// Only the automatic 3 m centre dash is eligible. Junctions, hydrants,
// directional dividers, turning pockets and measured strokes draw separately.
export function centreSurvey(item){
  const row=gaps.get(item.id)
  if(!row)return
  const {x,z,p,k,w,lanes,flags,speed}=item
  if(k!==5||lanes!==2||speed>60||!(flags&128)||flags&95)return
  const stamp=laneStamp([item.id,k,Math.round(w*100),lanes,flags&255,speed,null,p])
  for(const [u,v,expected,start] of row[1]){
    if(u===x&&v===z&&stamp===expected)return {start,gaps:row[0]}
  }
}

function open(plan,d){
  for(let i=0;i<plan.gaps.length;i+=2){
    if(d*10<plan.gaps[i])return false
    if(d*10<=plan.gaps[i+1])return true
  }
  return false
}

// The lens at 6.5 m sits 5 m past the middle of a 3 m stroke.
export function openReflector(plan,d){
  return open(plan,plan.start+d)||open(plan,plan.start+d-5)
}

// Centre decisions apply to whole strokes. Anchor the surviving dashes
// to the full survey, even where two clipped copies begin in different
// phases or a 3 m stroke turns at a vertex.
export function surveyedDivider(g,item,width,colour,local=false){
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
  g.restore()
  return true
}
