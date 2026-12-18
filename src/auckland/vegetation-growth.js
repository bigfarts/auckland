// A growth model is shared by all three distances. Shooting positions,
// attachment points, and bends are fixed once, before mesh simplification.
import * as T from '../../vendor/three/three.module.js'
import {grownForks} from './vegetation-callus.js'
import {streetStandard} from './vegetation-saplings.js'
import {scaffoldTree,raiseCanopy,groupedCanopy} from './vegetation-ramification.js'
import {winterTwigs,wire} from './vegetation-twiglets.js'
import {vaultedCrown} from './vegetation-pollards.js'
import {shootVolume} from './vegetation-transport.js'
import {finishFor} from './vegetation-bark.js'
import {manawaTip} from './vegetation-manawa.js'
import {gardenTip} from './vegetation-shrub.js'
import {conifer,needleSpray,needles} from './vegetation-conifers.js'
import {clamp,jitterSeed,mix} from './world.js'
import {Surface,between,move,polar,vec,up,tau,cross,axisFor,tint,limb,blade,spray} from './vegetation-geometry.js'

const angle=2.39996323


// Estimate sky access from the leaf area of *other* shoots above each
// shoot, integrating five rays through a coarse 3D extinction field.
// This gives a cool, sheltered heart to a crown even when it straddles
// the two sun-shadow cascades. Direct light is shadowed separately.
function skyAccess(shoots){
  const n=24,s=n*n,cells=new Float32Array(n*s)
  for(const a of shoots){
    const m=move(a.o,a.v,a.r*.61)
    const x=11.5+m.x*1.82,y=1+m.y*1.82,z=11.5+m.z*1.82
    const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
    a.voxel=Math.round(x)+n*Math.round(z)+s*Math.round(y)
    for(let dx=0;dx<2;dx++)for(let dy=0;dy<2;dy++)for(let dz=0;dz<2;dz++){
      const amount=(1-Math.abs(dx+i-x))*(1-Math.abs(dy+j-y))*(1-Math.abs(dz+k-z))
      cells[dx+i+n*(dz+k)+s*(dy+j)]+=amount*a.r*a.r
    }
  }
  for(const a of shoots){
    let access=0
    for(const d of [0,1,-1,n,-n]){
      let count=0
      for(let j=1;j<=15&&count<7;j++)count+=cells[a.voxel+j*(s+d)]||0
      access+=Math.exp(-count*.515)*(d?.157:.372)
    }
    a.shade=(.44+.65*access)*(.74+.27*a.o.y/9)
  }
}

