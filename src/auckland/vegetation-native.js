// Two common understorey habits. Kiokio has hanging divided fronds
// while kawakawa carries pairs of rounded lobes on each pointed leaf.
import {jitterSeed} from './world.js'
import {between,move,polar,vec,up,cross,tint,limb,blade,spray,axisFor} from './vegetation-geometry.js'

const turn=2.39996323
const side=a=>polar(a+Math.PI*.5,1)

// Use arc length in the planted frame. The upright centre fronds have
// more pinnae than the shorter curling blades underneath. Equal steps
// along the parabola alone leave a large gap at the upright tips.
function kiokioRachis(at,base){
  const path=[base],span=[0]
  for(let i=1;i<=16;i++){
    const p=at(i/16),last=path[i-1]
    span.push(span[i-1]+Math.hypot(.218*(p.x-last.x),.097*(p.y-last.y),.218*(p.z-last.z)))
    path.push(p)
  }
  const length=span.at(-1)
  return {path,length,position:q=>{
    const d=length*q
    let i=1
    while(i<16&&span[i]<d)i++
    return (i-1+(d-span[i-1])/(span[i]-span[i-1]))/16
  }}
}

// Three cross sections catch the rolled edge, the shoulder widens just
// above the join, and a curved narrow cusp extends beyond the roll.
function pinna(g,p,dir,edge,width,fall,col,roll,phase){
  const n=cross(edge,dir)
  let last=g.vertex(p,n,col,.5,0,.583)
  for(const t of [.103,.438,.746]){
    const centre=move(p,dir,t).addScaledVector(fall,t*t)
    const tangent=move(dir,fall,t*2).normalize()
    const side=move(edge,n,roll*t).normalize()
    const up=cross(side,tangent)
    const spread=width*(t<.2?.446:t<.5?.5:.339)
    const first=g.p.length/3
    for(const sign of [-1,1]){
      const ripple=Math.sin(11.31*t+phase+1.361*sign)
      const axis=move(centre,side,sign*spread*(1+.117*ripple))
      axis.addScaledVector(up,.127*width*ripple)
      const normal=move(up,side,sign*.381).addScaledVector(tangent,.159*ripple).normalize()
      g.vertex(axis,normal,col,.5+sign*.5,t,.829+t*.227+.078*ripple)
    }
    if(t<.2)g.i.push(last,first+1,first)
    else g.quad(last,first)
    last=first
  }
  const tip=move(p,dir).add(fall)
  const end=g.vertex(tip,move(n,edge,roll).normalize(),col,.5,1,1.04)
  g.i.push(last,last+1,end)
}

