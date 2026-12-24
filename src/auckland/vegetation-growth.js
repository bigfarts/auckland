// A growth model is shared by all three distances. Shooting positions,
// attachment points, and bends are fixed once, before mesh simplification.
import * as T from '../../vendor/three/three.module.js'
import {streetGirth} from './vegetation-habits.js'
import {grownForks} from './vegetation-callus.js'
import {streetStandard} from './vegetation-saplings.js'
import {scaffoldTree,raiseCanopy,groupedCanopy} from './vegetation-ramification.js'
import {winterTwigs,supportingBranches,coarseBranch,wire,taper,elbow,sideShoots,leafJoint} from './vegetation-twiglets.js'
import {vaultedCrown} from './vegetation-pollards.js'
import {shootVolume,woodShelter} from './vegetation-transport.js'
import {seasonalFamily} from './canopy-calendar.js'
import {finishFor} from './vegetation-bark.js'
import {manawaTip} from './vegetation-manawa.js'
import {deciduousTip} from './vegetation-deciduous.js'
import {ovalBlade} from './vegetation-blades.js'
import {gardenTip} from './vegetation-shrub.js'
import {conifer,needleSpray,needles,tornEnd} from './vegetation-conifers.js'
import {jitterSeed} from './world.js'
import {Surface,DenseLeaves,between,move,polar,vec,cross,axisFor,tint,limb,branchSpray,foldedSpray,lamina} from './vegetation-geometry.js'

const angle=2.39996323


// Estimate sky access from the leaf area of *other* shoots above each
// shoot, integrating five rays through a coarse 3D extinction field.
// This gives a cool, sheltered heart to a crown even when it straddles
// the two sun-shadow cascades. Direct light is shadowed separately.
function skyAccess(shoots){
  const n=24,s=n*n,cells=new Float32Array(n*s)
  const voxels=new Int32Array(shoots.length)
  for(let b=0;b<shoots.length;b++){
    const a=shoots[b]
    const m=move(a.o,a.v,a.r*.61)
    const x=11.5+m.x*1.82,y=1+m.y*1.82,z=11.5+m.z*1.82
    const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
    voxels[b]=Math.round(x)+n*Math.round(z)+s*Math.round(y)
    for(let dx=0;dx<2;dx++)for(let dy=0;dy<2;dy++)for(let dz=0;dz<2;dz++){
      const amount=(1-Math.abs(dx+i-x))*(1-Math.abs(dy+j-y))*(1-Math.abs(dz+k-z))
      cells[dx+i+n*(dz+k)+s*(dy+j)]+=amount*a.r*a.r
    }
  }
  for(let b=0;b<shoots.length;b++){
    const a=shoots[b],voxel=voxels[b]
    let access=0
    for(const d of [0,1,-1,n,-n]){
      let count=0
      for(let j=1;j<=15&&count<7;j++)count+=cells[voxel+j*(s+d)]||0
      access+=Math.exp(-count*.515)*(d?.157:.372)
    }
    a.shade=(.44+.65*access)*(.74+.27*a.o.y/9)
  }
}

// Redistribute a cluster's existing detailed tips toward its larger,
// lower blades, which are generally least obscured from the pavement.
// Keep the folded supports and their clearance envelopes unchanged.
function walkingTips(clusters){
  const scores=[]
  for(const group of clusters){
    let count=0
    for(let j=0;j<group.length;j++){
      const a=group[j]
      a.sheltered=a.detail===false
      if(!a.sheltered)count++
      // Compare the spread of the leaves and the height of their
      // centre in the tree's local frame.
      scores[j]=2*a.r-(a.o.y+.72*a.r*a.v.y)
    }
    if(!count||count===group.length)continue
    for(const a of group)a.detail=false
    for(let j=0;j<count;j++){
      let best=0
      for(let k=1;k<group.length;k++)if(scores[k]>scores[best])best=k
      group[best].detail=true
      scores[best]=-Infinity
    }
  }
}

