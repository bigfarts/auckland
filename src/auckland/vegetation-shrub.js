// Auckland Botanic Gardens: Hedges. Local evergreen references include
// Griselinia littoralis and Pittosporum tenuifolium (NZPCN). The garden
// template is a mixture of broad glossy blades and smaller undulate tips.
// Do not assign species to unlabelled survey records.
import {jitterSeed,clamp,mix} from './world.js'
import {Surface,vec,tint,up,move,polar,tau,between,limb,cross,axisFor,spray,foldedSpray} from './vegetation-geometry.js'
import {blossom} from './vegetation-hydrangea.js'

const turn=2.39996323
const root=vec(0,-.861,0)
const bark=tint(0x534434),branch=tint(0x604a34),bud=tint(0x805e42)

// For ordinary garden shoots keep four samples on each margin and two
// along the midrib. Every retained vertex falls on the same point of
// the finer blade. The two outer pairs round the shoulders at either end.
const stations=[0,.065,.198,.35,.45,.55,.65,.802,.935,1]
const outline=[0,1,3,6,8,9]
const compactOutline=[0,3,7,9]
const facets=[
  0,2,4, 0,4,1, 1,4,3, 2,5,4,
  3,4,7, 3,7,6, 4,5,8, 4,8,7,
  6,7,9, 7,8,10, 9,7,11, 7,10,11
]

// The same growth points support both close and simplified leaves.
// A short grooved petiole runs into the midrib. A reticulated pair
// of margins ripples and curls around the central arch independently.
function leaf(g,socket,o,d,width,c,angle,fall,wave,compact,near){
  const length=d.length(),axis=d.clone().normalize()
  const edge=axisFor(axis,angle)
  const normal=cross(edge,axis)
  const reduced=!near&&!compact,base=g.count
  const samples=compact?compactOutline:reduced?outline:null
  const n=(samples??stations).length-1,sides=compact?1:2
  const curl=wave*.288
  let previous
  for(let i=0;i<=n;i++){
    const t=stations[samples?samples[i]:i],f=Math.PI*t,bow=Math.sin(f)
    const p=move(o,d,t).addScaledVector(normal,length*fall*bow)
    const tangent=move(axis,normal,fall*Math.PI*Math.cos(f)).normalize()
    const lateral=move(edge,normal,curl*t)
    const across=move(lateral,tangent,-lateral.dot(tangent)).normalize()
    const facing=cross(across,tangent)
    const size=width*1.838*Math.sqrt(t*(1-t))*(.86+.319*t)
    const first=g.p.length/3
    const light=.598+.433*Math.sqrt(t)
    // The folded blade starts at the twig. Only its base moves back
    // along the missing petiole, leaving the leaf tip in register.
    if(!i||i===n)g.vertex(!i&&compact?socket:p,facing,c,.5,t,light)
    else for(let j=0;j<=sides;j++){
      if(reduced&&j===1&&(i===1||i===4))continue
      const x=j/sides-.5
      const ripple=wave*Math.sin(t*13.17+x*2.51)
      const pt=move(p,across,size*x*(1+.078*ripple))
      pt.addScaledVector(facing,-size*Math.abs(x)*(.172+.093*ripple))
      const bend=x*(.998+.447*ripple)
      g.vertex(pt,move(facing,across,bend).normalize(),c,x+.5,t,light*(1+.17*x*ripple))
    }
    if(!reduced&&i)for(let j=0;j<sides;j++){
      if(i===1)g.i.push(previous,first+j+1,first+j)
      else if(i===n)g.i.push(previous+j,previous+j+1,first)
      else g.quad(previous+j,first+j)
    }
    previous=first
  }
  if(reduced)for(const index of facets)g.i.push(base+index)
}

