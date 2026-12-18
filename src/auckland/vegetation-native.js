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

// Two cross sections catch the rolled edge, the shoulder widens just
// above the join, and a curved narrow cusp extends beyond the roll.
function pinna(g,p,dir,edge,width,fall,col,roll,phase){
  const n=cross(edge,dir)
  let last=g.vertex(p,n,col,.5,0,.583)
  for(const t of [.145,.603]){
    const centre=move(p,dir,t).addScaledVector(fall,t*t)
    const tangent=move(dir,fall,t*2).normalize()
    const side=move(edge,n,roll*t).normalize()
    const up=cross(side,tangent)
    const spread=width*(t<.2?.481:.467)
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

// The middle model is still a complete frond. Staggered triangles
// share the line of the rachis: no detached leaflets and no open
// holes between leaflet bases as the wind flexes the stalk. Keep the
// bend of the terminal pinnae and the spacing of the longer fronds.
function feather(g,base,axis,bow,angle,rib,bend,curl,tilt,colour,random){
  const n=Math.max(8,Math.min(13,Math.round(rib.length*11.42)))
  const lateral=side(angle),stalk=tint(0x5b5231,.71)
  const foot=move(base,axis,rib.position(.196))
  foot.addScaledVector(bow,rib.position(.196)**2)
  const along=foot.clone().sub(base)
  blade(g,base,along,lateral,.085,vec(),stalk,2,0)
  let last
  for(let j=0;j<=n;j++){
    const f=j/n,t=rib.position(.196+.804*f)
    const p=move(base,axis,t).addScaledVector(bow,t*t)
    const tangent=move(axis,bow,t*2).normalize()
    const edge=lateral.clone().applyAxisAngle(tangent,bend+curl*t)
    const normal=cross(edge,tangent)
    const k=g.vertex(p,normal,colour,.5,j%2,(.54+.39*f)*random(.88,1.19))
    if(j){
      const q=(j-.5)/n
      const span=(.234+.748*Math.sin(Math.PI*q)**.433)*(1-.48*q**4)
      for(const sign of [-1,1]){
        const reach=span*random(.731,1.062)
        const tip=move(p,edge,sign*reach).addScaledVector(tangent,(tilt+.271*q-.212)*reach)
        tip.y-=reach*random(.06,.28)
        const n=move(normal,edge,.226*sign).normalize()
        const i=g.vertex(tip,n,colour,sign<0?0:1,.713,(.71+.447*f)*random(.78,1.171))
        if(sign<0)g.i.push(last,k,i)
        else g.i.push(last,i,k)
      }
    }
    last=k
  }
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
    if(level){
      feather(g,base,axis,bow,a,rib,bend,curl,tilt,colour,random)
      continue
    }
    // Eight short joints replace the old sixteen. Snap each pinna to
    // the interpolated segment so a curling edge never floats clear.
    const path=rib.path.filter((_,i)=>!(i%2))
    limb(g,path,path.map((_,j)=>.037-.029*j/(path.length-1)),3,tint(i===12?0x88593b:0x6f6a39,.91))
    const pairs=Math.min(34,Math.max(21,Math.round(.739*rib.length/.0272)))
    for(let j=0;j<pairs;j++){
      const q=(j+.351)/pairs
      const broad=.234+.748*Math.sin(Math.PI*q)**.433
      const span=broad*(q<.136?.317+4.45*q:.963)*(1-.429*q**4)
      for(const sign of [-1,1]){
        const s=q+((sign>0?.236:0)+random(-.111,.111))/pairs
        const t=rib.position(.202+.746*s)
        const k=Math.floor(t*8)
        const p=between(path[k],path[k+1],t*8-k),tangent=move(axis,bow,t*2).normalize()
        const edge=side(a).applyAxisAngle(tangent,bend+curl*t)
        const rise=tilt+.413*q+random(-.076,.136)
        const pin=move(edge.clone().multiplyScalar(sign),tangent,rise).normalize()
        const scale=Math.hypot(.218*tangent.x,.097*tangent.y,.218*tangent.z)
        const l=span*random(.687,.934)
        const fall=move(vec(0,-l*random(.046,.25),0),tangent,random(-.082,.107)*l)
        const col=tint(colour,(.688+.376*t)*random(.831,1.17))
        const w=random(.0196,.0263)*(.726+.243*broad)/scale
        pinna(g,p,pin.multiplyScalar(l),tangent,w,fall,col,
          random(-.327,.412)+.121*sign,random(0,6.283))
      }
    }
    blade(g,at(.924),move(axis,bow,1.91).multiplyScalar(.136),side(a),.163,vec(0,-.091,0),colour,4,.216)
  }
}

// The leaf of kawakawa (Piper excelsum) is cordate with paired
// shoulders, a tapered cusp and radiating veins. One folded fan retains
// all three boundaries without invisible rows of faces inside the blade.
// The signed offset in UV.y selects bite marks. Retain the usual
// midrib and colour coordinates for the folded surface and wet sheen.
const outline=[[0,0],[-.137,-.266],[.159,-.476],[.542,-.436],[1,0],
  [.542,.436],[.159,.476],[-.137,.266]]
function heart(g,base,axis,width,colour,level,twist,marks){
  const n=axis.clone().normalize()
  const across=axisFor(n,twist),normal=cross(across,n)
  if(level){
    const point=move(base,axis,.344)
    const tip=move(base,axis)
    tip.y-=.142
    const first=g.vertex(base,normal,colour,.5,0,.661)
    for(const side of [-1,1]){
      const out=move(point,across,width*side*(level===1?.479:.413))
      out.y-=.064
      g.vertex(out,move(normal,across,.346*side).normalize(),colour,.5+.5*side,.334,.827)
    }
    g.vertex(tip,normal,colour,.5,1,1.067)
    g.i.push(first,first+2,first+1,first+1,first+2,first+3)
    return
  }
  const origin=move(base,axis,.362)
  origin.y-=.011
  const k=g.vertex(origin,normal,colour,.5,marks+.362,1.069)
  for(let i=0;i<8;i++){
    const [t,w]=outline[i]
    const p=move(base,axis,t).addScaledVector(across,w*width)
    p.addScaledVector(normal,-.261*Math.abs(w)*width)
    p.y-=.148*t*t
    const edge=move(normal,across,.873*w).addScaledVector(n,.247*t).normalize()
    g.vertex(p,edge,colour,.5+w,marks+t,.734+.273*t+.078*Math.sin(i+marks))
    g.i.push(k,k+1+(i+1)%8,k+1+i)
  }
}

// Even tiny petioles need to meet both the twig and the blade. A
// ribbon along the two-sided leaf is enough at this width.
function stalk(g,from,to,angle){
  const colour=tint(0x5e713a)
  const across=side(angle)
  const normal=cross(across,to.clone().sub(from))
  const i=g.vertex(move(from,across,-.017),normal,colour,-1,0,.584)
  g.vertex(move(from,across,.017),normal,colour,-1,0,.616)
  g.vertex(move(to,across,-.01),normal,colour,-1,.92,.872)
  g.vertex(move(to,across,.01),normal,colour,-1,.92,.862)
  g.quad(i,i+2)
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
        if(!level)stalk(g,p,rise,angle)
        const size=leaf(.529,.81)*[1,1.468,2.295][level]
        const col=tint(young?0x6e8b43:0x506d39,shade*leaf(.79,1.297))
        const marks=young?-8:-8-2*((i*7+j*11+k*3)%16)
        heart(g,rise,axis.multiplyScalar(size),size*.948,col,level,leaf(-.92,.883),marks)
      }
    }
  }
}

