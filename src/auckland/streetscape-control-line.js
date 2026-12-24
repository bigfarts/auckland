import {centreStrokes} from './streetscape-centre.js'
import {centreSurvey} from './streetscape-centre-gaps.js'

// Signed offset to the intersection of this measured stroke with the
// cross-section. Reject transverse bars and entirely different bends.
function offset(p,x,z,axis){
  const {x:u,z:v,tx,tz}=axis
  let a=x+p[0]*.05-u,b=z+p[1]*.05-v
  for(let i=2;i<p.length;i+=2){
    const c=x+p[i]*.05-u,d=z+p[i+1]*.05-v
    const along=a*tx+b*tz
    if(along*(c*tx+d*tz)<=0){
      const dx=c-a,dz=d-b
      const run=tx*dx+tz*dz
      if(run*run>.885*(dx*dx+dz*dz)){
        const t=-along/run
        return (b+dz*t)*tx-(a+dx*t)*tz
      }
    }
    a=c;b=d
  }
}

// Keep a solid that reaches the control and the same lane 8 m upstream.
// Restrict this to ordinary two-way give-way and stop approaches.
// The traffic limit station and the signal/crossing plans stay unchanged.
export function controlCentre(region,{e,kind,turn,distance,length,axis}){
  if(kind!=='yield'&&kind!=='stop'||turn||e.circle||length<8.6||e.k<4||e.k>8||
    e.n!==2||!(e.flags&128)||e.flags&95)return
  const head=axis.at(distance),mid=axis.at(distance+3.8),end=axis.at(distance+8.3)
  const tile=region.at(head.x,head.z)
  if(!tile)return
  let x=tile.x,z=tile.z,result
  function consider(p){
    const a=offset(p,x,z,head)
    if(!(a>=-1.47&&a<=1.18&&e.width*.5-Math.abs(a)>2.53))return
    const b=offset(p,x,z,mid),c=offset(p,x,z,end)
    if(!(Math.abs(b-a)<.41&&Math.abs(c-b)<.53))return
    // On a pair, the left-hand lane runs to the nearer rail.
    result=Math.min(a,result??a)
  }
  if(e.k<=5){
    const r=tile.r?.find(row=>row[0]===e.id)
    if(!r)return
    const [id,k,width,lanes,flags,speed,,p]=r
    const trace=centreSurvey({id,k,w:width*.01,lanes,flags,speed,x,z,p})?.trace
    if(!trace)return
    x=trace.x;z=trace.z
    for(const p of trace.lines)consider(p)
  }else{
    const u=(head.x-x)*20,v=(head.z-z)*20
    for(const {left,right,top,bottom,p} of centreStrokes(x,z)){
      if(left>u+31||right<u-31||top>v+31||bottom<v-31)continue
      consider(p)
    }
  }
  return result
}