// An outer shoot is instanced once per branch. Only its last two
// metres of viewing distance need a three-dimensional section through
// the lamina. Scaled by planted height this resolves 2–7 cm leaves.
export function gardenTip(compact=false,near=false){
  const g=new Surface(),rnd=jitterSeed(93718)
  const wood=(a,b,r,shade,petiole=false)=>{
    // These twigs are a few millimetres wide. Preserve the round
    // profile within arm's reach and a two-sided strip farther back.
    if(!near||petiole||r<.0045){
      const v=b.clone().sub(a).normalize()
      const across=axisFor(v,.467)
      const n=cross(across,v)
      const i=g.vertex(move(a,across,-r),n,shade,-1,0,.754)
      g.vertex(move(a,across,r),n,shade,-1,0,.754)
      // The narrow leaf stem extends under the blade. Taper to a point
      // inside its base so the petiole keeps crossing the attachment.
      if(petiole){
        g.i.push(i,i+1,g.vertex(b,n,shade,-1,1,.894))
        return
      }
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
    const span=reach*rnd(.476,.718)*(compact?1.04:1)
    const tangent=dir.normalize()
    const petiole=move(origin,tangent,.027)
    if(!compact)wood(origin,move(petiole,tangent,.012),.0041,branch,true)
    // Limit the pale flush to new growth. Full light on the last
    // internode does not turn every mature leaf yellow. Retain the
    // deeper green of the parent spray as individual blades resolve.
    const fresh=sun>.939
    const col=fresh?0x607b3c:seq%7===0?0x53693a:seq%3?0x456338:0x455a31
    seq++
    leaf(g,origin,petiole,tangent.multiplyScalar(reach),span,
      tint(col,rnd(.731,1.14)*(.662+.387*sun)),t+rnd(-.64,.647),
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

// The photographed evergreen in the upper left of garden.png forks
// at x=340, well to the left of the 381 px cell centre. Register the
// crease on the woody internode and follow it up into the blade cover.
function gardenJoint(g,level,start){
  const uv=g.uv,dir=uv[start]<uv[start+2]?1:-1
  if(level===2){
    // A single quad has no centre vertex. Keep the middle of the
    // bottom edge over the thicker fork, enough to read in small mips.
    uv[start]=(346-341*dir)/1536
    uv[start+2]=(346+341*dir)/1536
    uv[start+1]=uv[start+3]=1-430/1024
    return
  }
  uv[start+2]=(level?341:340)/1536
  uv[start+3]=1-(level?445:459)/1024
  uv[start+8]=(level?435:396)/1536
}

function foliage(geo,roots,shoots,level,o,u,v,r,box,tone,bias,shade,outer=true,trim=false){
  const color=tint(tone,shade*bias)
  if(!level&&outer){
    shoots.push({o,u,v,r,bias,shade})
  }
  const start=geo.uv.length
  if(trim)foldedSpray(geo,o,u,v,r*((level===2?1.31:1.14)+.104*Math.sin(o.y+o.z)),r,color,box,2-level)
  else spray(geo,o,u,v,r*(box===4?1.216:1.124),r,color,box,2-level)
  if(box===1)gardenJoint(geo,level,start)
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
    cap.y+=Math.max(f,0)**2*[0,.116,.289][level]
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

// Annual trimming leaves short, densely branched old wood below the
// fresh outer growth. Stagger the joins down each leader. Converging
// every twig on the end of a branch leaves a conspicuous bare star.
function hedgeFork(stems,tip,rnd){
  const drop=rnd(.051,.978)
  let nearest=Infinity,base
  for(const [a,b] of stems){
    const u=clamp((tip.y-a.y-drop)/(b.y-a.y),.016,rnd(.841,1))
    const p=between(a,b,u)
    const d=p.distanceToSquared(tip)*rnd(.681,1.193)
    if(d<nearest){nearest=d;base=p}
  }
  return base
}

// The sheltered interior is finer and darker than the outer shoots.
// Retain a small fan at each fork even when the nearby outer leaves
// unfold, so the clipped shell never looks hollow at arm's length.
function hedgeHeart(g,level,roots){
  const rnd=jitterSeed(31451)
  const n=level?19:64
  for(let j=0;j<n;j++){
    const f=(j+.5)/n,angle=turn*j
    const base=polar(angle,rnd(.151,.579),.544+7.971*f)
    const v=polar(angle+rnd(-.54,.53),1,rnd(-.197,.658)).normalize()
    const u=axisFor(v,rnd(-1.126,1.219))
    const r=rnd(1.896,2.89)*(level?1.143:1)
    const c=tint(0xbbc297,rnd(.316,.506)*(.687+.413*f))
    const start=g.uv.length
    spray(g,base,u,v,r*1.17,r,c,1,1)
    gardenJoint(g,1,start)
    if(!level)while(roots.length<g.p.length){
      const i=roots.length
      roots.push(mix(base.x,g.p[i],.69),mix(base.y,g.p[i+1],.69),mix(base.z,g.p[i+2],.69))
    }
  }
}

// Fresh shoots emerge below the old pruning line. Crossed fans
// fill the underside in side views, with a few live growing tips
// against the footway. A short stool feeds three principal stems.
function regrowth(g,photos,level,roots,shoots,foot){
  const forks=[vec(-.27,.824,-5.761),vec(.428,.663,-5.54),vec(.016,1.28,-5.281)]
  if(!level)for(const fork of forks)twig(g,foot,fork,.131)
  const rnd=jitterSeed(33151),count=[26,9,4][level]
  for(let j=0;j<count;j++){
    const f=(j+.284)/count,phi=j*turn
    const a=vec(.936*Math.sin(phi),.342+3.09*f,-4.25-.371*Math.cos(phi))
    const v=vec(Math.sin(phi)*.67,.379+f,-.33-.407*Math.cos(phi)).normalize()
    const u=axisFor(v,rnd(-1.33,1.427))
    if(!level)twig(g,forks[j%3],a,.046)
    const radius=rnd(1.334,1.656)*[1,1.763,2.121][level]
    foliage(photos,roots,shoots,level,a,u,v,radius,1,0xd9e6c3,rnd(.825,1.045),.641+.122*f,j%3!==0)
  }
  return forks
}

// Grow in the open spaces around all four faces. A regular spiral
// projected onto a clipped row leaves a repeating diagonal lattice.
// Reuse the same leading shoots at each resolution of this template.
function hedgeShoots(count){
  const rnd=jitterSeed(807224),points=[]
  for(let i=0;i<count;i++){
    let best=-1,t,f
    for(let k=0;k<8;k++){
      const a=rnd(0,4),y=rnd()
      let gap=Infinity
      for(const p of points){
        const d=Math.abs(a-p.t)
        gap=Math.min(gap,Math.min(d,4-d)**2+((y-p.f)*1.12)**2)
      }
      if(gap>best){best=gap;t=a;f=y}
    }
    points.push({t,f})
  }
  return points
}

// The close blades on a shoot unfold inside a tapered volume, wider
// at the base than the leader. Set back the twig itself where the
// growing tips would reach into a gate, before attaching either mesh.
function hedgeSetback(tip,v,r){
  for(const axis of ['x','z']){
    const d=Math.abs(v[axis]),w=Math.sqrt(Math.max(0,1-d*d))
    const limit=4.13-r*Math.max(.58*w+.012,1.07*d+.322*w)
    tip[axis]=clamp(tip[axis],-limit,limit)
  }
}

// Let fresh leaves roll just past the pruning line without flattening
// every outside vertex onto one plane. A rounded corner eases into the
// narrower crown. Keep the widest spread inside the surveyed clearance.
function soften(value,limit,span){
  const d=value-limit+span
  return d>0?limit-span*span/(span+d):value
}
function hedgeClip(p,i){
  const x=p[i],y=p[i+1],z=p[i+2]
  const r=(x**6+z**6)**(1/6)
  const top=clamp((y-7.7)*.385,0,1)
  const cut=4.087+.054*Math.sin(x*.75+z*1.87+y*1.28)-.317*top*top
  const scale=r?soften(r,cut,.473)/r:1
  p[i]=x*scale
  p[i+2]=z*scale
  const crest=10.274+.134*Math.sin(x*1.42-z*.56)+.105*Math.cos(z*1.25+x*.61)
  p[i+1]=y<0?-soften(-y,.95,.65):soften(y,crest-.53*clamp((r-2.46)*.527,0,1)**2,.38)
}

// A distant cutout spans many overlapping leaves. Bend its shading
// normals toward the surface they cover so the entire photograph
// does not flash in unison. Keep the two sides of the fold opposed.
function hedgeFacing({p,n},i){
  const x=p[i]/4,y=(p[i+1]-4.34)/5.24,z=p[i+2]/4
  const a=x*x*x,b=y*y*y,c=z*z*z
  const d=(a*n[i]+b*n[i+1]+c*n[i+2])*1.87/(.104+a*a+b*b+c*c)
  const u=n[i]+a*d,v=n[i+1]+b*d,w=n[i+2]+c*d
  const scale=127/Math.hypot(u,v,w)
  n[i]=Math.round(scale*u)
  n[i+1]=Math.round(scale*v)
  n[i+2]=Math.round(scale*w)
}

export function shrub(g,photos,form,level,roots,shoots){
  const trim=form==='hedge',flower=form==='flowers',scrub=form==='scrub'
  // Ordinary multi-stem shrubs also branch along their leaders. Avoid
  // radiating every outer twig from just twelve points inside the crown.
  const branching=trim||form==='shrub'
  // Repeatedly pruning only the driveway face leaves a rounded mass
  // over the garden. Bend the lower stems back to the surveyed root.
  const offset=form==='sideShrub'?6.49:0
  const foot=offset?move(root,vec(0,0,-offset)):root
  const forks=offset&&regrowth(g,photos,level,roots,shoots,foot)
  const rnd=jitterSeed(trim?45216:flower?34162:scrub?7382:35593)
  const count=(trim?[145,51,24]:scrub?[119,45,19]:[103,41,16])[level]
  const center=vec(0,4.69,0),tone=scrub?0xd7ddc6:0xe2edcd
  // At distance one photograph spans several shoots. Put the leading
  // leaves, rather than the transparent corners, on the pruning line.
  // hedgeClip still sets the surveyed crest, width and ground clearance.
  const crownLift=trim?[0,.24,2.45][level]:[0,.239,1.38][level]
  const sideRise=[8.481,8.643,9.46][level]
  const row=Math.round(Math.sqrt(count*.246)),sideCount=count-row*row
  const sides=trim&&hedgeShoots(sideCount)
  const R=trim?3.712:scrub?4.781:4.51
  const core=[],stems=[],fork=jitterSeed(37543)
  for(let j=0;j<12;j++){
    const a=turn*j,t=(j+.173)/12
    const elbow=polar(a,.462+t*.037,.843+t*1.214)
    if(offset){
      elbow.z-=offset*.483
      elbow.y+=.539
    }
    const top=polar(a,(1-t)*1.512+.369,1.837+t*(trim?6.794:5.486))
    if(!level&&branching)stems.push([elbow,top])
    core.push(top)
    if(!level){
      twig(g,offset?forks[j%3]:foot,elbow,offset?.082:.129)
      twig(g,elbow,top,.074)
    }
  }
  if(trim&&level<2)hedgeHeart(photos,level,roots)
  else if(level<2)interior(photos,level,roots,shoots,center,3.83,level?9:38,37432)
  for(let j=0;j<count;j++){
    let end,v
    const r=rnd(1.739,2.417)*(scrub?1.18:1)*[1,1.652,2.29][level]
    if(trim&&j>=sideCount){
      const k=j-sideCount
      const x=((k%row+rnd(.094,.909))/row-.5)*6.846
      const z=((Math.floor(k/row)+rnd(.103,.903))/row-.5)*6.862
      const rim=Math.max(0,Math.hypot(x,z)-2.56)
      end=vec(x,9.941+rnd(-.245,.206)-.24*rim*rim+crownLift,z)
      v=polar(k*turn,rnd(.121,.619),1).normalize()
    }else if(trim){
      const {t,f}=sides[j],side=Math.floor(t)
      const a=side*tau/4+Math.atan(2*(t-side)-1)+rnd(-.072,.076)
      const shape=(Math.sin(a)**6+Math.cos(a)**6)**(-1/6)
      const radius=R*shape*rnd(.912,1.055)*(1.045-.083*f)
      end=polar(a,radius,.907+f*sideRise+rnd(-.151,.13))
      v=polar(a+rnd(-1.186,1.19),1.079-.564*f,
        .389+.463*f+rnd(-.342,.312)).normalize()
    }else if(scrub){
      // Wild scrub has a few taller leaders with sprays at their sides.
      // Group the outer tips around these branches, leaving gaps between
      // adjacent heads and arching the lowest stems back towards soil.
      const f=(j+.516)/count,a=turn*j+rnd(-.167,.152)
      const head=Math.sin(a*3+.43*f),arm=Math.cos(a*5-1.26*f)
      const reach=.8+.16*head+.121*arm
      const width=R*Math.sqrt(Math.max(.082,1-(f-.284)**2*1.883))
      const y=.96+f*(7.44+1.261*head+.845*Math.sin(a+.26))+rnd(-.437,.396)
      end=polar(a-.147*arm,width*reach*rnd(.946,1.12),y)
      end.x+=1.431*f*f
      end.z-=.828*f
      v=polar(a+rnd(-.517,.603),1.21-.669*f,
        -.347+1.517*f+.228*arm+rnd(-.281,.26)).normalize()
    }else{
      const f=(j+.516)/count,a=turn*j+rnd(-.113,.151)
      const m=Math.sqrt(Math.max(.01,1-Math.pow((f-.386)*1.61,2)))
      let reach=R*m*rnd(.793,1.042)
      let y=1.302+f*8.713+rnd(-.173,.181)+f*f*crownLift,azimuth=a
      if(form==='shrub'){
        // The measured upper shoulders stay broad, with groups of outer
        // shoots at different heights. Let lower leaders spread further
        // while the upright forks rise inside the same clearance envelope.
        const arm=Math.sin(4*a-1.7*f),leader=.623*Math.cos(3*a+.46*f)+.377*arm
        const band=4*f*(1-f)
        reach*=1+band*(.153+.173*leader)-.159*(1-leader)*(1-f)
        y+=band*(.593-.586*leader)
        // A coarser photograph covers several sprays. Lift its visible
        // middle, keeping lower shoots down and the tips on the same crest.
        if(level){
          reach*=1+.101*level*band
          y+=.94*level*band*clamp((f-.21)*4.5,0,1)
        }else azimuth-=.143*arm
      }
      end=polar(azimuth,reach,y)
      v=polar(a+rnd(-.587,.584),1.079-.564*f,
        .174+1.023*f+rnd(-.284,.182)).normalize()
    }
    const u=axisFor(v,rnd(-1.52,1.524))
    const tip=move(end,v,-r*.959)
    const shade=.482+.0534*Math.min(10.17,end.y),bias=rnd(.759,1.123)
    if(!level&&branching){
      if(trim)hedgeSetback(tip,v,r)
      const base=hedgeFork(stems,tip,fork)
      twig(g,base,tip,trim?fork(.023,.038):fork(.027,.044))
    }else if(!level){
      let base=core[0]
      for(const point of core)if(tip.distanceToSquared(point)<tip.distanceToSquared(base))base=point
      twig(g,base,tip,.045)
    }
    foliage(photos,roots,shoots,level,tip,u,v,r,1,tone,bias,shade,true,trim)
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
      hedgeClip(photos.p,i)
      hedgeFacing(photos,i)
      continue
    }
    // Turn the outer corners of broad distant sprays back inside the
    // rounded crown. Their shoulders must also clear the side gate.
    const broad=level&&form==='shrub'
    const y=broad?Math.min(10.12,photos.p[i+1]):photos.p[i+1]
    const shoulder=broad||level===2&&!scrub?Math.max(0,y-5.96):0
    const limit=scrub?6.71:(broad?6.107:6.281)-shoulder*(.35+.135*shoulder)
    const scale=Math.max(1,Math.hypot(photos.p[i],photos.p[i+2])/limit)
    photos.p[i]/=scale
    photos.p[i+2]/=scale
    photos.p[i+1]=Math.min(photos.p[i+1],10.117+.142*Math.cos(photos.p[i+2]*1.812))
  }
  if(offset){
    for(const data of [g.p,photos.p,roots])
      for(let i=2;i<data.length;i+=3)data[i]+=offset
    for(const {o} of shoots)o.z+=offset
  }
}
