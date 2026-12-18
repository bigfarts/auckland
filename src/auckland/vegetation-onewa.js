// The span masks the top of Te Onewa in the height survey. It can read
// as a line of 30 m trees in the channel and empty ground on the rocky
// point. Recover the fringing crowns from the exposed strips alongside
// the truss. Footprints estimated from LINZ BA31_1000_3350. On the last
// few metres below the span both spread and height are estimates.
import {pointRim,rimLength} from './stokes.js'
import {limb,vec,tint,tau} from './vegetation-geometry.js'
import {bridgeCoordinate,bridgePoint,level} from './crossing.js'
import {clamp,hash,jitterSeed,nearSegment} from './world.js'
import {planks,inReserve,boardLevel,railPoint,stokesBlocked} from './stokes-levels.js'

// Rails on both side runs, the wide viewing platform and the exposed
// turns need the same clear space. A mean width at the centreline misses
// the mitres of the two tight corners at the north end of the landing.
const deckEdges=planks.flatMap(({a,b})=>[
  [a.left,b.left],[a.right,b.right],[a.left,a.right],[b.left,b.right]
])
export function besideBoardwalk(x,z,radius){
  if(!inReserve(x,z))return false
  if(boardLevel(x,z)!==undefined)return true
  const pad=radius+.412
  for(const [a,b] of deckEdges){
    if(Math.min(a.x,b.x)-x>pad||x-Math.max(a.x,b.x)>pad||Math.min(a.z,b.z)-z>pad||z-Math.max(a.z,b.z)>pad)continue
    if(nearSegment(x,z,a.x,a.z,b.x,b.z)<pad*pad)return true
  }
  return false
}

// The infill estimator has a few guesses out on the intertidal ledge.
// Those are the outer branches of the same trees rooted on the bank.
export function headlandTree(t){
  if(t.x< -192||t.x> -67||t.z< -3351||t.z> -3231)return t
  const [s,r]=bridgeCoordinate(t.x,t.z)
  // The projected centre of this low shoulder crosses the raised
  // walkway at the bridge pier. Keep its root and height and let the
  // branches on that side grow out towards the water.
  if(t.key===177525037){
    const [x,z]=bridgePoint(s-1.216,r+1.614)
    return {...t,dx:x-t.x,dz:z-t.z,rx:t.rx*.843,rz:t.rz*.843}
  }
  if(s<1032||s>1098)return t
  if(Math.abs(r)<40&&(t.infill||t.h>28))return null
  if(r< -47&&t.h>15&&t.y<2.64){
    return {...t,form:'coast',grove:true,bluff:true,light:5.47,hue:[1.191,.933,1.216]}
  }
  return t
}

// Station, offset, top in NZVD, spread radius, lateral and longitudinal
// drift of the outer shoots. Low branches lean out over the sandstone.
const rim=[
  [1036.82,-11.3,18.92,4.38,-.47,-2.76],
  [1038.95,-14.6,18.47,4.52,-1.81,-1.19],
  [1040.73,-8.79,19.14,3.74,.94,-2.36],
  [1045.41,-5.79,16.16,2.94,1.61,-1.35],
  [1042.22,-17.4,15.77,3.85,-2.73,-.44],
  [1047.54,-16.7,19.23,4.31,-2.03,-.98],
  [1050.62,-18.84,16.89,4.47,-3.47,-.91],
  [1052.19,-17.8,19.87,5.03,-3.57,.61],
  [1058.29,-18.25,17.81,5.26,-3.34,-.41],
  [1060.72,-17.2,20.89,5.39,-3.01,-1.54],
  [1065.38,-17.78,18.07,4.86,-3.57,-.68],
  [1069.76,-16.64,20.32,4.61,-3.21,1.18],
  [1074.89,-18.24,20.76,6.32,-4.24,-.43],
  [1078.21,-19.88,17.27,4.78,-3.44,.68],
  [1081.83,-18.6,22.94,5.82,-3.93,-1.72],
  [1085.66,-21.42,20.07,5.21,-3.94,-.59],
  [1089.37,-24.66,24.14,6.57,-3.87,.32],
  [1090.31,-31.51,21.68,6.47,-3.67,-1.1],
  [1092.33,-37.3,22.43,6.39,-2.61,-3.19],
  [1094.72,-73.7,15.17,5.23,-1.14,-2.51],
  [1047.4,-.513,13.41,3.49,1.87,-1.57],
  [1052.11,1.93,12.83,4.06,3.16,-1.17],
  [1055.48,8.53,11.79,4.63,2.86,-1.65],
  [1059.29,10.56,12.53,3.82,2.31,-.41],
  [1063.84,13.25,14.78,4.83,2.78,-1.57],
  [1068.78,15.97,17.53,5.47,2.61,-1.14],
  [1073.44,16.8,19.76,5.96,4.18,.37],
  [1077.43,16.24,21.67,5.12,3.52,-1.31],
  [1082.06,20.35,20.84,6.43,4.21,-1.46],
  [1086.37,22.49,22.58,5.76,2.86,-.63],
  [1091.43,23.51,20.37,5.64,3.17,-1.79],
  [1096.57,23.8,18.94,4.39,1.83,.96]
]