// Lower only the outermost flexible shoots of porous, narrow crowns.
// Each cluster follows its own terminal internode. Keep both parents
// of the twig, its winter extension and every attached spray together.
function trailingShoots({tips,clusters}){
  const random=jitterSeed(38492),rotation=new T.Quaternion()
  for(let i=0;i<tips.length;i++){
    const {knuckle,p,reach,outward}=tips[i]
    const radial=Math.hypot(p.x,p.z)
    const edge=Math.max(0,Math.min(1,(radial-.93)*.631))
    const side=.5+.5*Math.cos(2.71*p.x+1.954*p.z)
    const sector=Math.max(0,Math.min(1,.29+.482*p.x))
    const weight=edge*random(.57,1)*(.713+.287*side)*sector
    const drop=Math.max(0,Math.min(p.y-3.47,3.22))*weight
    const stem=p.clone().sub(knuckle),tip=reach.clone().sub(p)
    const move=vec(0,-drop,0)
    const change=outward.clone().setY(outward.y-2.12*weight).normalize()
    const end=change.clone().multiplyScalar(tip.length()).sub(tip)
    for(const shoot of clusters[i]){
      const v=shoot.o.clone().sub(p)
      const t=v.dot(tip)/tip.lengthSq()
      if(t>0&&v.distanceToSquared(tip.clone().multiplyScalar(t))<1e-8){
        shoot.o.add(move).addScaledVector(end,t)
      }else{
        const f=Math.max(0,Math.min(1,-v.dot(stem)/stem.lengthSq()))
        shoot.o.addScaledVector(move,1-f*.821)
      }
      const lower=shoot.v.clone()
      lower.y-=weight*random(.86,2.061)
      lower.normalize()
      rotation.setFromUnitVectors(shoot.v,lower)
      shoot.u.applyQuaternion(rotation)
      shoot.v.copy(lower)
      shoot.r*=1-weight*random(.108,.347)
    }
    knuckle.addScaledVector(move,.179)
    p.add(move);reach.add(move).add(end)
    outward.copy(change)
  }
}

// The carrier bends after leaf positions have been generated. Seat
// the shoots on their actual sections after any lifting or trailing.
// Each terminal and cluster is emitted together by scaffoldTree. The
// order of sprays follows flush, with every third one on the leader.
function seatShoots({limbs,tips,clusters}){
  const shaft=vec(),offset=vec()
  let i=0
  for(const limb of limbs){
    if(!limb.terminal)continue
    const {knuckle,p,reach}=tips[i],group=clusters[i++]
    const bend=rounded(limb.path)?new T.CatmullRomCurve3(limb.path).getPoint(.75):null
    limb.arc=bend
    for(let j=1;j<group.length;j++){
      const a=group[j],o=a.o,next=j%3===2
      a.foldPhase=spreadPhase(o)
      const from=next?p:knuckle,to=next?reach:p
      shaft.subVectors(to,from)
      const u=offset.subVectors(o,from).dot(shaft)/Math.max(1e-12,shaft.lengthSq())
      const t=Math.max(0,Math.min(1,u))
      if(!next&&bend){
        if(t<.5)o.lerpVectors(from,bend,t*2)
        else o.lerpVectors(bend,to,t*2-1)
      }else o.lerpVectors(from,to,t)
    }
  }
}

function tree(name){
  const raised=name.startsWith('road-')
  const trailing=name==='road-trailing'
  const form=trailing?'plane':raised?name.slice(5):name
  let model
  if(form.startsWith('vault'))model=vaultedCrown(+form[5])
  else if(form==='cedar'||form==='norfolk'||form==='norfolkTall'||form==='pine'||form==='pineGrove')
    model=conifer(form)
  else if(form==='young'||form==='standard')model=streetStandard(form==='young')
  else{
    model=scaffoldTree(form)
    if(trailing)trailingShoots(model)
    if(raised&&!model.cfg.juvenile)raiseCanopy(model)
  }
  skyAccess(model.shoots)
  if(model.cfg.atlas<2)walkingTips(model.clusters)
  if(!model.cfg.atlas&&model.tips)seatShoots(model)
  return model
}

function leafColour(a,atlas){
  const shade=a.shade*a.bias
  return tint(atlas===0?0xf0f3d8:atlas===3?0xc5d6c9:atlas===1?0xf0fae6:0xeaf1ed,shade)
}

