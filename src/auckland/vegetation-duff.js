// Close-range details on the forest floor. The litter, stones and small
// ferns share the same terrain samples, but keep their own characteristic
// shape, colour and size. Coordinates here are in metres.
import {jitterSeed} from './world.js'
import {Surface,polar,move,up,tint,cross,blade} from './vegetation-geometry.js'

const turn=2.39996323
const transverse=a=>polar(a+Math.PI*.5,1)

// Dried leaves tend to curl up on one side while one point on the
// central vein stays on the litter. A folded perimeter allows distinct
// outlines, tip damage and twists with just eight triangles per blade.
const fallenLeaf=[[0,0],[.217,-.319],[.489,-.472],[.711,-.424],
  [1,0],[.759,.376],[.493,.479],[.244,.337]]
let leaves
export function fallen(){
  if(leaves)return leaves
  const g=new Surface(),rnd=jitterSeed(25714)
  const colours=[0x845d36,0x6b7134,0x8b6945,0x563822,0x71583d]
  for(let i=0;i<5;i++){
    const a=i*turn+rnd(-.718,.538)
    const start=polar(a,rnd(.027,.124),.0006)
    const angle=a+rnd(.626,2.977)
    const len=[.109,.073,.098,.133,.062][i]
    const axis=polar(angle,len),edge=transverse(angle)
    const w=len*rnd(.311,.573),twist=rnd(-.881,.981)
    const colour=tint(colours[i],rnd(.861,1.112))
    const centre=move(start,axis,.47)
    const k=g.vertex(centre,up,colour,i*2+.5,.47,.747)
    const roll=rnd(.113,.258)
    for(let j=0;j<8;j++){
      const [t,h]=fallenLeaf[j]
      const v=h*(j===1||j===5?rnd(.637,1.131):1)
      const p=move(start,axis,t)
      p.addScaledVector(edge,v*w+len*.077*t*(1-t))
      const curl=roll*(t-.47)**2
      p.y+=len*curl+w*(.481*Math.abs(v)+.484*v*twist)
      const n=move(up,edge,-v-.417*twist).addScaledVector(axis,-2*roll*(t-.47)/len).normalize()
      // The integer part selects a distinct rigid scatter transform for
      // each blade. UVs within each unit remain the local tissue frame.
      g.vertex(p,n,colour,i*2+.5+v,t,rnd(.764,1.187))
      g.i.push(k,k+(j+1)%8+1,k+j+1)
    }
  }
  const twig=tint(0x755a3e)
  const line=[polar(3.813,.086,.002),polar(3.813,.024,.004),
    polar(3.414,-.027,.005),polar(3.751,-.112,.001)]
  for(let i=0;i<4;i++){
    const v=transverse(3.813)
    const edge=v.clone().multiplyScalar(.00336-.00068*i)
    const j=g.vertex(move(line[i],edge,-1),move(up,v,.53).normalize(),twig,-1,i/3,.754)
    g.vertex(move(line[i],edge),move(up,v,-.53).normalize(),twig,-1,i/3,1.076)
    if(i)g.quad(j,j-2)
  }
  for(const j of [1,2]){
    const dir=polar(j===1?1.59:-.399,j===1?.063:.097,-.003)
    blade(g,line[j],dir,transverse(j===1?1.59:-.399),.005,
      polar(j*2,.002,0),twig,2,0)
    for(let k=g.uv.length-8;k<g.uv.length;k+=2)g.uv[k]=-1
  }
  return leaves=g.geometry()
}

