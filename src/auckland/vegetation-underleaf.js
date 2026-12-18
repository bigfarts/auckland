// Small-tree and rosette forms used in the native understorey. Work in
// the same unit crown as the larger trees. Preserve each branch skeleton
// at walking and middle distances so a clump keeps its individual shape.
import {habit,seasonalPart} from './vegetation-garden-calendar.js'
import {jitterSeed} from './world.js'
import {between,move,polar,vec,up,cross,tint,limb,axisFor} from './vegetation-geometry.js'

const turn=2.39996323
const side=a=>polar(a+Math.PI*.5,1)

// The hard leathery leaves of karamu have a sunken central vein,
// elliptic lamina and very short pointed ends. Preserve both opposite
// leaves at every distance. An eight-sided rim avoids internal faces.
const rim=[[0,0],[.273,-.391],[.549,-.493],[.831,-.321],
  [1,0],[.841,.312],[.553,.493],[.263,.367]]

function glossy(g,p,axis,width,level,colour,twist){
  const dir=axis.clone().normalize(),across=axisFor(dir,twist)
  const normal=cross(across,dir)
  const drop=axis.length()*.231
  const light=move(normal,dir,.179).normalize()
  const mid=move(p,axis,.492)
  mid.y-=drop*.231
  if(level){
    const j=g.vertex(p,normal,colour,.5,0,.669)
    for(const sign of [-1,1]){
      const e=move(mid,across,sign*width*.569)
      g.vertex(e,move(light,across,-sign*.317).normalize(),colour,sign>0?1:0,.5)
    }
    const tip=move(p,axis)
    tip.y-=drop
    g.vertex(tip,move(normal,dir,.364).normalize(),colour,.5,1,1.061)
    g.i.push(j,j+2,j+1,j+1,j+2,j+3)
    return
  }
  const root=g.vertex(mid,light,colour,.5,.492,1.043)
  for(let i=0;i<8;i++){
    const [t,w]=rim[i]
    const q=move(p,axis,t).addScaledVector(across,width*w)
    q.y-=drop*t*t
    q.addScaledVector(normal,width*Math.abs(w)*(.246+.167*w))
    const n=move(normal,dir,.461*t).addScaledVector(across,-w*.681).normalize()
    g.vertex(q,n,colour,.5+w,t,.733+.336*t-.08*w)
    g.i.push(root,root+(i+1)%8+1,root+i+1)
  }
}

// NZPCN Coprosma robusta. The dark-orange drupes sit close together
// along a fruiting twig, held in the axil of the paired leaves.
function cluster(g,point,twig,a){
  const stem=move(point,twig,.029)
  const origin=move(stem,axisFor(twig,a),.026)
  const first=g.uv.length
  for(let i=0;i<6;i++){
    const d=a+i*1.25664
    const v=axisFor(twig,d)
    const q=move(origin,v,i===5?.008:.033)
    q.addScaledVector(twig,i===5?.038:.009*Math.sin(3*d))
    const axis=move(twig,v,.633).normalize()
    const w=.017+.003*Math.sin(8.312*d)
    const c=tint(i%2?0xdb4909:0xeb6510,.891+.081*Math.cos(4*d))
    const k=g.vertex(move(q,axis,-w*1.416),axis.clone().negate(),c,-1,0,.539)
    g.vertex(move(q,axis,w*1.423),axis,c,-1,1,1.156)
    for(let j=0;j<4;j++){
      const side=axisFor(axis,d+j*Math.PI*.5)
      g.vertex(move(q,side,w),side,c,-1,.531,.917+side.y*.163)
      g.i.push(k,k+2+(j+1)%4,k+2+j,k+1,k+2+j,k+2+(j+1)%4)
    }
  }
  seasonalPart(g,first,habit.karamu,point)
}