// Small secondary shoots leave the plane of each leafy twig. The angle
// changes from one branch to the next, including on the same fan.
function broadleaf(g,a,start,size,col,level){
  const {u,v}=a
  const offset=Math.sin(a.o.x*5.426+a.o.y*1.773+a.o.z*2.914)
  const tile=Math.floor(1.999*(1+offset))
  const r=size*(.976+.106*offset)
  // Keep three independently folded sprays around the stem. In
  // sheltered groups, skip the crosswise crease through the middle
  // of a leaf. The two halves retain different planes and normals.
  const sheltered=a.sheltered
  const fold=!level&&a.shade<(sheltered?.978:.792)?1:2-level
  const draw=level?branchSpray:foldedSpray
  draw(g,start,u,v,r,size,col,1+tile,fold)
  if(level===2)return
  const n=cross(u,v)
  for(let i=0;i<(level===1&&offset<-.23?0:2-level);i++){
    const side=i?-1:1
    // Both fold densities share the same midrib along the first
    // half of the blade. Carry each side shoot on that exact line.
    const f=.153+.231*i
    const o=move(start,v,f*size).addScaledVector(n,.078*f*r)
    const incline=level?.559+.216*offset:.697+.26*Math.sin(a.o.y*5.361+i*.934)
    const d=move(v,n,side*incline).addScaledVector(u,-side*.311).normalize()
    const w=cross(d,move(u,n,level?offset*.657:offset*.812+side*.098))
    const length=size*(.639-.128*i+.081*offset)
    const folded=!level&&(sheltered?a.shade>(i?.967:.823):!i||a.shade>.741)
    draw(g,o,w,d,length*.916,length,tint(col,i?1.071:.843),1+(tile+i+2)%4,+folded)
  }
}

// Freeze the fold pattern when adjusting a shoot's attachment point.
// A tiny shift near the boundary between patterns can change an
// entire spray from two folds to three.
function spreadPhase(o){
  return 3.951*o.y+2.819*o.z-2.841*o.x
}

// A single large plane spray can disappear edge-on. On exposed
// shoots, share its eight triangles across three different bearings,
// retaining a connected fold through the centre of the first arm.
function spreadingTip(g,a,o,size,col){
  const {u,v}=a
  if(a.sheltered&&a.shade<.815){
    foldedSpray(g,o,u,v,size,size,col,0,1)
    return
  }
  const phase=a.foldPhase??spreadPhase(o)
  const roll=Math.sin(phase)
  if(roll<-.638){
    foldedSpray(g,o,u,v,1.033*size,size,col,0,2)
    return
  }
  const paired=(Math.floor(phase)&1)===0
  const width=size*(.857+.049*roll),length=size*(.904+.029*roll),n=cross(u,v)
  // The photographed twig forks above the root. Run the crease
  // through the left, central or right fork so BOTH secondary stems
  // meet opaque tissue instead of a patch of sky between branches.
  const first=.218+.072*roll
  const rib=first<.199?.349:first<.263?.543:.722
  foldedSpray(g,o,u,v,width,length,col,0,1,rib)
  // Reuse the last four triangles for a pair of smaller laterals
  // or a second folded fan. A forked tip retains its silhouette when
  // the camera moves edge-on past the leading spray.
  for(let i=0;i<(paired?1:2);i++){
    const side=paired?(v.z<0?-1:1):i?-1:1
    const t=first+.193*i
    const junction=move(o,v,t*length).addScaledVector(n,.078*t*width)
    const rise=1.079+.273*Math.sin(phase*1.79+i)
    const d=move(v,n,side*rise).addScaledVector(u,side*.478).normalize()
    const w=cross(d,move(u,n,.49*roll))
    const span=size*((paired?.589:.481-.089*i)+.038*roll)
    foldedSpray(g,junction,w,d,.906*span,span,tint(col,i?1.046:.887),0,+paired)
  }
}

// A folded spray can project below its twig, especially after the
// intermediate LOD combines two neighbouring clusters. Train each
// complete spray to leave the same clear path under a young street
// crown. Keep the creases and silhouette, including the terminal tip.
function clearWalk(surface,base,floor){
  if(!floor)return
  const p=surface.p
  let low=Infinity
  for(let j=base+1;j<p.length;j+=3)low=Math.min(low,p[j])
  if(low>=floor)return
  for(let j=base+1;j<p.length;j+=3)p[j]+=floor-low
}

// Close view of a pōhutukawa root broom. The mature strands under a
// horizontal branch divide repeatedly into finer red growing tips.
// Ref. University of Auckland, New Zealand Plants, Metrosideros excelsa.
const oldRoot=tint(0xe2dbdd),rootSide=tint(0xd8c0bd),rootHair=tint(0xf44863),rootCap=tint(0xffde94)
const rootNormals=[polar(0,1,-.022),polar(2.0944,1,-.022),polar(4.18879,1,-.022)]