// Small rasp fern amongst detritus and moss. Each long arch has a
// central rachis and two rows of overlapping, slightly hooked pinnae.
// Short facets share the stem so their roots always follow its bow.
let rosette
export function raspFern(){
  if(rosette)return rosette
  const g=new Surface(),rnd=jitterSeed(4853)
  for(let i=0;i<6;i++){
    const f=i/5,a=turn*i+rnd(-.34,.319)
    const base=polar(a,rnd(.001,.017),-.009)
    const axis=polar(a,rnd(.167,.243)-.116*f,.318+.13*f)
    const sag=polar(a+1.581,rnd(-.054,.079),-.246+.091*f)
    const end=t=>move(base,axis,t).addScaledVector(sag,t*t)
    const edge=transverse(a),roll=rnd(-.814,.488)
    const fresh=i===5
    const stem=tint(fresh?0x9f7537:0x788744)
    const colour=tint(fresh?0x997239:i===3?0x739043:0x53712c,rnd(.79,1.087))
    const foot=end(.139),pairs=fresh?10:13
    blade(g,base,foot.clone().sub(base),edge,.0047,polar(a,0,0),stem,2,0)
    let joint
    for(let j=0;j<=pairs;j++){
      const section=j/pairs,t=.139+.827*section
      const p=end(t),tangent=move(axis,sag,t*2).normalize()
      const right=edge.clone().applyAxisAngle(tangent,t*roll)
      const normal=cross(right,tangent)
      const m=g.vertex(p,normal,stem,.5,j%2,.632+t*.489)
      if(j){
        const span=.046*(.719+.283*Math.sin(section*3.14)**.717)
          *(1-.843*section**4)*(1-.186*f)
        for(const sign of [-1,1]){
          const len=rnd(.799,1.087)*span
          const step=rnd(.287,.763)*len
          const c=tint(colour,(.697+.417*t)*rnd(.823,1.157))
          const shoulder=move(p,right,sign*len*.693).addScaledVector(tangent,step)
          const tip=move(p,right,sign*len).addScaledVector(tangent,step+.12*len*sign)
          tip.addScaledVector(normal,-.173*len)
          const n=move(normal,right,.204*sign).normalize()
          const v=g.vertex(shoulder,n,c,.5+.34*sign,.417,.897)
          g.vertex(tip,move(n,right,.413*sign).normalize(),c,.5+.5*sign,.691,1.147)
          if(sign>0)g.i.push(joint,v+1,v,joint,v,m)
          else g.i.push(joint,v,v+1,joint,m,v)
        }
      }
      joint=m
    }
    blade(g,end(.966),move(axis,sag,1.932).multiplyScalar(.071),edge,.012,
      polar(a,0,-.005),colour,2,0)
  }
  return rosette=g.geometry()
}

// Thread fern, Blechnum filiforme. Its juvenile fronds creep amongst
// fallen leaves, with short rounded leaflets before it climbs. A folded
// base and strips of older sedge stubble emerge from the same patch.
let runner
export function threadFern(){
  if(runner)return runner
  const g=new Surface(),rnd=jitterSeed(54829)
  for(let side=0;side<2;side++){
    const a=side?1.783:-.834
    const base=polar(a+1.32,.016,-.007)
    const dir=polar(a,side?.093:.114,side?.121:.073)
    const bow=polar(a+1.57,side?-.024:.019,side?-.071:-.051)
    const c=tint(side?0x6e8937:0x476726)
    const end=t=>move(base,dir,t).addScaledVector(bow,t*t)
    const stalk=end(.159)
    blade(g,base,move(stalk,base,-1),transverse(a),.0049,polar(a,0,0),tint(0x786538),2,0)
    let prev
    for(let i=0;i<=7;i++){
      const fraction=i/7,t=.159+.841*fraction
      const tangent=move(dir,bow,2*t).normalize()
      const right=transverse(a).applyAxisAngle(tangent,(side?-.438:.374)*fraction)
      const p=end(t),normal=cross(right,tangent)
      const k=g.vertex(p,normal,c,.5,t,.653+.364*t)
      if(i){
        const reach=(side?.0176:.0217)*(.722+.268*Math.sin(3.18*fraction))*(1-.638*fraction**4)
        for(const sign of [-1,1]){
          const q=move(p,right,reach*sign)
          q.addScaledVector(tangent,reach*rnd(-.217,.441))
          q.addScaledVector(normal,-reach*.217)
          const v=g.vertex(q,move(normal,right,.349*sign).normalize(),c,sign===1?1:0,t,rnd(.683,1.211))
          if(sign>0)g.i.push(prev,v,k)
          else g.i.push(prev,k,v)
        }
      }
      prev=k
    }
  }
  for(let j=0;j<5;j++){
    const a=turn*j
    const root=polar(a,rnd(.032,.07),-.007)
    const edge=transverse(a).multiplyScalar(.00218)
    const tip=move(root,polar(a+.253,rnd(.026,.048),rnd(.029,.062)))
    const n=cross(edge,move(tip,root,-1)),c=tint(j%3?0x6c7336:0x966944)
    const i=g.vertex(move(root,edge,-1),n,c,0,0,.514)
    g.vertex(move(root,edge),n,c,1,0,.721)
    g.vertex(tip,n,c,.5,1,1.047)
    g.i.push(i,i+1,i+2)
  }
  return runner=g.geometry()
}

