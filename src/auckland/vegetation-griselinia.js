// Broadleaf (kāpuka, Griselinia littoralis) clipped for a low garden
// boundary. The references describe the yellow petioles, uneven leaf
// base and short glossy, oval blade. A compact shrub and the placement
// of fresh tips are inferred from the measured canopy.
// https://www.nzpcn.org.nz/flora/species/griselinia-littoralis/
// https://aucklandbotanicgardens.co.nz/plants-for-auckland/plants/griselinia-littoralis/
import {jitterSeed} from './world.js'
import {up,tau,polar,tint,cross,axisFor,move,limb,between} from './vegetation-geometry.js'

const turn=2.39996323

// Match the oblique base and rounded shoulders of each leaf. Positions
// are fractions along its midrib and across its full width. The small
// asymmetry lets the two edges of the tip turn at different rates.
const innerMargin=[[.235,.417],[.783,.461]]
const outerMargin=[[.154,.317],[.527,.501],[.887,.328]]
const rimMargin=[[.107,.272],[.358,.457],[.705,.479],[.94,.273]]

// Equal angle steps around an oval place the extra samples at its
// curved ends. Match the projected area of the coarser leaves so the
// hedge keeps the same density when walking up to it.
function oval(count,scale){
  return Array.from({length:count},(_,i)=>{
    const a=Math.PI*(i+1)/(count+1)
    return [.5-.5*Math.cos(a),.5*scale*Math.sin(a)]
  })
}
const innerOval=oval(6,.877),outerOval=oval(8,.923),rimOval=oval(10,.932)

// Each side rolls away from a shared curved midrib. Its three interior
// samples follow the same leaf UV as the stem attachment and apex. This
// also keeps the painted vein off the diagonals between the margins.
function curvedLeaf(g,root,dir,right,normal,length,width,tone,roll,margin){
  const outline=margin===rimMargin?rimOval:margin===outerMargin?outerOval:innerOval
  const lean=.107*roll,twist=.176*roll
  const fall=(.194+.086*roll)*length
  const arch=.484-.093*roll-.136*dir.y
  const curl=.146*roll+.063*right.y
  const fold=.211-.051*dir.y
  function point(t,x,light){
    const span=t*(1-t),tip=2*t-1
    const camber=arch+curl*tip
    const p=move(root,dir,length*t).addScaledVector(right,width*x)
    p.y-=fall*t*t
    p.addScaledVector(normal,width*(camber*span+twist*x*tip-fold*x*x))
    // Follow the two slopes of the blade, including the vertical bend
    // on rising shoots. Keep normals continuous across the midrib.
    const dx=twist*tip-2*fold*x
    const dt=2*curl*span-camber*tip+2*twist*x
    const drop=2*fall*t
    const slope=(drop*(normal.y-dx*right.y)-width*dt)/(length-drop*dir.y)
    const n=move(normal,dir,slope).addScaledVector(right,-dx).normalize()
    return g.vertex(p,n,tone,.5+x*.916,t,light??.762+.245*t-.094*x)
  }
  let rib=point(0,0,.667)
  point(.18,0)
  point(.5,0)
  point(.82,0)
  // Between the root and apex, join each new edge to the nearest
  // midrib segment. A pair of triangles spans each step along the rib.
  const first=Math.floor(outline.length/3),second=Math.floor(2*outline.length/3)
  let prevLeft,prevRight
  for(let i=0;i<outline.length;i++){
    const [t,r]=outline[i]
    const radius=r*(1+(.156+.042*roll)*(2*t-1))
    const cut=2.84*lean*t*(1-t)*(1-.78*t)
    const offset=lean*t*(1-t)
    const nextLeft=point(t-cut,offset-radius)
    const nextRight=point(t+cut,offset+radius)
    if(i)g.i.push(rib,nextLeft,prevLeft,rib,prevRight,nextRight)
    if(!i||i===first||i===second){
      g.i.push(rib,nextRight,rib+1,rib,rib+1,nextLeft)
      rib++
    }
    prevLeft=nextLeft;prevRight=nextRight
  }
  const tip=point(1,0,1.03)
  g.i.push(rib,prevRight,tip,rib,tip,prevLeft)
}

function leaf(g,root,dir,length,width,tone,roll,level,close){
  const right=axisFor(dir,roll),normal=cross(right,dir)
  if(normal.y<0){normal.negate();right.negate()}
  if(level)return distant(g,root,dir,length,width,tone,right,normal)
  // Spend the extra perimeter segments on the crown, the skirt and
  // large projecting blades. A shorter leaf here can still break the
  // silhouette against the sky or paving.
  const mid=move(root,dir,length*.535)
  const radius=Math.hypot(mid.x,mid.z)
  const area=length*width
  const exposure=radius+.85*Math.max(0,mid.y-6.8,2.45-mid.y)+2.3*area
  const margin=exposure>4.233?rimMargin:exposure>3.729?outerMargin:innerMargin
  if(close)return curvedLeaf(g,root,dir,right,normal,length,width,tone,roll,margin)
  const lean=.107*roll
  const twist=.176*roll
  const fall=(.194+.086*roll)*length
  const crown=width*(.571-.103*roll-.149*dir.y)
  const k=g.vertex(root,normal,tone,.5,0,.667)
  let j=k
  for(const [t,r] of margin){
    for(const side of [-1,1]){
      const f=t+side*lean*(.61-.534*t)
      const x=side*r+lean*f*(1-f)
      const p=move(root,dir,f*length).addScaledVector(right,x*width)
      p.y-=fall*f*f
      p.addScaledVector(normal,crown*(f*(1-f)-.329*x*x)+twist*width*x*(2*f-1))
      const v=(2*fall*f*normal.y-crown*(1-2*f)-2*twist*width*x)/length
      const n=move(normal,dir,v).addScaledVector(right,x*.638-twist*(2*f-1)).normalize()
      g.vertex(p,n,tone,.5+x*.916,f,.762+.245*f-.094*x)
    }
    if(j===k)g.i.push(k,k+2,k+1)
    else g.i.push(j-1,j,j+2,j-1,j+2,j+1)
    j+=2
  }
  const tip=move(root,dir,length)
  tip.y-=fall
  const n=move(normal,dir,(2*fall*normal.y+crown)/length).addScaledVector(right,-twist).normalize()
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

function twig(g,start,end,level,key,light,close){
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
    leaf(g,seat,dir,length,width,color,roll,level,close)
  }
}

export function griselinia(g,level,close=false){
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
    twig(g,knee,tip,level,seed+314,light,close)
    const d=rnd(.418,.731)
    const joint=between(knee,tip,d)
    const spur=move(joint,polar(a+1.927*(i%2?1:-1),rnd(.511,.912),rnd(.427,1.127)))
    if(!level)limb(g,[joint,spur],[.029,.008],3,tint(0x9c8d3d,light*.731),{wood:true})
    if(level!==2)twig(g,joint,spur,level,seed+7358,light*.889,close)
  }
}
