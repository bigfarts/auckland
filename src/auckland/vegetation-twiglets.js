// Bare trees still carry the previous year's woody extensions when
// laminae and green leaf stalks drop. At a distance the same bearing is
// preserved in the paired outline of a tapered shoot. No billboarding.
import {jitterSeed} from './world.js'
import {axisFor,between,limb,polar,move,tau,tint} from './vegetation-geometry.js'

const twig=tint(0xb0a18a),bud=tint(0xeadbc1)

// A scan commonly supplies three to five neighbouring buds at the same
// fork. Let a few lower laterals depart at the preceding node instead of
// forcing each one out of the same tip or back through its own branch.
// Both nodes are on the actual timber centreline at the two close tiers.
export function basalShoots(buds,base,joint,end){
  const early=new Set()
  if(buds.length<2)return early
  const parent=joint.clone().sub(base).normalize()
  const leader=end.clone().sub(joint).normalize()
  const rank=buds.map(bud=>{
    const a=bud.p.clone().sub(joint)
    const b=bud.p.clone().sub(end)
    const stretch=a.length()-b.length()
    const first=a.normalize().dot(parent),last=b.normalize().dot(leader)
    const score=first*.593-last-Math.max(0,stretch-.148)*1.248
    return {bud,score,stretch}
  })
  rank.sort((a,b)=>b.score-a.score)
  for(const q of rank){
    if(early.size>=buds.length-1||early.size>=2)break
    if(early.size>=buds.length-2&&q.score<.183)break
    if(q.stretch<.529&&q.score>-.632)early.add(q.bud)
  }
  return early
}

// Preserve the position of the surveyed tip. Taper the bend to its
// internode length so even a very short twig can't double back on itself.
export function bendAt(start,end,tangent,t,drift){
  const span=end.distanceTo(start)
  drift.addScaledVector(tangent,Math.min(.094,.134*span))
  drift.clampLength(0,span*.173)
  return between(start,end,t).add(drift)
}

export function taper(g,base,end,width,c){
  const direction=end.clone().sub(base)
  const length=direction.length()
  if(length<.003)return
  direction.divideScalar(length)
  const v0=.781,v1=v0+length
  const side=axisFor(direction,base.y*3.57)
  const next=g.p.length/3
  const n=3
  for(let k=0;k<n;k++){
    const p=move(base,side,width)
    g.vertex(p,side,c,k/n,v0,k%2?.776:.89)
    side.applyAxisAngle(direction,tau/n)
  }
  const tip=g.vertex(end,direction,c,.52,v1,1)
  for(let k=0;k<n;k++)g.i.push(next+k,next+(k+1)%n,tip)
}

// Carry a lateral up to one final elbow before it tapers to a bud.
// Long, leafy laterals keep a substantial section through the first
// spray before ending in the current season's short extension.
export function elbow(g,base,knuckle,end,width,c,reach){
  const v=knuckle.clone().sub(base)
  if(v.lengthSq()<.000002)return
  v.normalize()
  const side=axisFor(v,base.y*3.57)
  const start=g.p.length/3
  const rings=reach?3:2
  for(let j=0;j<rings;j++)for(let i=0;i<3;i++){
    const n=move(side,v,.03).normalize()
    const radius=width*(j===0?1:j===2?.639:reach?.787:.627)
    const p=move(j===0?base:j===1?knuckle:end,side,radius)
    g.vertex(p,n,c,.333*i,.461+j*.157,j?.896:.814)
    side.applyAxisAngle(v,tau/3)
  }
  const tip=g.vertex(reach??end,v,c,.36,.893,1)
  for(let j=0;j<3;j++){
    const a=start+j,b=start+(j+1)%3
    g.i.push(a,b,b+3,a,b+3,a+3)
    if(reach)g.i.push(a+3,b+3,b+6,a+3,b+6,a+6,a+6,b+6,tip)
    else g.i.push(a+3,b+3,tip)
  }
}