export function* headland(site,radius){
  const b=site.block
  if(Math.abs(b.cx+129)>radius+67||Math.abs(b.cz+3298)>radius+61)return
  for(const [s,r,top,width,dr,ds] of rim){
    const [x,z]=bridgePoint(s,r)
    if(x<b.cx-radius||x>=b.cx+radius||z<b.cz-radius||z>=b.cz+radius)continue
    const key=hash(x,z,723),random=jitterSeed(key)
    const y=b.ground(x,z)
    if(y<.423)continue
    // Keep even the highest outlier tips clear of the under-truss
    // maintenance walk. The anchor at 1090.9 flares to 17.3 m either side.
    const roof=level(s)-12.21
    const h=Math.min((roof-y)/1.149,Math.max(3.1,top-y))
    if(h<2.61)continue
    const span=width*clamp(.541+h/width*.382,.678,1)
    const [u,v]=bridgePoint(s+ds,r+dr)
    const form=key%7===0?'rock':key%4===1?'thicket':'coast'
    const tree={x,y,z,key,h,rx:span,rz:span*random(.851,1.031),form,dx:u-x,dz:v-z,
      light:random(4.1,7.3),hue:[1.036,.821,1.129],kind:2,grove:true,reference:true,bluff:true}
    site.reserve(tree)
    yield tree
  }
}

