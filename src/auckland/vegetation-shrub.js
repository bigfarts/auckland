// Auckland Botanic Gardens: Hedges. Local evergreen references include
// Griselinia littoralis and Pittosporum tenuifolium (NZPCN). The garden
// template is a mixture of broad glossy blades and smaller undulate tips.
// Do not assign species to unlabelled survey records.
import {jitterSeed,clamp,mix} from './world.js'
import {Surface,vec,tint,up,move,polar,tau,between,limb,cross,axisFor,spray} from './vegetation-geometry.js'
import {blossom} from './vegetation-hydrangea.js'

const turn=2.39996323
const root=vec(0,-.861,0)
const bark=tint(0x534434),branch=tint(0x604a34),bud=tint(0x805e42)

// The same growth points support both close and simplified leaves.
// A short grooved petiole runs into the midrib. A reticulated pair
// of margins ripples and curls around the central arch independently.
function leaf(g,o,d,width,c,angle,fall,wave,compact,near){
  const length=d.length(),axis=d.clone().normalize()
  const edge=axisFor(axis,angle)
  const normal=cross(edge,axis)
  const n=compact?3:near?9:5,sides=compact?1:2
  const curl=wave*.288
  let previous
  for(let i=0;i<=n;i++){
    const t=i/n,f=Math.PI*t,bow=Math.sin(f)
    const p=move(o,d,t).addScaledVector(normal,length*fall*bow)
    const tangent=move(axis,normal,fall*Math.PI*Math.cos(f)).normalize()
    const lateral=move(edge,normal,curl*t)
    const across=move(lateral,tangent,-lateral.dot(tangent)).normalize()
    const facing=cross(across,tangent)
    const size=width*Math.pow(bow,.612)*(.86+.319*t)
    const first=g.p.length/3
    const light=.623+.437*Math.sqrt(t)
    if(!i||i===n)g.vertex(p,facing,c,.5,t,light)
    else for(let j=0;j<=sides;j++){
      const x=j/sides-.5
      const ripple=wave*Math.sin(t*13.17+x*2.51)
      const pt=move(p,across,size*x*(1+.078*ripple))
      pt.addScaledVector(facing,-size*Math.abs(x)*(.172+.093*ripple))
      g.vertex(pt,move(facing,across,x*(.72+.37*ripple)).normalize(),c,x+.5,t,light)
    }
    if(i)for(let j=0;j<sides;j++){
      if(i===1)g.i.push(previous,first+j+1,first+j)
      else if(i===n)g.i.push(previous+j,previous+j+1,first)
      else g.quad(previous+j,first+j)
    }
    previous=first
  }
}

// An outer shoot is instanced once per branch. Only its last two
// metres of viewing distance need a three-dimensional section through
// the lamina. Scaled by planted height this resolves 2–7 cm leaves.
export function gardenTip(compact=false,near=false){
  const g=new Surface(),rnd=jitterSeed(93718)
  const wood=(a,b,r,shade)=>{
    if(compact||r<.0045){
      const v=b.clone().sub(a).normalize()
      const across=axisFor(v,.467)
      const n=cross(across,v)
      const i=g.vertex(move(a,across,-r),n,shade,-1,0,.754)
      g.vertex(move(a,across,r),n,shade,-1,0,.754)
      g.vertex(move(b,across,-r*.72),n,shade,-1,1,.894)
      g.vertex(move(b,across,r*.72),n,shade,-1,1,.894)
      g.quad(i,i+2)
    }else{
      const k=g.uv.length
      limb(g,[a,b],[r,.678*r],3,shade)
      g.uv.fill(-1,k)
    }
  }
  let prior=vec(),seq=0
  const grow=(origin,dir,t,sun)=>{
    const reach=rnd(.13,.218)*(.996+.028*sun)
    const span=reach*rnd(.476,.718)*(compact?1.157:1)
    const tangent=dir.normalize()
    const petiole=move(origin,tangent,.027)
    if(!compact)wood(origin,move(petiole,tangent,.012),.0041,branch)
    const col=seq++%7===0?0x769044:sun>.892?0x72893d:seq%3?0x4d6e3c:0x536536
    leaf(g,compact?origin:petiole,tangent.multiplyScalar(reach),span,
      tint(col,rnd(.73,1.211)*(.628+.47*sun)),t+rnd(-.64,.647),
      rnd(-.125,.149),rnd(-.886,.967),compact,near)
  }
  for(let j=0;j<8;j++){
    const f=(j+1)/8,a=.447+j*turn
    const joint=polar(f*6.13,.039,.864*f)
    wood(prior,joint,.0096-.0062*f,j<5?bark:bud)
    const end=move(joint,polar(a,.284-.153*f,rnd(.031,.118)))
    wood(joint,end,.0068-.0023*f,j<4?branch:bud)
    for(let k=0;k<3;k++){
      const t=.214+k*.389
      const b=a+(k===2?.072:k?1.301:-1.412)
      grow(between(joint,end,t),polar(b,rnd(.709,1.331),rnd(-.419,.834)),k&1?.66:-.224,.24+.552*f+.197*t)
    }
    grow(joint,polar(a-2.019,.79,rnd(.311,1.286)),.126,.194+.761*f)
    prior=joint
  }
  return g.geometry()
}

