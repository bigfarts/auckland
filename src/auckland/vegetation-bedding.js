// Planted beds are large enough to resolve separate leaves and flowers
// at walking height. Build reusable tufts rather than planar colour bands.
import {Float32BufferAttribute} from '../../vendor/three/three.module.js'
import {hydrangea} from './vegetation-hydrangea.js'
import {habit,seasonalPart} from './vegetation-garden-calendar.js'
import {jitterSeed} from './world.js'
import {move,polar,tint,vec,limb,blade,cross,Surface,spray,axisFor} from './vegetation-geometry.js'

const turn=2.39996323
const side=a=>polar(a+Math.PI*.5,1)

function hebe(g,level){
  const rnd=jitterSeed(531111),n=[13,9,5][level]
  for(let i=0;i<n;i++){
    const a=i*turn+.967
    const len=rnd(7.274,10.21)-.142*i
    const span=i?rnd(1.116,3.321):.143
    const from=polar(a,.19,-.95),dir=polar(a,span,len)
    const tip=move(from,dir)
    const wood=tint(0x625d36,rnd(.669,.867))
    if(!level)limb(g,[from,tip],[.125,.067],3,wood)
    else blade(g,from,dir,side(a),level===2?1.58:.752,vec(0,0,0),tint(0x304521),2,0)
    const pairs=[16,9,6][level]
    for(let j=0;j<pairs;j++){
      const f=(j+rnd(.14,.79))/pairs
      const origin=move(from,dir,.19+.731*f)
      const size=1.311-.591*f
      const corner=a+j*1.571+.218*Math.sin(j*3.12+i)
      for(const k of [-1,1]){
        const th=k===1?corner:corner+Math.PI
        const ext=polar(th,k*.03+rnd(.609,1.381)*size,rnd(.67,1.324)+.671*f)
        const drop=polar(th,.167,-.494*(1-f))
        const c=tint(j%4?0x3d6140:0x687f44,rnd(.549,.889)*(.568+.746*f))
        blade(g,origin,ext,side(th),[.411,.637,1.074][level]*size,drop,c,level?2:3,level?0:.128,.113)
      }
    }
  }
}

function rosette(g,level,rnd){
  const n=[24,13,8][level]
  for(let i=0;i<n;i++){
    const a=i*turn
    const p=polar(a,rnd(.09,1.182),-.419)
    const c=tint(i%3?0x557938:0x344f28,rnd(.713,1.154))
    const extension=polar(a,rnd(1.31,3.571),rnd(3.905,7.212))
    blade(g,p,extension,side(a),[1.464,2.11,3.311][level],vec(0,-1.518,0),c,level?2:3,level?0:.127)
  }
}

// Tubular flowers emerge from the red calyx in staggered whorls. A
// small turned lip at the end casts a narrow shadow across each tube.
function floret(g,origin,angle,length,width,colour){
  const edge=side(angle),dir=polar(angle,.836,.698).normalize()
  const normal=cross(edge,dir)
  const o=g.vertex(origin,normal,colour,-1,0,.493)
  const tube=move(origin,dir,.671*length)
  const tip=move(origin,dir,length).addScaledVector(normal,.097)
  g.vertex(move(tube,edge,-width),move(normal,edge,-.478).normalize(),colour,-1,.67,.929)
  g.vertex(move(tube,edge,width),move(normal,edge,.478).normalize(),colour,-1,.67,.847)
  g.vertex(tip,normal,colour,-1,1,1.017)
  g.vertex(move(tube,normal,-.465*width),normal,colour,-1,.826,.658)
  g.i.push(o,o+2,o+1,o+1,o+2,o+3,o,o+4,o+1,o+2,o+3,o+4)
}