// The last ring of the extension is also the basal ring of its terminal
// bud. Changing the bud colour with the season leaves this join intact,
// even when the shaft is less than a pixel wide against a bright sky.
function extension(g,base,knot,end,dir,width,length){
  const shaft=end.clone().sub(base)
  if(shaft.lengthSq()<.0001)return
  // Carry the stem frame along its own tangent through the last bend.
  // A fixed frame would pinch the wood as a shoot turns into the light.
  const head=knot?knot.clone().sub(base).normalize():shaft.normalize()
  const middle=move(head,dir).normalize()
  const side=axisFor(head,base.z*4.37)
  let prior
  for(let j=knot?0:1;j<=2;j++){
    const a=j===2?end:j===1&&knot?knot:base
    const r=width*(j===2?.667:j===1&&knot?.817:1)
    const tangent=j===2?dir:j&&knot?middle:head
    side.addScaledVector(tangent,-side.dot(tangent)).normalize()
    const start=g.p.length/3
    for(let i=0;i<3;i++){
      const p=move(a,side,r)
      const n=move(side,tangent,j===2?.196:.056).normalize()
      g.vertex(p,n,j===2?bud:twig,i/3,j===2?-11:.318+j*.19,.843+.057*j)
      side.applyAxisAngle(tangent,tau/3)
    }
    if(prior!==undefined)for(let i=0;i<3;i++){
      const m=(i+1)%3
      g.i.push(prior+i,prior+m,start+m,prior+i,start+m,start+i)
    }
    prior=start
  }
  const tip=g.vertex(move(end,dir,length),dir,bud,.5,-10.98,1)
  g.i.push(prior,prior+1,tip,prior+1,prior+2,tip,prior+2,prior,tip)
}

function node(start,bend,end,t){
  if(!bend)return between(start,end,t)
  return t<.5?between(start,bend,2*t):between(bend,end,2*t-1)
}

// A light plane shoot may extend almost a metre beyond its last fork.
// Continue the three-sided taper right through its leaf nodes and on to
// the winter bud. A pointed cone here would pinch out before the bud,
// leaving apparent gaps against the sky long before the next distance tier.
function buddingShoot(g,m,end,dir){
  const [a,b,p]=m.path,q=m.foliated.path[1]
  const span=a.distanceTo(p),r=m.r[0]
  const first=b.clone().sub(a).normalize(),last=p.clone().sub(b).normalize()
  const frame=axisFor(first,m.phase)
  let previous
  function section(x,d,radius,tone,v){
    // Project the preceding radius into the new cross-section so the
    // faces don't twist around each other on an ascending shoot.
    frame.addScaledVector(d,-frame.dot(d)).normalize()
    const n=g.count
    for(let j=0;j<3;j++){
      g.vertex(move(x,frame,radius),move(frame,d,.035).normalize(),tone,j/3,v)
      frame.applyAxisAngle(d,tau/3)
    }
    if(previous!==undefined)for(let j=0;j<3;j++){
      const k=(j+1)%3
      g.i.push(previous+j,previous+k,n+k,previous+j,n+k,n+j)
    }
    previous=n
    return n
  }
  section(a,first,r,m.c,.421)
  const bend=move(first,last).normalize()
  if(span>.37&&first.dot(last)<.857){
    // Round the change of direction. Both lower lateral bearings
    // begin beyond the second shoulder on the original centreline.
    section(between(a,b,.737),move(bend,first).normalize(),.885*r,m.c,.51)
    section(between(b,p,.263),move(bend,last).normalize(),.812*r,m.c,.586)
  }else section(b,bend,m.r[1],m.c,.558)
  const lower=section(p,last,m.r[2],m.c,.689)
  const upper=section(q,move(last,dir).normalize(),m.foliated.r[1],twig,.786)
  const rim=section(end,dir,.463*r,bud,-11)
  const tip=g.vertex(move(end,dir,.023),dir,bud,.5,-10.98)
  g.i.push(rim,rim+1,tip,rim+1,rim+2,tip,rim+2,rim,tip)
  if(m.laterals)sideShoots(g,m,m.path)
  for(const o of m.foliated.spurs){
    const i=o.distanceToSquared(p)<o.distanceToSquared(q)?lower:upper
    spurTip(g,i,o,m.c)
  }
}

