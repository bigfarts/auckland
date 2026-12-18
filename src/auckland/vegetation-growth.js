// A growth model is shared by all three distances. Shooting positions,
// attachment points, and bends are fixed once, before mesh simplification.
import * as T from '../../vendor/three/three.module.js'
import {grownForks} from './vegetation-callus.js'
import {streetStandard} from './vegetation-saplings.js'
import {vaultedCrown} from './vegetation-pollards.js'
import {shootVolume} from './vegetation-transport.js'
import {finishFor} from './vegetation-bark.js'
import {manawaTip} from './vegetation-manawa.js'
import {conifer,needleSpray,needles} from './vegetation-conifers.js'
import {clamp,jitterSeed,mix} from './world.js'
import {Surface,between,move,polar,vec,up,tau,cross,axisFor,tint,limb,blade,spray} from './vegetation-geometry.js'

const angle=2.39996323
const profiles={
  avenue: {seed:7195,  bark:0xf5e6cf,trunk:.162,base:3.019,low:5.421,n:12,atlas:0},
  plane:  {seed:7195,  bark:0xf5e6cf,trunk:.226,base:2.14,low:4.41,n:11,atlas:0},
  lime:   {seed:286,   bark:0xefdfc3,trunk:.213,base:2.62,low:4.33,n:12,atlas:0},
  verge:  {seed:10487, bark:0xdccab2,trunk:.161,base:3.73,low:5.17,n:10,atlas:0},
  broad:  {seed:9302,  bark:0xc2bfae,trunk:.219,base:1.73,low:3.27,n:12,atlas:1},
  bush:   {seed:62819, bark:0xc4b6a5,trunk:.216,base:1.02,low:2.66,n:14,atlas:1},
  // High, narrow leaders over a lower, spreading layer of young trees.
  podocarp:{seed:2739, bark:0xc8b69d,trunk:.168,base:4.37,low:5.36,n:10,atlas:1},
  thicket: {seed:3186, bark:0xb4b3a2,trunk:.179,base:1.57,low:3.52,n:10,atlas:1},
  coast:  {seed:13540, bark:0xa5998e,trunk:.273,base:1.34,low:3.59,n:14,atlas:1},
  rock:   {seed:363,   bark:0xb7a69a,trunk:.247,base:1.83,low:4.27,n:13,atlas:1},
  kauri:  {seed:9135,  bark:0xf0d5b1,trunk:.314,base:4.95,low:6.37,n:10,atlas:1},
  fig:    {seed:11350, bark:0xc9c2b3,trunk:.352,base:1.02,low:3.76,n:14,atlas:1},
  poplar: {seed:3572,  bark:0xc9bda3,trunk:.194,base:1.88,low:3.14,n:14,atlas:0},
  pine:   {seed:9829,  bark:0xb29e89,trunk:.211,base:2.41,low:3.37,n:19,atlas:3}
}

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

function leader(form,random){
  const cfg=profiles[form],pine=form==='pine'
  const coastal=form==='coast'||form==='rock'
  const jitter=(r,y=r)=>vec(random(-r,r),random(-y,y),random(-r,r))
  const stem=[vec(0,-1.41,0),vec(0,-.011,0),jitter(.047,0).setY(.32)]
  const diam=cfg.trunk,rr=[diam*1.46,diam*1.49,diam*1.13]
  const lean=polar(random(0,tau),pine||form==='kauri'||form==='podocarp'||form==='avenue'?.136:coastal?.669:.397)
  const fork=move(vec(0,cfg.base,0),lean,coastal?.56:.29)
  const peak=move(vec(0,9.06,0),lean)
  // A crooked leader continues through the main fork. The lateral
  // branches leave at different heights, instead of radiating from a hub.
  if(cfg.base>1.55){
    stem.push(between(stem[2],fork,.61).add(jitter(.054,.04)))
    rr.push(diam*.966)
  }
  const first=stem.length
  for(let i=0;i<cfg.n;i++){
    const k=i/(cfg.n-1)
    const p=between(fork,peak,k).add(jitter(pine?.013:.092,pine?.023:.083))
    stem.push(p)
    rr.push(diam*(.911-.78*Math.pow(k,.88)))
  }
  return {stem,rr,diam,first,lean}
}

const hosts=new Map()
// Use the same fork as the trunk geometry. Selecting one of the actual
// stem rings keeps epiphytes attached on old and leaning trees.
export function perch(form,key){
  const cfg=profiles[form]
  if(!cfg||cfg.atlas!==1)return
  if(!hosts.has(form))hosts.set(form,leader(form,jitterSeed(cfg.seed)))
  const {stem,rr,first}=hosts.get(form)
  const k=first+key%3
  return {p:stem[k],r:rr[k]}
}

