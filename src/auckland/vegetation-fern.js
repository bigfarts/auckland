// Tree ferns. Mamaku bear black, hexagonal stipe scars and large upward
// arches. Ponga have a flatter crown, pale undersides and protruding old
// leaf bases. A fixed skeleton lets the moving silhouette survive the
// transition from separate pinnae to the distant blade.
import {jitterSeed,mix} from './world.js'
import {between,move,polar,vec,up,cross,tint,limb,blade,tau} from './vegetation-geometry.js'

const turn=2.39996323
const side=a=>polar(a+Math.PI*.5,1)

function scars(g,path,widths,mamaku,level,rnd){
  if(level===2)return
  const n=level?12:29,cols=level?5:8
  const size=level?.169:.103
  for(let i=0;i<n;i++){
    const f=(i+.37)/n
    for(let j=0;j<cols;j++){
      if(rnd()<.11)continue
      const a=tau*(j+.5*(i%2))/cols+rnd(-.061,.072)
      const h=path.at(-1).y*(f+rnd(-.009,.009))
      let k=1
      while(k<path.length-2&&path[k+1].y<h)k++
      const u=(h-path[k].y)/(path[k+1].y-path[k].y)
      const mid=between(path[k],path[k+1],u)
      const outward=polar(a,1),across=side(a)
      const r=mix(widths[k],widths[k+1],u)
      const foot=move(mid,outward,r)
      // Broken stipes leave an oval scar with an exposed inner core.
      // A few long bases persist on older ponga. Keep the low stumps
      // broad and irregular so they don't turn into a row of spikes.
      const reach=mamaku?rnd(.019,.041):rnd(.041,.136)*(.28+f*.718)
      const plug=move(foot,outward,reach).addScaledVector(up,reach*.91)
      const colour=tint(mamaku?0x655448:0x876c4a,rnd(.751,1.367))
      const tip=tint(mamaku?0x453b32:0xb0966e,rnd(.631,.972))
      const id=g.vertex(move(plug,outward,-.013),move(outward,up,.311).normalize(),tip,a,h*.531,.613)
      const m=level?4:mamaku?6:8
      const spread=size*rnd(.748,1.047)
      const cap=mamaku?.782:rnd(.374,.716)
      const skew=rnd(-.279,.324)
      for(let j=0;j<m;j++){
        const t=j*tau/m
        const dx=Math.sin(t)*spread,dz=Math.cos(t)*spread
        const p=move(foot,across,dx).addScaledVector(up,1.267*dz).addScaledVector(outward,-.047)
        const q=move(plug,across,dx*cap).addScaledVector(up,dz*cap*1.31)
          .addScaledVector(outward,dx*skew-dz*.169+rnd(-.009,.009))
        const normal=move(outward,across,dx*7.871).addScaledVector(up,dz*5.714).normalize()
        g.vertex(p,normal,colour,a+dx*.431,h*.531+dz,.387+.072*Math.cos(t))
        g.vertex(q,normal,colour,a+dx*.428*cap,h*.531+dz*cap,1.139)
        const next=id+1+2*((j+1)%m),edge=id+1+2*j
        // Keep the rolled skin and the inner cap facing away from the
        // trunk. The two-sided bark shader flips back-face normals.
        g.i.push(edge,next+1,edge+1,edge,next,next+1,id,edge+1,next+1)
      }
    }
  }
}

function stipe(g,path,widths,sides,c){
  const start=g.uv.length
  limb(g,path,widths,sides,c)
  // The stalk retains a longitudinal fibre pattern on both faces.
  for(let i=start;i<g.uv.length;i+=2)g.uv[i]=-2-((i-start)/2%(sides+1))/sides
}