export function winterTwigs(g,model,level,rings){
  const rnd=jitterSeed((model.cfg.seed??7219)+4133)
  const radius=model.cfg.juvenile?.874:1
  if(model.tips){
    if(level>1||!rings)return
    // Near the eye the map contains the last parent rings. At the
    // middle distance it receives the terminal locations directly,
    // so each reduced shoot is continuous all the way to its bud.
    const lateral=jitterSeed(16747+model.cfg.seed),side=jitterSeed(6241+model.cfg.seed)
    const habit=jitterSeed(12898+model.cfg.seed)
    for(const {p,reach,spray,knuckle} of model.tips){
      // The carrier from scaffoldTree ends at a 4.1 mm radius. Keep
      // its next internode close to that section, with a small swelling
      // at the collar. A thick new leader makes the silhouette jagged.
      const span=radius*rnd(.00414,.00506)
      const length=rnd(.014,.024)
      // Opposite faces of a live shoot catch different amounts of
      // light. Guide each new leader around a small node, then lift it
      // towards the sky. The first internode already bears the leaves.
      const growth=p.clone().sub(knuckle).normalize()
      const leader=reach.clone().sub(p).normalize()
      const shoulder=axisFor(growth,habit(0,tau))
      const dir=move(leader,spray.v,.414).addScaledVector(shoulder,habit(.121,.516))
      dir.y+=habit(-.057,.464)
      dir.normalize()
      const end=move(reach,dir,spray.r*rnd(.287,.561))
      const second=rnd()<.711,third=rnd()<.706
      if(!level){
        extension(g,p,reach,end,dir,span,length)
        const ring=rings.get(p)
        const start=node(knuckle,ring,p,lateral(.553,.947))
        const direction=move(shoulder,growth,lateral(.841,1.917)).normalize()
        const size=lateral(.241,.678)*spray.r
        const tip=move(start,direction,size)
        tip.y+=lateral(.041,.312)*size
        if(size>.233){
          const knot=move(between(start,tip,.513),growth,size*.081)
          knot.y-=size*.073
          elbow(g,start,knot,tip,span*1.268,twig)
        }else taper(g,start,tip,span*1.079,twig)
        if(second){
          const internode=node(knuckle,ring,p,lateral(.071,.487))
          const v=shoulder.clone().applyAxisAngle(growth,2.3999)
          v.addScaledVector(growth,lateral(.82,1.976)).normalize()
          v.y+=lateral(.048,.288)
          const q=move(internode,v,lateral(.239,.571)*spray.r)
          if(ring){
            const join=move(between(internode,q,.467),growth,side(.027,.078)*spray.r)
            join.y-=spray.r*side(.028,.081)
            elbow(g,internode,join,q,span*1.326,twig)
            const d=move(growth,direction,-.496).normalize()
            const tip=move(join,d,spray.r*side(.226,.454))
            tip.y+=spray.r*.111
            taper(g,join,tip,span*.918,twig)
          }else taper(g,internode,q,span*1.179,twig)
          if(third){
            const origin=between(reach,end,lateral(.001,.561))
            taper(g,origin,move(origin,v,lateral(.186,.417)*spray.r),span*.851,twig)
          }
        }
      }else{
        // The same leader, lower lateral and leaf-bearing internode
        // define the silhouette of the reduced dormant shoot.
        const arm=move(shoulder,growth,1.341).normalize()
        arm.y+=.17
        const joint=between(knuckle,p,.402)
        const side=move(joint,arm,spray.r*(.439+.19*Math.sin(reach.x*6.7)))
        rings.set(p,{head:end,side})
      }
    }
  }else if(model.cfg.vault&&!level){
    for(const m of model.limbs){
      if(!m.terminal)continue
      const last=m.path.at(-1)
      const bearing=last.clone().sub(m.path.at(-2)).normalize()
      // A short internode already bears the final two leaf clusters.
      const base=m.foliated.path[1]
      const side=polar(last.z*3+last.x,.627,.961)
      const dir=move(bearing,side,rnd(.286,.827)).normalize()
      const length=rnd(.074,.237)
      const end=move(base,dir,length)
      if(m.path.length===3)buddingShoot(g,m,end,dir)
      else extension(g,base,null,end,dir,.0046,.023)
      if(length>.196){
        const origin=between(base,end,.456)
        const bud=move(origin,bearing,.114).addScaledVector(side,-.026)
        bud.y+=.038
        taper(g,origin,bud,.0039,twig)
      }
    }
  }
}