// A narrow triangular tube tapers to a point. Its unobstructed lower
// end catches more light than the attachment beneath the bark.
function rootStrand(g,path,radius,light,base,tip){
  const start=g.p.length/3,n=path.length-1
  const colour=base.clone()
  for(let j=0;j<n;j++){
    const f=j/n,r=radius*(1-.59*f)
    colour.copy(base).lerp(tip,f)
    for(let k=0;k<3;k++){
      const side=rootNormals[k]
      g.vertex(move(path[j],side,r),side,colour,.28*k,f,light*(.886+.197*f))
    }
  }
  const end=g.vertex(path[n],vec(0,-1,0),tip,.44,1,light)
  for(let j=0;j<n;j++)for(let k=0;k<3;k++){
    const i=start+3*j,a=i+k,b=i+(k+1)%3
    if(j+1<n)g.i.push(a,b,b+3,a,b+3,a+3)
    else g.i.push(a,b,end)
  }
}

// The soft roots curve as they descend. Limit lateral deflection
// relative to their drop so a short root cannot bend back on itself.
function rootArc(a,b,bearing,count,span){
  const path=[a]
  for(let j=1;j<count;j++){
    const t=j/count
    const p=between(a,b,t),r=Math.sin(Math.PI*t)*span
    path.push(p.add(polar(bearing+t*3.814,r)))
  }
  path.push(b)
  return path
}

function aerialRoots(g,m){
  const rnd=jitterSeed(16653+Math.floor(m.phase*17227))
  const base=m.path[0],end=m.path.at(-1)
  const drop=base.y-end.y
  const light=rnd(.886,1.161)
  const lobe=tint(0xcc7180,rnd(.865,1.272))
  const tip=between(base,end,.632).setY(end.y)
  const shaft=rootArc(base,tip,m.phase,8,Math.min(.009,drop*.021))
  const radius=m.r[0]*.341
  rootStrand(g,shaft,radius,light,oldRoot,lobe)
  const count=radius>.003?6:4
  for(let j=0;j<count;j++){
    const bearing=m.phase+j*angle
    const a=shaft[j%4+2]
    const span=Math.min(.031,(a.y-tip.y)*.093)*rnd(.71,1.293)
    const tail=move(tip,polar(bearing,span))
    tail.y+=drop*rnd(.012,.192)
    const path=rootArc(a,tail,bearing+1.782,5,span*.231)
    const fibre=rnd(.00105,.00192)
    rootStrand(g,path,fibre,light,rootSide,j===1?lobe:rootHair)
    for(let k=0;k<3;k++){
      const fork=path[2+k]
      const spread=span*(.216+.461*(1-k*.5))
      const head=move(between(tail,fork,rnd(-.016,.372)),polar(bearing+2.41*k,spread))
      rootStrand(g,[fork,head],fibre*.827,light,k?rootHair:lobe,k===2&&j%3===0?rootCap:rootHair)
    }
  }
}

// Only insert intermediate rings where the knuckle deviates visibly
// from a straight segment. Keep all three control points on thin stems
// so a side shoot can never be left hanging after simplification.
function rounded(path){
  const [a,b,c]=path
  const span=a.distanceToSquared(c)
  if(span<.166)return false
  const f=a.distanceToSquared(b),projected=(span+f-b.distanceToSquared(c))*.5
  return f*span-projected*projected>span*.003281
}

// Each fork can have two bare internodes, each terminal just one.
// Put the extra rings where a long unsupported stem would look rigid.
// On leaf-bearing ends retain every point on the original arc so the
// buds, side shoots and their winter silhouette stay connected.
function fineTwig({path,r,phase,terminal,arc}){
  const [a,b,c]=path
  const lower=r[0]*(terminal ? .842 : .953),mid=r[1]*(terminal ? .724 : .872)
  const end=r[2]*(terminal?1:.937)
  const p=[a],width=[lower]
  function bend(from,to,r0,r1,threshold,bearing){
    const span=from.distanceTo(to)
    if(span<=threshold)return
    const t=.477+.079*Math.cos(bearing*2.182)
    const turn=axisFor(to.clone().sub(from).normalize(),bearing)
    p.push(move(between(from,to,t),turn,Math.min(.049,.051*span)))
    width.push(r0+(r1-r0)*Math.sqrt(t))
  }
  bend(a,b,lower,mid,terminal ? .336 : .265,phase)
  p.push(b)
  width.push(mid)
  if(!terminal)bend(b,c,mid,end,.265,phase+angle)
  else if(arc){
    p.push(arc)
    width.push(.5*(mid+end))
  }
  p.push(c)
  width.push(end)
  return {path:p,r:width}
}

