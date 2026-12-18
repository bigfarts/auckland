// Recover irregular bud groups from the classified point survey. The
// leader divides into unequal scaffolds and each of those divides again
// towards the local maxima. The three viewing distances reuse these same
// fork and bud coordinates, including when the tree has shed its leaves.
import {basalShoots,bendAt} from './vegetation-twiglets.js'
import {canopies} from './vegetation-canopies.js'
import {jitterSeed,clamp,mix} from './world.js'
import {vec,between,move,polar,axisFor,tau,tint} from './vegetation-geometry.js'

// Canonical stem radius, scaffold height, low shoot level and crown
// width in the tree's local frame. The receiving site supplies the
// measured trunk location, offsets, crown radii, orientation and height.
const habits={
  avenue:   [11931,.174,2.694,4.766,3.721,6,0,0xcfc6ad],
  plane:    [ 8217,.227,1.81, 4.313,3.759,7,0,0xefe3c9],
  lime:     [32511,.209,2.241,4.136,3.571,6,0,0xcbbca4],
  verge:    [56412,.176,2.718,4.496,3.531,5,0,0xd0c1a8],
  standard: [65893,.154,4.789,5.959,3.193,5,0,0xc2b5a1],
  young:    [81071,.131,5.857,6.903,2.97, 4,0,0xb7ab88],
  poplar:   [ 3572,.158,1.497,2.917,3.329,6,0,0xb4af98],
  broad:    [31318,.197,1.538,3.051,3.624,6,1,0xb5ac97],
  bush:     [ 5938,.176,.819, 2.411,3.532,6,1,0xb7aa99],
  thicket:  [52386,.142,.984, 2.683,3.397,5,1,0xa89b8c],
  podocarp: [ 2739,.154,3.944,4.728,3.193,7,1,0xc8b69d],
  kauri:    [ 9135,.308,4.873,6.184,3.553,6,1,0xe0c5a1],
  fig:      [11350,.322,.829, 2.856,3.677,7,1,0xc0bba9],
  coast:    [31661,.241,.811, 2.214,3.831,6,1,0xb1c3d0],
  rock:     [32186,.211,1.387,3.365,3.73, 7,1,0xb4c5d2]
}

const turn=2.39996323
const lengthXZ=p=>Math.hypot(p.x,p.z)
const widthAt=(a,b,u)=>Math.sqrt(mix(a*a,b*b,u))
export function hasBuds(form){return Object.hasOwn(habits,form)}
function profile(form){
  const [seed,trunk,base,low,reach,count,atlas,bark]=habits[form]
  const juvenile=form==='standard'||form==='young'
  const sea=form==='coast'||form==='rock'
  const upright=form==='podocarp'||form==='kauri'||form==='poplar'
  const spread=sea||form==='fig'
  const clear=juvenile||form==='avenue'||form==='verge'
  return {form,seed,trunk,base,low,reach,count,atlas,bark,juvenile,sea,upright,clear,spread}
}

function survey(cfg){
  const data=atob(canopies[cfg.form])
  const buds=[]
  for(let i=0;i<data.length;i+=4){
    const u=(data.charCodeAt(i)-128)/127,v=(data.charCodeAt(i+1)-128)/127
    const f=data.charCodeAt(i+2)/244,w=data.charCodeAt(i+3)/255
    const h=mix(cfg.low,9.678,f)
    const stretch=cfg.form==='poplar'?.797+.192*f:1
    const p=vec(u*cfg.reach*stretch,h,v*cfg.reach*stretch)
    const size=lengthXZ(p)
    if(size>3.81){
      const clip=(3.81+(size-3.81)*.31)/size
      p.x*=clip;p.z*=clip
    }
    buds.push({p,w})
  }
  return buds
}

function centre(points){
  const p=vec()
  for(const a of points)p.add(a.p)
  return p.multiplyScalar(1/points.length)
}

