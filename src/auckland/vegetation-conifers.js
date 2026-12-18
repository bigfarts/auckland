// Tiered conifers keep a woody extension beneath each overlapping spray.
// The cedar hangs its outer branchlets down. Norfolk pine carries upright
// fans on regular ascending whorls, right out to the last viewing tier.
import {clamp,jitterSeed} from './world.js'
import {Surface,vec,polar,move,between,tint,tau,axisFor,cross,limb,blade,spray} from './vegetation-geometry.js'

// The mature Dominion Road cedar grows on a sloping verge. Carry its
// low scaffold branches above traffic and round the adjacent gable.
// Work in the cedar's own fixed frame, tapering the response to zero
// well below the apex so that the leader retains its survey height.
function liftCedar(limbs,shoots){
  function lift(p){
    const uphill=p.x+.257*p.z
    const north=.306*p.x-p.z
    const reach=clamp((Math.hypot(p.x,p.z)-.111)*.88,0,1)
    const clearance=clamp(1.46-.326*p.y,0,1)
    const limit=clamp((uphill+1.218)*1.32,0,1)*clamp(5.17-p.y,0,1)
    const bend=Math.log1p(Math.exp((north-2.035)*5.47))/5.47
    p.z+=bend*limit
    p.y+=reach*clearance*(.899+.248*Math.max(0,uphill))
  }
  for(const a of shoots){
    const tip=move(a.o,a.v,a.r)
    lift(tip)
    lift(a.o)
    tip.sub(a.o)
    a.r=Math.max(.058,tip.length())
    a.v.copy(tip).normalize()
    a.u.addScaledVector(a.v,-a.v.dot(a.u)).normalize()
  }
  // Fork points are shared by neighbouring limbs.
  const visited=new Set()
  for(const {path} of limbs)for(const p of path){
    if(visited.has(p))continue
    visited.add(p)
    lift(p)
  }
}