// Reject a translation if any part of the sprig leaves the original
// clearance envelope. Most points fit its inscribed circle, so only
// the rim needs all 16 directional tests. See vegetation-profiles.mjs.
const directions=Float64Array.from({length:20},(_,i)=>Math.sin(i*Math.PI/8))
function sprayBounds(encoded){
  const data=atob(encoded),inner=new Float64Array(24)
  for(let j=0;j<24;j++){
    let r=255
    for(let i=0;i<16;i++)r=Math.min(r,data.charCodeAt(j*16+i))
    inner[j]=r*r
  }
  return {data,inner}
}

function seatSpray(p,first,floor,v,slide,shape,extent){
  const dx=v.x*slide,dy=v.y*slide,dz=v.z*slide
  for(let k=first;k<p.length;k+=3){
    const x=(p[k]+dx)*extent,y=p[k+1]+dy,z=(p[k+2]+dz)*extent
    if(y<floor)return
    const row=Math.min(23,Math.floor(y*2))
    if(x*x+z*z<=shape.inner[row])continue
    for(let i=0;i<16;i++){
      const d=x*directions[i+4]+z*directions[i]
      if(d>=shape.data.charCodeAt(row*16+i)+.5)return
    }
  }
  for(let k=first;k<p.length;k+=3){
    p[k]+=dx
    p[k+1]+=dy
    p[k+2]+=dz
  }
}

// The largest crowns used to inflate the bole in proportion to the full
// canopy width. Narrow the shared shell about its own curved centreline,
// including its root flare, and ease back out through the first forks.
// This stops below even the lowest leaves of the coarse models. Every
// distance, including shadow geometry, uses exactly the same transform.
function taperStreetStem({p,n},axis,girth){
  const start=2.13,end=3.72
  for(let i=0;i<p.length;i+=3){
    const y=p[i+1]
    if(y>=end)continue
    let j=1
    while(j<axis.length-1&&axis[j].y<y)j++
    const a=axis[j-1],b=axis[j],dy=b.y-a.y
    const dx=(b.x-a.x)/dy,dz=(b.z-a.z)/dy
    const x=p[i]-a.x-dx*(y-a.y),z=p[i+2]-a.z-dz*(y-a.y)
    const t=Math.max(0,(y-start)/(end-start))
    const f=(1-girth)*(1-t*t*(3-2*t)),df=6*(1-girth)*t*(t-1)/(end-start)
    p[i]-=x*f;p[i+2]-=z*f
    // Inverse transpose of the same taper and lateral shift.
    const u=n[i],v=n[i+2],h=n[i+1]*(1-f)+u*(x*df-dx*f)+v*(z*df-dz*f)
    const unit=127/Math.max(1,Math.hypot(u,v,h))
    n[i]=Math.round(u*unit);n[i+1]=Math.round(h*unit);n[i+2]=Math.round(v*unit)
  }
}