// The first order arms are roughly radial, with one continuing leader.
// Relaxation puts each one between its own groups of terminal shoots.
// Neighbouring arms can end at very different heights.
function scaffold(buds,cfg,rnd){
  const phase=rnd(0,tau),groups=[]
  for(let j=0;j<cfg.count;j++){
    const angle=phase+turn*j+rnd(-.188,.173)
    const shoulder=mix(cfg.low,9.47,rnd(.181,.64))
    const aim=j?polar(angle,rnd(1.811,2.729),shoulder):polar(angle,.274,9.351)
    groups.push({aim,buds:[]})
  }
  for(let pass=0;pass<4;pass++){
    for(const g of groups)g.buds.length=0
    for(const bud of buds){
      let best,d=Infinity
      for(const group of groups){
        const a=group.aim,p=bud.p
        const test=(a.x-p.x)**2+(a.z-p.z)**2+.683*(a.y-p.y)**2
        if(test<d){d=test;best=group}
      }
      best.buds.push(bud)
    }
    for(const g of groups)if(g.buds.length)g.aim=centre(g.buds)
  }
  return groups.filter(g=>g.buds.length).sort((a,b)=>a.aim.y-b.aim.y)
}

// The largest spread across each group defines the direction in which
// it diverges. Seek a natural break near the weighted centre, allowing
// one substantial extension and a lighter, shorter lateral.
function separate(buds,mean){
  const axis=vec(.647,.308,-.461),q=vec(),t=vec()
  for(let j=0;j<3;j++){
    t.set(0,0,0)
    for(const a of buds){
      q.subVectors(a.p,mean)
      t.addScaledVector(q,q.dot(axis))
    }
    if(t.lengthSq()>.0000001)axis.copy(t).normalize()
  }
  buds.sort((a,b)=>a.p.dot(axis)-b.p.dot(axis))
  const min=Math.max(1,Math.round(.269*buds.length))
  let k=min,best=-1
  for(let j=min;j<=buds.length-min;j++){
    const distance=buds[j].p.dot(axis)-buds[j-1].p.dot(axis)
    const score=distance*(1-Math.abs(j/buds.length-.5))
    if(score>best){best=score;k=j}
  }
  return [buds.slice(0,k),buds.slice(k)]
}

// Before the main fork, the bole curves towards the heavier side. Do
// this only once, since epiphytic planting also uses these locations.
function trunk(cfg){
  const rnd=jitterSeed(54962+cfg.seed)
  const {spread,base,clear,trunk:r,form,upright}=cfg
  const a=rnd(0,tau),inclination=spread?.302:clear||upright?.092:.173
  const lateral=polar(a,inclination)
  const socket=move(vec(0,base,0),lateral)
  const path=[vec(0,-.689,0),vec(0,-.014,0),polar(a+.133,.021,.213)]
  const radii=[r*1.62,r*1.581,r*1.232]
  const bend=rnd(-.067,.086)
  const n=Math.max(3,Math.ceil(base/.617))
  for(let i=1;i<=n;i++){
    const f=i/n
    const p=between(path[2],socket,f)
    p.add(polar(a+1.571,Math.sin(f*Math.PI)*bend,0))
    p.add(polar(1.15+a+5.414*f,Math.sin(f*Math.PI)*.026,0))
    path.push(p)
    radii.push(r*(1-.103*f+.06*Math.exp(-12*f)+.122*Math.pow(f,6)))
  }
  // Keep an uninterrupted axis in emergent trees. Broadleaf leaders
  // divide near the crown base, spreading at a range of inclinations.
  const root=path.length-1
  const extra=cfg.upright?Math.min(8.51,cfg.low+3.829):cfg.juvenile?base+.923:
    cfg.form==='bush'||cfg.form==='thicket'?base+1.179:base+(spread?1.308:1.687)
  const drift=polar(a+rnd(-1,1),upright?.233:cfg.clear?.219:spread?.752:.483)
  const count=cfg.count
  for(let j=1;j<count;j++){
    const f=j/(count-1)
    const p=move(socket,drift,f).setY(mix(base,extra,f**1.42))
    p.add(polar(a+j*.939,.055+.035*f))
    path.push(p)
    radii.push(r*(.96-.614*f**.828))
  }
  return {path,radii,root}
}

const perches=new Map()
export function stemRest(form,key){
  if(!hasBuds(form))return
  const cfg=profile(form)
  if(!cfg.atlas)return
  if(!perches.has(form))perches.set(form,trunk(cfg))
  const {path,radii,root}=perches.get(form)
  const k=root+key%3
  return {p:path[k],r:radii[k]}
}

