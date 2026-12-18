// Broadleaf (kāpuka, Griselinia littoralis) clipped for a low garden
// boundary. The references describe the yellow petioles, uneven leaf
// base and short glossy, oval blade. A compact shrub and the placement
// of fresh tips are inferred from the measured canopy.
// https://www.nzpcn.org.nz/flora/species/griselinia-littoralis/
// https://aucklandbotanicgardens.co.nz/plants-for-auckland/plants/griselinia-littoralis/
import {jitterSeed} from './world.js'
import {vec,up,tau,polar,tint,cross,axisFor,move,limb,between} from './vegetation-geometry.js'

const turn=2.39996323
const edge=[[0,0],[.324,-.411],[.71,-.494],[.922,-.279],[1,.032],
  [.861,.401],[.562,.493],[.231,.377]]

function leaf(g,root,dir,length,width,tone,roll,level,outer){
  const right=axisFor(dir,roll),normal=cross(right,dir)
  if(normal.y<0){normal.negate();right.negate()}
  const droop=.259*length
  const mid=move(root,dir,.56*length)
  mid.y-=droop*.221
  const n=move(normal,dir,.311).normalize()
  if(level||!outer){
    // Interior leaves are deep in the shadow of other sprays. Their
    // two surfaces still face different directions in a long view.
    const far=move(root,dir,length)
    far.y-=droop
    const k=g.vertex(root,normal,tone,.5,0,.672)
    for(const sign of [-1,1]){
      const p=move(mid,right,sign*width*.603)
      g.vertex(p,move(n,right,sign*.419).normalize(),tone,.5+.5*sign,.56,.849)
    }
    g.vertex(far,move(n,dir,.269).normalize(),tone,.5,1,1.017)
    g.i.push(k,k+2,k+1,k+1,k+2,k+3)
    return
  }
  const centre=g.vertex(mid,n,tone,.5,.56,1.07)
  for(let i=0;i<8;i++){
    const [f,t]=edge[i]
    const p=move(root,dir,length*f).addScaledVector(right,width*t)
    p.y-=droop*f*f
    p.addScaledVector(normal,-.225*width*Math.abs(t))
    const light=move(normal,dir,.479*f).addScaledVector(right,.623*t).normalize()
    g.vertex(p,light,tone,.5+t,f,.687+.339*f-.068*t)
    g.i.push(centre,centre+(i+1)%8+1,centre+i+1)
  }
}

function twig(g,start,end,level,key,light){
  const rnd=jitterSeed(key)
  const axis=end.clone().sub(start).normalize()
  if(!level)limb(g,[start,end],[.036,.016],3,tint(0x9c8d3d,light*.82))
  const count=[9,5,3][level],angle=rnd(0,tau)
  for(let i=0;i<count;i++){
    const t=(i+.703)/count,outer=t>.596,fresh=t>.807
    const seat=between(start,end,t)
    const fan=axisFor(axis,angle+turn*i+rnd(-.217,.141))
    const dir=move(fan,axis,.274+.796*t).addScaledVector(up,fresh?.521:.131).normalize()
    const lightness=light*rnd(.748,1.393)*(.631+.369*t)
    const color=tint(fresh?0x80a34a:outer?0x527832:0x39532c,lightness)
    const span=rnd(.504,.826)*(fresh?.826:1)*[1,1.489,2.42][level]
    const length=!level&&!outer?span*1.508:span
    const width=length*rnd(.494,.641)*[1,1.35,1.431][level]
    const roll=rnd(-1.081,1.081)
    leaf(g,seat,dir,length,width,color,roll,level,outer)
  }
}

export function griselinia(g,level){
  const stems=[],wood=tint(0x4a392a),twigTone=tint(0x736435)
  const count=8
  for(let i=0;i<count;i++){
    const a=tau*i/count
    const base=polar(a,.123,-1.163)
    const collar=polar(a,.684,.91),fork=polar(a,1.151,5.494)
    if(!level)limb(g,[base,collar,fork],[.119,.096,.036],4,wood)
    else if(level===1)limb(g,[base,fork],[.176,.052],3,wood)
    stems.push([collar,fork])
  }
  for(let i=0;i<74;i++){
    if(level===1&&i%2||level===2&&i%4)continue
    const seed=81371+i*3847
    const rnd=jitterSeed(seed)
    const a=i*turn+rnd(-.097,.13)
    const [base,fork]=stems[Math.round(a*count/tau)%count]
    const v=(i+.5)/74
    const root=between(base,fork,v*.849)
    // Tuck the lower shoots back under the crown. Vary the height of
    // the clipped surface by the direction of its leading branches.
    const y=1.741+7.499*v+rnd(-.224,.247)+.203*Math.sin(3*a)
    const x=3.032*Math.sqrt(1-Math.pow(Math.abs(v-.375)/.647,3.726))
    const radius=x*(.98+.049*Math.sin(3*a+1.581))*rnd(.928,1.08)
    const tip=polar(a,radius,y)
    const knee=between(root,tip,.584).add(polar(a+.316,.263,-.631))
    if(!level)limb(g,[root,knee,tip],[.067,.046,.021],3,twigTone)
    const light=(.617+.464*v)*rnd(.883,1.17)
    twig(g,knee,tip,level,seed+314,light)
    const d=rnd(.418,.731)
    const joint=between(knee,tip,d)
    const spur=move(joint,polar(a+1.927*(i%2?1:-1),rnd(.511,.912),rnd(.427,1.127)))
    if(level!==2)twig(g,joint,spur,level,seed+7358,light*.889)
  }
}
