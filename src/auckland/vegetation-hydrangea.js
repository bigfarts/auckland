// Hydrangea macrophylla: NZ Plant Conservation Network. Keep the
// decussate paired leaves, irregularly toothed margins and angular
// secondaries. Young blades still cup around the inflorescence.
import {jitterSeed} from './world.js'
import {habit,seasonalPart} from './vegetation-garden-calendar.js'
import {move,polar,tint,vec,limb,blade,cross,axisFor} from './vegetation-geometry.js'
const turn=2.39996323

// Unequal opposing pairs make a shallow floret. A small bend at the
// edge catches light separately from the more deeply cupped base.
const broad=[[-.486,.431],[-.389,.947],[.164,1.134],[.553,.598]]
const small=[[-.464,.586],[.079,1.076],[.503,.519]]
function sepal(g,mid,origin,axis,along,points,r,shade,rnd){
  const across=cross(axis,along)
  const curl=rnd(.267,.583),twist=rnd(-.341,.336),tilt=rnd(-.276,.201)
  const width=rnd(.851,1.162),gain=rnd(.738,1.128)
  let previous
  for(const [a,v] of points){
    const u=width*a
    const rise=tilt*v+curl*v*(1.365-v)+u*twist
    const p=move(mid,along,v*r).addScaledVector(across,u*r).addScaledVector(axis,rise*r)
    const n=move(axis,along,curl*(2*v-1.365)-tilt).addScaledVector(across,-twist-.551*u).normalize()
    const i=g.vertex(p,n,shade,-1,Math.min(1,v),gain*(.806+.231*v-.127*u))
    if(previous!==undefined)g.i.push(origin,previous,i)
    previous=i
  }
}

export function blossom(g,tip,spread,colour,rnd,level){
  const from=g.uv.length
  const n=[33,11,6][level],count=level===2?3:4
  const phase=rnd(0,6.283)
  for(let j=0;j<n;j++){
    const side=(j+.4)/n,a=turn*j+phase
    const ny=.018+side*.967
    const direction=polar(a,Math.sqrt(1-ny*ny),ny)
    const bud=!level&&j%3===0
    const radius=spread*[.302,.511,.768][level]*rnd(.738,1.179)
    const mid=move(tip,direction,spread*rnd(.574,.791))
    const normal=level?direction:move(direction,polar(a+1.571,1),rnd(-.426,.437)).normalize()
    const u=axisFor(normal,phase+j*.76),v=cross(normal,u)
    const shade=rnd(.719,1.131)*(.512+.477*ny)
    const flower=tint(colour,shade)
    if(!level){
      const stem=g.vertex(tip,v,flower,-1,0,.263)
      g.vertex(move(mid,u,-radius*.31),normal,flower,-1,.7,.527)
      g.vertex(move(mid,u,radius*.31),normal,flower,-1,.7,.469)
      g.i.push(stem,stem+1,stem+2)
    }
    const eye=tint(bud?0x94aa74:0xc5b389,shade*.468)
    const origin=g.vertex(mid,normal,eye,-1,0)
    for(let k=0;k<count;k++){
      const angle=6.283185*(k+.098*(j%3))/count
      const reach=move(u.clone().multiplyScalar(Math.cos(angle)),v,Math.sin(angle))
      // Every third floret is still opening. Its short, upright
      // sepals leave room for the larger adjacent pair to curl.
      if(!level&&!bud){
        sepal(g,mid,origin,normal,reach,k%2?small:broad,radius*rnd(.85,1.124),flower,rnd)
      }else{
        const width=cross(normal,reach).multiplyScalar(radius*(bud?.433:.689))
        const p=move(mid,reach,radius*(bud?.632:1.043)).addScaledVector(normal,(bud?.524:.326)*radius)
        const facing=move(normal,reach,bud?-.783:-.362).normalize()
        const start=g.vertex(move(p,width,-1),facing,flower,-1,.677,.886)
        g.vertex(move(p,width),facing,flower,-1,.677,1.143)
        g.i.push(origin,start,start+1)
      }
    }
  }
  seasonalPart(g,from,habit.mophead,tip)
}

function serrate(g,base,angle,width,rnd,colour,height){
  const run=polar(angle,1),right=polar(angle+Math.PI*.5,1)
  const n=height>.58?12:7,span=(1.568+.253*height)*width
  const lift=1.319+.633*height,sag=1.979-.879*height
  const roll=rnd(-.719,.52),lean=rnd(-.19,.19)
  let previous
  for(let k=0;k<=n;k++){
    const t=k/n
    const p=move(base,run,span*t).addScaledVector(right,lean*t*t)
    p.y+=t*(lift-sag*t)
    const dir=move(run.clone().multiplyScalar(span),right,2*t*lean)
    dir.y=lift-2*sag*t
    dir.normalize()
    const across=move(right,dir,-right.dot(dir)).normalize().applyAxisAngle(dir,t*roll)
    const normal=cross(across,dir)
    const w=width*(.752-.213*t)*Math.pow(Math.sin(Math.PI*t),.727)
    const first=g.p.length/3
    if(!k||k===n)g.vertex(p,normal,colour,.5,t,k?.872:.526)
    else for(let j=-1;j<=1;j++){
      const teeth=j?(k%2?1.082:.91):1
      const mid=move(p,across,j*w*teeth)
      if(j)mid.addScaledVector(normal,-w*(.224+.076*Math.sin(39*t+j)))
      const facing=move(normal,across,j*(.425+.119*Math.sin(23*t+j))).normalize()
      g.vertex(mid,facing,colour,(j+1)*.5,t,(j?.874:1.089)*(.69+.317*Math.sqrt(t)))
    }
    if(k)for(let j=0;j<2;j++){
      if(k===1)g.i.push(previous,first+j+1,first+j)
      else if(k===n)g.i.push(previous+j,previous+j+1,first)
      else g.quad(previous+j,first+j)
    }
    previous=first
  }
}