function roots(cfg,rnd,wood){
  const {trunk:r,spread,form}=cfg
  const count=form==='fig'?13:spread?10:cfg.juvenile?5:7
  const flange=form==='fig'||form==='kauri'
  for(let j=0;j<count;j++){
    const a=j*tau/count+rnd(-.181,.191),h=r*rnd(.69,1.088)
    const w=r*(flange?rnd(2.373,4.614):cfg.clear?rnd(1.91,2.669):rnd(2.264,3.919))
    const start=polar(a,.29*r,rnd(1.241,flange?3.323:2.19)*h)
    const heel=polar(a+.061,r*1.04,.612*h)
    const jog=polar(a-.124,w*.723,.021)
    if(cfg.clear){
      // The flutes of these street trees continue into the exposed soil.
      // Follow an oblique buttress out of the stem before diving through
      // the ground. Keep the last section inside the existing root plate.
      const rise=mix(.82,1.24,clamp((h/r-.69)*2.51,0,1))
      const knee=polar(a+.076,1.147*r,1.82*h*rise)
      const rib=polar(a-.074,Math.min(w*.786,r*1.576),1.036*h*rise)
      const toe=polar(a-.01,Math.min(w*.93,r*1.821),.487*h*rise)
      start.y+=1.486*h*rise
      wood([start,knee,rib,toe,polar(a+.046,w,-.126)],
        [.658*h,.48*h,.386*h,.277*h,.084*h],1,true)
    }else wood([start,heel,jog,polar(a+.046,w,-.126)],[.658*h,.591*h,.247*h,.072*h],1,true)
  }
}

// Coastal pōhutukawa often have several fluted stems at ground level.
// A supported arch is stout near the trunk, turns with the grain, then
// reaches out again. Bend only the inner wood. Keep each branch's last
// two sockets and all the measured terminal shoots in place.
function arch(cfg,i,route,widths,heading){
  const low=i<3
  const rnd=jitterSeed(cfg.seed*31+i*511)
  const [start,a,knee,b,u]=route
  const axis=polar(heading,1),side=polar(heading+1.571,1)
  const swing=rnd(.119,.213)*(i%2?-1:1)
  const f=clamp(start.distanceTo(u)*.406,.42,1)
  if(low){
    a.lerp(start,.177).addScaledVector(axis,-.079*f)
    a.y+=.131*f
  }
  a.addScaledVector(side,-swing*f*.376)
  knee.addScaledVector(axis,(low?.062:-.091)*f)
  knee.addScaledVector(side,swing*f)
  knee.y+=rnd(-.087,.148)*f
  const knuckle=between(a,knee,.465)
  knuckle.addScaledVector(axis,rnd(-.127,-.044)*f)
  knuckle.addScaledVector(side,swing*f*.318)
  const neck=between(knee,b,.551)
  neck.addScaledVector(axis,rnd(.019,.094)*f)
  neck.addScaledVector(side,-swing*f*.201)
  const [r0,r1,r2,r3,r4]=widths
  const strength=low?rnd(1.185,1.409):rnd(1.037,1.197)
  const radii=[r0*strength,r1*strength,r1*(.506+.428*strength),
    r2*mix(1,strength,.716),r2*mix(.903,strength,.36),r3*mix(1,strength,.233),r4]
  // Relax short, sharply flexed joints without letting a horizontal
  // shelf collapse back onto the limb below.
  const path=[start,a,knuckle,knee,neck,b,u]
  const relaxed=path.slice(1,5).map((p,j)=>{
    const left=path[j],right=path[j+2]
    const l=p.distanceTo(left),r=p.distanceTo(right)
    const centre=between(left,right,l/(l+r))
    return between(p,centre,low?.268:.422)
  })
  return {path:[start,...relaxed,b,u],radii}
}