function pineCrown(){
  const random=jitterSeed(9829),cfg={atlas:3,trunk:.211,seed:9829}
  const limbs=[],clusters=[],shoots=[]
  const jitter=(r,y=r)=>vec(random(-r,r),random(-y,y),random(-r,r))
  const wood=(path,r,rank,root=false)=>{
    limbs.push({path,r,rank,root,phase:random(0,tau),c:tint(0xb29e89,random(.78,1.024)*(rank>.5?.91:1))})
  }
  const diam=cfg.trunk,lean=polar(random(0,tau),.171)
  const n=17
  const stem=[vec(0,-.785,0),vec(0,-.011,0),jitter(.037,0).setY(.36),move(vec(0,1.676,0),lean,.138)]
  const radii=[diam*1.52,diam*1.497,diam*1.176,diam*.926]
  const first=stem.length
  for(let j=0;j<=n;j++){
    const f=j/n
    const p=move(vec(0,2.481+7.335*f,0),lean,.218+.78*f).add(jitter(.034))
    stem.push(p)
    radii.push(diam*(.872-.831*Math.pow(f,1.031)))
  }
  wood(stem,radii,0,true)
  for(let j=0;j<7;j++){
    const a=j*angle+random(-.16,.16),span=diam*random(1.94,3.17)
    const p=polar(a,diam*.334,random(.242,.426))
    wood([p,polar(a+.09,diam*1.16,.08),polar(a,span*.77,-.159),polar(a-.11,span,-.443)],
      [diam*.458,diam*.392,diam*.18,.009],1,true)
  }
  function terminal(a,b,size){
    const list=[]
    const r=random(.478,.827)*size
    const axis=b.clone().sub(a).normalize()
    const count=Math.round(random(3.7,6.6))
    const start=random(0,tau),bias=random(.86,1.23)
    for(let i=0;i<count;i++){
      const tilt=i===0?1:random(-.197,1)
      const yaw=start+i*angle+random(-.37,.37)
      const v=polar(yaw,Math.sqrt(1-tilt*tilt),tilt)
        .addScaledVector(axis,i===0?2.84:random(.2,.78)).normalize()
      const u=axisFor(v,random(-1.49,1.49))
      const o=between(a,b,i===0?1:random(.16,.98))
      const length=r*random(.827,1.164)
      const item={o,u,v,r:length,bias:bias*random(.82,1.16)}
      list.push(item)
      shoots.push(item)
    }
    clusters.push(list)
  }
  // A missing whorl on one side leaves a broad window onto the
  // upper leader. Other tiers extend on unequal, upswept arms.
  const phase=random(0,tau)
  for(let j=0;j<n;j++){
    const f=j/n
    const theta=phase+j*angle+random(-.383,.407)
    const p=stem[first+j]
    const span=3.206*(1-f**1.293*.82)*random(.68,1.148)
    const destination=polar(theta,span,p.y+random(.181,.773)).addScaledVector(lean,.61)
    const elbow=between(p,destination,.391).add(polar(theta+Math.PI*.52,random(-.37,.34),
      j<5?-.23:random(-.244,.16)))
    const shoulder=between(elbow,destination,.536).add(jitter(.193,.128))
    const knuckle=between(shoulder,destination,.59).add(jitter(.122))
    const path=[p,between(p,elbow,.49).add(jitter(.128,.075)),elbow,shoulder,knuckle,destination]
    const radius=Math.min(radii[first+j]*.973,diam*.348*(1-f*.68)*random(.84,1.27))
    wood(path,[radius*1.11,radius,radius*.822,radius*.585,radius*.341,.011],1)
    const count=Math.round(9-f*4.11)
    for(let i=0;i<count;i++){
      const q=i/(count-1),u=1+3.94*q,ii=Math.floor(u)
      const src=between(path[ii],path[ii+1],u-ii)
      const direction=theta+(i%2?1:-1)*random(.58,1.89)
      const length=random(.432,1.071)*(1-q*.221)*(1-f*.394)
      const end=src.clone().add(polar(direction,length,random(-.097,.637)))
      const mid=between(src,end,.53).add(jitter(.124,.143))
      const r=Math.min(.033,radius*.56)*random(.67,1.26)
      wood([src,mid,end],[r,r*.628,.005],2)
      terminal(mid,end,1-f*.317)
    }
    terminal(knuckle,destination,1-f*.183)
  }
  terminal(stem.at(-2),stem.at(-1),.631)
  return {cfg,limbs,clusters,shoots}
}

export {stemRest as perch} from './vegetation-ramification.js'