// A shoot is usually thinner than a pixel. Two skew diameters
// define the tapered lower section. Three faces of the tetrahedron
// retain its full silhouette with double-sided timber. The tips
// share the upper section and turn away at different angles.
function shootFork(g,base,knot,end,lateral,width,c,distal=.95,joints){
  const axis=knot.clone().sub(base)
  if(axis.lengthSq()<1e-7)return
  axis.normalize()
  const pair=(p,dir,r,v,light)=>{
    const n=g.p.length/3
    for(let j=0;j<2;j++){
      const normal=move(dir,axis,.11).normalize()
      g.vertex(move(p,dir,r),normal,c,j*.52,v,light)
      dir.negate()
    }
    return n
  }
  let side,start
  // When the angle permits, share the parent edge. This both closes
  // the joint and saves two vertices on each retained lateral.
  const join=joints?.get(base)
  if(join&&Math.abs(axis.dot(join.side))<.829){
    start=join.index
    side=axis.clone().cross(join.side).normalize()
  }else{
    side=axisFor(axis,base.y*3.57)
    start=pair(base,side,width*1.22,.421,.842)
    side.applyAxisAngle(axis,tau*.25)
  }
  const top=pair(knot,side,width*distal,.64,.917)
  joints?.set(knot,{index:top,side})
  g.i.push(start,start+1,top,start+1,start,top+1,start+1,top+1,top)
  if(!end)return
  const tip=g.vertex(end,axis,c,.39,.948,1)
  g.i.push(top,tip,top+1)
  if(lateral){
    const t=g.vertex(lateral,lateral.clone().sub(knot).normalize(),c,.21,.827,.968)
    g.i.push(top,top+1,t)
  }
}

// When the last joints are only a few pixels apart, carry a pair of
// measured extremities through each remaining fork. Following the
// original parent links keeps the branch connected even if a smaller
// parent bore a thicker lateral in the original survey.
function coarseForks(limbs,tips,keep){
  const parent=new Map(),groups=new Map()
  for(const m of limbs){
    const p=keep.has(m)?m.path.at(-1):parent.get(m.path[0])
    for(let j=1;j<m.path.length;j++)parent.set(m.path[j],p)
  }
  for(const {p,reach} of tips){
    const fork=parent.get(p)
    if(!fork)continue
    if(!groups.has(fork))groups.set(fork,[])
    groups.get(fork).push(reach)
  }
  // First take the outer leader, then the best-separated lateral.
  const forks=new Map()
  for(const [p,group] of groups){
    let a,b,score=0
    for(const u of group){
      const d=u.distanceToSquared(p)
      if(d>score){a=u;score=d}
    }
    if(!a||score<.011)continue
    score=.053
    for(const u of group){
      if(u===a)continue
      const d=u.distanceToSquared(p),w=u.distanceToSquared(a)
      const reach=Math.min(d,w)*.784+.216*w
      if(d>.037&&reach>score){b=u;score=reach}
    }
    forks.set(p,{a,b})
  }
  return {keep,forks,joints:new Map()}
}

