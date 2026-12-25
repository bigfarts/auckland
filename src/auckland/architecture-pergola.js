// The canopy is grown over curved metal ribs and an open net. Leaf
// sprays use the existing cutout garden atlas including its shadow pass.
import {V,shade,mix} from '../mesh.js'
import {jitterSeed} from './world-math.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {pergola,walkHeight,landings,treads} from './architecture-pergola-plan.js'

const red=0x916459,steel=0x49483d,lip=0x7d7062
const start=-9.16,end=9.86
const grade=u=>Math.max(88.398,88.568-.0203*u)
const wire=v=>2.497-.035*v*v

function paving(b){
  const top=(l,r,a,d,y,t,col)=>b.face('aggregate',col,
    [l,y,a[1]],[r,t,d[1]],[r,t,d[0]],[l,y,a[0]],
    [l/2.45,a[1]/2.45,r/2.45,d[1]/2.45,r/2.45,d[0]/2.45,l/2.45,a[0]/2.45])
  const join=(u,a,y,t)=>b.face('aggregate',0x794d39,
    [u,y,a[1]],[u,y,a[0]],[u,t,a[0]],[u,t,a[1]])
  for(let j=1;j<landings.length;j++){
    const [l,w,d]=landings[j-1],[r,x,z]=landings[j]
    const y=walkHeight(l),t=walkHeight(r-.00001)
    const a=[-w,d],c=[-x,z]
    top(l,r,a,c,y,t,red)
    for(const k of [0,1]){
      const p=[l,y,a[k]],q=[r,t,c[k]]
      const low=([x,h,z])=>[x,h-.7,z]
      if(!k)b.face('aggregate',lip,low(q),low(p),p,q)
      else b.face('aggregate',lip,low(p),low(q),q,p)
    }
    if(treads.includes(r)){
      join(r,c,walkHeight(r),t)
      b.box(r-.023,t-.008,(z-x)*.5,.058,.023,x+z,0xa9876f,'aggregate')
    }
    if(j===1||j===landings.length-1){
      const h=j===1?y:t
      join(j===1?l:r,j===1?a:c,j===1?h:h-.7,j===1?h-.7:h)
    }
  }
  for(const s of [-1,1]){
    for(const [l,r] of [[-24,start],[end,11.21]]){
      b.line(l,walkHeight(l)-.03,s*2.345,r,walkHeight(r)-.03,s*2.345,.078,.235,lip,'aggregate')
    }
    const x=(start+end)*.5,d=end-start+.59
    b.hit(x,s*3.213,d,1.51)
    b.at(x,grade(x),s*3.216,0,()=>{
      b.box(0,-.204,0,d-.231,.62,1.315,0x493728,'aggregate')
      for(const side of [-1,1]){
        b.box(0,-.107,side*.735,d,.507,.132,0x776954,'aggregate')
        b.box(side*(d-.123)*.5,-.125,0,.123,.512,1.333,lip,'aggregate')
      }
    },0,-.0203)
    const u=11.22,v=.864*s,y=walkHeight(u)
    b.hit(u,v,.127,.127)
    b.pipe([u,y,v],[u,y+.842,v],.055,0x383939,'metal',.055,b.level?7:12)
    b.pipe([u,y+.84,v],[u,y+.92,v],.071,0x4a4640,'metal',.073,b.level?7:12)
  }
}

function frame(b){
  const stations=b.level===2?6:12
  const section=[[-3.31,.112],[-3.62,.574],[-3.723,1.04],
    [-3.647,1.53],[-3.475,1.836],[-3.22,2.016],[-2.94,wire(2.94)],
    ...[-2.25,-1.5,-.75,0,.75,1.5,2.25].map(v=>[v,wire(v)]),
    [2.94,wire(2.94)],[3.22,2.016],[3.475,1.836],[3.647,1.53],
    [3.723,1.04],[3.62,.574],[3.31,.112]]
  const p=(u,[v,y],h=0)=>[u,grade(u)+y+h,v]
  let d=0
  for(let i=1;i<section.length;i++){
    const a=section[i-1],c=section[i]
    const t=d+Math.hypot(a[0]-c[0],a[1]-c[1])
    if(b.level<2&&a[1]>1.5&&c[1]>1.5)
      b.face('twine',0x5e5544,p(start,a,.029),p(end,a,.029),p(end,c,.029),p(start,c,.029),
        [0,16+d,end-start,16+d,end-start,16+t,0,16+t])
    d=t
    for(let j=0;j<=stations;j++){
      const u=mix(start,end,j/stations)
      b.pipe(p(u,a),p(u,c),.027,steel,'metal',.027,b.level?4:6,false)
    }
  }
  for(const [v,y] of section)if([0,2.25,3.723].includes(Math.abs(v))){
    b.pipe(p(start,[v,y],-.049),p(end,[v,y],-.049),.029,steel,'metal',.029,b.level?5:8)
  }
}