// Adventitious roots hang from the underside of sheltered elbows.
// A few thicker ropes feed a broom of short, wiry ends.
function tassels(path,rnd,wood){
  const f=rnd(.263,.772),fall=rnd(.32,.957)
  const a=path[3],b=path[4]
  const length=fall*clamp(.51+Math.hypot(a.x-b.x,a.z-b.z)*2.3,.52,1.11)
  for(let j=0;j<17;j++){
    const spin=j*turn,d=rnd(.267,1.13),k=rnd(-.121,.141)
    const start=between(a,b,f+k*1.354).add(polar(spin,.019))
    const end=move(start,vec(k*.413,-Math.min(start.y-.317,length*d),k*.393))
    const u=between(start,end,.367).add(polar(spin,.023))
    const v=between(u,end,.461).add(polar(spin+.834,.019))
    end.add(polar(spin+2.41,.046*d))
    const r=j%5===0?.0112:.0058
    const stain=tint(0x946859,.84+.223*Math.cos(2.136*j))
    const root=wood([start,u,v,end],[r,r*.818,r*.512,.0009],3,false,stain)
    root.aerial=true
  }
}

// Place a bouquet along a bent terminal twig. Near the eye its outer
// shoots unfold into individual blades, the more sheltered interior
// retains the folded clusters and the entire woody scaffold remains
// visible after leaf-fall.
function flush(branch,bud,cfg,rand,cluster,shoots){
  const {p,w}=bud,stem=branch[1]
  const direction=p.clone().sub(stem).normalize()
  const n=clamp(Math.round((cfg.atlas?4.3:4.8)+3.48*w+rand(-1.23,.967)),4,9)
  const phase=rand(0,tau)
  const scale=cfg.form==='young'?.414:cfg.form==='standard'?.443:cfg.clear?.527:
    cfg.form==='poplar'?.539:cfg.spread?.581:cfg.atlas?.559:.547
  const radius=scale*rand(.788,1.17)*(.853+.371*w)
  const habit=rand(.837,1.243)
  const reach=move(p,direction,Math.min(.162,.265*radius))
  for(let j=0;j<n;j++){
    const theta=phase+turn*j+rand(-.34,.38)
    const u=rand(-.485,.77)
    const v=polar(theta,Math.sqrt(1-u*u),u)
      .addScaledVector(direction,j===0?3.17:rand(.164,1.071)).normalize()
    const edge=axisFor(v,rand(-1.573,1.589))
    const o=j===0?p.clone():j%3===2?between(p,reach,rand(.233,.883)):between(stem,p,rand(.117,.928))
    const r=radius*rand(.778,1.252)
    const bias=habit*rand(.798,1.191)
    const spray={o,u:edge,v,r,bias,detail:j===0||j===3||j===4&&w>.471}
    shoots.push(spray);cluster.push(spray)
  }
  return reach
}

// A heavy evergreen spray needs wood beneath it even on a thin, low
// limb. Estimate the supported area from the actual fans, then carry
// that demand back through every junction to the carved scaffold.
function sapwood(limbs,tips,clusters){
  const demand=new Map(),shoots=new Map(),leafed=new Set()
  for(let i=0;i<tips.length;i++)shoots.set(tips[i].p,i)
  for(let i=limbs.length-1;i>=0;i--){
    const m=limbs[i],{rank,path,r,terminal,phase}=m
    if(rank<2)continue
    const p=path.at(-1),base=path[0]
    if(terminal){
      const index=shoots.get(p),group=clusters[index],knot=path[1]
      const length=base.distanceTo(knot)+knot.distanceTo(p)
      let area=0
      for(const shoot of group)area+=shoot.r*shoot.r
      const radius=.00371+.00543*area**.349*length**.779
      r[0]=Math.max(r[0],Math.min(.023,radius))
      r[1]=Math.max(r[1],r[0]*.64)
      // Long laterals retain smaller sprays farther back, on either
      // side of the elbow. Leave the leading spray at the actual bud.
      if(length>.593&&!leafed.has(base)){
        leafed.add(base)
        group[3].o=between(base,knot,.139+.114*Math.sin(phase))
        if(group.length>4)group[2].o=between(knot,p,.612+.123*Math.cos(phase))
      }else if(length>.824)group[3].o=between(base,knot,.756+.217*Math.sin(phase))
      if(length>1.03)group[1].o=between(knot,p,.272+.147*Math.cos(phase))
      // A pendant leader still sends out leafy side shoots seeking
      // the light. Keep some of this volume high on a trailing spur.
      if(base.y-p.y>.524){
        const side=group[3]
        side.o=between(base,knot,.827+.113*Math.cos(phase))
        side.v.y=.196+.238*Math.sin(phase)
        side.v.normalize()
        side.u=axisFor(side.v,.268*Math.sin(phase))
      }
      // Carry a sleeve through the bud if this lateral is long in
      // either its natural position or the raised street-tree form.
      const dy=Math.abs(base.y-p.y)
      const lift=Math.abs(rise(base.y)-rise(p.y))
      if(length+Math.max(0,lift-dy)>.697)m.reach=tips[index].reach
      // On the shorter leaders, continue the taper straight through
      // the leafy node. The tip and the new growth are collinear.
      else m.end=tips[index].reach
    }else{
      let total=0
      for(let k=path.length-1;k>0;k--){
        total+=demand.get(path[k])??0
        if(!total)continue
        r[k]=Math.max(r[k],Math.min(rank===2?.056:.032,Math.sqrt(total)))
        total=Math.max(r[k]*r[k],total)
      }
      if(!total)continue
      r[0]=Math.max(r[0],1.027*r[1])
    }
    demand.set(base,(demand.get(base)??0)+r[0]*r[0]*.834)
  }
  // Do not let the collar of an unusually loaded child outgrow its
  // parent. Keep the original stem and primary forks unchanged.
  const radius=new Map()
  for(const {rank,path,r} of limbs){
    const parent=radius.get(path[0])
    if(rank>1&&parent&&r[0]>1.105*parent){
      const scale=1.105*parent/r[0]
      for(let j=0;j<r.length;j++)r[j]*=scale
    }
    for(let k=1;k<path.length;k++)radius.set(path[k],r[k])
  }
}