function tree(name){
  const raised=name.startsWith('road-')
  const form=raised?name.slice(5):name
  let model
  if(form.startsWith('vault'))model=vaultedCrown(+form[5])
  else if(form==='cedar'||form==='norfolk')model=conifer(form)
  else if(form==='pine')model=pineCrown()
  else if(form==='young'||form==='standard')model=streetStandard(form==='young')
  else{
    model=scaffoldTree(form)
    if(raised&&!model.cfg.juvenile)raiseCanopy(model)
  }
  skyAccess(model.shoots)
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
  spray(g,start,u,v,r,size,col,1+tile,2-level)
  if(level===2)return
  const n=cross(u,v)
  for(let i=0;i<(level===1&&offset<-.23?0:2-level);i++){
    const side=i?-1:1
    const o=move(start,v,(.153+.231*i)*size)
    const d=move(v,n,side*(.559+.216*offset)).addScaledVector(u,-side*.311).normalize()
    const w=cross(d,move(u,n,offset*.657))
    const length=size*(.639-.128*i+.081*offset)
    spray(g,o,w,d,length*.916,length,tint(col,i?1.071:.843),1+(tile+i+2)%4,1-level)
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

export function crown(form,level,cache){
  if(!cache.has(form))cache.set(form,tree(form))
  const model=cache.get(form)
  const {limbs,cfg}=model
  const clusters=level===2&&model.tips?groupedCanopy(model):model.clusters
  const bark=new Surface(),leaves=new Surface(),roots=[]
  const clear=form==='road-young'?7.524:form==='road-standard'?6.187:form==='road-verge'?5.057:0
  const sculpted=(cfg.vault||model.tips)&&level<2
  if(sculpted)grownForks(bark,cfg.vault?+form[5]:cfg.form,level,cfg,tint(cfg.bark??0xffffff))
  const deciduous=cfg.atlas===0
  let index=0
  for(const m of limbs){
    index++
    if(sculpted&&m.rank<=1)continue
    if(level===2&&m.rank>1){
      if(deciduous&&(m.rank===2||model.tips&&!m.terminal&&m.r[0]>.0143))wire(bark,m,2)
      continue
    }
    if(level&&m.root&&m.rank===1)continue
    if(level===1&&m.rank>2){
      if(model.tips||cfg.vault&&(m.terminal||index%11===0))wire(bark,m,1)
      continue
    }
    let path=m.path,radii=m.r
    if(level===2&&(!deciduous||path.length>5)){
      path=[path[0],path[Math.floor(path.length/2)],path.at(-1)]
      radii=[radii[0],radii[Math.floor(radii.length/2)],radii.at(-1)]
    }
    const sides=level===0?[16,9,5,cfg.vault&&radii[0]>.012?4:3][m.rank]:level===1?[8,5,3][m.rank]:m.rank?3:5
    // Preserve both bearing points when rounding a longer dormant shoot.
    // A tapered triangular section is enough on the finer last extension.
    const curved=!level&&deciduous&&m.rank===3&&path.length===3&&path[0].distanceToSquared(path[2])>.209
    const steps=level===0?[3,3,2,curved?2:1][m.rank]:1
    limb(bark,path,radii,sides,m.c,{root:m.root,phase:m.phase,steps,closed:(cfg.vault||model.tips)&&m.rank<3&&!m.root})
  }
  if(deciduous)winterTwigs(bark,model,level)
  for(let j=0;j<clusters.length;j++){
    const cluster=clusters[j]
    const n=level===0?cluster.length:level===1?Math.ceil(cluster.length*(cfg.conifer?.593:model.tips?.298:.422)):
      cfg.juvenile?Math.ceil(cluster.length*.216):model.tips?cluster.length>=13?2:1:cfg.conifer&&j%2||j%3===2?2:1
    const scale=Math.sqrt(cluster.length/n)
    for(let i=0;i<n;i++){
      const a=cluster[i],size=a.r*scale
      const start=move(a.o,a.v,(a.r-size)*.477)
      const startIndex=leaves.p.length
      const colour=leafColour(a,cfg.atlas)
      if(cfg.atlas===3)needleSpray(leaves,a,start,size,colour,level)
      else if(cfg.atlas===1)broadleaf(leaves,a,start,size,colour,level)
      else spray(leaves,start,a.u,a.v,size*.983,size,colour,cfg.atlas,2-level)
      clearWalk(leaves,startIndex,clear)
      if(!level&&a.detail===false)while(roots.length<leaves.p.length)roots.push(leaves.p[roots.length])
      else if(!level)while(roots.length<leaves.p.length)roots.push(a.o.x,a.o.y,a.o.z)
    }
  }
  const g=shootVolume(leaves.geometry(),form,cache.get(form))
  if(!level)g.setAttribute('shootRoot',new T.Float32BufferAttribute(roots,3))
  const timber=bark.geometry(),finish=finishFor(form)
  if(finish==='Plane'){
    const ids=new Uint8Array(timber.attributes.position.count)
    if(cfg.vault)ids.fill(13)
    timber.setAttribute('standLayer',new T.BufferAttribute(ids,1))
  }
  return [[timber,'treeWood'+finish+level],[g,(cfg.atlas===0?'treePlane':cfg.atlas===3?'treeNeedles':'treeCrown')+level]]
}

// Whole leaflets, petioles and the fine twig are a single instanced unit.
// Preserve the main branch texture in the sheltered core of each spray.
export function tipPattern(atlas,compact=false){
  if(atlas===4)return gardenTip(compact)
  if(atlas===3)return needles(compact)
  if(atlas===5)return manawaTip(compact)
  const random=jitterSeed(116997+atlas*719)
  const g=new Surface(),plane=atlas===0,shrub=atlas===4
  const wood=(p,q,r)=>{
    const start=g.uv.length
    limb(g,[p,q],[r,r*.58],3,tint(0x806348))
    g.uv.fill(-1,start)
  }
  let sequence=0
  const addLeaf=(anchor,direction,span)=>{
    const axis=direction.normalize()
    const edge=axisFor(axis,random(-1.41,1.41))
    const base=move(anchor,axis,span*(plane?.239:.116))
    if(!compact)wood(anchor,move(base,axis,span*.139),.0031)
    if(plane){
      const box=1+(sequence++*3)%4
      spray(g,base,edge,axis,span*random(.91,1.17),span,tint(0xf3f7d7,random(.89,1.11)),box,compact?1:2)
    }else{
      const w=span*random(.362,.627)
      const fall=vec(0,-span*random(.02,.37),span*random(-.17,.17))
      const col=tint(sequence++%8===0?0x89954d:shrub?0x52642f:0x607545,random(.63,1.196))
      // Once a petiole projects below a pixel the blade still retains
      // its stem location, orientation, curve, texture and both faces.
      blade(g,base,axis.multiplyScalar(span),edge,compact?w*1.081:w,fall,col,
        compact?3:shrub?6:5,compact?0:.269,random(-.58,.53))
    }
  }
  let prior=vec()
  for(let j=0;j<7;j++){
    const f=(j+1)/7
    const start=vec(Math.sin(f*6.75)*.041,f*.839,Math.sin(f*9.3)*.033)
    wood(prior,start,.0082-f*.005)
    const side=j*angle+.41
    const end=start.clone().add(vec(Math.cos(side)*.322*(1-f*.6),random(.091,.197),Math.sin(side)*.186))
    wood(start,end,.0049)
    const leaves=plane||shrub?3:6
    for(let i=0;i<leaves;i++){
      const t=(i+1)/leaves
      const dir=vec(Math.cos(side),random(-.32,.92),Math.sin(side))
      dir.x+=random(-.92,.87)
      dir.z+=i%2?.925:-.926
      const span=plane?random(.141,.208):shrub?random(.104,.172):random(.102,.168)
      addLeaf(between(start,end,t),dir,span)
    }
    addLeaf(start,vec(random(-1,1),random(.1,.65),random(-1,1)),plane?.177:.133)
    prior=start
  }
  return g.geometry()
}

export function tipMatrices(form,cache){
  const {shoots:all,cfg}=cache.get(form)
  const shoots=all.filter(s=>s.detail!==false)
  const matrices=new Float32Array(shoots.length*16),colours=new Float32Array(shoots.length*3)
  const m=new T.Matrix4(),size=vec(),extent=new Float32Array(shoots.length)
  for(const [j,a] of shoots.entries()){
    m.makeBasis(a.u,a.v,cross(a.u,a.v)).scale(size.setScalar(a.r)).setPosition(a.o)
    m.toArray(matrices,j*16)
    extent[j]=a.r
    leafColour(a,cfg.atlas).toArray(colours,j*3)
  }
  return {atlas:cfg.atlas,matrices,colours,extent,count:shoots.length}
}