function salvia(g,level){
  const rnd=jitterSeed(663819),petal=jitterSeed(74817)
  rosette(g,level,rnd)
  for(let i=0;i<[6,5,3][level];i++){
    const a=i*turn,dir=polar(a,i?rnd(1.216,2.851):.13,i?rnd(7.483,10.202):10.141)
    const base=polar(a,.343,-.38)
    const foot=move(base,dir,.362),tip=move(base,dir)
    const from=g.uv.length
    const red=tint(i%2?0xad2632:0x9a261e,rnd(.782,1.071))
    if(!level){
      limb(g,[foot,tip],[.079,.035],3,red)
      for(let j=0;j<4;j++){
        const th=a+j*turn,o=move(base,dir,.316+.099*j)
        const spread=1.548-.178*j
        const colour=tint(0x506e31,petal(.718,1.083))
        blade(g,o,polar(th,spread,1.04),side(th),.627*spread,vec(0,-.416,0),colour,3,.216,.409)
      }
    }else blade(g,foot,dir.clone().multiplyScalar(.634),side(a),1.496+.417*level,vec(0,0,0),red,2,0)
    const pairs=[15,9,4][level]
    for(let j=0;j<pairs;j++){
      const f=(j+.5)/pairs
      const o=move(base,dir,.582+.396*f)
      const size=1.477-1.081*f,th=a+j*turn
      const colour=tint(j%4?0xb82223:0xd74e39,petal(.811,1.097))
      if(!level){
        floret(g,o,th,size*petal(.707,1.054),.226*size,colour)
        floret(g,o,th+Math.PI,size*petal(.481,.948),.194*size,colour)
      }else{
        const tube=polar(th,petal(.617,1.026)*size,.709)
        blade(g,o,tube,side(th),(.691+.513*level)*size,vec(0,.17,0),colour,2,0)
      }
    }
    seasonalPart(g,from,habit.scarlet,foot)
  }
}

function bedding(g,level,white){
  const rnd=jitterSeed(white?738:931)
  rosette(g,level,rnd)
  for(let i=0;i<[38,17,8][level];i++){
    const angle=i*turn
    const reach=Math.sqrt((i%5+.2)/5)
    const origin=polar(angle,rnd(2.5,3.662)*reach,9.371-3.524*reach*reach+rnd(-.565,.547))
    const from=g.uv.length
    const stem=polar(angle,.377,.856)
    const colour=white?0xe4dcc4:i%4?0x494bc4:0x7561d1
    const shade=tint(colour,rnd(.68,1.053)),green=tint(i%3?0x4c6727:0x597737)
    if(!level){
      const direction=origin.clone().sub(stem)
      blade(g,stem,direction,side(angle),.167,vec(0,0,0),green,2,0)
      const node=move(stem,direction,.598),a=angle+1.36
      blade(g,node,polar(a,1.311,.978),side(a),.914,vec(0,-.278,0),green,3,.134)
    }
    const n=level===2?3:white?4:5
    const up=polar(angle,rnd(.216,.91)*reach,1).normalize()
    const ax=side(angle),by=cross(up,ax)
    for(let j=0;j<n;j++){
      const a=j*6.28319/n+angle,ext=rnd(.616,.976)*[1,1.377,1.83][level]
      const dir=move(ax.clone().multiplyScalar(Math.cos(a)),by,Math.sin(a))
      const tip=move(origin,dir,ext).addScaledVector(up,rnd(.219,.498))
      const w=cross(up,dir).multiplyScalar(ext*(level?.754:.541))
      const norm=move(up,dir,-.339).normalize()
      const middle=move(origin,dir,ext*.701).addScaledVector(up,.263)
      const k=g.vertex(origin,norm,shade,-1,0,.54)
      g.vertex(move(middle,w,-1),norm,shade,-1,.73,.946)
      g.vertex(move(middle,w),norm,shade,-1,.73,1.017)
      g.vertex(tip,up,shade,-1,1,1.132)
      g.i.push(k,k+1,k+2,k+1,k+3,k+2)
    }
    if(!level){
      const centre=tint(white?0xd39132:0xe1b979)
      const k=g.vertex(move(origin,up,.096),up,centre,-1,.1,.62)
      for(let j=0;j<5;j++){
        const a=j*1.25664
        const q=move(origin,ax,.196*Math.cos(a)).addScaledVector(by,.196*Math.sin(a)).addScaledVector(up,.141)
        g.vertex(q,up,centre,-1,.31)
        g.i.push(k,k+1+j,k+1+(j+1)%5)
      }
    }
    seasonalPart(g,from,habit.scarlet,stem)
  }
}