export function crown(form,level,cache,profile){
  if(!cache.has(form))cache.set(form,tree(form))
  const model=cache.get(form)
  const {limbs,cfg}=model
  const girth=cfg.lifted?streetGirth(cfg.form):1
  const clusters=level===2&&model.tips?groupedCanopy(model):model.clusters
  const reserve=model.shoots.length*(cfg.atlas===3?30:cfg.atlas===0?14:18)
  const bark=new Surface(),leaves=level?new Surface():new DenseLeaves(reserve,cfg.atlas<2?4:3)
  const clear=form==='road-young'?7.524:form==='road-standard'?6.187:form==='road-verge'?5.057:0
  const sculpted=(cfg.vault||model.tips)&&level<2
  if(sculpted)grownForks(bark,cfg.vault?+form[5]:cfg.form,level,cfg,tint(cfg.bark??0xffffff))
  const deciduous=cfg.atlas===0
  const rings=deciduous&&!level&&model.tips?new Map():null
  // The young standards also carry short pruning scars along their
  // lower bole. They retain the original reduced form at distance.
  const support=level&&deciduous&&(level===1||!cfg.juvenile)?supportingBranches(limbs,level,model.tips):null
  if(level===1&&deciduous&&model.tips)winterTwigs(bark,model,level,support.ends)
  const links=level===2?new Map():null
  let leader
  for(const branch of limbs){
    if(sculpted&&branch.rank<=1)continue
    if(!level&&branch.aerial){aerialRoots(bark,branch);continue}
    if(level&&branch.root&&branch.rank===1)continue
    if(support&&!support.keep.has(branch))continue
    if(links&&branch.rank>1&&!support){
      if(!deciduous||branch.rank>2&&(branch.terminal||branch.r[0]<=.0143))continue
    }
    const m=links?coarseBranch(branch,links,deciduous):branch
    if(level===2&&girth<1&&m.rank===0&&m.path.length===3){
      // Retain one diameter below the fork. A straight line from the
      // buried flare to the fork would thicken the whole distant stem.
      m.path.splice(1,0,branch.path[4])
      // A pentagonal ring needs a larger radius to enclose a circle’s area.
      const angle=2*Math.PI/5
      m.r.splice(1,0,branch.r[4]*Math.sqrt(angle/Math.sin(angle)))
    }
    if(level===2&&m.rank>1){
      wire(bark,m,2,support)
      continue
    }
    const fine=m.rank===2&&m.path.length===3&&m.r[0]<.032&&(model.tips||support)
    if(level===1&&(m.rank>2||fine)){
      if(model.tips||support)wire(bark,m,1,support)
      continue
    }
    const path=m.path,radii=m.r
    // The last three-point extensions and their internodes share
    // continuous wood in winterTwigs below.
    if(!level&&cfg.vault&&(m.internode||m.terminal&&path.length===3))continue
    if(!level&&m.spurs){
      leafJoint(bark,m)
      continue
    }
    // On evergreen shoots a second ring and a point retain both the
    // attachment and the taper beneath the terminal foliage. The main
    // limbs keep a rounded section and continuous bark coordinates.
    if(!level&&!deciduous&&path.length===3&&
       (m.terminal&&m.rank===3||cfg.araucaria&&m.rank===2)){
      elbow(bark,path[0],path[1],m.end??path[2],radii[0]*(cfg.araucaria?1.294:1.146),m.c,m.reach)
      continue
    }
    const thin=!deciduous&&m.rank===2&&radii[0]<.029
    const sides=m.scar&&!level?15:level===0?[16,9,thin?4:5,cfg.vault&&radii[0]>.012?4:3][m.rank]:level===1?[8,5,3][m.rank]:m.rank?3:5
    // Preserve both bearing points when rounding a longer dormant shoot.
    // A tapered triangular section is enough on the finer last extension.
    const curved=!level&&deciduous&&m.rank===3&&path.length===3&&(model.tips?!!m.arc:rounded(path))
    if(!level&&cfg.vault&&m.foliated&&m.rank===3&&path.length===3&&!curved&&radii[0]<=.012){
      elbow(bark,path[0],path[1],path[2],radii[0],m.c)
      if(m.laterals)sideShoots(bark,m,path)
      continue
    }
    const short=thin&&path.length===3&&path[0].distanceToSquared(path[2])<.148
    const detail=!level&&deciduous&&model.tips&&m.rank===3&&path.length===3
    const branchRun=detail?fineTwig(m):m
    const steps=level===0?[3,3,short?1:2,!detail&&curved?2:1][m.rank]:1
    const wood=!level&&m.rank<3&&radii[0]>.018&&!m.scar
    const first=bark.count,stem=m.rank===1?leader:null
    const closed=(cfg.vault||model.tips)&&m.rank<3&&!m.root&&!m.scar
    const points=limb(bark,branchRun.path,branchRun.r,sides,m.c,{root:m.root,phase:m.phase,steps,wood,stem,closed})
    if(!level&&m.laterals)sideShoots(bark,m,points)
    if(wood&&m.rank===0&&m.root)leader={points,first,sides}
    if(m.scar)tornEnd(bark,points,radii.at(-1),sides,m.phase,level)
    if(rings&&curved&&m.terminal)rings.set(path.at(-1),points.at(-2))
  }
  if(!level&&deciduous)winterTwigs(bark,model,level,rings)
  // Only the walking meshes need this fit. Keep the source geometry
  // used for clearance profiles and optical sampling independent.
  const shape=level&&model.tips&&profile?sprayBounds(profile):null
  const extent=(level===1?.941:.836)*32
  const fraction=cfg.conifer?.593:model.tips?.298:cfg.pine?.333:.422
  for(let j=0;j<clusters.length;j++){
    const cluster=clusters[j]
    const n=level===0?cluster.length:level===1?Math.ceil(cluster.length*fraction):
      cfg.juvenile?Math.ceil(cluster.length*.216):model.tips?cluster.length>=13?2:1:
      cfg.pine||cfg.araucaria?1:cfg.conifer&&j%2||j%3===2?2:1
    const scale=Math.sqrt(cluster.length/n)
    for(let i=0;i<n;i++){
      const a=cluster[i],size=a.r*scale
      const start=move(a.o,a.v,(a.r-size)*.477)
      const startIndex=leaves.count*3
      const colour=leafColour(a,cfg.atlas)
      if(cfg.atlas===3)needleSpray(leaves,a,start,size,colour,level)
      else if(cfg.atlas===1)broadleaf(leaves,a,start,size,colour,level)
      else if(level)branchSpray(leaves,start,a.u,a.v,size*.983,size,colour,cfg.atlas,2-level)
      else spreadingTip(leaves,a,start,size,colour)
      clearWalk(leaves,startIndex,clear)
      if(shape){
        // Coalescing a cluster around the centre of each spray pushes
        // the leader beyond the real branch. Pin its last leaves near
        // the original tip, with a little more spread for merged buds.
        // Shift the whole fold so its area, normals and UVs stay intact.
        const slide=(a.r-size)*(i?.19:level===1?.45:.39)
        seatSpray(leaves.p,startIndex,clear,a.v,slide,shape,extent)
      }
      if(!level)leaves.anchor(startIndex,a)
    }
  }
  const g=shootVolume(leaves.geometry(),form,cache.get(form))
  if(!level)g.setAttribute('shootRoot',leaves.shootRoots())
  if(girth<1)taperStreetStem(bark,limbs[0].path,girth)
  const timber=bark.geometry(),finish=finishFor(form==='pineGrove'?'pine':form)
  woodShelter(timber,form,deciduous?seasonalFamily(form):0)
  if(finish==='Plane'){
    const ids=new Uint8Array(timber.attributes.position.count)
    if(cfg.vault)ids.fill(13)
    timber.setAttribute('standLayer',new T.BufferAttribute(ids,1))
  }
  return [[timber,'treeWood'+finish+level],[g,(cfg.atlas===0?'treePlane':cfg.atlas===3?'treeNeedles':'treeCrown')+level]]
}

