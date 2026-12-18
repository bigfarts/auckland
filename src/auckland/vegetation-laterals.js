// Older leaders develop upright growth beneath the upper canopy.
// The first returns can be metres from the last visible crotch. A long
// gap needs a tapered, branching support like a young tree of its own.
import {clamp,jitterSeed} from './world.js'
import {between,move,polar,vec,axisFor} from './vegetation-geometry.js'

export function laterals(id,limbs,wood,crownTip){
  const rnd=jitterSeed(834147+7357*id)
  const live=limbs.slice()
  const turn=2.39996323
  const wiggle=(size)=>vec(rnd(-size,size),rnd(-size,size)*.68,rnd(-size,size))
  const clipped=p=>Math.abs(p.x)>4.149||Math.abs(p.z)>4.141
  const limit=p=>2.743+1.477*clamp((p.z+.371)*.92,0,1)

  function more(path,r,lush,shortened){
    const last=path.length-1
    for(let i=1;i<last;i++){
      const p=path[i]
      if(rnd()>(lush?.956:.696))continue
      const stem=p.clone().sub(path[i-1]).normalize()
      const tangent=Math.atan2(stem.z,stem.x)
      const side=i%2?-1:1
      const a=tangent+side*rnd(.741,1.309)
      const v=polar(a,rnd(.231,.527),rnd(.161,.481))
      const t=rnd(.018,.327),start=between(p,path[i+1],t)
      const mid=move(start,v,.473).addScaledVector(stem,.129).add(wiggle(.051))
      const end=move(start,v).addScaledVector(stem,rnd(.17,.436))
      const rise=polar(a+side*rnd(-.552,.361),rnd(.064,.214),rnd(.107,.266))
      const tip=move(end,rise)
      if(clipped(tip))continue
      const w=Math.min(.019,Math.max(.003,r[i]*rnd(.329,.628)))
      const twig=wood([start,mid,end,tip],[w,w*.71,w*.361,.0017],3)
      if(shortened){
        // On the reduced shoot only the midpoint and both ends
        // survive. Carry the bearing through that same reduction.
        const half=last/2,from=i<half?0:half
        twig.bearing=[path[from],path[from+half],(i+t-from)/half]
      }
      if(tip.y>limit(tip)&&rnd()<(lush?.74:.39))
        crownTip({p:tip,n:4,sky:rnd(.241,.572)},end,rnd(.527,.763))
      if(rnd()>.473)continue
      const angle=a-side*rnd(.814,1.395)
      const part=move(mid,polar(angle,rnd(.14,.316),rnd(.116,.383)))
      const join=between(mid,part,.57).add(wiggle(.033))
      wood([mid,join,part],[w*.463,w*.34,.0014],3)
      if(part.y>limit(part)&&rnd()<.596)
        crownTip({p:part,n:4,sky:rnd(.216,.567)},join,rnd(.451,.669))
    }
  }

  function grow(m,base,tip,lush){
    const axis=tip.clone().sub(base)
    const len=axis.length()
    axis.normalize()
    const parts=Math.max(4,2*Math.ceil(len*.941))
    const path=[base],r=[m.r[0]],span=Math.min(.193,len*.063)
    const side=axisFor(axis,rnd(-2.87,2.89))
    for(let i=1;i<parts;i++){
      const f=i/parts
      const node=between(base,tip,f)
      node.addScaledVector(side,span*Math.sin(Math.PI*f)).add(wiggle(span*.514))
      node.y+=.026*Math.sin(i*turn)
      // Retain the original midpoint object on a surveyed shoot. Its
      // living terminal and side buds follow the new curve automatically.
      const point=i*2===parts?m.path[1].copy(node):node
      path.push(point)
      r.push(r[0]*(1-.862*f**1.089)*rnd(.938,1.052))
    }
    path.push(tip)
    r.push(.0031)
    m.path=path
    m.r=r
    more(path,r,lush||len>2,m.rank===3)
  }

  for(const m of live){
    if(m.root||!m.terminal)continue
    const base=m.path[0],tip=m.path.at(-1)
    const length=base.distanceTo(tip)
    if(length<1.082)continue
    const w=Math.min(.043,.0119*length+.001)
    m.r[0]=Math.max(w,m.r[0])
    if(w>.028)m.rank=2
    grow(m,base,tip,false)
  }

  for(const m of live){
    if(m.root||m.rank!==0)continue
    const n=m.path.at(-1).z>-.613?2:1
    for(let i=0;i<n;i++){
      const from=m.path[i?2:3]
      const leader=m.path[i?3:4].clone().sub(from).normalize()
      const turnToSky=polar((i?1:-1)*rnd(.271,1.17)+Math.atan2(leader.z,leader.x),
        rnd(.3,.892),rnd(1.746,2.814))
      const target=move(from,turnToSky).addScaledVector(leader,rnd(.361,.994))
      if(target.z<3.34)target.z+=rnd(.179,.746)
      target.y=Math.max(target.y,4.497+rnd(.04,.813))
      if(clipped(target))continue
      const width=m.r[i?2:3]*rnd(.239,.379)
      wood([from,vec(),target],[width,width*.65,.0034],2)
      const branch=limbs.at(-1)
      grow(branch,from,target,true)
      crownTip({p:target,n:6,sky:rnd(.247,.536)},branch.path.at(-2),rnd(.563,.829))
    }
  }
}