// Low runners root at the outer end of each arch. A common, measured
// tangent plane fitted by matFit follows the contour of the slope.
// Close leaves retain a short petiole and roll around the runner.
export function creeper(g,photos,level,roots,shoots){
  const rng=jitterSeed(51376),detail=jitterSeed(13748)
  const wood=tint(0x50442e)
  for(let i=0;i<17;i++){
    const a=i*turn+rng(-.193,.199)
    const short=i%3===0
    const base=polar(a,rng(.041,.411),-1.472)
    const crest=polar(a,short?.851:1.641,rng(4.159,5.877)+(short?1.319:0))
    const elbow=move(crest,side(a),rng(-.83,.927))
    const end=polar(a+rng(-.228,.259),short?2.13:3.361,rng(.421,1.964)+(short?2.191:0))
    const knuckle=move(between(elbow,end,.561),side(a),.429*Math.cos(a*2))
    knuckle.y+=.417
    const node=move(end,polar(a,.17,-end.y-.918))
    if(!level)limb(g,[base,elbow,knuckle,end,node],[.092,.067,.043,.038,.019],3,wood)
    const exposed=rng(.811,1.156)
    for(let j=0;j<4;j++){
      const f=rng(.053,1)
      const centre=j===0?elbow:j===1?between(knuckle,end,.614):j===2?between(elbow,knuckle,f):end
      const tilt=j===3?a+.917*Math.sin(i*17.63):a+turn*j
      const v=polar(tilt,rng(.347,1.12),rng(.229,1.45)).normalize()
      const u=axisFor(v,rng(-1.39,1.43))
      const size=rng(1.241,2.036)
      const bias=rng(.771,1.136)*exposed
      if(j>=[4,2,1][level])continue
      const r=size*[1,1.384,1.938][level]
      const light=.538+.059*centre.y
      const shade=tint(0xbfc39a,light*bias)
      if(level){
        spray(photos,centre,u,v,r*1.39,r,shade,1,2-level)
        continue
      }
      // Retire the largest centre sprays as their geometric shoots
      // appear. The lower sprays stay within the small leaf clusters.
      if(j<3){
        const run=r*(j?.694:1),width=r*(j?1.051:1.342)
        spray(photos,centre,u,v,width,run,shade,1,2)
        const preserve=j?.386:0
        while(roots.length<photos.p.length){
          const k=roots.length
          roots.push(centre.x+(photos.p[k]-centre.x)*preserve,
            centre.y+(photos.p[k+1]-centre.y)*preserve,centre.z+(photos.p[k+2]-centre.z)*preserve)
        }
      }
      if(!j){
        shoots.push({o:centre,u,v,r,bias,shade:light})
        continue
      }
      const tip=move(centre,v,r*(j===3?.834:.938))
      const branch=between(centre,tip,.527)
      branch.y+=.147
      limb(g,[centre,branch,tip],[.041,.027,.012],3,wood)
      const pairCount=j===3?3:4
      for(let k=0;k<pairCount;k++){
        const along=(k+.681)/pairCount
        const p=along<.527?between(centre,branch,along/.527):between(branch,tip,(along-.527)/.473)
        const axis=axisFor(v,k*1.459)
        for(const sign of [-1,1]){
          const d=move(v.clone().multiplyScalar(.278),axis,sign*detail(.281,.571))
          d.y+=detail(.054,.246)
          const colour=tint(k===pairCount-1?0x72883b:0x476134,light*detail(.702,1.243))
          const fall=vec(0,-detail(.132,.339),0)
          blade(g,p,d,cross(d,v),detail(.284,.409),fall,colour,2,.208,.27*sign)
        }
      }
    }
  }
}