// Follow the supporting triangles around the lip. Shared root geometry
// alone would project out from the steep rock. Bury each tip and fork
// the longest exposed runs in the close model.
export function grip(site,tree,x,z){
  const b=site.block
  const g=b.batch('bark')
  const batch={
    p:g.p,
    // The ordinary mesh uses the shared bark map rather than the
    // procedural wood shader. Keep its exposed lichen at a root scale.
    vertex(p,n,c,u,v,light){b.vert(g,p,n,c,u,.124*v,light)},
    quad(i,j){g.i.push(i,i+1,j+1,i,j+1,j)}
  }
  const random=jitterSeed(tree.key+23)
  const radius=Math.min(.746,.079*Math.sqrt(tree.rx*tree.rz))
  const count=b.level===2?3:b.level?5:8
  const sides=b.level===2?4:b.level?5:7
  const bias=Math.atan2(tree.dz,tree.dx)
  const rise=Math.min(.517,.914*radius)
  const lean=1.278*rise/tree.h
  const centre=vec(x+tree.dx*lean,tree.y+.055+rise,z+tree.dz*lean)
  for(let j=0;j<count;j++){
    const hue=tint(j%2?0xabb6be:0xb5bfca,random(.75,.98))
    const a=bias+2.39996*j+random(-.274,.274)
    const span=radius*random(2.67,5.64)
    const width=radius*random(.41,.66)
    const path=[centre],radii=[width]
    const phase=random(0,tau)
    const n=b.level===2?6:10
    let height=tree.y
    for(let i=1;i<=n;i++){
      const f=i/n,r=span*f
      const th=a+Math.sin(f*8.4+phase)*.197
      const u=x+Math.cos(th)*r,v=z+Math.sin(th)*r
      const y=site.elevation(u,v)
      if(y<.664||y<tree.y-3.11||y>height+.319)break
      const size=width*(1-.87*f)
      path.push(vec(u,y+.132+size*(.37+.51*Math.sin(f*6+phase)),v))
      radii.push(size)
      height=y
    }
    if(path.length<4)continue
    path.at(-1).y-=.41
    limb(batch,path,radii,sides,hue,{phase,steps:b.level?1:2,shade:.842})
    if(!b.level&&path.length>6){
      const joint=path[3]
      const v=vec(Math.cos(a+.681),0,Math.sin(a+.681))
      const fork=[joint]
      for(let i=1;i<=4;i++){
        const q=joint.clone().addScaledVector(v,i*radius*.476)
        q.y=site.elevation(q.x,q.z)+(i===4?-.091:.127)
        fork.push(q)
      }
      limb(batch,fork,[.44,.29,.21,.114,.057].map(t=>t*width),4,hue,{phase,shade:.723})
    }
  }
  // Recessed pockets at the base of a coastal tree support small ferns
  // and silver clumps. Follow the tangent of the ledge, keeping the
  // descending roots visible below them.
  const gx=site.elevation(x+.51,z)-site.elevation(x-.51,z)
  const gz=site.elevation(x,z+.51)-site.elevation(x,z-.51)
  const slope=Math.hypot(gx,gz)
  if(slope<.54||tree.h<5.62)return
  const nx=gx/slope,nz=gz/slope
  const rnd=jitterSeed(tree.key+1289)
  const along=rnd(.77,1.31)
  for(let j=-2;j<=2;j++){
    if(j!==0&&rnd()<.168)continue
    const k=radius*(1.04*along*j+rnd(-.25,.25))
    const x0=x-k*nz+nx*rnd(-.218,.149),z0=z+k*nx+nz*rnd(-.218,.149)
    const y=site.elevation(x0,z0)
    if(y<.682||Math.abs(y-tree.y)>2.12)continue
    const form=j===0?'scrub':Math.abs(j)===2?'sedge':'astelia'
    const h=radius*rnd(2.38,3.62)*(j===0?1.37:1)
    const r=h*rnd(.781,1.114)
    if(besideBoardwalk(x0,z0,1.64*r+.27))continue
    b.crowns.push({form,key:hash(x0,z0,736),x:x0-b.ox,z:z0-b.oz,y,h,rx:r,rz:r*.794,
      dx:-.27*nx,dz:-.27*nz,light:4.36,grove:true,bank:true,deck:true,hue:[.766,.692,.889]})
  }
}

// Grass heads in small broken drifts, beneath the bridge where the
// survey records only the expressway. The centre of the pā is open.
// Reference for the bare strip and the few taller clumps at the lower
// fence: Boffa Miskell's restoration photographs of Te Onewa Pā.
function lookout(site){
  const b=site.block
  if(b.level>=2)return
  const seed=jitterSeed(9354837)
  function tuft(x,z,h,r,form='fescue',shade=1){
    if(!b.covers(x,z)||besideBoardwalk(x,z,r*1.34)||stokesBlocked(x,z))return
    if((x+118.25)**2+(z+3294.6)**2<(.611+r)**2)return
    const y=site.elevation(x,z)
    if(y<11.791)return
    const key=hash(x,z,638),rnd=jitterSeed(key)
    const dry=form==='fescue'&&rnd()<.35
    const hue=dry?[1.497,.91,.923]:form==='fescue'?[.813,1.074,.916]:[1.097,1.117,.866]
    b.crowns.push({form,key,x:x-b.ox,z:z-b.oz,y,h,rx:r,rz:r*rnd(.739,1.071),
      dx:0,dz:0,hue,light:rnd(7.31,13)*shade})
  }
  function patch(x,z,size,count,shade=1){
    for(let i=0;i<count;i++){
      const a=2.39996*i,d=seed(.46,1.13)*Math.sqrt(i)*size
      const h=size*seed(.483,1.114)
      tuft(x+d*Math.cos(a),z+d*Math.sin(a),h,h*seed(.638,1.1),'fescue',shade)
    }
  }
  // West of the taper. Clumps near the timber edge, thinning and
  // drying out towards the middle of the lawn in the rain shadow.
  for(const edge of planks){
    if(edge.number>3)break
    const count=Math.ceil(edge.len*3.42)
    for(let i=0;i<count;i++){
      const p=railPoint(edge,'left',(i+seed(.03,.916))/count)
      if(seed()<.246)continue
      const radius=seed(.131,.284)
      const reach=seed(.744,1.74)
      const s=(edge.a.z-edge.b.z)/edge.len,r=(edge.b.x-edge.a.x)/edge.len
      patch(p.x-s*reach,p.z-r*reach,radius,seed(2,7))
    }
  }
  for(let i=0;i<67;i++){
    const [x,z]=bridgePoint(seed(1061.1,1083.35),seed(-13.36,3.85))
    if(seed()<.143)continue
    patch(x,z,seed(.057,.172),seed(1,6))
  }
  // Two native lily clumps in the shallow depression by the fence.
  for(const [s,r] of [[1061.531,-7.57],[1061.786,-5.74]]){
    const [x,z]=bridgePoint(s,r)
    tuft(x,z,.74,.681,'astelia')
    for(let i=0;i<9;i++){
      const angle=2.39996*i,d=seed(.247,.842)
      tuft(x+d*Math.cos(angle),z+d*Math.sin(angle),seed(.277,.529),seed(.314,.494),i%3?'sedge':'astelia')
    }
  }
  // Grass and silver clumps on the outboard side of the long ascent.
  // Check the turn corners with the full width of each arching plant.
  for(const edge of planks){
    if(edge.number<4)continue
    const count=Math.ceil(edge.len*1.36)
    for(let i=0;i<count;i++){
      const p=railPoint(edge,'right',(i+seed(.13,.79))/count)
      if(seed()<.368)continue
      const reach=seed(1.143,2.142)
      const x=p.x+(edge.a.z-edge.b.z)/edge.len*reach
      const z=p.z+(edge.b.x-edge.a.x)/edge.len*reach
      const h=seed(.41,.862)
      if(seed()<.57)tuft(x,z,h,.882*h,seed()<.471?'sedge':'astelia',.761)
      else patch(x,z,h*.427,seed(2,5),.843)
    }
  }
}