export function scaffoldTree(form){
  const cfg=profile(form),rnd=jitterSeed(cfg.seed),leaf=jitterSeed(cfg.seed+197),detail=jitterSeed(6379+cfg.seed)
  const buds=survey(cfg),limbs=[],clusters=[],shoots=[],tips=[]
  const p0=trunk(cfg)
  const wiggle=(r,t=r)=>vec(rnd(-r,r),rnd(-t,t),rnd(-r,r))
  const wood=(path,r,rank,root=false,colour=null)=>{
    const neutral=rank<=1?1:rank===2?.818:.692
    const shade=detail(.787,1.028)*neutral
    const m={path,r,rank,root,c:colour??tint(cfg.bark,shade),phase:detail(0,tau)}
    limbs.push(m)
    return m
  }
  wood(p0.path,p0.radii,0,true)
  roots(cfg,rnd,wood)
  const groups=scaffold(buds,cfg,rnd)

  // The same succession of forks is kept at every scale. Let the
  // fraction of buds supplied by a fork govern its cross-section. Split
  // parent and child widths smoothly at the intervening collar.
  function bough(start,heading,group,radius,depth,rank,angle){
    const n=group.length
    const centreOfMass=centre(group)
    const len=start.distanceTo(centreOfMass)
    const mid=between(start,centreOfMass,rnd(.468,.683))
    if(depth===1){
      const spread=cfg.spread?.214:cfg.upright?.052:.122
      mid.y-=Math.min(1,len)*rnd(.033,spread)
    }
    const bend=Math.min(.283,len*.144)
    mid.add(wiggle(bend,bend*.617)).addScaledVector(heading,Math.min(.21,len*.13))
    const up=mid.clone().sub(start).normalize()
    const control=between(start,mid,rnd(.362,.552))
    control.addScaledVector(heading,bend*.643).add(wiggle(bend*.486,bend*.349))
    let width=radius*rnd(.637,.827)
    const fine=n<=4||depth>=6||radius<.007
    if(fine)width=Math.min(width,.015)
    const order=Math.max(rank,depth<2&&radius>.054?1:radius>.0145?2:3)
    wood([start,control,mid],[radius*1.047,widthAt(radius,width,.468),width],order)
    if(fine){
      const early=basalShoots(group,start,control,mid)
      for(const bud of group){
        const p=bud.p
        const base=early.has(bud)?control:mid
        const outward=p.clone().sub(base).normalize()
        const knuckle=bendAt(base,p,up,rnd(.421,.666),wiggle(Math.min(.078,p.distanceTo(base)*.105)))
        const r=clamp(width*leaf(.392,.797),.0038,.0121)
        const path=[base,knuckle,p]
        wood(path,[r,r*.578,.0026],3)
        limbs.at(-1).terminal=true
        const cluster=[]
        const reach=flush(path,bud,cfg,leaf,cluster,shoots)
        clusters.push(cluster)
        tips.push({p,knuckle,outward,reach,spray:cluster[0]})
      }
      return
    }
    const groups=separate(group,centreOfMass)
    for(const buds of groups){
      const fraction=buds.length/n
      const r=width*clamp(Math.sqrt(fraction)*rnd(.849,1.091),.439,.924)
      bough(mid,up,buds,r,depth+1,order,angle)
    }
  }

  for(let i=0;i<groups.length;i++){
    const arm=groups[i],goal=arm.aim
    const {path,radii,root}=p0
    const n=arm.buds.length
    const t=lengthXZ(goal),heading=Math.atan2(goal.z,goal.x)
    const base=path[root+i]
    let start=base
    const spread=cfg.spread&&i<3
    if(spread)start=polar(heading,cfg.trunk*.46,rnd(-.087,.064))
    const u=between(start,goal,cfg.upright?rnd(.333,.571):rnd(.376,.588))
    const axis=polar(heading+1.571,1)
    const stretch=spread?.514:cfg.upright?.139:.261
    u.addScaledVector(axis,rnd(-.183,.174))
    const span=Math.max(.003,lengthXZ(u))
    const reach=Math.min(.718,t*.637)*stretch
    u.x+=reach*u.x/span
    u.z+=reach*u.z/span
    if(!cfg.upright&&i<4)u.y-=rnd(.041,.217)
    const elbow=between(start,u,rnd(.43,.632)).addScaledVector(axis,rnd(-.132,.133))
    elbow.y+=spread?rnd(.15,.371):cfg.upright?rnd(-.093,.127):rnd(-.181,.088)
    const a=between(start,elbow,.428).add(wiggle(.052,.024))
    if(!spread)a.y+=.068
    const b=between(elbow,u,.555).add(wiggle(.082,.053))
    const route=[start,a,elbow,b,u]
    const demand=Math.sqrt(n/buds.length)*cfg.trunk
    const r=clamp(demand*(spread?1.19:1.017),.027,radii[root+i]*.833)
    const r1=r*rnd(.548,.742)
    const widths=[r*1.164,r*1.021,r*.916,widthAt(r1,r,.409),r1]
    if(cfg.sea){
      const curved=arch(cfg,i,route,widths,heading)
      wood(curved.path,curved.radii,1)
      if(i<3)tassels(curved.path,detail,wood)
    }else wood(route,widths,1)
    // Avoid a single spoke ending in a dense brush. Divide the load at
    // this bend and leave one trailing branch sprouting at the shoulder.
    const parts=separate(arm.buds,goal)
    const tangent=u.clone().sub(b).normalize()
    for(let j=0;j<2;j++){
      const src=j||i%3===1?u:b
      const width=r1*Math.sqrt(parts[j].length/n)*rnd(.941,1.16)
      bough(src,tangent,parts[j],width,1,1,heading)
    }
  }

  // A fork continues carrying sap beyond the nominal colour boundary
  // between branch and shoot. Retain that section even after the leaves
  // have gone, so an extended winter lateral never looks detached.
  if(!cfg.atlas){
    // Small outward shoots survive between the major forks. Their
    // bases stay on actual branch rings and their ends stay inside the
    // measured envelope, away from neighbouring clusters of buds.
    const spur=jitterSeed(8871+cfg.seed),grow=jitterSeed(9289+cfg.seed)
    const branches=limbs.filter(m=>!m.root&&(m.rank===1||m.rank===2)&&m.path.length>2)
    let remaining=cfg.juvenile?4:cfg.upright?5:8
    for(const m of branches){
      if(!remaining)break
      const j=m.path.length>4?(spur()<.52?2:3):1
      const base=m.path[j],radius=m.r[j]
      if(radius<.021||base.y<cfg.low-.862||base.y>7.872)continue
      if(spur()>(m.rank===1?.88:.52))continue
      const v=m.path[j+1].clone().sub(m.path[j-1]).normalize()
      const side=axisFor(v,spur(0,tau))
      const dir=move(side,v,spur(.394,1.038))
      dir.y=Math.abs(dir.y)+spur(.283,.772)
      if(cfg.upright)dir.y+=.648
      dir.normalize()
      const length=spur(.512,1.294)
      const q=move(base,dir,length*.523)
      q.y+=Math.max(.02,(cfg.low-base.y)*.477)
      if(lengthXZ(q)>cfg.reach*.836)continue
      const head=move(q,dir,length*.487)
      head.y=Math.max(head.y,cfg.low+.713)
      if(head.y>8.946||lengthXZ(head)>cfg.reach*.914)continue
      if(buds.some(b=>b.p.distanceToSquared(head)<.216))continue
      const bow=move(between(base,q,.471),v,spur(-.061,.103))
      bow.y-=spur(.012,.041)
      const width=Math.min(.029,radius*.64)
      wood([base,bow,q],[width,width*.807,width*.568],2)
      const n=spur()<.387?2:3
      for(let k=0;k<n;k++){
        const wing=axisFor(dir,turn*k+base.x)
        const p=k?move(between(q,head,spur(.541,.881)),wing,spur(.233,.486)):head
        p.y=Math.max(p.y,cfg.low+.617)
        const knuckle=move(between(q,p,spur(.416,.622)),dir,.071)
        knuckle.y-=spur(.008,.078)
        const path=[q,knuckle,p]
        wood(path,[.0121,.0079,.0026],3)
        limbs.at(-1).terminal=true
        const cluster=[],reach=flush(path,{p,w:grow(.011,.176)},cfg,grow,cluster,shoots)
        tips.push({p,knuckle,outward:p.clone().sub(q).normalize(),reach,spray:cluster[0]})
        clusters.push(cluster)
      }
      remaining--
    }
    for(const m of limbs){
      if(m.rank<2)continue
      const floor=m.terminal?[.0098,.0067,.0041]:[.0138,.0107,.0092]
      for(let j=0;j<m.r.length;j++){
        const r=m.r[j]
        m.r[j]=Math.max(floor[j],r*(1+.601*Math.exp(-r*38)))
      }
    }
  }
  if(cfg.atlas)sapwood(limbs,tips,clusters)
  return {cfg,limbs,clusters,shoots,tips}
}