// Whole leaflets, petioles and the fine twig are a single instanced unit.
// Shelter affects viewing range, never the attachment or local orientation.
export function tipPattern(atlas,compact=false,near=false,habit=''){
  if(atlas===4)return gardenTip(compact,near)
  if(atlas===3)return needles(compact)
  if(atlas===5)return manawaTip(compact)
  const random=jitterSeed(116997+atlas*719)
  const g=new Surface(),plane=atlas===0
  const stemColour=tint(0x806348)
  const wood=(p,q,r,short=false)=>{
    if(plane&&(compact||habit&&short&&!near)){
      // A subpixel petiole still spans the measured stem to the leaf.
      // Give the heavier supporting shoots a second, crossing face.
      const v=q.clone().sub(p).normalize(),u=axisFor(v,p.y*3.57)
      const n=cross(u,v)
      const i=g.vertex(q,n,stemColour,-1,-1)
      for(let j=0;j<(short||r<.005?1:2);j++){
        const edge=j?n:u,normal=j?u:n
        const k=g.vertex(move(p,edge,r*1.277),normal,stemColour,-1,-1,.86)
        g.vertex(move(p,edge,-r*1.277),normal,stemColour,-1,-1,.86)
        if(j)g.i.push(i,k,k+1)
        else g.i.push(i,k+1,k)
      }
      return
    }
    const start=g.uv.length
    // Subpixel outer wood tapers to a triangular tip. Those saved
    // vertices resolve the curved outer margin on small deciduous leaves.
    if(compact||short||plane&&habit&&!near&&r<.0053)taper(g,p,q,r*1.19,stemColour)
    else limb(g,[p,q],[r,r*.58],3,stemColour)
    g.uv.fill(-1,start)
  }
  if(plane&&habit)return deciduousTip(g,wood,habit,compact,near)
  let sequence=0,prior=vec()
  for(let j=0;j<7;j++){
    const f=(j+1)/7
    const start=vec(Math.sin(f*6.75)*.041,f*.839,Math.sin(f*9.3)*.033)
    wood(prior,start,.0082-f*.005)
    const bearing=j*angle+.41+random(-.18,.18)
    const end=move(start,polar(bearing,random(.256,.343)*(1-.45*f),random(.091,.197)))
    wood(start,end,.0049)
    // Each lateral carries its own two ranks of blades. The stalks
    // alternate along it. The last leaves open towards the growing tip.
    const branch=end.clone().sub(start).normalize()
    const rank=axisFor(branch,random(-1.28,1.38))
    const normal=cross(rank,branch)
    const count=plane?3:j===2||j===5||j===6?4:5
    for(let i=0;i<=count;i++){
      const basal=!plane&&i===0
      const t=basal?.119:i/count,age=f*.47+.53*t
      const anchor=between(start,end,t)
      const side=(i+j)%2?-1:1
      const sweep=(basal?.469:.19)+.97*t+random(-.26,.23)
      const axis=rank.clone().multiplyScalar(side).addScaledVector(branch,sweep)
        .addScaledVector(normal,random(-.42,.39)+.41*(t-.5)).normalize()
      const edge=cross(axis,normal).applyAxisAngle(axis,side*random(-.393,.971))
      const span=(plane?random(.143,.202):random(.107,.174))*(1.074-.15*t)
      if(plane){
        const base=move(anchor,axis,span*random(.219,.321))
        wood(anchor,move(base,axis,span*.103),.0031,true)
        const box=(sequence++*3)%4
        const shade=tint(0xf3f7d7,random(.842,1.084)*(.971+.113*age))
        lamina(g,base,edge,axis,span*random(.94,1.212),span,shade,box,compact,near)
      }else{
        const base=move(anchor,axis,span*.126)
        if(!compact)wood(anchor,move(base,axis,span*.113),.0031,true)
        const width=span*random(.384,.662)
        const fall=vec(0,-span*random(.029,.394),span*random(-.163,.174))
        const c=tint(sequence++%11===0?0x89954d:age>.81?0x778344:0x5e7443,
          random(.716,1.179)*(.884+.147*age))
        ovalBlade(g,anchor,axis,edge,span,.126,width,fall,c,compact,near,random(-.55,.598),'broad')
      }
    }
    prior=start
  }
  return g.geometry()
}