// Ragged strips of shrubs and flax on the upper shelf. Keep the cliff
// below the overhangs and the tidal platform bare.
export function headlandSkirt(site){
  const b=site.block
  if(Math.abs(b.cx+106)<b.size*.5+53&&Math.abs(b.cz+3302)<b.size*.5+48)lookout(site)
  if(Math.abs(b.cx+121)>b.size*.5+54||Math.abs(b.cz+3285)>b.size*.5+43)return
  for(let j=0;j<3;j++)for(let s=.487;s<rimLength-.103;s+=j===2?1.073:j?1.211:1.527){
    const q=pointRim(s),v=pointRim(s+.101)
    if(Math.abs(q.x-b.cx)>b.size*.5+6.4||Math.abs(q.z-b.cz)>b.size*.5+6.4)continue
    const key=hash(q.x,q.z,4984+j),rnd=jitterSeed(key)
    const phase=.5+.5*Math.sin(s*.497+Math.sin(s*.112))
    if(rnd()<(j===2?.611:j?.41:.24)-.216*phase)continue
    const len=Math.hypot(v.x-q.x,v.z-q.z)
    const nx=(v.z-q.z)/len,nz=(q.x-v.x)/len
    const inside=j===2?rnd(2.17,5.81):j?rnd(.393,1.326):rnd(.638,1.943)
    const along=rnd(-.346,.436)
    const x=q.x+nx*inside-nz*along,z=q.z+nz*inside+nx*along
    if(!b.covers(x,z)||!site.vacant(x,z,.187)||!site.clearOfPaths(x,z,.216))continue
    const y=site.elevation(x,z)
    if(y<Math.max(2.109,q.y-1.341))continue
    const shrub=j===2?phase>.57:!j&&rnd()<.837
    const form=shrub?'scrub':rnd()<.427?'astelia':rnd()<.636?'flax':'sedge'
    const h=(shrub?rnd(.941,2.363):rnd(.614,1.391))*(.777+.449*phase)
    const r=h*rnd(.638,.918)
    const hue=shrub?[.831,.749,1.061]:[1.028,.866,.931]
    const lean=shrub?rnd(.219,.551):.094
    if(besideBoardwalk(x,z,1.85*r+lean))continue
    b.crowns.push({form,key,x:x-b.ox,z:z-b.oz,y,h,rx:r,rz:r*rnd(.871,1.136),
      dx:-lean*nx,dz:-lean*nz,light:rnd(4.09,8.84),grove:true,bank:true,hue})
  }
}
