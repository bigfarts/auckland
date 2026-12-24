// Close foliage for the smaller deciduous canopies. Match the family
// used for leaf fall, seasonal pigment and flowering. These shapes are
// representative where a survey gives dimensions but no species.
import {seasonalFamily} from './canopy-calendar.js'
import {jitterSeed,mix} from './world.js'
import {axisFor,between,cross,leafTissue,move,polar,tint,vec} from './vegetation-geometry.js'

const shapes=['','','lime','poplar','cherry']
export function deciduousHabit(form){
  return shapes[seasonalFamily(form)]||''
}

// Distance along the midrib, half width and rake toward the twig.
// A broad, unevenly heart-shaped base on lime, a rhombic poplar leaf
// and a narrower ovate blade on the small flowering street trees.
const shoulder=[.279,.461,-.087]
const sections={
  lime:[[.113,.314,-.171],[.389,.5,-.056],[.704,.331,-.04]],
  poplar:[[.246,.421,-.053],[.548,.393,-.057]],
  cherry:[[.231,.386,-.025],[.588,.461,-.034]]
}

function blade(g,rows,base,u,v,width,length,col,box,phase,compact,near){
  const n=cross(u,v),curl=.163+.074*Math.cos(phase*1.772),roll=.37*Math.sin(phase)
  const dish=.164*Math.cos(phase*1.82),bias=.107*Math.sin(phase*2.58)
  const lime=rows===sections.lime,cols=compact?1:2
  // Slight sideways sweep of the free tip, continuous at the petiole.
  const sweep=.083*Math.sin(phase*2.81)
  function vertex(t,x,rake){
    const side=Math.abs(x),wave=.086*Math.sin(phase+5.871*t)
    const arc=roll*(t-.192)-Math.sign(x)*(curl+wave)
    const bow=dish*t*(.64+.36*t)
    const r=x*(1+bias*Math.sign(x)*(1-.879*t))
    const p=move(base,u,width*(r+sweep*t*t)).addScaledVector(v,length*(t+rake+side*bias*.293+.83*x*bias))
      .addScaledVector(n,width*(r*arc+bow))
    const slope=r*roll+dish*(.64+.72*t)-arc*2*t*sweep
    const normal=move(n,u,-arc).addScaledVector(v,-width/length*slope).normalize()
    const [a,b]=leafTissue(box,x,t)
    return g.vertex(p,normal,col,a,b,.732+.268*t)
  }
  const root=vertex(0,0,0)
  // Place the spare pair of vertices at the broad shoulder on limes
  // and the long tip on narrower blades. Fan the margin to the main
  // vein. The closer mesh retains these points and samples the folds.
  if(!compact&&!near){
    const [t,x,rake]=rows[1]
    const hub=vertex(t,0,0)
    let left=root,right=root
    const margin=lime?[rows[0],shoulder,rows[1],rows[2]]:[...rows,[.5*(t+1),x*.528,rake*.44]]
    for(const [h,w,cut] of margin){
      const a=vertex(h,-w,cut),b=vertex(h,w,cut)
      g.i.push(left,hub,a,right,b,hub)
      left=a;right=b
    }
    const tip=vertex(1,0,0)
    g.i.push(left,hub,tip,right,tip,hub)
    return
  }
  let prior=root,at=0,x0=0,r0=0
  function row(t,x,rake){
    // The simplified lime still needs an open notch. Connect each
    // lobe to the petiole before joining the blade above both lobes.
    const start=g.p.length/3
    const heart=lime&&compact&&at===rows[0][0]
    for(let i=0;i<=cols;i++){
      const q=2*i/cols-1
      vertex(t,x*q,rake*Math.abs(q))
      if(!i)continue
      const a=start+i
      if(heart)g.i.push(root,a-1,prior,root,a,a-1,root,prior+1,a)
      else if(!at){
        if(!compact||!lime)g.i.push(prior,a,a-1)
      }else g.quad(prior+i-1,a-1)
    }
    prior=start;at=t;x0=x;r0=rake
  }
  for(const [t,x,rake] of rows){
    if(near&&lime&&t===rows[1][0])row(...shoulder)
    else if(near)row(mix(at,t,.5),.514*(x0+x),.5*(r0+rake))
    row(t,x,rake)
  }
  if(near)row(.5*(at+1),x0*(lime?.504:.528),r0*.44)
  const end=vertex(1,0,0)
  for(let i=0;i<cols;i++)g.i.push(prior+i,prior+i+1,end)
}

const seed={lime:5791,poplar:6402,cherry:3160}
export function deciduousTip(g,wood,habit,compact,near){
  if(compact)near=false
  const rnd=jitterSeed(seed[habit])
  const lime=habit==='lime',poplar=habit==='poplar'
  const count=habit==='cherry'?6:5
  let prev=vec()
  for(let i=0;i<7;i++){
    const f=(i+1)/7,a=i*2.399963+.294+rnd(-.25,.29)
    const joint=polar(a,lime?.028:.019,.839*f)
    wood(prev,joint,.0081-.0051*f)
    const end=move(joint,polar(a,rnd(.208,.332)*(1-.47*f),rnd(.108,.22)))
    const arm=end.clone().sub(joint).normalize()
    wood(joint,end,.0049)
    // Alternate the short side growth on the last internode. The
    // petiole and the face use the same end at every resolution.
    const angle=rnd(-1.043,1.107)
    const normal=cross(axisFor(arm,angle),arm)
    for(let k=0;k<count;k++){
      const t=k/(count-1),anchor=between(joint,end,t)
      const turn=angle+.16*(k-.5*count)+(k%2?Math.PI:0)+rnd(-.272,.249)
      const side=axisFor(arm,turn)
      const direction=move(side,arm,rnd(.013,.653)+.737*t)
      direction.y-=rnd(-.16,.291)
      const v=direction.normalize(),u=cross(v,normal).applyAxisAngle(v,(k%2?-1:1)*rnd(-.595,1.053))
      const len=lime?rnd(.123,.182):poplar?rnd(.144,.185):rnd(.159,.213)
      const stem=len*(poplar?rnd(.327,.63):lime?rnd(.254,.403):rnd(.196,.291))
      const width=len*(lime?rnd(.767,.967):poplar?rnd(.774,1.019):rnd(.473,.694))
      const base=move(anchor,v,stem)
      wood(anchor,move(base,v,.039*len),poplar?.0024:.003,true)
      const col=tint(lime?0xe9f2d9:poplar?0xd6efd7:0xf5f3d9,rnd(.789,1.142)*(.93+.12*t))
      blade(g,sections[habit],base,u,v,width,len,col,(i*3+k)%4,rnd(0,6.283),compact,near)
    }
    prev=joint
  }
  return g.geometry()
}