// Summer pruning and winter bud photographs in Tui's Summer Hydrangea
// Care guide. Keep side shoots after dormancy so the winter plant shows
// last season's woody forks, a flower bud and small paired buds at nodes.
function cane(g,from,axis,a,i,level){
  const rnd=jitterSeed(5339+141*i)
  const tip=move(from,axis),elbow=polar(a+rnd(-.693,.742),rnd(.183,.569))
  const bend=t=>move(from,axis,t).addScaledVector(elbow,4*t*(1-t)).addScaledVector(
    polar(a+1.571,.237),Math.sin(t*6.283)*Math.cos(i*1.638))
  const wood=tint(i%3===0?0x514136:i%3===1?0x5a493d:0x635345,rnd(.68,1.048))
  const size=rnd(.721,1.141)
  if(level===2){
    blade(g,from,axis,polar(a+1.571,1),.281,vec(),wood,3,0)
    return t=>move(from,axis,t)
  }
  const nodes=level?[from,bend(.5),tip]:[from,bend(.25),bend(.5),bend(.75),tip]
  const radii=level?[.116,.087,.057]:[.096,.083,.056,.048,.032]
  limb(g,nodes,radii.map(r=>size*r),level?3:5,wood)
  const at=t=>{
    const k=t*(nodes.length-1),j=Math.floor(k)
    return nodes[j].clone().lerp(nodes[j+1],k-j)
  }
  const bud=(p,th,w)=>{
    const side=polar(th+1.571,1)
    const skin=tint(i%4?0x705135:0x573c24,rnd(.693,1.14))
    blade(g,p,polar(th,.504*w,w),side,.538*w,vec(),skin,2,.317)
    blade(g,p,polar(th,.113*w,w*.917),polar(th,1),.461*w,vec(),skin,2,0)
  }
  if(!level)bud(tip,a,.297)
  for(let k=0;k<(level?1:3);k++){
    const t=.256+k*.231+rnd(-.063,.042),origin=at(t)
    const th=a+(i%2?1:-1)*(k%2?1:-1)*rnd(.721,1.681)
    const first=move(origin,polar(th,rnd(.553,1.151)*(1-.41*t),rnd(.477,.949)))
    const branch=move(first,polar(th+rnd(-.228,.626),rnd(.119,.476),rnd(.794,1.357)*(1.19-.63*t)))
    if(level)blade(g,origin,branch.clone().sub(origin),polar(th+1.571,1),.163,vec(),wood,2,0)
    else{
      limb(g,[origin,first,branch],[.057,.038,.025],3,wood)
      const lateral=move(first,polar(th+1.536,rnd(.182,.497),rnd(.416,.734)))
      limb(g,[first,lateral],[.032,.021],3,wood)
      bud(lateral,th+1.536,.171)
      bud(branch,th,.233)
      bud(origin,th+Math.PI,.174)
    }
  }
  return at
}

export function hydrangea(g,level){
  const rnd=jitterSeed(9137),detail=jitterSeed(119),flowers=jitterSeed(38912)
  const stems=[14,11,7][level],tiers=[5,4,3][level]
  const heads=[8,7,6][level]
  for(let i=0;i<stems;i++){
    const a=i*turn+rnd(-.263,.213)
    // The eight flowering canes keep their positions as distant levels
    // prune a few of the outer heads. Seed the side shoots separately.
    const reach=i>=8?rnd(1.319,2.212):.22+2.163*Math.sqrt(i/8)
    const h=(i>=8?rnd(6.36,8.63):rnd(8.715,9.351))-reach*.514
    const from=polar(a,rnd(.163,.573),-.579),dir=polar(a,reach,h+.456)
    const tip=move(from,dir)
    const node=cane(g,from,dir,a,i,level)
    const style=i%3===0?0x496b35:i%3===1?0x344f2d:0x42632f
    for(let j=0;j<tiers;j++){
      const f=(j+.39)/tiers
      const head=node(.208+f*.719)
      const edge=detail(.777,1.129)*(1.329-.492*f)
      for(let k=0;k<2;k++){
        const theta=a+1.571*j+k*Math.PI+detail(-.274,.214)
        const size=edge*(1+[0,.071,.176][level])
        const c=tint(style,detail(.756,1.216)*(.498+.557*f))
        const anchor=g.uv.length
        if(!level)serrate(g,head,theta,size,detail,c,f)
        else{
          const d=polar(theta,size*1.666,1.01+f*.528)
          const fold=polar(theta,.136,-1.84+.777*f)
          blade(g,head,d,polar(theta+1.571,1),size*1.347,fold,c,2,0,.23)
        }
        seasonalPart(g,anchor,habit.pairedLeaves,head)
      }
    }
    const radius=i<8?rnd(.743,1.111):0
    if(i<heads){
      const colour=i%3===0?0xcdbde1:i%3===1?0x7870c3:0x8998db
      blossom(g,tip,radius,colour,flowers,level)
    }
  }
}
