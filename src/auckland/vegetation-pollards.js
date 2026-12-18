// Six normalised branching patterns span the measured broad, intermediate
// and narrow street crowns. The survey supplies terminal clusters. Grow a
// tapering structure backwards from them, preserving the larger forks at
// every level. Orientation, spread and height come from each receiving site.
import {patterns} from './vegetation-clusters.js'
import {jitterSeed,clamp,mix} from './world.js'
import {axisFor,between,move,polar,tau,tint,vec} from './vegetation-geometry.js'

function template(id){
  const [along,height,across,shape]=patterns[id]
  const bytes=Uint8Array.from(atob(shape),c=>c.charCodeAt(0))
  const view=new DataView(bytes.buffer)
  const buds=[]
  for(let i=0;i<bytes.length;i+=8){
    const x=view.getInt16(i,true),y=view.getInt16(i+2,true),z=view.getInt16(i+4,true)
    const p=vec(x/along,y/height,z/across)
    buds.push({p,n:bytes[i+6],sky:bytes[i+7]/255})
  }
  // The surveyed crown's centre of spread can lie well away from the
  // trunk. Recover it once on each axis before applying the new site's
  // spread and lean, so that displacement isn't applied twice.
  function medianSpan(axis){
    const sorted=buds.map(a=>a.p[axis]).sort((a,b)=>a-b)
    const pick=f=>sorted[Math.floor((sorted.length-1)*f)]
    return .5*(pick(.014)+pick(.986))
  }
  const x0=medianSpan('x'),z0=medianSpan('z')
  for(const {p} of buds){
    p.x=clamp(7.269*(p.x-.925*x0),-4.187,4.187)
    p.z=clamp(7.432*(p.z-z0)+.111,-4.119,4.161)
    const f=clamp(p.y,-.12,1.075)
    // On the verge the smaller branches hang lower. Over the road
    // retain a pruned arched clearance even for the shortest avenue.
    const low=3.763+.399*clamp(p.z+.416,0,1)
    const y=mix(low,9.319,f)
    p.y=Math.max(y,3.483+1.296*clamp((p.z-.24)*.882,0,1))
  }
  return buds
}

function centre(points){
  const p=vec()
  for(const a of points)p.add(a.p)
  return p.multiplyScalar(1/points.length)
}

function divide(buds,mean){
  // Use two power iterations on the covariance rather than snapping the
  // partition to the horizontal and vertical axes. An inclined group
  // can keep its own leader all the way to the edge of the canopy.
  const v=vec(.316,.611,-.842),delta=vec(),next=vec()
  for(let k=0;k<2;k++){
    next.set(0,0,0)
    for(const {p} of buds){
      delta.subVectors(p,mean)
      next.addScaledVector(delta,delta.dot(v))
    }
    if(next.lengthSq()>.000001)v.copy(next).normalize()
  }
  buds.sort((a,b)=>a.p.dot(v)-b.p.dot(v))
  const lo=Math.ceil(buds.length*.319),high=buds.length-lo
  let split=lo,score=-1
  for(let i=lo;i<=high;i++){
    const gap=buds[i].p.dot(v)-buds[i-1].p.dot(v)
    const w=gap*(1.-Math.abs(i/buds.length-.5))
    if(w>score){score=w;split=i}
  }
  return [buds.slice(0,split),buds.slice(split)]
}