export function conifer(form){
  const cedar=form==='cedar'
  const random=jitterSeed(cedar?92832:638713)
  const seed=jitterSeed(cedar?572:965)
  const limbs=[],clusters=[],shoots=[]
  const cfg={atlas:3,conifer:true}
  const wood=(path,r,rank,root=false)=>{
    const c=tint(cedar?0x918678:0xb8a798,seed(.829,1.092))
    limbs.push({path,r,rank,root,c,phase:seed(0,tau)})
  }
  const spray=(cluster,o,dir,roll,colour=1)=>{
    const r=dir.length(),v=dir.normalize()
    const item={o,u:axisFor(v,roll),v,r,pendent:cedar,bias:seed(.88,1.34)*colour}
    cluster.push(item);shoots.push(item)
  }
  const leader=y=>cedar?
    vec(.053*Math.sin(y*.71)+.027*y,y,-.044*Math.sin(y*.98)+.013*y):
    vec(.029*Math.sin(y*.65),y,-.014*y)
  const radius=cedar?.247:.192,tiers=cedar?12:18
  const stem=[vec(0,-.985,0),vec(),leader(.369)]
  const radii=[1.72*radius,1.583*radius,1.158*radius]
  for(let i=0;i<=tiers;i++){
    const t=i/tiers
    stem.push(leader(.81+t*9.123))
    const neck=cedar?1:.759+.211*Math.exp(-19*t)
    radii.push(radius*neck*(1.031-.96*t**.86))
  }
  wood(stem,radii,0,true)
  for(let i=0;i<8;i++){
    const a=i*2.4,span=radius*seed(2.58,4.169)
    wood([polar(a,.066,seed(.266,.473)),polar(a+.16,radius*1.41,.077),
      polar(a,span*.711,-.049),polar(a-.18,span,-.289)],
    [radius*.74,radius*.463,radius*.286,.016],1,true)
  }
  // The prominent mature roadside cedar has a second leader above the
  // low fork. The limbs on its side originate on that secondary trunk.
  const fork=y=>leader(y).add(polar(1.248,.132*Math.max(0,y-.58)+.094*Math.sin(y*1.093)))
  if(cedar)wood([leader(.59),fork(1.28),fork(2.1),fork(3.3),fork(4.6),fork(5.8),fork(7.1),fork(7.8)],
    [.216,.168,.139,.099,.078,.061,.033,.013],1)

  function hanging(axis,base,spread,tilt,t){
    const cluster=[]
    const light=.78+.268*t
    for(let j=0;j<5;j++){
      const offset=j===0?0:(j%2?1:-1)*seed(.41,1.699)
      const a=axis+offset
      const start=between(base,spread,j===0?1:seed(.14,.942))
      const len=seed(.349,.641)*(1-t*.426)
      const d=polar(a,len*(j===0?1.12:.823),len*(tilt+seed(-.819,.399)))
      spray(cluster,start,d,seed(-1.241,1.197),light)
    }
    clusters.push(cluster)
  }
  function comb(axis,root,tip,t,j){
    const cluster=[]
    const height=(.247-.113*t)*seed(.827,1.172)
    for(let k=0;k<3;k++){
      const sign=k===0?0:k===1?-1:1
      const o=between(root,tip,k===0?1:seed(.261,.74))
      const dir=polar(axis+sign*.837,height*seed(.798,1.179),height*seed(.632,1.102))
      spray(cluster,o,dir,seed(-1.327,1.14),j%2?1.071:.924)
    }
    clusters.push(cluster)
  }

  for(let i=0;i<tiers;i++){
    const t=i/(tiers-1)
    const at=(cedar?1.272:1.369)+(cedar?7.953:8.349)*t
    const whorl=cedar?(i===0?4:i<9?5:4):5
    const phase=cedar?Math.PI-.143+i*1.646:i*2.399+.811
    for(let j=0;j<whorl;j++){
      const heading=phase+j*tau/whorl+random(-1,1)*(cedar?.337:.086)
      const y=at+random(-1,1)*(cedar?.296:.041)
      const other=cedar&&i<9&&Math.sin(heading)>.619
      const base=other?fork(y):leader(y)
      const spread=cedar?.332+2.964*Math.pow(1-t,.729):.121+3.273*Math.pow(1-t,.899)
      const span=spread*(cedar?random(.733,1.169):random(.921,1.099))*(other?.897:1)
      const lift=cedar?random(.673,1.22)*(1-t*.573):span*(.194*t+random(.117,.224))
      const drop=cedar?(i===0?.913:random(.534,1.023))*(1-t*.817):.081*span
      const sweep=random(-1,1)*(cedar?.383:.078)
      const point=u=>{
        const h=cedar?lift*(1-(1-u)**3)-drop*u*u:lift*u-drop*u*(1-u)
        const r=span*u
        return base.clone().add(polar(heading+sweep*u*(1-u),r,h))
      }
      const path=[],radii=[]
      const thickness=radius*(1-t*.929)*(cedar?random(.303,.553):random(.132,.213))
      for(let k=0;k<=6;k++){
        const u=k/6,p=point(u)
        if(cedar&&k>0&&k<6)p.y+=random(-.071,.071)
        path.push(p)
        radii.push(thickness*(1.13-u))
      }
      wood(path,radii,1)
      const sideCount=Math.ceil((cedar?12:23)*(1-.798*t))
      for(let k=0;k<sideCount;k++){
        const f=(k+.44)/sideCount,u=(cedar?.287:.173)+f*(cedar?.713:.827)
        const index=Math.floor(6*u)
        const root=between(path[index],path[index+1],u*6-index)
        const direction=heading+(k%2?1:-1)*(cedar?random(.723,1.627):random(.722,1.273))
        const extent=cedar?random(.526,1.1)*(1-f*.553)*(1-t*.463):random(.172,.261)*(1-t*.594)
        const rise=cedar?random(-.236,.364)*extent:extent*random(.443,.891)
        const tip=root.clone().add(polar(direction,extent,rise))
        const mid=between(root,tip,.497).add(polar(direction+1.5,random(-.06,.046),cedar?.068:.027))
        const r=Math.min(thickness*(1-u*.716),cedar?.027:.018)
        wood([root,mid,tip],[r,r*.647,.006],2)
        if(cedar)hanging(direction,root,tip,-.129-.372*f,t)
        else comb(direction,root,tip,t,j)
      }
      if(cedar)hanging(heading,path[5],path[6],-.494,t)
      else comb(heading,path[5],path[6],t,j)
    }
  }
  const upper=[]
  for(let j=0;j<10;j++){
    const f=j/10
    spray(upper,leader(9.47+f*.427),polar(j*2.4,.308*(1-f),.28+.034*f),seed(-1.3,1.3))
  }
  clusters.push(upper)
  if(cedar)liftCedar(limbs,shoots)
  return {cfg,limbs,clusters,shoots}
}

