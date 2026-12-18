// Tiered conifers keep a woody extension beneath each overlapping spray.
// The cedar hangs its outer branchlets down. Norfolk pine carries upright
// fans on regular ascending whorls, right out to the last viewing tier.
import {clamp,jitterSeed} from './world.js'
import {taper} from './vegetation-twiglets.js'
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

// Survey profiles separate open-grown trees from tall pines in stands.
// The latter carry most of their foliage above the neighbouring crowns.
// The silhouette is a set of interleaved shelves, with older, leafless
// branch collars remaining on the lower leader as the canopy recedes.
function pine(grove){
  const seed=grove?2381:9829
  const random=jitterSeed(seed),leaf=jitterSeed(11839+seed),detail=jitterSeed(30119+seed)
  const cfg={atlas:3,pine:true,trunk:grove?.204:.211,seed}
  const limbs=[],clusters=[],shoots=[]
  const wiggle=(r,y=r)=>vec(random(-r,r),random(-y,y),random(-r,r))
  const wood=(path,r,rank,root=false)=>{
    const c=tint(0xb39b86,detail(.766,1.062)*(rank?.897:1))
    limbs.push({path,r,rank,root,phase:detail(0,tau),c})
  }

  const radius=cfg.trunk,turn=2.39996323
  const phase=random(0,tau)
  const n=grove?19:22
  const low=grove?3.924:2.312,high=9.412
  const source=[vec(0,-.731,0),vec(0,-.01,0),wiggle(.034,0).setY(.331)]
  const radii=[1.622,1.517,1.14].map(q=>q*radius)
  const leader=y=>polar(phase+.497*y,.064*Math.sin(y*1.49),y)
    .add(polar(phase-.93,(grove?.018:.033)*y))
  const collars=grove?7:3
  for(let j=0;j<collars;j++){
    const f=(j+.434)/collars
    const p=leader(.649+(low-.728)*f)
    source.push(p)
    radii.push(radius*(.994-.123*f))
  }
  const first=source.length
  for(let j=0;j<=n;j++){
    const f=j/n
    const y=j<n?low+(high-low)*f+random(-.054,.054):9.761
    const point=leader(y).add(wiggle(.031,.028))
    source.push(point)
    radii.push(radius*(.863-.805*f**1.051))
  }
  wood(source,radii,0,true)
  for(let j=0;j<7;j++){
    const heading=turn*j+random(-.216,.196)
    const reach=radius*random(1.78,3.57)
    wood([polar(heading,radius*.339,random(.277,.49)),polar(heading+.141,radius*1.077,.106),
      polar(heading-.058,reach*.748,-.074),polar(heading-.134,reach,-.39)],
    [radius*.522,radius*.433,radius*.188,.013],1,true)
  }
  // The dead lateral ends at a different distance on every whorl.
  // Use an independent stream so changing the breaks leaves the live
  // crown exactly where the survey and all three tiers expect it.
  const mark=jitterSeed(seed+1105)
  for(let j=0;j<collars;j++){
    const p=source[3+j],radius=radii[3+j]
    const a=phase+j*turn
    const span=grove?random(.287,.531)*(j===collars-1?1.93:1):random(.176,.288)
    const exposed=Math.max(.038,(span-radius)*.676)
    const pitch=mark(.019,.196)
    const bias=mark(-.157,.133)
    const size=mark(.027,.038)
    const shoulder=move(p,polar(a,radius*.814,radius*pitch))
    const crook=move(p,polar(a+.292*bias,radius+exposed*.414,radius*pitch+exposed*.113))
    const end=move(p,polar(a+bias,radius+exposed,radius*pitch+exposed*mark(-.071,.347)))
    wood([p,shoulder,crook,end],[size*2.41,size*2.147,size*1.157,size*.711],1)
    limbs.at(-1).scar=true
  }

  function tuft(start,tip,size,age){
    const axis=tip.clone().sub(start).normalize()
    const r=leaf(.533,.811)*size
    const count=Math.round(leaf(3.971,6.085))
    const light=leaf(.83,1.213)*(.843+.227*age)
    const phase=leaf(0,tau)
    const cluster=[]
    for(let i=0;i<count;i++){
      const a=phase+turn*i+leaf(-.398,.404)
      const rise=i?leaf(-.359,.917):1
      const v=polar(a,Math.sqrt(1-rise*rise),rise)
        .addScaledVector(axis,i?leaf(.361,1.184):3.17).normalize()
      const u=axisFor(v,leaf(-1.492,1.491))
      const o=i?between(start,tip,leaf(.088,.991)):tip.clone()
      const item={o,v,u,r:r*leaf(.816,1.187),bias:light*leaf(.864,1.172),detail:i<=2,tuft:true}
      cluster.push(item)
      shoots.push(item)
    }
    clusters.push(cluster)
  }

  for(let j=0;j<n;j++){
    const p=source[first+j],f=j/n
    const a=phase+j*turn+random(-.294,.321)
    const envelope=grove?3.403+.462*Math.sin(f*Math.PI)-1.976*f**2:
      3.733-.29*f-2.021*f**1.55
    const span=random(.801,1.138)*envelope
    const lift=random(.331,.983)*(1-.673*f)
    const fall=random(.061,.409)*(1-f)
    const sweep=random(-.387,.632)
    const point=u=>move(p,polar(a+sweep*u*(1-u),u*span,
      lift*u-fall*Math.sin(u*Math.PI)+(u*u-u)*.21))
    const neck=point(.139).add(wiggle(.056,.053))
    const elbow=point(.36).add(wiggle(.121,.053))
    const shoulder=point(.589).add(wiggle(.146,.097))
    const joint=point(.819).add(wiggle(.091,.123))
    const tip=point(1)
    const path=[p,neck,elbow,shoulder,joint,tip]
    const radius=Math.min(radii[first+j]*.919,cfg.trunk*.392*(1-f*.653)*random(.769,1.139))
    wood(path,[radius*1.146,radius,radius*.837,radius*.603,radius*.344,.008],1)
    const m=Math.round(10.8-f*4.739)
    for(let i=0;i<m;i++){
      const q=i/(m-1),u=.911+3.924*q,idx=Math.floor(u)
      const start=between(path[idx],path[idx+1],u-idx)
      const angle=a+(i%2?-1:1)*random(.48,1.524)
      const length=random(.476,1.239)*(1-.427*q)*(1-.331*f)
      const end=move(start,polar(angle,length,random(-.073,.716)*(1-f*.47)))
      const reach=between(start,end,.527).add(wiggle(.129,.082))
      reach.y-=.076*(1-f)
      const w=Math.min(.034,radius*.531)*random(.797,1.204)
      wood([start,reach,end],[w,w*.587,.005],2)
      tuft(reach,end,1.087-.289*f,f)
    }
    tuft(joint,tip,1.057-.238*f,f)
  }
  tuft(source.at(-2),source.at(-1),.631,1)
  return {cfg,limbs,clusters,shoots}
}