// The lowest, most recently cut leaves grow in pairs and triples.
// Faintly frayed square tips sit between the long, arching shoots.
// NZPCN, Lolium perenne. Blades around 2–6 mm wide on mown turf.
let mown
export function thatch(){
  if(mown)return mown
  const g=new Surface(),rnd=jitterSeed(17042)
  const colours=[0x53702d,0x587430,0x6a793d,0x4b662a,0x877b44,0x557236]
  // The youngest leaves run through the open spaces between the
  // taller rye blades. Stagger and turn this stratum independently.
  for(let i=0;i<18;i++){
    const foot=polar(.646-i*turn+rnd(-.164,.164),Math.sqrt((i+.54)/18)*.119,-.002)
    const heading=rnd(-2.106,3.874)
    const size=rnd(.771,1.185)
    const t=rnd(.722,1.062)
    for(let j=0;j<2+i%2;j++){
      const lean=heading+j*2.74
      const arch=j===0&&i%2
      const start=move(foot,polar(lean,.003))
      const extent=rnd(.012,.031)*size
      const h=rnd(.021,.047)*size
      const tip=move(start,polar(lean,extent,h))
      const edge=transverse(lean).multiplyScalar(rnd(.00138,.00277)*size)
      const n=polar(lean+Math.PI,.509,.861)
      const c=tint(colours[(i+j)%6],t)
      const k=g.vertex(move(start,edge,-1),n,c,0,0,.407)
      g.vertex(move(start,edge),n,c,1,0,.604)
      if(arch){
        const mid=move(start,polar(lean+.27,.345*extent,.782*h))
        const normal=polar(lean+Math.PI,.333,.943)
        g.vertex(move(mid,edge,-.804),normal,c,0,.49,.872)
        g.vertex(move(mid,edge,.719),normal,c,1,.49,.719)
        g.quad(k,k+2)
      }
      const head=polar(lean,.153,.988)
      if(j===1&&i%3===0){
        const k=g.vertex(move(tip,edge,-.647),head,c,0,.741,1.056)
        tip.y+=i%2?.0016:-.0011
        g.vertex(move(tip,edge,.671),head,c,1,.77,.968)
        g.quad(k-2,k)
      }else{
        const top=g.vertex(tip,head,c,.5,.83,1.053)
        g.i.push(top-2,top-1,top)
      }
    }
  }
  return mown=g.geometry()
}