export function kiokio(g,level){
  const roots=jitterSeed(40262),random=jitterSeed(72491)
  if(!level){
    const core=[vec(0,-.787,0),vec(0,.412,0),vec(.012,.644,.053)]
    limb(g,core,[.284,.247,.119],6,tint(0x5d432c))
    for(let i=0;i<8;i++){
      const a=turn*i
      const dir=polar(a,.213,.891+.245*Math.cos(a))
      blade(g,core[1],dir,side(a),.092,vec(0,-.166,0),tint(0x6a7339),4,.226)
    }
  }
  for(let i=0;i<13;i++){
    const a=i*turn+roots(-.29,.31)
    const f=i/12,reach=roots(3.61,4.312)-f*1.989
    const base=polar(a,roots(.013,.189),-.449)
    const axis=polar(a,reach,roots(14.812,16.137)-2.11*f)
    const bow=move(side(a).multiplyScalar(roots(-.771,.719)),up,-14.319+12.42*f)
    const at=t=>move(base,axis,t).addScaledVector(bow,t*t)
    const colour=tint(i===12?0x976449:i===10?0x8e9652:0x507032,roots(.736,1.119)*(.764+.296*f))
    const bend=roots(-.656,.747),curl=roots(-.431,.471),tilt=roots(.154,.437)
    if(level===2){
      if(i%3!==1)blade(g,base,axis,side(a),1.854,bow,colour,3,0)
      continue
    }
    const rib=kiokioRachis(at,base)
    const path=level?rib.path.filter((_,i)=>i%4===0):rib.path
    limb(g,path,path.map((_,j)=>.037-.029*j/(path.length-1)),3,tint(i===12?0x88593b:0x6f6a39,.91))
    const pairs=level?10:Math.min(34,Math.max(21,Math.round(.739*rib.length/.0272)))
    for(let j=0;j<pairs;j++){
      const q=(j+.351)/pairs
      const broad=.234+.748*Math.sin(Math.PI*q)**.433
      const span=broad*(q<.136?.317+4.45*q:.963)*(1-.429*q**4)
      for(const sign of [-1,1]){
        const s=q+((sign>0?.236:0)+random(-.111,.111))/pairs
        const t=rib.position(.202+.746*s)
        const p=at(t),tangent=move(axis,bow,t*2).normalize()
        const edge=side(a).applyAxisAngle(tangent,bend+curl*t)
        const rise=tilt+.413*q+random(-.076,.136)
        const pin=move(edge.clone().multiplyScalar(sign),tangent,rise).normalize()
        const scale=Math.hypot(.218*tangent.x,.097*tangent.y,.218*tangent.z)
        const l=span*random(.687,.934)
        const fall=move(vec(0,-l*random(.046,.25),0),tangent,random(-.082,.107)*l)
        const col=tint(colour,(.688+.376*t)*random(.831,1.17))
        const w=random(.0196,.0263)*(.726+.243*broad)/scale
        if(level)blade(g,p,pin.multiplyScalar(l),tangent,w*3.81,fall,col,2,0)
        else pinna(g,p,pin.multiplyScalar(l),tangent,w,fall,col,
          random(-.327,.412)+.121*sign,random(0,6.283))
      }
    }
    if(!level)blade(g,at(.924),move(axis,bow,1.91).multiplyScalar(.136),side(a),.163,vec(0,-.091,0),colour,4,.216)
  }
}

function heart(g,base,axis,width,colour,level,twist){
  const n=axis.clone().normalize()
  const across=axisFor(n,twist)
  if(level){
    blade(g,base,axis,across,width,vec(0,-.117,0),colour,level===1?3:2,0)
    return
  }
  const normal=cross(across,n)
  // The terminal cusp and two lobes share a folded, tapered midrib.
  const rows=[[0,.24],[.19,.484],[.466,.453],[.798,.216]]
  let previous=0
  const tip=move(base,axis).addScaledVector(up,-.138)
  for(const [t,w] of rows){
    const start=g.p.length/3
    const mid=move(base,axis,t).addScaledVector(up,-.138*t*t)
    for(const sign of [-1,0,1]){
      const p=move(mid,across,sign*w*width)
      if(sign){
        p.addScaledVector(normal,-.151*w*width)
        if(t===0)p.addScaledVector(axis,-.142)
      }
      const shade=(sign?.856:1.077)*(.761+.366*t)
      g.vertex(p,move(normal,across,sign*.261).normalize(),colour,.5+sign*.5,t,shade)
    }
    if(t){g.quad(previous,start);g.quad(previous+1,start+1)}
    previous=start
  }
  const end=g.vertex(tip,normal,colour,.5,1,1.041)
  g.i.push(previous,previous+1,end,previous+1,previous+2,end)
}