// Upright conifers at Government House have short dark sprays packed
// in rising overlapping fans. Keep the leader, whorl spacing and taper
// consistent even when distant fans become a single lobed silhouette.
export function uprightCypress(level){
  const rnd=jitterSeed(9373),sprigs=jitterSeed(4327),ends=jitterSeed(1692)
  const g=new Surface(),scales=new Surface(),roots=[]
  const fan=(o,d,rotation,width,shade)=>{
    const length=d.length(),v=d.clone().normalize()
    const u=axisFor(v,rotation)
    const first=scales.p.length
    spray(scales,o,u,v,width,length,shade,0,2-level)
    // Keep these very small terminal fans in the near model as well.
    // Their fine branches do not hand over to broadleaf instances.
    if(!level)for(let i=first;i<scales.p.length;i+=3)
      roots.push(.73*scales.p[i]+.27*o.x,.73*scales.p[i+1]+.27*o.y,.73*scales.p[i+2]+.27*o.z)
  }
  const leader=vec(0,9.833,0)
  limb(g,[vec(0,-.88,0),vec(.066,3.719,-.108),leader],[.281,.174,.029],level?4:7,tint(0x564837))
  const bark=tint(0x483f2e)
  const fans=[7,5,2][level],coarse=level===2
  const n=119
  for(let i=0;i<n;i++){
    const a=i*turn+rnd(-.176,.184)
    const f=(i+.5)/n,age=1-f
    const inner=polar(a-.747,.097,8.853*f-.037)
    const outer=rnd(2.959,3.734)*Math.pow(Math.max(.022,1-f**1.775),.671)
    const joint=move(inner,polar(a-.102,outer*.694,.78+.476*age))
    const end=move(inner,polar(a,outer,1.354+.51*age+rnd(-.144,.172)))
    if(coarse&&i%2&&i<n-6)continue
    const deep=tint(0x1f341d,.657+.383*f)
    // Broad dark secondary shoots remain within the wind-sheltered
    // core. The outer outline is broken up into fine layered scales.
    const axis=move(end,inner,-1)
    const spine=coarse?axis:axis.clone().multiplyScalar(.821)
    blade(g,inner,spine,side(a),coarse?2.41:.744,vec(0,-.187,0),deep,coarse?2:3,0)
    if(!level)limb(g,[inner,joint,end],[.073,.032,.014],3,bark)
    for(let j=0;j<fans;j++){
      const t=.35+.63*j/(fans-1),sign=j%2?1:-1
      const p=move(inner,axis,t)
      const heading=a+sign*sprigs(.571,1.36)
      const span=sprigs(.438,.977)*(1.013-.448*f)
      const rise=sprigs(.846,1.519)*(1.117-.659*f)
      const shoot=polar(heading,span,rise)
      const width=sprigs(1.052,1.497)*[1,1.257,2.24][level]
      const c=tint(j===fans-1?0xc7d8ac:j===0?0x959f91:0x9ab69b,sprigs(.619,1.064)*(.69+.328*t))
      fan(p,shoot,heading+.585*sign,width,c)
      if(coarse)continue
      const dz=shoot.clone().multiplyScalar(.756)
      const twig=tint(j%4?0x264227:0x304d23,sprigs(.532,1.154))
      blade(g,p,dz,side(heading),level?.61:.452,polar(a,.081,-.145),twig,2,0)
      if(level)continue
      for(let k=0;k<2;k++){
        const u=.34+k*.402
        const o=move(p,shoot,u)
        const reach=ends(.516,.814)
        const angle=heading+(k?1:-1)*1.32
        const fringe=polar(angle,reach*.722,reach*(.182+.36*age))
        fringe.addScaledVector(shoot,.227)
        const shade=tint(k===1?0x98b299:0xc5d39f,ends(.61,1.021))
        fan(o,fringe,ends(-1.57,1.57),reach*1.19,shade)
      }
    }
  }
  const needles=scales.geometry()
  if(!level)needles.setAttribute('shootRoot',new Float32BufferAttribute(roots,3))
  return [[g.geometry(),'treeFlax'+level],[needles,'treeNeedles'+level]]
}

export const gardenBedding=['hydrangea','hebe','salvia','lobelia','alyssum','cypress']
export function beddingPlant(g,form,level){
  if(form==='hydrangea')hydrangea(g,level)
  else if(form==='hebe')hebe(g,level)
  else if(form==='salvia')salvia(g,level)
  else bedding(g,level,form==='alyssum')
}