// Open, arching stems with paired leathery leaves. Keep the older foliage
// below the paler tips. Adjacent pairs emerge in perpendicular planes.
export function karamu(g,level){
  const random=jitterSeed(69714),detail=jitterSeed(1687)
  const wood=tint(0x61523e)
  const base=vec(0,-1.474,0),trunk=vec(.226,3.716,.171)
  limb(g,[base,trunk],[.181,.054],level?3:7,wood)
  for(let i=0;i<9;i++){
    const a=i*turn+random(-.196,.263),f=i/8
    const fork=between(base,trunk,.372+.563*f)
    const reach=(3.036-2.513*f*f)*random(.856,1.07)
    const top=polar(a,reach,random(4.073,5.213)+3.717*f)
    const knee=move(between(fork,top,.486),polar(a+.73,.546),random(.674,1.117))
    const bend=between(knee,top,.513).add(polar(a+1.381,random(-.38,.493),-.066))
    const arc=level<2&&limb(g,[fork,knee,bend,top],[.069,.046,.028,.016],level?3:4,wood,{steps:level?1:2})
    if(level===2&&i%2===0)limb(g,[fork,top],[.087,.02],3,wood)
    for(let j=0;j<5;j++){
      const q=j*.5,d=a+turn*j+.478
      const root=!level?arc[2+j]:q<=1?between(knee,bend,q):between(bend,top,q-1)
      const tip=move(root,polar(d,random(.281,.618),random(.681,1.39)))
      const light=(.531+.048*tip.y)*random(.881,1.146)
      if(level===1&&j===1||level===2&&(j===1||j===3))continue
      if(level<2)limb(g,[root,tip],[.021,.008],3,wood)
      const axis=tip.clone().sub(root).normalize()
      const n=level===2?1:level?j===4?3:2:5
      for(let k=0;k<n;k++){
        const t=.123+.875*(k+1)/n
        const p=between(root,tip,t)
        const fresh=t>.821
        if(!level&&i%2===0&&(j===4&&k===2||j===3&&k===3))cluster(g,p,axis,d)
        const radial=axisFor(axis,d+k*Math.PI*.5+detail(-.241,.216))
        for(const sign of [-1,1]){
          const elevation=detail(.092,.673)+(fresh?.463:0)
          const dir=move(radial.clone().multiplyScalar(sign),axis,elevation).normalize()
          const roll=detail(-.594,.606)+sign*.082
          const len=detail(.329,.567)*[1,1.674,2.621][level]
          const colour=tint(fresh?0x6f8943:0x36582c,light*detail(.679,1.427))
          glossy(g,p,dir.multiplyScalar(len),len*detail(.389,.567),level,colour,roll)
        }
      }
    }
  }
}