function crozier(g,apex,a,h,mamaku,rnd){
  const start=move(apex,polar(a,.079,-.074))
  const axis=polar(a,.177,h)
  const tip=move(start,axis)
  const path=[start,move(start,axis,.419).add(polar(a,.084)),tip]
  const widths=[.061,.046,.042]
  const r=rnd(.123,.211)
  const centre=move(tip,polar(a,r))
  const colour=tint(mamaku?0x575739:0x92a256,.87)
  for(let j=1;j<=24;j++){
    const f=j/24,t=f*tau*1.311
    const bloom=r*(1-.85*f)
    const p=move(centre,polar(a,-bloom*Math.cos(t),bloom*Math.sin(t)))
    path.push(p)
    widths.push(.041-.026*f)
    if(j>4&&j<16){
      const offset=polar(a,-Math.cos(t),Math.sin(t))
      for(const sign of [-1,1]){
        const dir=move(side(a).multiplyScalar(sign*.063),offset,.033)
        blade(g,p,dir,offset,.034,vec(0,-.012,0),colour,3,0)
      }
    }
  }
  stipe(g,path,widths,5,colour)
}

// The two halves of each pinna have different droop, supported by
// a continuous rachis. Each final pinnule has its own hinge and twist.
// Its local UV spans the last, millimetre-scale rows of lobes and sori.
// A detailed crown has about 19,000 pinnules. Reuse the same local
// frame after each four vertices are copied to the surface.
const rib=vec(),rim=vec(),end=vec(),upperRim=vec(),point=vec(),facing=vec()
function leaflet(g,p,axis,normal,length,width,fold,twist,colour){
  rib.crossVectors(axis,normal).normalize()
  rim.copy(rib).applyAxisAngle(axis,twist)
  end.copy(p).addScaledVector(axis,length)
  upperRim.crossVectors(rim,axis).normalize()
  const first=g.count
  for(let sign=-1;sign<=1;sign+=2){
    point.copy(p).addScaledVector(rib,width*sign*.488)
    facing.copy(normal).addScaledVector(rib,fold*sign).normalize()
    g.vertex(point,facing,colour,sign<0?0:1,0,.752)
  }
  for(let sign=-1;sign<=1;sign+=2){
    point.copy(end).addScaledVector(rim,width*sign*.567)
    facing.copy(upperRim).addScaledVector(rim,fold*sign).addScaledVector(axis,.173).normalize()
    g.vertex(point,facing,colour,sign<0?0:1,1,1.123)
  }
  g.quad(first,first+2)
}

const centre=vec(),along=vec(),upper=vec(),out=vec(),toward=vec(),shade=tint(0)
function pinna(g,base,axis,edge,normal,l,sign,colour,level,rand){
  const right=edge.clone().multiplyScalar(sign)
  const aim=move(right,axis,rand(.23,.596)).normalize().multiplyScalar(l)
  const lean=rand(-.274,.169)
  aim.addScaledVector(normal,lean*l)
  const fall=move(normal.clone().multiplyScalar(rand(-.414,-.183)*l),axis,rand(-.13,.13)*l)
  const start=g.uv.length
  if(level){
    const w=(level===1?.162:.372)*(.461+.706*l)
    blade(g,base,aim,axis,w,fall,colour,level===1?3:2,0,lean)
    for(let k=start;k<g.uv.length;k+=2)g.uv[k]+=4
    return
  }
  blade(g,base,aim,axis,.024,fall,tint(colour,.792),5,0,lean)
  for(let k=start;k<g.uv.length;k+=2)g.uv[k]=-1
  const pairs=5+Math.floor(l*14.68)
  const spread=.033+.123*l
  const twist=rand(-.417,.496)
  const angle=rand(.176,.42)
  for(let k=0;k<pairs;k++){
    const q=(k+.361)/pairs
    const length=spread*(.883+.151*Math.sin(6*q+.38))*(1-.93*q**3.71)
    for(let dir=-1;dir<=1;dir+=2){
      const t=q+((dir>0?.291:0)+rand(-.092,.093))/pairs
      centre.copy(base).addScaledVector(aim,t).addScaledVector(fall,t*t)
      along.copy(aim).addScaledVector(fall,2*t).normalize()
      upper.copy(normal).applyAxisAngle(along,twist*t)
      out.crossVectors(along,upper).normalize().multiplyScalar(dir)
      const forward=angle+q*.493+rand(-.082,.092)
      toward.copy(out).addScaledVector(along,forward).addScaledVector(upper,rand(-.336,.153)).normalize()
      shade.copy(colour).multiplyScalar(rand(.531,1.147)*(.633+.397*q))
      const width=l*rand(.703,.941)/pairs
      leaflet(g,centre,toward,upper,length*rand(.782,1.237),width,rand(.111,.431),rand(-.421,.421),shade)
    }
  }
}