// Broad rosette leaves among the finer clover. Five ribs fan from a
// common basal stalk. The central rib catches the light before each edge.
let weed
export function plantain(){
  if(weed)return weed
  const g=new Surface(),rnd=jitterSeed(14717)
  const root=polar(0,0,-.006)
  for(let i=0;i<11;i++){
    const a=turn*i+rnd(-.33,.31),age=i/10
    const reach=.044+.058*age
    const rise=rnd(.034,.058)+.034*(1-age)
    const span=rnd(.0081,.0167)
    const c=tint(i===9?0x777829:i%3?0x3c612c:0x518139,rnd(.693,1.201))
    let previous
    for(let j=0;j<=5;j++){
      const t=j/5
      const p=move(root,polar(a,reach*t,rise*t+.021*Math.sin(Math.PI*t)))
      const edge=transverse(a+.266*t)
      const width=span*(.121+.879*Math.sin(Math.PI*t**1.26))
      const k=g.p.length/3
      for(let h=-2;h<=2;h++){
        const rib=h===0,f=h*.5
        const n=move(up,edge,.508*f).normalize()
        const q=move(p,edge,width*f)
        q.y+=width*(rib?.103:-.23*f*f+.043*Math.sin(i+j))
        g.vertex(q,n,c,.5*f+.5,t,(.521+.47*t)*(rib?1.36:h%2?1.114:.851))
        if(j&&h>-2)g.quad(previous+h+1,k+h+1)
      }
      previous=k
    }
  }
  const stalk=tint(0x716e36)
  for(let i=0;i<2;i++){
    const a=i*turn
    const stem=polar(a,i?.039:.017,i?.084:.119)
    blade(g,root,stem,transverse(a),.0027,polar(a-.311,.004,.004),stalk,2,0)
    const centre=move(root,stem)
    for(let j=0;j<19;j++){
      const t=j/18,th=j*turn
      const base=move(centre,up,.021*t)
      const col=tint(j>14?0xcdac72:j>10?0x755035:0x533f24)
      const k=g.vertex(base,up,col,.5,0,.746)
      const tip=move(base,polar(th,rnd(.0019,.0047),.006))
      g.vertex(move(tip,transverse(th),-.0014),up,col,0,1,1.091)
      g.vertex(move(tip,transverse(th),.0014),up,col,1,1,.957)
      g.i.push(k,k+2,k+1)
    }
  }
  return weed=g.geometry()
}

let trefoil
export function clover(){
  if(trefoil)return trefoil
  const g=new Surface(),rnd=jitterSeed(896)
  const green=tint(0x627635)
  const stem=(root,end,axis)=>{
    const edge=transverse(axis).multiplyScalar(.00113)
    const n=cross(edge,move(end,root,-1))
    const i=g.vertex(move(root,edge,-1),n,green,0,0,.513)
    g.vertex(move(root,edge),n,green,1,0,.513)
    g.vertex(move(end,edge,-.714),n,green,0,1)
    g.vertex(move(end,edge,.714),n,green,1,1)
    g.quad(i,i+2)
  }
  for(let j=0;j<5;j++){
    const a=j*turn
    const root=polar(a,.008,-.006)
    const p=polar(a,rnd(.016,.052),rnd(.034,.066))
    stem(root,p,a)
    for(let side=-1;side<=1;side++){
      const angle=a+side*2.143
      const edge=transverse(angle),l=rnd(.014,.021)
      const axis=polar(angle,l,rnd(.003,.009))
      const mid=move(p,axis,.644)
      const c=tint(j%2?0x395925:0x426c31,rnd(.864,1.096))
      const i=g.vertex(p,up,c,.5,0,.697)
      for(let k=-1;k<=1;k++){
        const q=move(mid,edge,k*l*.432)
        q.y-=Math.abs(k)*l*.117
        const n=move(up,edge,.46*k).normalize()
        g.vertex(q,n,c,.5+k*.5,.644,k===0?1.429:1.021)
      }
      for(const sign of [-1,1]){
        const q=move(p,axis).addScaledVector(edge,sign*l*.241)
        g.vertex(q,up,c,.5+.29*sign,1,.946)
      }
      g.i.push(i,i+2,i+1,i,i+3,i+2,i+1,i+2,i+4,i+2,i+3,i+5,i+4,i+2,i+5)
    }
  }
  const heart=polar(0,.014,.077)
  stem(polar(1,.003,-.006),heart,.513)
  // A small, off-white head, with older florets turning down below.
  for(let j=0;j<27;j++){
    const a=j*turn,t=(j+.5)/27
    const axis=polar(a,.0086*Math.sqrt(1-t*t),.014*t-.004)
    const c=tint(t<.257?0xcfa98c:0xf3eee3,rnd(.631,.981))
    blade(g,heart,axis,transverse(a),.0071,polar(a,0,.0027),c,2,0)
  }
  return trefoil=g.geometry()
}