// Pseudopanax crassifolius in its juvenile stage. NZPCN describes a
// raised cream-coloured rib and long teeth, the far edge of each almost
// perpendicular to the main vein. Keep those margins in the silhouette.
// The stripe itself is narrow enough to need filtering even on foot.
export function horoeka(g,level){
  const random=jitterSeed(4183)
  const stem=[vec(0,-1.287,0),vec(.06,3.639,.086),vec(-.158,7.69,.144),vec(.18,10.11,0)]
  limb(g,stem,[.156,.108,.083,.026],level?4:8,tint(0x625640))
  if(!level)for(let i=0;i<21;i++){
    // Scars from old leaf bases on the single ridged shaft.
    const t=(i+.43)/21,th=i*turn
    const y=.262+t*5.268,q=(y-stem[0].y)/(stem[1].y-stem[0].y)
    const p=q<1?between(stem[0],stem[1],q):between(stem[1],stem[2],(y-stem[1].y)/(stem[2].y-stem[1].y))
    const r=.151-.043*t
    const n=polar(th,1),edge=side(th),c=tint(i>16?0x785b38:0x4d4234)
    const k=g.vertex(move(p,n,.711*r).addScaledVector(up,-.147),n,c,-1,0,.59)
    const joint=move(p,n,1.217*r)
    g.vertex(move(joint,edge,-r*.623),move(n,edge,-.524).normalize(),c,-1,.611,.849)
    g.vertex(move(joint,edge,r*.623),move(n,edge,.524).normalize(),c,-1,.611,1.067)
    g.vertex(move(joint,up,.069).addScaledVector(n,-.57*r),move(n,up,.743).normalize(),c,-1,1,1.267)
    g.i.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  const sides=level===2?1:2
  for(let i=0;i<36;i++){
    const f=i/35,a=i*turn+random(-.223,.251)
    const p=f<.43?between(stem[1],stem[2],.44+.56*f/.43):
      between(stem[2],stem[3],(f-.43)/.57)
    const l=random(.836,1.073)*(1-.461*f**6)
    const r=l*(2.86+.796*Math.sin(f*3.14)-1.792*f**5)
    const axis=polar(a,r,(-2.621+3.611*f)*l)
    const bend=side(a).multiplyScalar(random(-.347,.62)).addScaledVector(up,(-2.27+1.659*f)*l)
    const colour=tint(i===0||i===3?0x906a43:f<.311?0x554332:f<.848?0x394f34:0x526033,random(.779,1.148))
    const twist=random(-1.093,.924),roll=random(-.241,.282)
    const width=random(.26,.344)*[1,1.262,1.769][level]
    if(level===1&&i%2||level===2&&i%4!==1)continue
    const steps=level===1?5:level===2?3:1+2*Math.ceil(9*l)
    let previous
    for(let j=0;j<=steps;j++){
      const t=j/steps
      const mid=move(p,axis,t).addScaledVector(bend,t*t)
      const tangent=move(axis,bend,2*t).normalize()
      const edge=side(a).applyAxisAngle(tangent,roll+twist*t)
      const normal=cross(edge,tangent)
      const w=width*(.167+.833*Math.sin(Math.PI*Math.pow(t,.823))**.37)*(1-.217*t)
      if(j===steps){
        const tip=g.vertex(mid,normal,colour,.5,-1,1.047)
        for(let k=0;k<sides;k++)g.i.push(previous+k,previous+k+1,tip)
        break
      }
      const first=g.p.length/3
      for(let k=0;k<=sides;k++){
        const shift=2*k/sides-1,margin=shift!==0
        const tooth=margin&&!level&&j%2&&j>1
        const q=move(mid,edge,w*shift*(tooth?.676:.449))
          .addScaledVector(normal,-.139*w*Math.abs(shift))
        if(tooth)q.addScaledVector(tangent,-.89*move(axis,bend,2*t).length()/steps)
        g.vertex(q,move(normal,edge,shift*.374).normalize(),colour,
          .5+shift*.5,-2+t,(.703+.396*t)*(margin?1:1.129))
      }
      if(j)for(let k=0;k<sides;k++)g.quad(previous+k,first+k)
      previous=first
    }
  }
}

// Silver rosettes on lava and smaller nests up in the branches.
// The NZ Flora treatment of A. solandri describes narrow, very long
// leaves. Older blades roll backwards over the fork. The coastal
// A. banksii is more erect and glaucous (Auckland Botanic Gardens).
function arch(g,level,o,axis,bow,a,width,roll,twist,c,dry,straw){
  const sides=level?1:2
  const steps=level===2?2:level?3:dry?5:7
  let previous
  for(let i=0;i<=steps;i++){
    const t=i/steps
    const mid=move(o,axis,t).addScaledVector(bow,t*t)
    const tangent=move(axis,bow,2*t).normalize()
    // Keep the crease in the sheath where it overlaps the younger
    // whorl. The fold broadens and the blade thins into the air.
    const face=cross(side(a),tangent)
    const normal=face.applyAxisAngle(tangent,roll+twist*t*t)
    const edge=cross(tangent,normal)
    const r=width*(.743+.531*t-.657*t**5)
    const fold=.391-.212*t
    const light=.478+.843*t-.338*t**6
    const first=g.p.length/3
    const v=dry?t:t-4
    if(i===steps){
      g.vertex(mid,normal,straw||c,.5,v,.881)
      for(let j=0;j<sides;j++)g.i.push(previous+j,previous+j+1,first)
      break
    }
    for(let j=0;j<=sides;j++){
      const w=j/sides-.5
      const q=move(mid,edge,r*w).addScaledVector(normal,Math.abs(w)*r*fold)
      const n=move(normal,edge,-w*fold*2.31).normalize()
      g.vertex(q,n,c,w+.5,v,light*(w<0?.899:w>0?1.127:.964))
    }
    if(i)for(let k=0;k<sides;k++)g.quad(previous+k,first+k)
    previous=first
  }
}

export function astelia(g,level,perched){
  const random=jitterSeed(perched?2408:62736)
  const n=perched?72:64
  const bark=tint(0x504533),dried=tint(0xa97f50)
  if(perched){
    limb(g,[vec(0,-.816,0),vec(0,.228,0),vec(.162,1.136,.118)],
      [.275,.594,.271],level?5:11,bark)
    // Old folded bases cling to the nest and cover the join to the
    // primary branch. The longer dry tips hang independently of it.
    if(!level)for(let i=0;i<23;i++){
      const th=turn*i,l=.62+.21*Math.sin(5*th)
      const base=polar(th,.442,.743)
      const dir=polar(th,.344,-.928)
      const fall=polar(th+.71,-.198,-l)
      arch(g,1,base,dir,fall,th,.228,0,.474*Math.sin(th),i%2?bark:dried,true)
    }
  }
  for(let i=0;i<n;i++){
    const f=i/(n-1),a=i*turn+random(-.276,.228)
    const dry=perched?f<.234:f<.072
    const open=perched?Math.max(0,(f-.234)/.766):f
    const y=perched?.111:-1.191
    const base=polar(a,random(.026,.361),y+f*.533)
    const rise=(perched?11.91:13.217)+random(-1.32,1.155)
    const reach=random(2.978,3.923)*(1-.814*open**3)
    const drop=(perched?13.617:12.711)-(perched?11.88:10.218)*open
    const dir=dry?polar(a,reach*(perched?.481:.678),perched?-.363:5.733):polar(a,reach,rise)
    const fall=side(a).multiplyScalar(random(-.857,.864)).addScaledVector(up,dry?-4.29:-drop)
    const twist=random(-1.473,1.637),roll=random(-.337,.256)
    const width=random(.126,.214)*(perched?.91:1)*[1,1.973,2.57][level]
    const green=perched?i%7?0x526b2e:0x748e41:i%5?0x64805a:0x859b77
    const colour=tint(dry?0x785738:green,(.673+f*.443)*random(.784,1.281))
    if(level===1&&i%3||level===2&&i%4)continue
    arch(g,level,base,dir,fall,a,width,roll,twist,colour,dry,!dry&&i%7===1&&dried)
  }
}