// Fold each shoot along the central stem. The first atlas cell contains
// broad green leaves. No flowers or seasonal species are assumed.
function shoot(b,base,dir,w,angle,shadeLeaf){
  const axis=dir.clone().normalize()
  const cross=V().crossVectors(axis,Math.abs(axis.y)>.971?V(1,0,0):V(0,1,0)).normalize()
  cross.applyAxisAngle(axis,angle)
  const n=V().crossVectors(cross,axis).normalize()
  const normal=t=>n.clone().addScaledVector(cross,.61*t).normalize()
  // A folded shoot stays attached at its stem as it turns back from
  // the opening. Retain the low side growth outside the clear path.
  const low=base.y-grade(base.x)
  const stem=Math.abs(base.z),side=Math.sign(base.z)
  const dz=Math.max(0,-side*dir.z)+w*(.5*Math.abs(cross.z)+.103*Math.abs(n.z))
  const dy=Math.max(0,-dir.y)+w*(.5*Math.abs(cross.y)+.103*Math.abs(n.y))
  const close=stem-dz<2.43&&low-dy<2.19
  const vertical=close&&stem<2.59?Math.max(.05,(low-2.19)/dy):1
  const lateral=close&&stem>=2.59?(stem-2.43)/dz:1
  const P=(t,h)=>{
    const v=dir.clone().multiplyScalar(h).addScaledVector(cross,w*.5*t)
      .addScaledVector(n,(.092-.103*t*t)*w)
    v.z*=lateral
    if(v.y<0)v.y*=vertical
    return v.add(base)
  }
  const slices=b.level?1:2
  for(let i=0;i<slices;i++){
    const t=2*i/slices-1,r=2*(i+1)/slices-1
    const u=(t+1)*.248,v=(r+1)*.248
    b.face('garden',shadeLeaf,P(t,0),P(r,0),P(r,1),P(t,1),
      [u,.531,v,.531,v,.998,u,.998],[.61,.61,1,1],[normal(t),normal(r),normal(r),normal(t)])
  }
}

function overgrowth(b){
  const rand=jitterSeed(418751)
  const count=[31,25,15][b.level],rows=[15,13,9][b.level]
  const size=[1,1.23,1.51][b.level]
  for(let i=0;i<count;i++){
    const u=mix(start,end,(i+.47)/count)
    for(let j=0;j<rows;j++){
      const v=mix(-3.61,3.61,(j+rand(.13,.93))/rows)
      const ridge=wire(v)+grade(u)
      // Strongest growth at the north-west shoulder, sparser at the
      // low end where the frame is exposed from beneath.
      const swell=Math.exp(-((u+6.44)**2/6+(v+2.19)**2/4.5))
      const mass=.53+.448*swell-.018*u-.048*v+.067*Math.cos(2*u+v)
      const root=V(u+rand(-.22,.22),ridge+.145,v)
      for(let k=0;k<3;k++){
        const phi=rand(-1.13,1.16)+k*2.095
        const span=rand(.511,.816)*size
        const h=k===0?rand(.073,.237):mass*rand(.42,1.055)
        const axis=V(Math.cos(phi)*span,h,Math.sin(phi)*span)
        const tone=shade(k===0?0xc0c99f:0xd1daaa,rand(.73,1.25))
        shoot(b,root,axis,size*rand(.697,1.128),rand(-.76,.76),tone)
      }
      if(!b.level&&rand()<.36){
        const tip=V(root.x+rand(-.57,.57),ridge+rand(-.064,.244),root.z+rand(-.6,.6))
        const stem=[root.x,root.y,root.z]
        b.pipe(stem,tip,.017,0x4f4029,'paint',.006,4,false)
        shoot(b,tip,V(rand(-.414,.43),rand(-.236,.123),rand(-.387,.371)),rand(.307,.655),
          rand(-1.7,1.7),shade(0xb1be92,rand(.68,1.1)))
      }
    }
  }
}