export function conifer(form){
  if(form==='pine'||form==='pineGrove')return pine(form==='pineGrove')
  const cedar=form==='cedar',tall=form==='norfolkTall'
  // Broad mature crowns have a second flush of horizontal branches
  // near the top, with a narrower band of foliage below it. These
  // dimensionless whorl heights and spans come from cross-sections
  // of a tall Araucaria in Auckland's classified 2024 laser survey.
  const shelves=[
    [2.385,3.381],[2.842,3.717],[3.267,3.645],[3.662,3.816],
    [4.201,3.668],[4.628,3.511],[4.983,3.019],[5.341,2.739],
    [5.669,2.684],[6.038,2.511],[6.477,3.097],[6.914,3.458],
    [7.264,3.239],[7.541,3.403],[7.866,3.457],[8.248,3.516],
    [8.631,2.867],[8.906,2.779],[9.211,2.638],[9.446,2.091],[9.751,1.446]
  ]
  const random=jitterSeed(cedar?92832:tall?36914:638713)
  const seed=jitterSeed(cedar?572:965)
  const limbs=[],clusters=[],shoots=[]
  const cfg={atlas:3,conifer:true,araucaria:!cedar}
  const wood=(path,r,rank,root=false)=>{
    const c=tint(cedar?0x918678:0xb8a798,seed(.829,1.092))
    limbs.push({path,r,rank,root,c,phase:seed(0,tau)})
  }
  const spray=(cluster,o,dir,roll,colour=1)=>{
    const r=dir.length(),v=dir.normalize()
    const item={o,u:axisFor(v,roll),v,r,pendent:cedar,tall,fan:!cedar&&!tall,bias:seed(.88,1.34)*colour}
    cluster.push(item);shoots.push(item)
  }
  const leader=y=>cedar?
    vec(.053*Math.sin(y*.71)+.027*y,y,-.044*Math.sin(y*.98)+.013*y):
    vec(.029*Math.sin(y*.65),y,-.014*y)
  const radius=cedar?.247:tall?.228:.192,tiers=cedar?12:tall?shelves.length:18
  const stem=[vec(0,-.985,0),vec(),leader(.369)]
  const radii=[1.72*radius,1.583*radius,1.158*radius]
  for(let i=0;i<=tiers;i++){
    const t=i/tiers
    stem.push(leader(.81+t*9.123))
    const neck=cedar?1:tall?.91+.067*Math.exp(-11*t):.759+.211*Math.exp(-19*t)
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
    const height=(tall?.324-.048*t:.284-.122*t)*seed(.838,1.174)
    for(let k=0;k<3;k++){
      const sign=k===0?0:k===1?-1:1
      const o=between(root,tip,k===0?1:seed(.261,.74))
      // The young upright form grows in overlapping, upswept fans.
      // Its two outer shoots turn towards the next one on the shelf.
      const dir=polar(axis+sign*(tall?.837:1.033),height*seed(.798,1.179)*(tall?1:1.189),height*seed(.632,1.102)*(tall?.336:.799))
      spray(cluster,o,dir,seed(-1.327,1.14),j%2?1.071:.924)
    }
    clusters.push(cluster)
  }

  for(let i=0;i<tiers;i++){
    const t=i/(tiers-1)
    // The first substantial fans near the trunk start about one sixth
    // of the way up. Preserve the surveyed tip and the lower clear stem.
    const at=tall?shelves[i][0]:cedar?1.272+7.953*t:1.80+7.918*t
    // Narrow Araucaria retain most of their spread above the lower
    // whorls, then shorten towards the leader. The 2024 survey puts
    // the outer tips around four fifths of the radius at half height.
    // Keep the lifted tips and spread the existing fans along the arm.
    const spread=tall?shelves[i][1]:cedar?.332+2.964*Math.pow(1-t,.729):3.394-3.231*t*t
    const whorl=cedar?(i===0?4:i<9?5:4):tall?(i<5?4:i%4===0?6:5):5
    const phase=cedar?Math.PI-.143+i*1.646:i*2.399+.811+.187*Math.sin(i*.63)
    for(let j=0;j<whorl;j++){
      const heading=phase+j*tau/whorl+random(-1,1)*(cedar?.337:tall?.199:.11)
      const y=at+random(-1,1)*(cedar?.296:tall?.074:.049)
      const other=cedar&&i<9&&Math.sin(heading)>.619
      const base=other?fork(y):leader(y)
      const span=spread*(cedar?random(.733,1.169):tall?random(.774,1.162):random(.906,1.087))*(other?.897:1)
      const lift=tall?span*random(-.038,.121):cedar?random(.673,1.22)*(1-t*.573):span*(1-.44*t)*(.194*t+random(.117,.224))
      const drop=tall?span*random(.073,.213):cedar?(i===0?.913:random(.534,1.023))*(1-t*.817):.081*span
      const sweep=random(-1,1)*(cedar?.383:tall?.33:.129)
      const point=u=>{
        const h=cedar?lift*(1-(1-u)**3)-drop*u*u:lift*u-drop*u*(1-u)
        const r=span*u
        return base.clone().add(polar(heading+sweep*u*(1-u),r,h))
      }
      const path=[],radii=[]
      const thickness=radius*(1-t*(tall?.752:.929))*(cedar?random(.303,.553):random(.132,.213))
      for(let k=0;k<=6;k++){
        const u=k/6,p=point(u)
        if(cedar&&k>0&&k<6)p.y+=random(-.071,.071)
        path.push(p)
        radii.push(thickness*(1.13-u))
      }
      wood(path,radii,1)
      const sideCount=tall?Math.round(11+.734*span):Math.ceil((cedar?12:19)*(1-(cedar?.798:.776)*t))
      for(let k=0;k<sideCount;k++){
        const start=cedar?.287:tall?.173:.22
        const f=(k+.44)/sideCount,u=start+f*(cedar?.713:tall?.827:.78)
        const index=Math.floor(6*u)
        const root=between(path[index],path[index+1],u*6-index)
        const direction=heading+(k%2?1:-1)*(cedar?random(.723,1.627):random(.722,1.273))
        const extent=tall?random(.239,.412)*(1-.328*f):cedar?random(.526,1.1)*(1-f*.553)*(1-t*.463):random(.172,.261)*(1-t*.594)
        const rise=tall?random(-.078,.081):cedar?random(-.236,.364)*extent:extent*random(.443,.891)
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
  const width=(a.tall?1.296:a.fan?1.568:a.pendent?1.184:1.114)*(level===0?.314:level===1?.427:.627)
  const n=cross(u,v)
  const phase=Math.sin(a.o.x*32.1+a.o.y*6.74+a.o.z*.793)
  // A wider whorl admits more sky. Reserve the extra folds
  // for the brightest outer fans to keep the same detail budget.
  const sheltered=!level&&a.shade<(a.fan?.859:.811)
  // Compensate for the crease removed on sheltered tufts, keeping
  // their live needle area consistent with the fine outer sprays.
  const scale=width*size*(1+phase*.117)*(sheltered?1.046:1)
  const fold=sheltered?1:2-level
  spray(g,start,u,v,scale,size,col,0,fold)
  const count=level===0?(a.tuft||a.pendent?4:3):level===1?2:1
  for(let k=0;k<count;k++){
    const f=k/count,sign=k%2?1:-1
    const origin=.141+.724*f+phase*.049
    const o=move(start,v,size*origin)
    const turn=1.031+k*2.436+phase*.493
    const d=v.clone().addScaledVector(n,.516*Math.cos(turn)).addScaledVector(u,.66*sign)
    d.y+=a.pendent?-.539+.229*phase:a.tall?.029+.173*phase:a.tuft?.056+.367*phase:.138+.252*phase
    d.normalize()
    const len=(level?.733:.635)*(1-f*.539)*(1+phase*.129)*(a.fan?1.168:1)
    const w=cross(d,move(n,u,.293*sign))
    const folded=!level&&(!sheltered||k===0)
    spray(g,o,w,d,scale*(.671-.23*f),size*len,tint(col,k%2?.887:1.132),0,+folded,!level)
  }
}

// Each fork carries several small rosettes of outward-pointing needles.
// Broad near and compact far models share the same branch points and
// directions. At a distance a few ribs stand in for an entire rosette.
export function needles(compact=false){
  const g=new Surface(),random=jitterSeed(383479),fibres=jitterSeed(626)
  const stem=tint(0x826445)
  const wood=(p,q,w)=>{
    const start=g.uv.length
    if(compact)taper(g,p,q,w*1.245,stem)
    else limb(g,[p,q],[w,w*.633],3,stem)
    g.uv.fill(-1,start)
  }
  const tuft=(origin,axis,light,n,reach)=>{
    // Consecutive needles carry the phyllotactic turn around the
    // entire shoot. Rotate the retained subset along the stem, still
    // advancing the same random stream so the tips line up exactly.
    const count=n===11?4:3
    const phase=Math.sin(origin.x*43.6+origin.y*86.5+origin.z*39.1)
    const first=Math.floor((.5+.499*phase)*(n-count+1))
    const width=.842*Math.ceil(.5*n)/count
    for(let j=0;j<n;j++){
      const a=2.39996323*j+origin.y*8.3
      const w=axisFor(axis,a)
      const d=w.clone().multiplyScalar(fibres(.031,.067)*reach)
        .addScaledVector(axis,fibres(.043,.107)*reach)
      const c=tint(j%4?0x536c41:0x6c844b,fibres(.573,1.373)*light)
      const r=fibres(.0063,.01427)*reach
      if(compact&&(j<first||j>=first+count))continue
      const edge=cross(w,axis)
      if(!compact)blade(g,origin,d,edge,r,vec(0,-.012,0),c,2,0)
      else{
        const normal=cross(edge,d)
        const id=g.vertex(move(origin,edge,-r*width),normal,c,0,0,.751)
        g.vertex(move(origin,edge,r*width),normal,c,1,0,.751)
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

// Close a weathered break with a split bark lip and a lighter ring of
// sapwood. The exact last row of the bent branch supplies the boundary.
export function tornEnd(g,points,radius,sides,phase,level){
  const p=points.at(-1),axis=p.clone().sub(points.at(-2)).normalize()
  const start=g.p.length/3-sides-1
  if(level){
    const centre=g.vertex(p,axis,tint(0xddbd94),phase,.5)
    for(let i=0;i<sides;i++)g.i.push(start+i,start+i+1,centre)
    return
  }
  const rim=g.p.length/3
  const rnd=jitterSeed(2956+Math.floor(phase*8796))
  const bark=tint(0xb49574),wood=tint(0xf3cd92,1.473)
  const cut=move(p,axis,-radius*.167)
  for(let i=0;i<sides;i++){
    const edge=vec().fromArray(g.p,3*(start+i))
    const radial=edge.clone().sub(p).normalize()
    const offset=.341+.336*Math.cos(phase+tau*i/sides)+rnd(-.254,.392)
    const end=move(edge,axis,offset*radius)
    const n=move(radial,axis,.527).normalize()
    const outer=move(end,radial,-radius*.067)
    const inner=between(cut,end,rnd(.646,.817))
    g.vertex(outer,n,bark,phase+.624*i/sides,.36,.837)
    g.vertex(outer,move(axis,radial,.37).normalize(),bark,phase,.42,.748)
    g.vertex(inner,move(axis,radial,rnd(-.21,.606)).normalize(),wood,phase,.51,rnd(.997,1.49))
    if(i%4===0){
      const piece=between(outer,inner,.562)
      g.vertex(move(piece,axis,radius*rnd(.244,.639)),n,wood,phase+.04,.6,1.124)
    }else g.vertex(between(outer,inner,.34),n,bark,phase,.53,.73)
  }
  const centre=g.vertex(cut,axis,tint(0xc79068),phase,.5,.721)
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides,a=rim+4*i,b=rim+4*j
    g.i.push(start+i,start+i+1,b,start+i,b,a)
    g.i.push(a+1,b+1,b+3,a+1,b+3,a+3)
    g.i.push(a+3,b+3,b+2,a+3,b+2,a+2,a+2,b+2,centre)
  }
}