// A young end sometimes sits three or four forks beyond the last thick
// limb. Walk backwards from the visible tips to keep their whole support,
// even if an intervening branch is individually below the width limit.
export function supportingBranches(limbs,level,tips){
  const coarse=level===2&&tips
  const roots=new Set(),keep=new Set()
  for(let j=limbs.length-1;j>=0;j--){
    const m=limbs[j]
    if(m.rank>2){
      // The longer shoots retain their real bends. Shorter sprays
      // can share a pair of tips on the preceding retained joint.
      // The pollards have clusters on side branches as well as on
      // surveyed terminals. Only the final two-point bud can be
      // absorbed into the folded foliage in the middle tier.
      const side=level===1&&!tips&&m.path.length>2
      const long=coarse&&!m.terminal&&
        (m.r[0]>.0143||m.path[0].distanceToSquared(m.path.at(-1))>=.2266)
      if(!side&&!long&&!(level===1&&m.terminal)&&!m.path.some((p,k)=>k&&roots.has(p)))continue
    }
    roots.add(m.path[0])
    keep.add(m)
  }
  return coarse?coarseForks(limbs,tips,keep):{roots,keep,ends:new Map(),joints:tips?null:new Map()}
}

// A branch may spring from a ring the coarse mesh no longer needs.
// Project that one bearing onto the retained segment and carry it down
// through the branch hierarchy. The measured endpoints never move.
export function coarseBranch(m,links,deciduous){
  const p=m.path,n=p.length-1,start=links.get(p[0])??p[0]
  const reduced=m.rank>1||!deciduous||n>4
  if(!reduced||n<2)return start===p[0]?m:{...m,path:[start,...p.slice(1)]}
  const k=m.rank>1?0:Math.floor(p.length/2)
  const path=k?[start,p[k],p[n]]:[start,p[n]]
  const r=k?[m.r[0],m.r[k],m.r[n]]:[m.r[0],m.r[n]]
  for(let j=1;j<n;j++){
    if(j===k)continue
    const a=j<k||!k?start:p[k],b=j<k?p[k]:p[n]
    const v=b.clone().sub(a)
    const t=p[j].clone().sub(a).dot(v)/Math.max(v.lengthSq(),1e-10)
    links.set(p[j],move(a,v,Math.min(1,Math.max(0,t))))
  }
  return {...m,path,r}
}

// The youngest laterals are a few centimetres long. Taper a sliver of
// timber to each leaf-bearing point. The vertex at its end is the exact
// origin of the folded spray and of its instanced spring growth.
function spur(g,p,o,r,c,angle){
  const v=o.clone().sub(p).normalize()
  const u=axisFor(v,angle),n=u.clone().cross(v)
  const i=g.vertex(move(p,u,-r),n,c,.16,.288,.813)
  g.vertex(move(p,u,r),n,c,.78,.288,.901)
  g.vertex(o,n,c,.49,.427)
  g.i.push(i,i+1,i+2)
}

// A longer internode can bend again before it reaches the terminal
// bud. Interpolate on the finished rings so its side shoots always
// start in the wood, even where the lower crown is trained upwards.
export function sideShoots(g,m,points){
  const n=m.path.length-1,scale=(points.length-1)/n
  for(const {source,t,o} of m.laterals){
    const f=scale*(n*t+(1-t)*m.path.indexOf(source))
    const i=Math.floor(f)
    const p=between(points[i],points[i+1],f-i)
    spur(g,p,o,.0047,m.c,m.phase+t)
  }
}

function spurTip(g,a,o,c){
  const base=o.clone().fromArray(g.p,a*3)
  const n=o.clone().fromArray(g.p,(a+1)*3).sub(base).cross(o.clone().sub(base)).normalize()
  const tip=g.vertex(o,n,c,.523,.75)
  g.i.push(a,a+1,tip)
}

// Share the skew diameters of the last internode with its leaf stalks.
// The two ends can face different directions when seen from underneath.
export function leafJoint(g,m){
  const [p,q]=m.path,start=g.count
  shootFork(g,p,q,null,null,m.r[0],m.c,.539)
  for(const o of m.spurs){
    const a=o.distanceToSquared(p)<o.distanceToSquared(q)?start:start+2
    spurTip(g,a,o,m.c)
  }
}