export function treeFern(g,bark,level,mamaku){
  const random=jitterSeed(mamaku?83951:67071)
  const detail=jitterSeed(mamaku?15373:60928),pegs=jitterSeed(5836)
  const apex=polar(random(0,tau),mamaku?.267:.383,mamaku?6.388:7.277)
  const path=[vec(0,-1.461,0),vec(0,.008,0),vec(.009,.394,.014),
    move(vec(),apex,.366).add(polar(.748,.069)),move(vec(),apex,.719),apex]
  const radii=[.327,.346,.253,.216,.186,.229]
  limb(bark,path,radii,[15,8,5][level],tint(mamaku?0x675649:0x857054),{root:true,phase:.788})
  scars(bark,path,radii,mamaku,level,pegs)
  const n=mamaku?17:16
  for(let i=0;i<n;i++){
    const f=i/(n-1),a=i*turn+random(-.381,.295)
    const length=random(.911,1.078)*(i===3?.711:1)
    const span=(mamaku?3.463-1.985*f*f:3.692-2.194*f*f)*length
    const rise=(mamaku?2.943+1.169*f:1.627+1.686*f)*length
    const drop=(mamaku?4.411-3.795*f:3.544-3.021*f)*length
    const base=move(apex,polar(a,.128,f*.368-.227))
    const axis=polar(a,span,rise)
    const bow=side(a).multiplyScalar(random(-.676,.658)).addScaledVector(up,-drop)
    const at=t=>move(base,axis,t).addScaledVector(bow,t*t)
    const c=tint(i===0?0x78723f:mamaku?0x496834:0x587535,random(.711,1.113)*(.679+.34*f))
    const stem=tint(mamaku?0x403b30:f<.23?0x71583c:0x787547,random(.683,.938))
    const bend=random(-.217,.241),curl=random(-.43,.556)
    const count=level===2?7:level===1?13:19+i%4
    const steps=[10,5,3][level]
    const spine=Array.from({length:steps+1},(_,j)=>at(j/steps))
    stipe(g,spine,spine.map((_,j)=>mix(mamaku?.069:.054,.006,j/steps)),level?3:7,stem)
    for(let j=0;j<count;j++)for(const sign of [-1,1]){
      const t=.192+.801*(j+detail(.086,.611)+(sign===1?.277:0))/count
      const tangent=move(axis,bow,2*t).normalize()
      const edge=side(a).applyAxisAngle(tangent,bend+curl*t)
      const normal=cross(edge,tangent)
      const extent=Math.pow(Math.max(.028,Math.sin((t-.073)*3.351)),.741)
      const l=(mamaku?.851:.719)*length*extent*detail(.771,1.164)
      const colour=tint(c,detail(.774,1.177)*(.831+.211*t))
      pinna(g,at(t),tangent,edge,normal,l,sign,colour,level,detail)
    }
  }
  // On fern foliage u<0 means an uncut stalk, 0–1 the silvery form,
  // 2–3 mamaku and 4–7 the compressed outlines for both at distance.
  if(mamaku)for(let k=0;k<g.uv.length;k+=2)if(g.uv[k]>=0)g.uv[k]+=2
  if(level===0){
    const start=g.uv.length
    for(let i=0;i<2;i++)crozier(g,apex,i*turn+.811,(mamaku?2.542:1.769)-i*.721,mamaku,pegs)
    for(let k=start;k<g.uv.length;k+=2)g.uv[k]=-1
  }
}
