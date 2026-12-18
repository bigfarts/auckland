// Six normalised branching patterns span the measured broad, intermediate
// and narrow street crowns. The survey supplies terminal clusters. Grow a
// tapering structure backwards from them, preserving the larger forks at
// every level. Orientation, spread and height come from each receiving site.
import {basalShoots,bendAt} from './vegetation-twiglets.js'
import {laterals} from './vegetation-laterals.js'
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
  const cfg={trunk:rand(.236,.272),atlas:0,vault:true}
  const limbs=[],clusters=[],shoots=[],attachments=[]
  const bearers=new Map()
  const jitter=(s,y=s)=>vec(rand(-s,s),rand(-y,y),rand(-s,s))
  const wood=(path,r,rank,root=false)=>{
    const tone=rand(.847,1.143)*(rank===3?.718:.957)
    const m={path,r,rank,root,phase:rand(0,tau),c:tint(0xf8efdf,tone)}
    limbs.push(m)
    if(rank>=2&&path.length>2)bearers.set(path.at(-1),m)
    return m
  }
  const d=cfg.trunk
  const root=vec(rand(-.151,.106),rand(1.221,1.526),rand(-.204,-.054))
  wood([vec(0,-.682,0),vec(0,-.013,0),vec(.013,.182,-.009),
    move(root.clone().multiplyScalar(.294),jitter(.027)),root.clone().multiplyScalar(.717),
    root,move(root,vec(.021,.39,-.061))],
    [1.64*d,1.626*d,1.317*d,1.089*d,d*.965,d*1.194,d*.348],0,true)
  for(let j=0;j<9;j++){
    const a=j*tau/9+rand(-.176,.131)
    const w=rand(.696,.91)
    wood([polar(a,.138,.435),polar(a+.093,.346,.133),polar(a-.106,w*.753,.037),polar(a+.057,w,-.098)],
      [.143,.118,.074,.031],1,true)
  }

  function crownTip(bud,source,scale=1){
    const {p,sky}=bud
    const parent=bearers.get(p)
    const direction=p.clone().sub(source).normalize()
    const group=[],phase=rand(0,tau)
    let twig
    const layers=clamp(Math.round(bud.n*.623),3,6)
    const angle=rand(-.474,.547),sprout=scale*rand(.296,.417)
    const end=move(p,direction,.109)
    for(let j=0;j<layers;j++){
      const f=j/(layers-1),a=phase+2.399963*j+rand(-.43,.43)
      const branch=polar(a,rand(.284,.913),rand(-.635,.854))
      branch.addScaledVector(direction,rand(.133,.557)).normalize()
      // The lowest pair of sprays leaves the twig behind its
      // terminal bud. Vary this internode length with stem elongation.
      const side=j===1&&layers>3||j===3&&layers>4
      const base=side?between(source,p,j===1?.419:.789):between(p,end,f)
      const o=move(base,branch,.063)
      attachments.push([o,base,side?source:p,side?p:end,side?(j===1?.419:.789):f])
      const v=branch.clone().add(jitter(.238)).normalize()
      const u=axisFor(v,angle+rand(-.773,.723))
      const r=rand(.757,1.187)*sprout*(side?.923:1)
      const bias=rand(.797,1.303)*(.688+sky*1.184)
      // The leaves begin a short distance away from the parent. Keep
      // the bearing branch of each shoot, including the lower pair
      // sprouting behind the terminal bud on a curved internode.
      if(j===0)parent.foliated=twig=wood([p,end],[.0061,.0023],3)
      if(side)(parent.laterals??=[]).push({source,t:j===1?.419:.789,o})
      else (twig.spurs??=[]).push(o)
      const shot={o,u,v,r,bias,detail:j%2===0}
      shoots.push(shot)
      group.push(shot)
    }
    clusters.push(group)
  }

  function grow(start,group,parentRadius,depth,heading,arm){
    const n=group.length,goal=centre(group)
    const reach=depth===0?.395:depth<=2?rand(.347,.579):rand(.463,.686)
    let target=between(start,goal,reach)
    // Each new fork has one continuing leader and a smaller lateral.
    // Conserve the taper of the parent even where an outward branch
    // happens to collect many more survey returns than its neighbour.
    const demand=d*1.413*(n/buds.length)**.706
    const width=depth?clamp(demand,.0044,parentRadius*rand(.743,.927)):arm.width
    if(!depth)target=arm.shoulder
    else{
      const range=Math.min(.278,start.distanceTo(goal)*.082)
      target.add(jitter(range,range*.628))
      if(depth<3&&target.y<5.761){
        target.x*=1.042
        target.z+=.092*clamp((target.z-.493)*1.803,0,1)
        target.y-=.383*clamp(Math.hypot(target.x,target.z)-.49,0,1)
      }
    }
    const distance=start.distanceTo(target)
    const length=Math.min(.213,distance*.117)
    const elbow=move(between(start,target,rand(.39,.562)),heading,length*.693).add(jitter(length,length*.813))
    const vertical=target.clone().sub(elbow).normalize()
    const rank=depth===0?0:depth<=2&&width>.038?1:depth<5&&width>.013?2:3
    const end=width*(depth?rand(.586,.849):rand(.72,.864))
    if(!depth){
      const foot=between(start,elbow,rand(.31,.487)).add(jitter(.081,.068))
      const reach=between(elbow,target,rand(.571,.783)).add(jitter(.096,.069))
      wood([start,foot,elbow,reach,target],[width*1.214,width*1.089,width,width*.893,end],rank)
    }else wood([start,elbow,target],[width*1.073,width*.848,end],rank)
    if(n<=5||depth>=6){
      const early=basalShoots(group,start,elbow,target)
      for(const bud of group){
        const p=bud.p
        const base=early.has(bud)?elbow:target
        const bend=bendAt(base,p,vertical,.54,jitter(.057))
        const radius=Math.min(width*.746,rand(.0061,.0126))
        wood([base,bend,p],[radius,radius*.623,.0021],3)
        limbs.at(-1).terminal=true
        crownTip(bud,bend)
      }
      return
    }
    const [left,right]=divide(group,goal)
    grow(target,left,end,depth+1,vertical,arm)
    grow(target,right,end,depth+1,vertical,arm)
  }

  // The original pollard head is broader towards the road than the
  // trunk below it. Project a ring of unequal leaders away from that
  // head, staggered over the first metre or so of live wood.
  const count=[9,6,8,7,9,7][id]
  const phase=rand(-.324,.484)
  const arms=[]
  for(let i=0;i<=count;i++){
    const axis=i===count
    const a=(axis?(id%2?-.361:2.865):phase+i*tau/count)+rand(-.216,.203)
    const start=move(root,polar(a,axis?.038:rand(.044,.132),rand(-.22,.185)))
    const low=(i+2*id)%4===0&&!axis
    const throwM=axis?rand(.73,1.286):rand(1.417,2.347)
    const source=polar(a,throwM)
    const height=axis?rand(3.541,4.341):low?rand(1.836,2.581):rand(2.397,3.629)
    const shoulder=source.setY(height)
    if(shoulder.z>.174)shoulder.y+=.474*clamp(shoulder.z,0,1)
    const heading=shoulder.clone().sub(start).normalize()
    arms.push({start,shoulder,heading,buds:[],axis})
  }
  // Assign each tip to the arm which can reach it with the least
  // deflection. Account for both distance and angular continuation,
  // allowing boughs from adjacent arms to interleave at the boundary.
  for(const bud of buds){
    const {p}=bud
    let cost=Infinity,host
    const dir=p.clone().sub(root).normalize()
    for(const arm of arms){
      const q=arm.shoulder
      const score=(p.x-q.x)**2+(p.z-q.z)**2+.197*(p.y-q.y)**2+
        5.476*(1-dir.dot(arm.heading))+rand(-.756,.773)
      if(score<cost){cost=score;host=arm}
    }
    host.buds.push(bud)
  }
  for(const arm of arms){
    const weight=arm.buds.length/buds.length
    if(weight<.001)continue
    arm.width=d*clamp((weight+.021)**.469*rand(.838,1.164),arm.axis?.299:.238,.551)
    grow(arm.start,arm.buds,d,0,arm.heading,arm)
  }

  // A long woody internode cannot taper to zero and then carry a
  // thicker bud. Work back from the surveyed tips, keeping both
  // branches of a fork narrower than the wood where they emerge.
  const shoulders=new Map()
  for(let i=limbs.length-1;i>=0;i--){
    const {path,rank,r,terminal,foliated}=limbs[i]
    if(rank!==3||path.length!==3)continue
    const [a,b,p]=path
    if(terminal){
      const radius=Math.max(r[0],.0056+Math.min(.0015,a.distanceTo(p)*.0018))
      r[0]=radius
      r[1]=.851*radius
      r[2]=.729*radius
      foliated.r[0]=r[2]
      foliated.r[1]=.621*radius
    }else{
      r[2]=Math.max(r[2],shoulders.get(p)??0)
      r[1]=Math.max(r[1],shoulders.get(b)??0,r[2]*1.029)
      r[0]=Math.max(r[0],r[1]*1.046)
    }
    shoulders.set(a,Math.max(shoulders.get(a)??0,r[0]))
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
        return move(between(path[k],path[k+1],spare(.357,.683)),axis,Math.min(.101,len*spare(.013,.041)))
      }
      const a=bend(0),b=bend(1)
      path.splice(1,1,a,path[1],b)
      r.splice(1,1,r[0]*.917,r[1],r[1]*.911)
    }
    if(!rank||path.at(-1).y>6.71||spare()<.086)continue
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
    limb.carrier=true
    wood([p,side,tip],[.023,.013,.0035],3)
    crownTip({p:tip,n:5,sky:.294},side,.827)
  }

  // An airborne scan sees the sunlit surface more often than the
  // sheltered underside. Extend a few of the inner leaders in the
  // direction of the open carriageway. These are real lower boughs,
  // with alternate shoots and occasional ends curling back upwards.
  const suitable=limbs.filter(m=>m.rank===1&&!m.root&&
    m.path.at(-1).z>.487&&m.path.at(-1).z<2.539&&m.path.at(-1).y<5.347)
  const bases=suitable.map(m=>({m,y:m.path.at(-1).y+spare(-.911,.938)})).sort((a,b)=>a.y-b.y)
  const chosen=[]
  for(const {m} of bases){
    const p=m.path.at(-1)
    if(chosen.some(x=>x.distanceToSquared(p)<.983))continue
    const width=Math.min(.046,m.r.at(-1)*spare(.631,.919))
    const dx=spare(-1.052,1.082)
    const edge=spare(3.293,4.117)
    const dy=spare(.362,1.223)
    const finish=vec(p.x+dx,clamp(p.y+dy,4.352,5.659),edge)
    const path=[p]
    for(let i=1;i<6;i++){
      const f=i/6
      const node=between(p,finish,f).add(jitter(.099,.068))
      const bow=Math.sin(Math.PI*f)
      node.z-=bow*.237
      node.x+=bow*dx*.363
      node.y+=bow*.269
      path.push(node)
    }
    path.push(finish)
    wood(path,path.map((_,j)=>width*(1-.927*j/6)),2)
    for(let i=1;i<=6;i++){
      const from=path[i]
      if(from.y<3.031)continue
      const heading=from.clone().sub(path[i-1]).normalize()
      const branch=polar((i%2?Math.PI:0)+spare(-.677,.579),spare(.384,.814),spare(.061,.392))
      const last=move(from,branch).addScaledVector(heading,.146)
      const mid=between(from,last,.528).add(jitter(.116,.081))
      const span=width*spare(.264,.644)
      wood([from,mid,last],[span,span*.68,.0036],3).carrier=true
      for(let j=0;j<5;j++){
        if(!j&&spare()<.431)continue
        const start=j===4?last:j<2?between(from,mid,.417+.436*j):between(mid,last,.227+(j-2)*.479)
        const dir=polar(Math.atan2(branch.z,branch.x)+(j%2?1:-1)*spare(.377,1.413),spare(.162,.399),spare(-.214,.276))
        const tip=move(start,dir)
        if(Math.abs(tip.z)>4.148||Math.abs(tip.x)>4.173)continue
        tip.y=Math.max(tip.y,4.183)
        const prev=between(start,tip,.46).add(jitter(.049,.033))
        wood([start,prev,tip],[.0051,.0034,.0019],3)
        crownTip({p:tip,n:spare(4.6,7.32),sky:spare(.155,.418)},prev,spare(.546,.847))
      }
    }
    chosen.push(p)
    if(chosen.length>=5+id%3)break
  }

  // On a spreading avenue tree, the lower side shoots form smaller
  // horizontal shelves. Search the actual branch network for a live
  // attachment, and leave occasional gaps between adjacent shelves.
  const spans=limbs.filter(m=>m.rank<=1&&!m.root)
  const countLow=6+(id%3)
  for(let j=0;j<countLow;j++){
    const side=j%2?-1:1
    const shift=spare(-.406,.422)
    const extent=clamp(-1.849+Math.floor(j/2)*1.392+.192*(id%2)+shift,-2.26,2.88)
    const end=vec(side*spare(2.692,3.962),spare(3.09,4.31),extent)
    const verge=t=>2.946+1.284*clamp((t+.318)*.908,0,1)
    end.y=Math.max(end.y,verge(end.z)+spare(.063,.313))
    let score=Infinity,start,head,thickness
    for(const m of spans){
      for(let k=1;k<m.path.length;k++){
        const p=m.path[k]
        if(p.y<1.644||p.y>end.y+.058||side*p.x<.209)continue
        const dir=p.clone().sub(m.path[k-1]).normalize()
        const to=end.clone().sub(p)
        const gap=to.length()
        if(gap<1.393||gap>3.787)continue
        const cost=(gap-2.232)**2+1.741*(1-to.normalize().dot(dir))+
          .354*(end.y-p.y-.754)**2+spare(-.24,.249)
        if(cost<score){score=cost;start=p;head=dir;thickness=m.r[k]}
      }
    }
    if(!start)continue
    const path=[start],radii=[]
    const span=Math.min(thickness*.671,spare(.038,.071))
    const bow=spare(-.224,.132),axis=axisFor(head,spare(-.513,.424))
    for(let k=1;k<7;k++){
      const f=k/7
      const p=between(start,end,f).add(jitter(.091,.048))
      p.addScaledVector(head,.349*Math.sin(Math.PI*f))
      p.addScaledVector(axis,bow*Math.sin(Math.PI*f))
      p.y+=.179*Math.sin(2.199*f)
      path.push(p)
    }
    path.push(end)
    for(let k=0;k<=7;k++)radii.push(span*(1-.913*(k/7)**1.176))
    wood(path,radii,2)
    for(let k=2;k<8;k++){
      const p=path[k],dir=p.clone().sub(path[k-1]).normalize()
      const angle=Math.atan2(dir.z,dir.x)+(k%2?1:-1)*spare(.633,1.62)
      const tip=move(p,polar(angle,spare(.441,.851),spare(.073,.429))).addScaledVector(dir,.127)
      if(Math.abs(tip.x)>4.241)continue
      tip.y=Math.max(tip.y,verge(tip.z)+.107)
      const mid=move(between(p,tip,.513),dir,.129).add(jitter(.063))
      const radius=Math.min(.032,radii[k]*.667)
      wood([p,mid,tip],[radius,radius*.683,.0031],3).carrier=true
      const n=k>4?4:3
      for(let q=0;q<n;q++){
        const base=q<2?between(p,mid,.523+.401*q):between(mid,tip,.476+.494*(q-2))
        const off=polar(angle+(q%2?1:-1)*spare(.716,1.371),spare(.176,.41),spare(-.201,.263))
        const leaf=move(base,off)
        leaf.y=Math.max(leaf.y,verge(leaf.z))
        if(Math.abs(leaf.x)>4.287)continue
        const joint=between(base,leaf,.466).add(jitter(.049,.031))
        wood([base,joint,leaf],[.0069,.0043,.0017],3)
        crownTip({p:leaf,n:spare(4.791,8.273),sky:spare(.196,.604)},joint,spare(.594,.866))
      }
    }
  }

  laterals(id,limbs,wood,crownTip)

  // A branch over a road is more likely to be pruned at its underside.
  // Raise the lowest limbs towards the asphalt (+z) without shifting the
  // root flare or the points that determine the canopy silhouette.
  const lifted=new Set()
  for(const limb of limbs){
    if(limb.root)continue
    if(limb.terminal&&limb.path.length===3)limb.foliated.internode=true
    // The weight at the original head is carried by many much
    // narrower, upright leaders beyond the first branching point.
    if(limb.rank<2){
      const last=limb.r.length-1
      for(let k=0;k<=last;k++)
        limb.r[k]*=limb.rank?.881-.072*(k/last):.968-.103*(k/last)
    }
    for(const p of limb.path){
      if(lifted.has(p)||!limb.rank&&p===limb.path[0])continue
      lifted.add(p)
      const side=clamp(p.z+.147,0,1.594)
      const underside=1.07+3.162*side-.756*side*side+.314*Math.max(0,p.z-1.13)
      if(p.y<underside+.5){
        const rise=Math.max(0,.5-Math.abs(p.y-underside))
        p.y=Math.max(p.y,underside)+.5*rise*rise
      }
      p.y+=.241*clamp(p.z-1.316,0,2.757)*clamp((7.17-p.y)/1.72,0,1)
    }
  }
  for(const [o,base,p,q,k] of attachments){
    o.sub(base).addScaledVector(p,1-k).addScaledVector(q,k)
  }
  return {cfg,limbs,clusters,shoots}
}
