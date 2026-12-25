import {groundAt} from './streetscape-height.js'

// Only for a generated door whose high corner meets the walk or soil,
// or whose low edge cannot be reached by the usual single tread.
export function campusStair(b,x,w,grade,head,floor,compact=false,walk){
  const half=(w+.23)*.5
  const m=b.m.elements
  const X=(u,v)=>b.ox+m[12]+m[0]*u+m[8]*v
  const Z=(u,v)=>b.oz+m[14]+m[2]*u+m[10]*v
  let l=x-half,r=x+half,d=.36
  let high=-Infinity
  for(let i=0;i<=12;i++)for(let j=0;j<=4;j++){
    const u=l+(r-l)*i/12,v=-.024+.096*j
    high=Math.max(high,grade(u,v))
    if(!b.level)high=Math.max(high,groundAt(b,X(u,v),Z(u,v)))
  }
  const base=grade(x,.362)+.169
  // The concrete finishes 56 mm above the door datum. Allow a further
  // 32 mm over the 132 mm paving offset or 19 mm in a tight fit.
  const y=Math.max(floor,high+(compact?.095:.108))
  if(y>base+.397||y+(compact?1.89:1.901)>head)return
  const top=y+.056,extra=[]
  let blocked=false,bed=Infinity
  // A return parallel to the side of the flight can close off the
  // last part of a tread. Only trim that end when the whole side is
  // against a wall. Never narrow a side that opens onto a path.
  function extend(u,dir,d){
    const full=u+.234*dir
    const edge=(x,v)=>b.region.blocked(X(x,v),Z(x,v),.047)
    for(let j=0;j<=4;j++){
      if(!edge(full+.022*dir,.07+(d-.07)*j/4))return full
    }
    for(let w=.204;w>.044;w-=.02){
      const x=u+(w+.022)*dir
      if(!edge(x,.07)&&!edge(x,d))return u+w*dir
    }
    return full
  }
  function edge(a,c,p,q,n,h,lower){
    let low=Infinity
    for(let k=0;k<=n;k++){
      const u=a+(p-a)*k/n,v=c+(q-c)*k/n
      const elevation=grade(u,v)
      bed=Math.min(bed,elevation)
      const footing=walk?Math.max(elevation,walk(u,v)-.132):elevation
      low=Math.min(low,footing)
      const x=X(u,Math.max(v,.057)),z=Z(u,Math.max(v,.057))
      if(b.region.blocked(x,z,.043)||
        lower&&elevation+.21<h&&b.region.roadAt(x,z,.049,t=>(t.k<=14||t.k===21)&&!(t.flags&6))){
        blocked=true
        break
      }
    }
    return low
  }
  // Test the first footfall outside each edge including the rear
  // corners at a retaining wall. Extend only on the downhill sides.
  for(let i=0;i<=4;i++){
    const h=top-i*.19
    const n=Math.ceil((d+.044)/.074)
    const a=edge(l-.022,-.024,l-.022,d+.02,n,h,i>0)
    const c=edge(r+.022,-.024,r+.022,d+.02,n,h,i>0)
    const f=edge(l-.022,d+.02,r+.022,d+.02,Math.ceil((r-l)/.074),h,i>0)
    if(blocked)return
    const low=Math.min(a,c,f)
    extra.push({l,r,d,h})
    if(h-low<.33){
      for(const t of b.region.trees(X(x,.65),Z(x,.65),3)){
        const dx=t.x-X(x,0),dz=t.z-Z(x,0)
        const u=x+dx*m[0]+dz*m[2],v=dx*m[8]+dz*m[10]
        if(u>l-.2&&u<r+.2&&v>0&&v<d+.2)return
      }
      return {y,low:bed,extra}
    }
    if(i===4)return
    if(i===0||h-f>.323)d+=compact?.241:.266
    if(h-a>.323)l=extend(l,-1,d)
    if(h-c>.323)r=extend(r,1,d)
  }
}