export function kawakawa(g,level){
  const random=jitterSeed(82961),leaf=jitterSeed(4713)
  const wood=tint(0x57543a)
  for(let i=0;i<13;i++){
    const f=(i+.331)/13,a=turn*i+random(-.297,.286)
    const base=polar(a,random(.084,.381),-1.017)
    const top=polar(a,3.21-2.741*f*f,random(2.32,3.191)+f*5.882)
    const elbow=move(between(base,top,.442),side(a),random(-.669,.41))
    const mid=move(between(elbow,top,.566),side(a),random(-.457,.359))
    const shade=.522+.521*f
    if(level<2)limb(g,[base,elbow,mid,top],[.09,.061,.043,.018],level?3:5,wood)
    for(let j=0;j<5;j++){
      const q=j/4,d=a+j*turn+.53
      const start=q<=.5?between(elbow,mid,q*2):between(mid,top,2*q-1)
      const end=move(start,polar(d,random(.647,1.021),random(.36,1.597)))
      if(level===2&&j%2||level===1&&j===1)continue
      if(!level)limb(g,[start,end],[.031,.012],3,wood)
      const leaves=[6,4,2][level]
      for(let k=0;k<leaves;k++){
        const young=k===leaves-1&&f>.461
        const angle=d+k*turn
        const p=between(start,end,(k+1)/leaves)
        const axis=polar(angle,1,leaf(-.163,.536)+(young?.434:0)).normalize()
        const rise=move(p,axis,level?0:.216)
        if(!level)limb(g,[p,rise],[.014,.008],3,tint(0x627343))
        const size=leaf(.529,.81)*[1,1.468,2.295][level]
        const col=tint(young?0x6e8b43:0x506d39,shade*leaf(.79,1.297))
        heart(g,rise,axis.multiplyScalar(size),size*.948,col,level,leaf(-.92,.883))
      }
    }
  }
}

// A low, spreading habit. Arching runners carry the small opposite
// leaves almost down to the soil. Each folded spray has a solid centre
// and the closest stems open into individually curved pairs of leaves.
export function creeper(g,photos,level,roots,shoots){
  const rng=jitterSeed(51376),detail=jitterSeed(13748)
  const wood=tint(0x524633)
  for(let i=0;i<17;i++){
    const a=i*turn+rng(-.193,.199)
    const short=i%3===0
    const base=polar(a,rng(.041,.411),-1.472)
    const crest=polar(a,short?.851:1.72,rng(4.351,6.013)+(short?1.279:0))
    const elbow=move(crest,side(a),rng(-.83,.927))
    const end=polar(a+rng(-.228,.259),short?1.913:3.462,rng(.169,2.837)+(short?2.761:0))
    if(!level)limb(g,[base,elbow,end],[.078,.042,.02],3,wood)
    const exposed=rng(.811,1.156)
    for(let j=0;j<4;j++){
      const f=rng(.053,1)
      const centre=between(elbow,end,j===0?.048:j===1?.869:f)
      const tilt=a+turn*j
      const v=polar(tilt,rng(.347,1.12),rng(.229,1.45)).normalize()
      const u=axisFor(v,rng(-1.39,1.43))
      const size=rng(1.241,2.036)
      const bias=rng(.771,1.136)*exposed
      if(j>=[4,2,1][level])continue
      const r=size*[1,1.491,1.963][level]
      const light=.483+.066*centre.y
      const shade=tint(0xd1d296,light*bias)
      spray(photos,centre,u,v,r*1.396,r,shade,1,2-level)
      if(level)continue
      if(!j){
        shoots.push({o:centre,u,v,r,bias,shade:light})
        while(roots.length<photos.p.length)roots.push(centre.x,centre.y,centre.z)
      }else while(roots.length<photos.p.length)roots.push(photos.p[roots.length])
      if(j>1)continue
      const tip=move(centre,v,r*1.147)
      limb(g,[centre,tip],[.029,.011],3,wood)
      for(let k=0;k<4;k++){
        const axis=axisFor(v,k*1.459)
        const p=between(centre,tip,.34+.213*k)
        for(const sign of [-1,1]){
          const d=move(v.clone().multiplyScalar(.31),axis,sign*detail(.193,.411))
          const col=tint(k===3?0x737c3c:0x586430,light*detail(.683,1.289))
          blade(g,p,d,cross(d,v),.23,vec(0,-.071,0),col,3,.163,.27*sign)
        }
      }
    }
  }
}