function foliage(geo,roots,shoots,level,o,u,v,r,box,tone,bias,shade,outer=true){
  const color=tint(tone,shade*bias)
  if(!level&&outer){
    shoots.push({o,u,v,r,bias,shade})
  }
  spray(geo,o,u,v,r*(box===4?1.216:1.124),r,color,box,2-level)
  // Shrink a sheltered fan around its own stem near the lens. Anchoring
  // each corner separately would leave a flat sheet across the view.
  if(!level)while(roots.length<geo.p.length)roots.push(o.x,o.y,o.z)
}

function twig(g,p,q,size=.038){
  const k=g.uv.length
  if(p.distanceToSquared(q)<.001)return
  limb(g,[p,q],[size,size*.473],3,branch)
  g.uv.fill(-1,k)
}

// Sheltered branch fans and the dark crotches between them carry
// foliage right through the volume, even when the near tips unfold.
function interior(geo,level,roots,shoots,origin,radius,n,seed){
  const rnd=jitterSeed(seed)
  for(let i=0;i<n;i++){
    const f=(i+.5)/n,angle=i*turn
    const dir=polar(angle,Math.sqrt(4*f*(1-f)),2*f-1)
    const p=move(origin,dir,radius*rnd(.11,.329))
    const v=move(dir,up,.228).normalize(),u=axisFor(v,rnd(-1.57,1.57))
    const size=radius*rnd(.75,.957)
    foliage(geo,roots,shoots,level,p,u,v,size,1,0xdbe4c6,rnd(.623,.91),.424+.278*f,false)
  }
}

function prunedTrunk(g,level){
  const stem=[root,vec(),vec(.078,1.781,.071),vec(.107,4.946,.081)]
  limb(g,stem,[.37,.259,.176,.074],[12,7,4][level],tint(0x876d53),{
    steps:[4,2,1][level],root:true,phase:1.721
  })
}

export function clipped(g,bark,photos,level,roots,shoots){
  prunedTrunk(bark,level)
  const rnd=jitterSeed(75377),ctr=vec(.107,5.883,.081)
  const colour=0xe7edd1
  const n=[162,76,34][level]
  if(level<2)interior(photos,level,roots,shoots,ctr,3.118,level?13:47,3949)
  if(!level)for(let j=0;j<12;j++){
    const a=j*turn
    const base=vec(.089,1.958+j*.171,.072)
    const elbow=polar(a,1.241,3.371+j*.197)
    const end=polar(a+.139,1.874,4.731+j*.191)
    limb(bark,[base,elbow,end],[.106,.072,.035],5,branch,{steps:2})
  }
  for(let j=0;j<n;j++){
    const t=(j+.5)/n,f=t*2-1
    const a=j*turn+rnd(-.119,.114)
    const dir=polar(a,Math.sqrt(1-f*f),f)
    const cap=move(ctr,dir,rnd(3.926,4.122))
    const v=move(dir,up,.518).normalize()
    const u=axisFor(v,rnd(-1.49,1.49))
    const r=rnd(1.712,2.152)*[1,1.51,1.951][level]
    const o=move(cap,v,-.98*r)
    const bias=rnd(.812,1.132),shade=.528+.422*t
    foliage(photos,roots,shoots,level,o,u,v,r,1,colour,bias,shade)
    if(!level){
      const base=move(ctr,dir,.88)
      twig(g,base,o,.041)
    }
  }
}