// The final carrier keeps its bend when a lateral springs from it,
// even if a straight chord would fit the top of the canopy. Reuse
// each pair of timber vertices where the next shoot leaves that joint.
function smallFork(g,m,support){
  const {path,r,c,phase}=m,{joints,roots}=support
  const base=m.bearing?between(...m.bearing):path[0],end=path.at(-1),span=base.distanceToSquared(end)
  const width=Math.max(.0158,r[0]*1.143)
  const pivot=m.carrier||roots.has(path[1])
  if(!pivot&&!roots.has(end)&&span<.79){
    const join=joints.get(base)
    const aligned=join&&Math.abs(end.clone().sub(base).normalize().dot(join.side))<.829
    if(span<.324){
      if(aligned)spurTip(g,join.index,end,c)
      else spur(g,base,end,width*1.217,c,phase)
    }else if(aligned)shootFork(g,base,end,null,null,width,c,.409,joints)
    else taper(g,base,end,width,c)
    return
  }
  const bend=pivot||m.foliated||path.length>3
  const knot=pivot?path[1]:bend?path[path.length>>1]:end
  if(bend&&roots.has(end)){
    shootFork(g,base,knot,null,null,width,c,.998,joints)
    shootFork(g,knot,end,null,null,width,c,.86,joints)
  }else shootFork(g,base,knot,bend?end:null,null,width,c,.877,joints)
}

// At middle distance an interior limb needs thickness at both ends.
// A point here would leave a gap right before the next branch, even if
// their centrelines meet. Taper to a point only on the final shoot.
export function wire(g,m,level,support){
  const path=m.path,r=m.r
  const base=path[0],tip=path.at(-1)
  if(level===2&&support?.forks){
    const fork=support.forks.get(tip)
    const width=Math.max(.0238,r[0]*1.12)*1.087
    shootFork(g,base,tip,fork?.a,fork?.b,width,m.c,fork?1.24:.993,support.joints)
    return
  }
  if(level===1&&path.length>2){
    if(support){
      if(support.joints&&m.rank===3){
        smallFork(g,m,support)
        return
      }
      if(!m.terminal){
        const knot=m.carrier||support.roots.has(path[1])
        const budding=support.ends.size>0
        const head=budding?Math.max(.0143,r[0]*1.088):Math.max(.0174,r[0]*1.126)
        const tail=budding?Math.max(.0098,r.at(-1)*1.023):Math.max(.0132,r.at(-1)*1.059)
        const p=knot?[base,path[1],tip]:[base,tip]
        const sizes=knot?[head,Math.max(budding?.0128:.0148,r[1]),tail]:[head,tail]
        limb(g,p,sizes,3,m.c,{phase:m.phase})
      }else{
        const bud=support.ends.get(tip)
        if(!bud){
          taper(g,base,tip,Math.max(.0169,r[0]*1.322),m.c)
          return
        }
        const span=base.distanceTo(bud.head)
        const width=Math.max(.014,r[0]*1.116)*(1+.119*Math.sin(m.phase)+.095*(span-.82))
        if(span>.409){
          // Follow the unpruned shoot through its knuckle. Keep a
          // smaller secondary leader on the longer visible forks.
          const axis=bud.head.clone().sub(base).normalize()
          const centre=between(base,bud.head,.573+.086*Math.cos(m.phase))
          const delta=between(path[1],tip,.1).sub(centre)
          delta.addScaledVector(axis,-delta.dot(axis)).clampLength(0,.252*span)
          const knot=centre.add(delta)
          const side=Math.cos(m.phase)>-.77?bud.side:null
          shootFork(g,base,knot,bud.head,side,width,m.c)
        }else taper(g,base,bud.head,width,m.c)
      }
      return
    }
    if(!m.terminal){
      elbow(g,base,path[1],tip,Math.max(.012,r[0]*1.122),m.c)
      return
    }
  }
  taper(g,base,m.end??m.reach??tip,Math.max(level===1?.0131:.0241,r[0]),m.c)
}
