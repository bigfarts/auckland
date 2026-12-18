// Close-range details on the forest floor. The litter, stones and small
// ferns share the same terrain samples, but keep their own characteristic
// shape, colour and size. Coordinates here are in metres.
import {jitterSeed} from './world.js'
import {Surface,polar,move,up,tint,cross,blade} from './vegetation-geometry.js'

const turn=2.39996323
const transverse=a=>polar(a+Math.PI*.5,1)

let leaves
export function fallen(){
  if(leaves)return leaves
  const g=new Surface(),rnd=jitterSeed(25714)
  const colours=[0x563621,0x48452a,0x564027]
  for(let i=0;i<3;i++){
    const a=i*turn+rnd(-.61,.714)
    const start=polar(a,rnd(.016,.143),.0017)
    const angle=a+rnd(-.031,2.778)
    const len=[.093,.071,.084][i]
    const dir=polar(angle,len,rnd(.012,.029))
    const edge=transverse(angle)
    const fall=polar(angle+1.07,len*.097,-dir.y*(i===1?.42:.852))
    const colour=tint(colours[i],rnd(.798,1.11))
    const first=g.uv.length
    blade(g,start,dir,edge,len*rnd(.239,.446),fall,colour,5,.417,rnd(-.639,.572))
    // Offset the U channel by a fixed identifier. This allows the shader
    // to shuffle the individual leaves instead of repeating a rigid triad.
    for(let j=first;j<g.uv.length;j+=2)g.uv[j]+=i*2
  }
  const twig=tint(0x3e3021)
  for(let i=0;i<4;i++){
    const p=polar(3.813,.081-.048*i,[.002,.005,.01,.001][i])
    p.z+=i===2?.014:0
    const edge=transverse(3.813).multiplyScalar(.00271-.00062*i)
    const j=g.vertex(move(p,edge,-1),up,twig,-1,i/3,.837)
    g.vertex(move(p,edge),up,twig,-1,i/3,1.072)
    if(i)g.quad(j-2,j)
  }
  return leaves=g.geometry()
}

// A small rasp-fern habit. Paired, nearly parallel pinnae grow from the
// sides of a flexible rachis, with a young, rusty frond in the centre.
let rosette
export function raspFern(){
  if(rosette)return rosette
  const g=new Surface(),rnd=jitterSeed(4853)
  for(let i=0;i<6;i++){
    const f=i/5,a=turn*i+rnd(-.34,.319)
    const base=polar(a,rnd(.001,.017),-.008)
    const axis=polar(a,rnd(.146,.232)-.112*f,.297+.136*f)
    const sag=polar(a+1.581,rnd(-.059,.086),-.23+.104*f)
    const end=t=>move(base,axis,t).addScaledVector(sag,t*t)
    const edge=transverse(a),roll=rnd(-.829,.471)
    const young=i===5
    const stem=tint(young?0x926341:0x847446)
    const colour=tint(young?0x874932:0x607638,rnd(.683,.934))
    const pairs=20
    let previous
    for(let j=0;j<=pairs;j++){
      const t=j?.227+.763*j/pairs:0
      const p=end(t),tangent=move(axis,sag,t*2).normalize()
      const right=edge.clone().applyAxisAngle(tangent,t*roll)
      const normal=cross(right,tangent)
      const k=g.vertex(move(p,right,-.00148),normal,stem,0,t,.524+t*.382)
      g.vertex(move(p,right,.00148),normal,stem,1,t,.628+t*.427)
      if(j){
        g.quad(previous,k)
        const reach=.036*(1-.79*(j/pairs)**3)*(1-.233*f)
        for(const sign of [-1,1]){
          const len=rnd(.727,1.043)*reach
          const dir=right.clone().multiplyScalar(len*sign).addScaledVector(tangent,len*.426)
          const fall=normal.clone().multiplyScalar(-len*.164)
          const c=tint(colour,(.61+.51*t)*rnd(.797,1.256))
          blade(g,p,dir,tangent,.01,fall,c,2,0)
        }
      }
      previous=k
    }
    blade(g,end(.989),move(axis,sag,2).multiplyScalar(.063),edge,.01,
      polar(a,0,-.004),colour,2,0)
  }
  return rosette=g.geometry()
}


// Shorter blades form a finer layer down between the coarse grasses.
// They grow in twos and threes from the same crown, with a prevailing
// lean only within that small patch, not along the entire verge.
let mown
export function thatch(){
  if(mown)return mown
  const g=new Surface(),rnd=jitterSeed(17042)
  const colours=[0x53702d,0x587430,0x6a793d,0x4b662a,0x877b44,0x557236]
  for(let i=0;i<23;i++){
    const foot=polar(i*turn,Math.sqrt(rnd())*.092,-.002)
    const heading=rnd(-2.106,3.874)
    const size=rnd(.771,1.185)
    const t=rnd(.722,1.062)
    for(let j=0;j<2+i%2;j++){
      const lean=heading+j*2.74
      const arch=j===0&&i%2
      const start=move(foot,polar(lean,.003))
      const extent=rnd(.013,.037)*size
      const h=rnd(.027,.057)*size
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
      const top=g.vertex(tip,polar(lean,.153,.988),c,.5,.83,1.053)
      g.i.push(top-2,top-1,top)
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
      g.i.push(k,k+1,k+2)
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
    const n=polar(axis,.743,.669)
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
    diffuseColor.gb*=.639+leafDetail.z*.589;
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