export function raiseCanopy(model){
  // Higher limbs over a footpath need clearance. Preserve smooth bark
  // and foliage attachment by applying one continuous vertical mapping
  // to every shared control point, including bare winter tips.
  const points=new Set()
  for(const {path} of model.limbs)for(const p of path)points.add(p)
  for(const {o} of model.shoots)points.add(o)
  for(const {reach} of model.tips)points.add(reach)
  const {cfg}=model
  cfg.lifted=cfg.form==='verge'?.714:cfg.atlas===0?.982:1.554
  for(const p of points)p.y=rise(p.y,cfg.lifted)
}
export function rise(y,lift=1.554){
  const f=clamp(y/9.981,0,1)
  return y+lift*Math.sin(Math.PI*f)*Math.min(1,f*3.661)
}


// Preserve visible crown area when individual stems become too small
// to resolve. Coalesce only neighbours within the same side of a fork.
// A separated group keeps its exact origin and projected silhouette.
export function groupedCanopy(model){
  const {clusters,cfg}=model
  if(cfg.juvenile)return clusters
  const result=[]
  for(let j=0;j<clusters.length;j++){
    const group=clusters[j]
    if(j+1===clusters.length){result.push(group);break}
    const next=clusters[j+1]
    const a=group[0],b=next[0],span=a.o.distanceToSquared(b.o)
    if(span>1.329){result.push(group);continue}
    const main=a.r>b.r?a:b
    const n=group.length+next.length
    const focus=between(a.o,b.o,next.length/n)
    let area=0
    for(const shoot of group)area+=shoot.r**2
    for(const shoot of next)area+=shoot.r**2
    const merged=group.concat(next)
    merged[0]={...main,o:focus,r:Math.sqrt(area/n)}
    result.push(merged)
    j++
  }
  return result
}