// A needle spray is a narrow three-dimensional tuft. Smaller branchlets
// emerge farther along its axis and roll out of the leading plane.
export function needleSpray(g,a,start,size,col,level){
  const {u,v}=a
  const width=level===0?.314:level===1?.427:.627
  const n=cross(u,v)
  const phase=Math.sin(a.o.x*32.1+a.o.y*6.74+a.o.z*.793)
  const scale=width*size*(1+phase*.117)
  spray(g,start,u,v,scale,size,col,0,2-level)
  const count=level===0?5:level===1?2:1
  for(let k=0;k<count;k++){
    const f=k/count,sign=k%2?1:-1
    const origin=.141+.724*f+phase*.049
    const o=move(start,v,size*origin)
    const turn=1.031+k*2.436+phase*.493
    const d=v.clone().addScaledVector(n,.516*Math.cos(turn)).addScaledVector(u,.66*sign)
    d.y+=a.pendent?-.448+.221*phase:.139+.221*phase
    d.normalize()
    const len=(level?.733:.635)*(1-f*.539)*(1+phase*.129)
    const w=cross(d,move(n,u,.293*sign))
    spray(g,o,w,d,scale*(.671-.23*f),size*len,tint(col,k%2?.887:1.132),0,level?0:1)
  }
}

// Each fork carries several small rosettes of outward-pointing needles.
// Broad near and compact far models share the same branch points and
// directions. At a distance a pair of needles is represented by one rib.
export function needles(compact=false){
  const g=new Surface(),random=jitterSeed(383479),fibres=jitterSeed(626)
  const wood=(p,q,w)=>{
    limb(g,[p,q],[w,w*.633],3,tint(0x826445))
  }
  const tuft=(origin,axis,light,n,reach)=>{
    for(let j=0;j<n;j++){
      const a=2.39996323*j+origin.y*8.3
      const w=axisFor(axis,a)
      const d=w.clone().multiplyScalar(fibres(.031,.067)*reach)
        .addScaledVector(axis,fibres(.043,.107)*reach)
      const c=tint(j%4?0x536c41:0x6c844b,fibres(.573,1.373)*light)
      const r=fibres(.0063,.01427)*reach
      if(compact&&j%2)continue
      const edge=cross(w,axis)
      if(!compact)blade(g,origin,d,edge,r,vec(0,-.012,0),c,2,0)
      else{
        const normal=cross(edge,d)
        const id=g.vertex(move(origin,edge,-r*.842),normal,c,0,0,.751)
        g.vertex(move(origin,edge,r*.842),normal,c,1,0,.751)
        g.vertex(move(origin,d).add(vec(0,-.012,0)),normal,c,.5,1,.961)
        g.i.push(id,id+1,id+2)
      }
    }
  }
  let previous=vec()
  for(let i=0;i<9;i++){
    const f=(i+1)/9
    const base=vec(.014*Math.sin(f*7.632),f*.926,.018*Math.cos(f*4.17))
    wood(previous,base,.0096-f*.0073)
    const axis=base.clone().sub(previous).normalize()
    tuft(base,axis,.617+.29*f,9,1.071)
    for(let k=0;k<2;k++){
      const angle=i*2.4+k*3.413
      const length=random(.119,.311)*(1-f*.597)
      const tip=base.clone().add(polar(angle,length,random(.097,.173)))
      wood(base,tip,.0047)
      const tangent=tip.clone().sub(base).normalize()
      for(let j=0;j<4;j++){
        const origin=between(base,tip,(j+.85)/4)
        const light=(.613+.314*f)*(.817+.0791*j)
        tuft(origin,tangent,light,j===3?11:7,random(.764,1.127))
      }
      if(i<6){
        const joint=between(base,tip,.474)
        const fork=joint.clone().add(polar(angle+1.18,random(.046,.098),random(.064,.102)))
        wood(joint,fork,.0029)
        tuft(fork,fork.clone().sub(joint).normalize(),.749+.24*f,9,.815)
      }
    }
    previous=base
  }
  return g.geometry()
}