// Shape the tips first; for trimmed rows apply the cut in the local
// frame of the lot boundary. For a domed scrub clump vary shoot length
// and lean appreciably with height rather than piling up radial cards.
export function shrub(g,photos,form,level,roots,shoots){
  const trim=form==='hedge',flower=form==='flowers',scrub=form==='scrub'
  const rnd=jitterSeed(trim?45216:flower?34162:scrub?7382:35593)
  const count=(trim?[145,51,24]:scrub?[119,45,19]:[103,41,16])[level]
  const center=vec(0,4.69,0),tone=scrub?0xd7ddc6:0xe2edcd
  const row=Math.round(Math.sqrt(count*.246)),sideCount=count-row*row
  const R=trim?3.712:scrub?4.781:4.51
  const core=[]
  for(let j=0;j<12;j++){
    const a=turn*j,t=(j+.173)/12
    const elbow=polar(a,.462+t*.037,.843+t*1.214)
    const top=polar(a,(1-t)*1.512+.369,1.837+t*5.486)
    core.push(top)
    if(!level){
      twig(g,root,elbow,.129)
      twig(g,elbow,top,.074)
    }
  }
  if(level<2)interior(photos,level,roots,shoots,center,trim?3.495:3.83,level?9:38,37432)
  for(let j=0;j<count;j++){
    let end,v
    const r=rnd(1.739,2.417)*(scrub?1.18:1)*[1,1.652,2.29][level]
    if(trim&&j>=sideCount){
      const k=j-sideCount
      const x=((k%row+rnd(.271,.719))/row-.5)*6.846
      const z=((Math.floor(k/row)+rnd(.27,.735))/row-.5)*6.862
      end=vec(x,9.993+rnd(-.166,.094),z)
      v=polar(k*turn,rnd(.139,.551),1).normalize()
    }else{
      const f=(j+.516)/(trim?sideCount:count)
      const a=turn*j+rnd(-.113,.151)
      const nz=trim?.556:1.023
      const m=trim?Math.pow(Math.abs(Math.sin(a))**8+Math.abs(Math.cos(a))**8,-.125):
        Math.sqrt(Math.max(.01,1-Math.pow((f-.386)*1.61,2)))
      const radius=R*m*rnd(trim?.931:.793,1.042)
      const y=trim?1.423+f*7.995:1.302+f*8.713
      end=polar(a,radius,y+rnd(-.173,.181))
      v=polar(a+rnd(-.587,.584),1.079-.564*f,
        (trim?.276:.174)+nz*f+rnd(-.284,.182)).normalize()
    }
    const u=axisFor(v,rnd(-1.52,1.524))
    const tip=move(end,v,-r*.959)
    const shade=.482+.0534*end.y,bias=rnd(.759,1.123)
    if(!level){
      let base=core[0]
      for(const point of core)if(tip.distanceToSquared(point)<tip.distanceToSquared(base))base=point
      twig(g,base,tip,.045)
    }
    foliage(photos,roots,shoots,level,tip,u,v,r,1,tone,bias,shade)
  }
  if(flower){
    // An atlas of summer flowers would remain blue well into winter.
    // Keep the same live heads on the reduced sprays, with fewer florets.
    const petals=jitterSeed(26081),layout=jitterSeed(97645)
    for(let i=0;i<[13,10,6][level];i++){
      const a=i*turn+.34,y=layout(6.916,9.744)
      const stem=polar(a,(10.243-y)*1.184,y)
      if(!level)twig(g,core[i%12],stem,.051)
      blossom(g,stem,layout(.593,.904)*[1,1.067,1.136][level],
        [0xadaeda,0x90a3d4,0xc5cada][i%3],petals,level)
    }
  }
  // Do not let the reduced-detail sprays, which span several small
  // shoots, extend into a path that was clear at walking distance.
  for(let i=0;i<photos.p.length;i+=3){
    if(trim){
      const edge=4.033+.102*Math.sin(photos.p[i+1]*2.153)
      photos.p[i]=clamp(photos.p[i],-edge,edge)
      photos.p[i+2]=clamp(photos.p[i+2],-edge,edge)
    }else{
      const scale=Math.max(1,Math.hypot(photos.p[i],photos.p[i+2])/(scrub?6.71:6.281))
      photos.p[i]/=scale
      photos.p[i+2]/=scale
    }
    photos.p[i+1]=Math.min(photos.p[i+1],10.117+.142*Math.cos(photos.p[i+2]*1.812))
  }
}
