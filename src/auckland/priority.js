// Transit markings are distances on the source spine. Extra vertices
// inserted for traffic and tapering into an adjacent road may move off
// that spine. Check the complete fitted plan before suppressing a dash.
import {laneStamp} from './architecture-plan-stamp.js'
import {turnShapes} from './streetscape-arrows.js'
import surveys from './priority-data.js'

export function prioritySurvey(r){
  const plan=r&&surveys[r[0]]
  if(plan&&r[3]===plan.lanes&&r[5]===plan.speed&&laneStamp(r)===plan.stamp)return plan
}

export function priorityStop(q){
  const plan=prioritySurvey(q.road.r)
  return !!plan&&plan.bays.some(([ref,,,edge])=>ref===q.ref&&Math.sign(edge)===q.sign)
}

// The local road mask separates white, amber and green. The distant
// two-channel mask holds just the road and the intensity of a marking.
// Let the source aerial provide the distant panel colour and lettering.
export function priorityLanes(g,item,letters=null){
  const {id,k,w,lanes,flags,speed,p}=item
  if(!surveys[id])return false
  const plan=prioritySurvey([id,k,Math.round(w*100),lanes,flags,speed,null,p])
  if(!plan)return false
  const x=letters?item.x:0,z=letters?item.z:0
  const white=letters?'#ff00ff':'#ffdf00',yellow=letters?'#ffffff':'#ffbb00'
  const axis=[]
  let start=0
  for(let i=1;i<plan.spine.length;i++){
    const a=plan.spine[i-1]*2,b=plan.spine[i]*2
    const dx=(p[b]-p[a])*.05,dz=(p[b+1]-p[a+1])*.05
    const len=Math.hypot(dx,dz)
    axis.push({x:x+p[a]*.05,z:z+p[a+1]*.05,tx:dx/len,tz:dz/len,start,end:start+len})
    start+=len
  }
  function at(d,n){
    const s=axis.find(q=>d<=q.end)??axis.at(-1)
    const t=d-s.start
    return {x:s.x+s.tx*t+s.tz*n,z:s.z+s.tz*t-s.tx*n,tx:s.tx,tz:s.tz}
  }
  function lane(d,n){
    const {x,z,tx,tz}=at(d,n),s=Math.sign(n)
    g.transform(-tz*s,tx*s,-tx*s,-tz*s,x,z)
  }
  function point(d,n,first=false){
    const q=at(d,n)
    if(first)g.moveTo(q.x,q.z)
    else g.lineTo(q.x,q.z)
  }
  function intervals(rows,colour){
    g.strokeStyle=colour
    for(const [measured,edges,n=measured] of rows){
      g.lineWidth=colour===yellow?.11:Math.abs(n)<1?.13:.119
      g.beginPath()
      for(let i=0;i<edges.length;i+=2){
        const a=edges[i],b=edges[i+1]
        point(a,n,true)
        for(const q of axis)if(a<q.end&&q.end<b)point(q.end,n)
        point(b,n)
      }
      g.stroke()
    }
  }
  g.save()
  g.lineCap='butt'
  g.setLineDash([])
  g.lineDashOffset=0
  if(letters)for(const [a,b,inner,outer,d,n,words,tip] of plan.panels){
    g.fillStyle='#ffff00'
    g.beginPath()
    point(a,inner,true)
    point(b,inner)
    point(tip??b,outer)
    point(a,outer)
    g.closePath()
    g.fill()
    g.save()
    lane(d,n)
    for(const [i,word] of words.entries())if(word){
      letters(g,word,white,0,(1-i)*3.58,.49*word.length,2.43)
    }
    g.restore()
  }
  intervals(plan.white,white)
  intervals(plan.amber,yellow)
  for(const [,a,b,inner,outer,d,n] of plan.bays){
    // Solid transverse ends, with an odd number of equal ink and gap
    // lengths on the traffic edge so the last mark also meets its end.
    g.lineWidth=.114
    g.strokeStyle=yellow
    g.beginPath()
    point(a,outer,true)
    point(a,inner)
    point(b,inner,true)
    point(b,outer)
    const count=Math.round((b-a-1)*.5)*2+1
    for(let i=0;i<count;i+=2){
      point(a+(b-a)*i/count,inner,true)
      point(a+(b-a)*(i+1)/count,inner)
    }
    g.stroke()
    if(letters){
      g.save()
      lane(d,n)
      letters(g,'BUS',yellow,0,1.22,1.82,1.29)
      letters(g,'STOP',yellow,0,-1.22,1.98,1.29)
      g.restore()
    }
  }
  for(const [mask,d,n,length] of plan.arrows){
    const outline=turnShapes[mask]
    const scale=length/Math.max(...outline.map(q=>q[1]))
    g.fillStyle=white
    g.save()
    lane(d,n)
    g.beginPath()
    for(const [i,[u,v]] of outline.entries()){
      if(i)g.lineTo(u,v*scale)
      else g.moveTo(u,v*scale)
    }
    g.closePath()
    g.fill()
    g.restore()
  }
  g.restore()
  return true
}
