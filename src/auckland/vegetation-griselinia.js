// Broadleaf (kāpuka, Griselinia littoralis) clipped for a low garden
// boundary. The references describe the yellow petioles, uneven leaf
// base and short glossy, oval blade. A compact shrub and the placement
// of fresh tips are inferred from the measured canopy.
// https://www.nzpcn.org.nz/flora/species/griselinia-littoralis/
// https://aucklandbotanicgardens.co.nz/plants-for-auckland/plants/griselinia-littoralis/
import {jitterSeed} from './world.js'
import {up,tau,polar,tint,cross,axisFor,move,limb,between} from './vegetation-geometry.js'

const turn=2.39996323

// The two halves of an expanding leaf are offset along the stalk. An
// oblique cut at the base and a slight twist keep the midrib attached
// while the margins cup away independently. Most of the dark interior
// leaves are visible from below when walking beside a tall garden wall.
const innerMargin=[[.267,.437],[.727,.478]]
const outerMargin=[[.191,.351],[.546,.499],[.851,.366]]
const rimMargin=[[.132,.298],[.394,.478],[.712,.466],[.909,.284]]

function leaf(g,root,dir,length,width,tone,roll,level){
  const right=axisFor(dir,roll),normal=cross(right,dir)
  if(normal.y<0){normal.negate();right.negate()}
  if(level)return distant(g,root,dir,length,width,tone,right,normal)
  // A large blade facing the open side can be several times more
  // conspicuous than the last leaf on the same twig. Spend the extra
  // margin segments where they contribute to the hedge silhouette.
  const mid=move(root,dir,length*.535)
  const radius=Math.hypot(mid.x,mid.z)
  const facing=Math.abs(mid.x*normal.x+mid.z*normal.z)/Math.max(.01,radius)
  const area=length*width
  const exposure=radius+.35*Math.max(0,mid.y-6)+2.7*area+.45*facing
  const margin=exposure>4.63?rimMargin:exposure>4.055?outerMargin:innerMargin
  const lean=.124*roll
  const fall=(.194+.086*roll)*length
  const crown=width*(.423-.163*roll)
  const k=g.vertex(root,normal,tone,.5,0,.667)
  let j=k
  for(const [t,r] of margin){
    for(const side of [-1,1]){
      const f=t+side*lean*(.694-.475*t)
      const x=side*r+lean*f*(1-f)
      const p=move(root,dir,f*length).addScaledVector(right,x*width)
      p.y-=fall*f*f
      p.addScaledVector(normal,crown*(.821*f*(1-f)-.476*x*x)+lean*width*x*(2*f-1))
      const v=(2*fall*f*normal.y-.821*crown*(1-2*f))/length
      const n=move(normal,dir,v).addScaledVector(right,x*.713-lean*(2*f-1)).normalize()
      g.vertex(p,n,tone,.5+x*.916,f,.762+.245*f-.094*x)
    }
    if(j===k)g.i.push(k,k+2,k+1)
    else g.i.push(j-1,j,j+2,j-1,j+2,j+1)
    j+=2
  }
  const tip=move(root,dir,length)
  tip.y-=fall
  const n=move(normal,dir,(2*fall*normal.y+.821*crown)/length).addScaledVector(right,-lean).normalize()
  g.i.push(j-1,j,g.vertex(tip,n,tone,.5,1,1.03))
}

// The same stalks carry fewer, broader leaves in a long view. Keep
// their bent two-face section distinct from the near silhouettes.
function distant(g,root,dir,length,width,tone,right,normal){
  const droop=.259*length
  const mid=move(root,dir,.56*length)
  mid.y-=droop*.221
  const n=move(normal,dir,.311).normalize()
  const far=move(root,dir,length)
  far.y-=droop
  const k=g.vertex(root,normal,tone,.5,0,.672)
  for(const sign of [-1,1]){
    const p=move(mid,right,sign*width*.603)
    g.vertex(p,move(n,right,sign*.419).normalize(),tone,.5+.5*sign,.56,.849)
  }
  g.vertex(far,move(n,dir,.269).normalize(),tone,.5,1,1.017)
  g.i.push(k,k+2,k+1,k+1,k+2,k+3)
}

function twig(g,start,end,level,key,light){
  const rnd=jitterSeed(key)
  const axis=end.clone().sub(start).normalize()
  const count=[9,5,3][level],angle=rnd(0,tau)
  for(let i=0;i<count;i++){
    const offset=level?0:.149*Math.sin(key+2.924*i)
    const t=(i+.703+offset)/count,outer=t>.596,fresh=t>.807
    const seat=between(start,end,t)
    const fan=axisFor(axis,angle+turn*i+rnd(-.217,.141))
    const dir=move(fan,axis,.274+.796*t).addScaledVector(up,fresh?.521:.131).normalize()
    const lightness=light*rnd(.748,1.393)*(.631+.369*t)*(fresh?.895:1)
    const color=tint(fresh?0x80a34a:outer?0x527832:0x39532c,lightness)
    const span=rnd(.504,.826)*(fresh?.826:1)*[1,1.489,2.42][level]
    const length=!level&&!outer?span*1.379:span
    const width=length*rnd(.494,.641)*[1,1.35,1.431][level]
    const roll=rnd(-1.081,1.081)
    leaf(g,seat,dir,length,width,color,roll,level)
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
    // A single continuous leader supports both its own blades and
    // the offshoot. No second shaft inside the upper internode.
    if(!level)limb(g,[root,knee,tip],[.067,.044,.008],3,twigTone,{wood:true})
    const light=(.617+.464*v)*rnd(.883,1.17)
    twig(g,knee,tip,level,seed+314,light)
    const d=rnd(.418,.731)
    const joint=between(knee,tip,d)
    const spur=move(joint,polar(a+1.927*(i%2?1:-1),rnd(.511,.912),rnd(.427,1.127)))
    if(!level)limb(g,[joint,spur],[.029,.008],3,tint(0x9c8d3d,light*.731),{wood:true})
    if(level!==2)twig(g,joint,spur,level,seed+7358,light*.889)
  }
}