// Lawn daisy (Bellis perennis). A tight basal rosette of spoon-shaped
// leaves, short stalk and white rays around a domed yellow disc.
// Massey University, New Zealand Weeds Database, “Daisy”.
let lawnDaisy
export function daisy(){
  if(lawnDaisy)return lawnDaisy
  const g=new Surface(),rnd=jitterSeed(276239),root=polar(0,0,-.006)
  for(let i=0;i<10;i++){
    const a=i*turn,r=rnd(.028,.047),h=rnd(.015,.036)
    const c=tint(i>7?0x71833b:i%3?0x42722b:0x3f5d22,rnd(.802,1.14))
    const edge=transverse(a),w=rnd(.005,.0079)
    let prev
    for(let j=0;j<4;j++){
      const f=[0,.472,.829,1][j],width=[.126,.47,1,.373][j]
      const o=move(root,polar(a,f*r,f*h+.0083*Math.sin(f*Math.PI)))
      const k=g.p.length/3
      for(let p=-1;p<=1;p++){
        const v=move(o,edge,p*w*width)
        v.y-=p*p*w*width*.279
        g.vertex(v,move(up,edge,p*.372).normalize(),c,.5+p*.5,f,
          (.633+.419*f)*(p?.882:1.173))
      }
      if(j){g.quad(prev,k);g.quad(prev+1,k+1)}
      prev=k
    }
  }
  const centre=polar(.716,.021,.055)
  const stalk=tint(0x698135)
  const edge=transverse(.716)
  const normal=cross(edge,move(centre,root,-1))
  const k=g.vertex(move(root,edge,-.00118),normal,stalk,0,0,.511)
  g.vertex(move(root,edge,.00118),normal,stalk,1,0,.624)
  g.vertex(move(centre,edge,-.00079),normal,stalk,0,1,.881)
  g.vertex(move(centre,edge,.00079),normal,stalk,1,1)
  g.quad(k,k+2)
  const disk=tint(0xe5a319)
  const disc=g.vertex(move(centre,up,.0021),up,tint(0xf3c728),.5,.5)
  const count=22
  for(let j=0;j<count;j++){
    const a=j*Math.PI*2/count
    g.vertex(move(centre,polar(a,.0036,.00048)),polar(a,.508,.861),disk,j/count,0,rnd(.629,1.019))
    g.i.push(disc,disc+1+(j+1)%count,disc+1+j)
  }
  for(let j=0;j<count;j++){
    const a=j*turn,t=(j+.5)/count
    const ray=tint(j%7?0xfffaf0:0xf9dbd8,rnd(.828,1.019))
    const length=rnd(.0088,.0111),h=rnd(-.001,.0013)+.0032*t
    const end=polar(a,length,h)
    const near=move(centre,polar(a,.00297,.00023))
    const dir=transverse(a)
    const side=move(up,end,-t*19).normalize()
    const tip=g.vertex(near,up,ray,.5,0,.648)
    for(let sign=-1;sign<=1;sign+=2){
      const v=move(centre,end,.741).addScaledVector(dir,.00112*sign)
      g.vertex(v,move(side,dir,.238*sign).normalize(),ray,.5+sign*.5,.74)
    }
    g.vertex(move(centre,end),side,ray,.5,1)
    g.i.push(tip,tip+2,tip+1,tip+1,tip+2,tip+3)
  }
  return lawnDaisy=g.geometry()
}