function climbers(b,side){
  const rand=jitterSeed(15245+side),wood=0x51412e
  const count=b.level===2?7:13
  for(let j=0;j<count;j++){
    const x=mix(start,end,(j+.48)/count)+rand(-.33,.33)
    const z=side*rand(3.01,3.314)
    const y=grade(x)
    const trunk=[x,y+.049,z]
    let here=trunk
    const turns=b.level?5:9
    for(let k=1;k<=turns;k++){
      const t=k/turns
      const to=[x+Math.sin(t*9+j)*.198+.371*t,y+.063+2.105*t,
        z+side*(.129*Math.sin(t*13+j)+.226*Math.sin(Math.PI*t))]
      b.pipe(here,to,(1-t)*.052+.038,wood,'aggregate',(1-t)*.052+.032,b.level?4:6,false)
      here=to
      if(b.level===2||k===1)continue
      const d=rand(-1,1),v=rand(-.3,.35)*side
      const twig=[to[0]+d,to[1]+.174,to[2]+v]
      b.pipe(to,twig,.032,wood,'paint',.009,4,false)
      if(t>.34){
        const reach=V(.514*d,rand(-.317,.6),side*rand(.304,.627))
        shoot(b,V(...twig),reach,rand(.49,.959),rand(-1.3,1.32),shade(0xbacb9e,rand(.46,1)))
      }
    }
    for(let i=0;i<(b.level?16:21);i++){
      const q=rand(.27,2.46)
      const l=i%4===1
      const base=V(x+rand(-.581,.58),y+q,l?z:side*3.56)
      const dir=V(rand(-.74,.74),q<.75?rand(.07,.72):rand(-.56,.71),
        side*(l?rand(-.309,.05):rand(.35,.904)))
      shoot(b,base,dir,rand(.59,1.086)*(b.level===2?1.64:1),
        rand(-1.7,1.7),shade(0xd0d7ac,rand(.51,1.154)))
    }
  }
}

// The side vines turn over the outer ribs and hang across the eaves.
// Grow first out of the mesh and then down, leaving headroom below.
function eaves(b,side){
  const rand=jitterSeed(86543+side),u=side<0?start:end
  const count=b.level?71:116
  for(let i=0;i<count;i++){
    const v=rand(-3.53,3.53)
    const root=V(u-side*rand(.02,.29),grade(u)+wire(v)+rand(.12,.41),v)
    const limb=V(side*rand(.314,.81),rand(-.47,.099),rand(-.45,.47))
    const w=rand(.395,.914)*(b.level?1.32:1)
    shoot(b,root,limb,w,rand(-1.59,1.58),shade(0xb8cb96,rand(.43,1)))
  }
}

export function coveredWalk(b){
  paving(b)
  frame(b)
  overgrowth(b)
  for(const side of [-1,1]){
    climbers(b,side)
    eaves(b,side)
  }
}

// Beyond the west cut the aggregate walk follows the terrain. The
// two narrow margins meet the sloping kerbs at exactly the same grade.
// Emit each bay from its owning terrain tile, including across joins.
export function oxideApproach(b,height){
  const [x,z,t]=pergola.axis,c=Math.cos(t),s=Math.sin(t)
  const lane=b.region.at(x,z)?.r.find(q=>q[0]===12263863)
  if(!lane||laneStamp(lane)!==880530726)return
  const first=-153.62,last=-24,n=180
  const edge=u=>u< -63.72?-.27-.00131*(63.72+u):-.27*(last-u)/39.72
  const offsets=[-2.46,-2.225,-1.11,0,1.11,2.225,2.46]
  const point=(i,d)=>{
    const u=mix(first,last,i/n),v=edge(u)+d
    const X=x+c*u-s*v,Z=z+s*u+c*v
    const y=i===n?walkHeight(last):height(X,Z)+.179
    return [X,y,Z]
  }
  const low=([x,y,z])=>[x,y-.162,z]
  for(let i=0;i<n;i++){
    const u=mix(first,last,(i+.5)/n)
    if(!b.covers(x+c*u-s*edge(u),z+s*u+c*edge(u)))continue
    const l=mix(first,last,i/n)/2.45,r=mix(first,last,(i+1)/n)/2.45
    let p=point(i,offsets[0]),q=point(i+1,offsets[0])
    b.face('aggregate',lip,low(q),low(p),p,q)
    for(let j=1;j<offsets.length;j++){
      const a=point(i,offsets[j]),d=point(i+1,offsets[j])
      const v=offsets[j]/2.45,w=offsets[j-1]/2.45
      b.face('aggregate',j===1||j===6?lip:red,a,d,q,p,[l,v,r,v,r,w,l,w])
      if(!i)b.face('aggregate',lip,low(p),low(a),a,p)
      p=a
      q=d
    }
    b.face('aggregate',lip,low(p),low(q),q,p)
  }
}