function tree(form){
  const raised=form.startsWith('road-')
  if(raised)form=form.slice(5)
  if(form==='standard'||form==='young'){
    const model=streetStandard(form==='young')
    skyAccess(model.shoots)
    return model
  }
  if(form.startsWith('vault')||form==='cedar'||form==='norfolk'){
    const model=form.startsWith('vault')?vaultedCrown(+form[5]):conifer(form)
    skyAccess(model.shoots)
    return model
  }
  const cfg=profiles[form],random=jitterSeed(cfg.seed)
  const coastal=form==='coast'||form==='rock'
  const pine=form==='pine'
  const limbs=[],clusters=[],shoots=[]
  const jitter=(r,y=r)=>vec(random(-r,r),random(-y,y),random(-r,r))
  const wood=(path,r,rank,root=false)=>{
    limbs.push({path,r,rank,root,phase:random(0,tau),c:tint(cfg.bark,random(.78,1.024)*(rank>.5?.91:1))})
  }
  const {stem,rr,diam,first,lean}=leader(form,random)
  wood(stem,rr,0,true)
  for(let j=0;j<(coastal?9:6);j++){
    const a=j*angle+random(-.16,.16),span=diam*(form==='avenue'?random(1.38,1.922):random(1.94,3.17))
    const p=polar(a,diam*.334,random(.242,.426))
    wood([p,polar(a+.09,diam*1.16,.08),polar(a,span*.77,-.159),polar(a-.11,span,-.443)],
      [diam*.458,diam*.392,diam*.18,.009],1,true)
  }

  function fan(a,b,density=1){
    const list=[]
    const r=random(.711,1.061)*(pine?.77:coastal?.87:.932)
    const axis=b.clone().sub(a).normalize()
    const count=Math.ceil((pine?random(3.3,6.8):random(6.1,10.1))*density)
    const start=random(0,tau),bias=random(.86,1.23)
    for(let i=0;i<count;i++){
      const tilt=i===0?1:random(-.48,.94)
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

  const phase=random(0,tau)
  for(let j=0;j<cfg.n;j++){
    const f=j/(cfg.n-1)
    const theta=phase+j*angle+random(-.43,.43)
    const p=stem[first+j]
    const crown=coastal?.86:1
    const y=mix(cfg.low,8.87,f)+random(-.32,.43)*crown
    const span=(pine?3.16*(1-f*.894):(coastal?3.11:2.73)*Math.sqrt(1-f*(coastal?.598:.821)))*random(.85,1.157)
    const destination=polar(theta,span,pine?p.y+random(.28,.659):y).addScaledVector(lean,.61)
    const elbow=between(p,destination,.391).add(polar(theta+Math.PI*.52,random(-.47,.5),
      (coastal&&f<.4?-.41:0)+random(-.32,.35)))
    const shoulder=between(elbow,destination,.54).add(jitter(.24,pine?.21:.33))
    const knuckle=between(shoulder,destination,.59).add(jitter(.13))
    const path=[p,between(p,elbow,.49).add(jitter(.137)),elbow,shoulder,knuckle,destination]
    if((form==='coast'||form==='fig')&&j<3){
      // On exposed coastal trees several low, arching leaders spring
      // separately from the same root flare.
      path[0]=polar(theta,.124,-.232)
      path[1]=polar(theta+.091,.637,.593)
      path[2]=polar(theta-.193,1.327,1.123+j*.174)
      path[3].y*=.844
    }
    const radius=Math.min(rr[first+j]*.973,diam*(pine?.348:coastal?.72:.602)*(1-f*.68)*random(.84,1.27))
    wood(path,[radius*1.11,radius,radius*.822,radius*.585,radius*.341,.011],1)
    const count=pine||form==='thicket'?6:8
    for(let i=0;i<count;i++){
      // Carry a branch past the first leafy joint. Several smaller sprays
      // depart along each twig, showing glimpses of wood between clusters.
      const q=i/(count-1),u=1+3.94*q,ii=Math.floor(u)
      const src=between(path[ii],path[ii+1],u-ii)
      const direction=theta+(i%2?1:-1)*random(.58,1.89)
      const length=(pine?random(.46,.932):random(.69,1.51))*(1-q*.15)
      const end=src.clone().add(polar(direction,length,pine?random(-.02,.44):random(-.48,1.14)))
      if(!pine){
        const crest=.213*Math.sin(end.x*1.513+end.z*1.741)
        end.y=clamp(end.y,cfg.low-(coastal?.88:.62),8.781+crest)
      }
      const max=(pine?3.63-2.82*f:3.61)*random(.899,1.07)
      const radial=Math.hypot(end.x,end.z)
      if(radial>max){end.x*=max/radial;end.z*=max/radial}
      const mid=between(src,end,.53).add(jitter(.14,.18))
      const r=Math.min(.044,radius*.56)*random(.67,1.26)
      wood([src,mid,end],[r,r*.628,.008],2)
      fan(mid,end)
      if(!pine&&i%3===1){
        const side=mid.clone().add(polar(direction+2.1,random(.38,.82),random(-.12,.55)))
        wood([mid,side],[r*.56,.007],3)
        fan(mid,side,.67)
      }
    }
    fan(knuckle,destination)
    if(coastal&&j<4){
      // Old, downward-curving scaffold branches carry small descending
      // root filaments, in bunches rather than an even fringe.
      for(let k=0;k<2;k++){
        const source=between(path[2],path[3],random(.14,.88))
        const r=random(.17,.884)
        for(let i=0;i<23;i++){
          const start=source.clone().add(jitter(.072,.048))
          const bottom=move(start,up,-r*random(.41,1.14)).add(jitter(.081,.06))
          wood([start,between(start,bottom,.31).add(jitter(.029)),
            between(start,bottom,.78).add(jitter(.017)),bottom],[.0058,.0043,.0027,.0015],3)
        }
      }
    }
  }
  if(raised){
    const lift=p=>{p.y+=clamp(Math.min(p.y*.524,(9.14-p.y)*.286),0,1.716)}
    const points=new Set()
    for(const {path} of limbs)for(const p of path)points.add(p)
    for(const a of shoots)points.add(a.o)
    for(const p of points)lift(p)
  }
  skyAccess(shoots)
  return {cfg,limbs,clusters,shoots}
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
  const r=size*(.946+.076*offset)
  spray(g,start,u,v,r,size,col,1+tile,2-level)
  if(level===2)return
  const n=cross(u,v)
  for(let i=0;i<2-level;i++){
    const side=i?-1:1
    const o=move(start,v,(.153+.231*i)*size)
    const d=move(v,n,side*(.559+.216*offset)).addScaledVector(u,-side*.311).normalize()
    const w=cross(d,move(u,n,offset*.657))
    const length=size*(.639-.128*i+.081*offset)
    spray(g,o,w,d,length*.916,length,tint(col,i?1.071:.843),1+(tile+i+2)%4,1-level)
  }
}

export function crown(form,level,cache){
  if(!cache.has(form))cache.set(form,tree(form))
  const {limbs,clusters,cfg}=cache.get(form)
  const bark=new Surface(),leaves=new Surface(),roots=[]
  const sculpted=cfg.vault&&level<2
  if(sculpted)grownForks(bark,+form[5],level)
  for(const m of limbs){
    if(sculpted&&m.rank<=1)continue
    if(level===2&&(m.rank>1||m.root&&m.rank===1))continue
    if(level===1&&(m.rank>2||m.root&&m.rank===1))continue
    let path=m.path,radii=m.r
    if(level===2){
      path=[path[0],path[Math.floor(path.length/2)],path.at(-1)]
      radii=[radii[0],radii[Math.floor(radii.length/2)],radii.at(-1)]
    }
    const sides=level===0?[16,9,5,4][m.rank]:level===1?[8,5,3][m.rank]:m.rank?3:5
    const steps=level===0?[3,3,2,1][m.rank]:1
    limb(bark,path,radii,sides,m.c,{root:m.root,phase:m.phase,steps,closed:cfg.vault&&m.rank<3&&!m.root})
  }
  for(let j=0;j<clusters.length;j++){
    const cluster=clusters[j]
    const n=level===0?cluster.length:level===1?Math.ceil(cluster.length*(cfg.conifer?.593:.422)):
      cfg.juvenile?Math.ceil(cluster.length*.342):cfg.conifer&&j%2||j%3===2?2:1
    const scale=Math.sqrt(cluster.length/n)
    for(let i=0;i<n;i++){
      const a=cluster[i],size=a.r*scale
      const start=move(a.o,a.v,(a.r-size)*.477)
      const colour=leafColour(a,cfg.atlas)
      if(cfg.atlas===3)needleSpray(leaves,a,start,size,colour,level)
      else if(cfg.atlas===1)broadleaf(leaves,a,start,size,colour,level)
      else spray(leaves,start,a.u,a.v,size*.983,size,colour,cfg.atlas,2-level)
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
  const shoots=cfg.vault?all.filter(s=>s.detail):all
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