export const fallenScatter=`
  vec2 unit=uv;
  float item=floor(.5*unit.x);
  unit.x-=item*2.;
  vec3 grain=fract(instanceMatrix[3].xzz*vec3(3.171,.2461,.972)+item*3.91);
  grain+=dot(grain,grain.zxy+21.043);
  grain=fract((grain.xyx+grain.zzz)*grain.yzx);
  transformed.xz*=.51+.766*grain.xz;
  transformed.xz+=.132*(grain.yx-.5);
  transformed.y*=.546+.921*grain.z;
  transformed*=smoothstep(.091,.283,grain.y);
  leafDetail=vec3(uv.x<0.?-1.:unit.x,unit.y,grain.z);
`

export const fallenDetail=`
  vec2 cell=leafDetail.xy;
  float rib=abs(cell.x-.5);
  float channel=abs(fract(cell.y*9.-rib*4.)-.5);
  float fleck=sin(19.*cell.y+leafDetail.z*31.)*sin(32.*cell.x+cell.y*5.);
  float close=1.-smoothstep(.062,.268,fwidth(cell.y)+fwidth(cell.x));
  float fibre=1.-smoothstep(.011,.039,rib);
  float veins=1.-smoothstep(.008,.082,channel);
  float scar=smoothstep(.541,.913,fleck);
  if(cell.x>=0.){
    diffuseColor.rgb*=.783+.338*leafDetail.z+.152*cell.y;
    diffuseColor.rgb*=1.+close*(.531*fibre+.104*veins-.469*scar);
    diffuseColor.gb*=.798+leafDetail.z*.417;
  }
`
// Long, flexible flowering culms above the close-grazed leaves. Each
// flowering head has paired awns, tapered towards the end of its stem.
let pasture
export function seedHeads(){
  if(pasture)return pasture
  const g=new Surface(),rnd=jitterSeed(72969)
  for(let j=0;j<9;j++){
    const a=j*turn+rnd(-.51,.38)
    const foot=polar(a,rnd(.017,.082),-.008)
    const bloom=j===0||j===4
    const size=bloom?rnd(.224,.294):rnd(.082,.163)
    const reach=rnd(.027,.067),sag=bloom?.012:rnd(.029,.073)
    const width=bloom?.00149:rnd(.0022,.0057)
    const edge=transverse(a).multiplyScalar(width)
    const n=polar(a,.46,.887)
    const end=t=>move(foot,polar(a,reach*t*(.319+.681*t),size*t-sag*t*t))
    const c=tint(bloom?0xb4a858:j%3===1?0x5f793b:0x737f42,rnd(.718,1.062))
    let previous
    for(let i=0;i<3;i++){
      const t=i*.5,stretch=bloom?1.86:1.09
      const p=end(t),w=bloom?1-.236*t:.982-.892*t*t
      const k=g.vertex(move(p,edge,-w),n,c,0,stretch*t,.627+.373*t)
      g.vertex(move(p,edge,w),n,c,1,stretch*t,.571+.378*t)
      if(i)g.quad(previous,k)
      previous=k
    }
    if(!bloom)continue
    for(let i=0;i<7;i++){
      const t=.745+.0358*i
      const p=end(t),axis=polar(a+i*turn,.0098-.00098*i,rnd(.013,.023))
      const c=tint(i%2?0xc0ab71:0xa6996a,rnd(.841,1.197))
      const right=transverse(a+i*turn).multiplyScalar(.00254)
      const k=g.vertex(move(p,right,-1),n,c,0,1.86*t,.891)
      g.vertex(move(p,right),n,c,1,1.86*t,1.12)
      g.vertex(move(p,axis),n,c,.5,1.86*t+.133,1.19)
      g.i.push(k,k+1,k+2)
    }
  }
  return pasture=g.geometry()
}