// Folded foliage is trained above the pavement in clearWalk. Pitch
// the lowest few real shoots up about their own bud as well, keeping
// the stem, roll and leaf scale intact. At the shortest 3.3 m pit tree,
// reserve the same headroom as the macro clearance check. On a small
// cherry the lower and upper pairs have a half spread below .46.
// The lower pair limits upward shoots, the upper pair drooping ones.
function trainedBasis(m,a){
  const floor=(2.09+.077)/(.097*3.3)
  const rise=.46-(a.o.y-floor)/a.r
  const y=Math.min(.97,rise/(rise>0?.22:.84))
  if(a.v.y<y){
    const spin=a.v.y<=-1?vec(1,0,0):vec(-a.v.z,0,a.v.x).normalize()
    const bend=Math.asin(y)-Math.asin(Math.max(-1,a.v.y))
    m.premultiply(new T.Matrix4().makeRotationAxis(spin,bend))
  }
}

export function tipMatrices(form,cache,interior=false){
  const {shoots:all,cfg}=cache.get(form)
  const shoots=all.filter(s=>interior?s.detail===false:s.detail!==false)
  const matrices=new Float32Array(shoots.length*16),colours=new Float32Array(shoots.length*3)
  const m=new T.Matrix4(),size=vec(),extent=new Float32Array(shoots.length)
  for(const [j,a] of shoots.entries()){
    m.makeBasis(a.u,a.v,cross(a.u,a.v))
    if(form==='road-young')trainedBasis(m,a)
    m.scale(size.setScalar(a.r)).setPosition(a.o)
    m.toArray(matrices,j*16)
    extent[j]=a.r
    leafColour(a,cfg.atlas).toArray(colours,j*3)
  }
  return {atlas:cfg.atlas,matrices,colours,extent,count:shoots.length}
}