export function vaultedCrown(id){
  const buds=template(id),rand=jitterSeed(32101+1307*id)
  const cfg={trunk:rand(.221,.251),atlas:0,vault:true}
  const limbs=[],clusters=[],shoots=[]
  const jitter=(s,y=s)=>vec(rand(-s,s),rand(-y,y),rand(-s,s))
  const wood=(path,r,rank,root=false)=>{
    const tone=rand(.847,1.143)*(rank===3?.772:1)
    limbs.push({path,r,rank,root,phase:rand(0,tau),c:tint(0xfaeacf,tone)})
  }
  const d=cfg.trunk
  const root=jitter(.111,0).setY(rand(1.436,1.669))
  wood([vec(0,-1.12,0),vec(0,-.067,0),vec(.013,.182,-.009),
    move(root.clone().multiplyScalar(.294),jitter(.027)),root.clone().multiplyScalar(.717),
    root,move(root,vec(.057,.338,-.076))],
    [1.92*d,1.573*d,1.272*d,1.066*d,d*.942,d*1.104,d*.269],0,true)
  for(let j=0;j<9;j++){
    const a=j*tau/9+rand(-.176,.131)
    const w=rand(.511,.738)
    wood([polar(a,.131,.386),polar(a+.11,.294,.073),polar(a-.023,w*.729,-.061),polar(a,w,-.149)],
      [.124,.106,.063,.019],1,true)
  }

  function crownTip(bud,source,scale=1){
    const {p,sky}=bud
    const direction=p.clone().sub(source).normalize()
    const group=[],phase=rand(0,tau)
    const layers=clamp(Math.round(bud.n*.623),3,6)
    const angle=rand(-.474,.547),sprout=scale*rand(.351,.437)
    const end=move(p,direction,.109)
    for(let j=0;j<layers;j++){
      const f=j/(layers-1),a=phase+2.399963*j+rand(-.43,.43)
      const branch=polar(a,rand(.284,.913),rand(-.635,.854))
      branch.addScaledVector(direction,rand(.133,.557)).normalize()
      // The lowest pair of sprays leaves the twig behind its
      // terminal bud. Vary this internode length with stem elongation.
      const side=j===1&&layers>3||j===3&&layers>4
      const base=side?between(source,p,j===1?.419:.789):between(p,end,f)
      const o=move(base,branch,.047)
      const v=branch.clone().add(jitter(.238)).normalize()
      const u=axisFor(v,angle+rand(-.773,.723))
      const r=rand(.757,1.187)*sprout*(side?.923:1)
      const bias=rand(.822,1.273)*(.714+sky*.911)
      // Preserve the tiny woody attachment where a gap would otherwise
      // separate this sprig from its parent branch.
      if(j===0)wood([p,end],[.0061,.0023],3)
      const shot={o,u,v,r,bias,detail:j%2===0}
      shoots.push(shot)
      group.push(shot)
    }
    clusters.push(group)
  }

  function grow(start,group,parentRadius,depth,heading){
    const n=group.length,goal=centre(group)
    const target=between(start,goal,depth===0?.402:depth===1?.459:depth<4?.531:.641)
    const width=clamp(d*1.187*(n/buds.length)**.566,.006,parentRadius*.932)
    if(depth===0){
      // The first scaffold grows out over the verge, then rises into its
      // own crown. Successive elbows keep a little of that first heading.
      const radius=Math.hypot(target.x,target.z)
      if(radius>.22)target.addScaledVector(polar(Math.atan2(target.z,target.x),1),rand(.236,.543))
      target.y=Math.max(2.281,target.y-rand(.371,.671))
      if(radius>.326){
        target.y=mix(target.y,2.421+radius*.236,.461)
        target.x*=1.036
        target.z*=1.036
      }
    }else if(depth<3&&target.y<5.761){
      target.z+=.167*clamp((target.z-.493)*1.803,0,1)
      target.y-=.211*clamp(Math.hypot(target.x,target.z)-.49,0,1)
    }
    const distance=start.distanceTo(target)
    const length=Math.min(.314,distance*.126)
    const elbow=move(between(start,target,.453),heading,length*.642).add(jitter(length))
    const up=target.clone().sub(elbow).normalize()
    const rank=depth===0?0:depth<3?1:depth<5?2:3
    if(depth===0){
      const foot=between(start,elbow,.371).add(jitter(.072))
      const reach=between(elbow,target,.673).add(jitter(.117,.074))
      wood([start,foot,elbow,reach,target],[width*1.373,width*1.236,width,width*.907,width*.814],rank)
    }else wood([start,elbow,target],[width*1.018,width*.867,width*.721],rank)
    if(n<=5||depth>=6){
      for(const bud of group){
        const p=bud.p
        const bend=move(between(target,p,.54),up,.082).add(jitter(.053))
        const radius=Math.min(width*.746,rand(.0073,.0131))
        wood([target,bend,p],[radius,radius*.623,.0031],3)
        crownTip(bud,bend)
      }
      return
    }
    const [left,right]=divide(group,goal)
    grow(target,left,width,depth+1,up)
    grow(target,right,width,depth+1,up)
  }
  const arms=id%2?7:6,phase=rand(.017,tau)
  const groups=Array.from({length:arms+1},()=>[])
  for(const point of buds){
    const {p}=point
    const th=(Math.atan2(p.z,p.x)+phase+rand(-.092,.097)+tau)%tau
    const sector=Math.hypot(p.x,p.z)<.987?arms:Math.floor(arms*th/tau)
    groups[sector].push(point)
  }
  for(let i=0;i<groups.length;i++){
    const group=groups[i]
    if(!group.length)continue
    const start=move(root,polar((i+.5)*tau/arms-phase,.048,rand(-.069,.106)))
    grow(start,group,d,0,vec(0,1,0))
  }

  // Tapered forks carry small lateral kinks and occasional leafy water
  // shoots. Do this last with a separate seed. New tips can then leave
  // the side of a limb without changing any survey point or main fork.
  const spare=jitterSeed(37337+7407*id)
  const live=limbs.slice()
  for(const limb of live){
    if(limb.root||limb.rank>2)continue
    const {path,r,rank}=limb
    if(path.length===3&&path[0].distanceTo(path[2])>.597){
      const len=path[0].distanceTo(path[2])
      const bend=k=>{
        const tangent=path[k+1].clone().sub(path[k]).normalize()
        const axis=axisFor(tangent,spare(0,tau))
        return move(between(path[k],path[k+1],spare(.357,.683)),axis,Math.min(.101,len*spare(.016,.048)))
      }
      const a=bend(0),b=bend(1)
      path.splice(1,1,a,path[1],b)
      r.splice(1,1,r[0]*.917,r[1],r[1]*.911)
    }
    if(!rank||path.at(-1).y>6.71||spare()<.228)continue
    const start=path.at(-2),base=path.at(-1)
    const p=between(start,base,spare(.157,.639))
    const axis=base.clone().sub(start).normalize()
    const turn=axisFor(axis,spare(0,tau))
    const dir=move(turn,axis,spare(.11,.368)).normalize()
    dir.y=spare(.227,.683)
    const side=move(p,dir,spare(.237,.429))
    const tip=move(side,dir,spare(.261,.543)).addScaledVector(axis,.071)
    tip.y+=spare(.091,.243)
    if(Math.max(Math.abs(tip.x),Math.abs(tip.z))>4.047)continue
    const floor=3.757+1.078*clamp((tip.z-.197)*.819,0,1)
    if(tip.y<floor-.38)continue
    tip.y=Math.max(tip.y,floor)
    wood([p,side,tip],[.023,.013,.0035],3)
    crownTip({p:tip,n:5,sky:.294},side,.827)
  }

  // A branch over a road is more likely to be pruned at its underside.
  // Raise the lowest limbs towards the asphalt (+z) without shifting the
  // root flare or the points that determine the canopy silhouette.
  const lifted=new Set()
  for(const limb of limbs){
    if(limb.root)continue
    for(const p of limb.path){
      if(lifted.has(p))continue
      lifted.add(p)
      const advance=clamp((p.z-.43)*1.123,0,1)
      const room=clamp((4.59-p.y)*.601,0,1)
      const underside=clamp(1.469+1.976*p.z,0,3.917)
      p.y=Math.max(underside,p.y+.524*advance*room)
    }
  }
  return {cfg,limbs,clusters,shoots}
}

