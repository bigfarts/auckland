import {clipped,shrub} from './vegetation-shrub.js'
import {tussock} from './vegetation-tussock.js'
import {agapanthus} from './vegetation-agapanthus.js'
import {standard} from './vegetation-standards.js'
import {gardenBedding,beddingPlant,uprightCypress} from './vegetation-bedding.js'
import {pukio,raupo} from './vegetation-reeds.js'
import * as T from '../../vendor/three/three.module.js'
import {harakeke} from './vegetation-harakeke.js'
import {treeFern} from './vegetation-fern.js'
import {manawa} from './vegetation-manawa.js'
import {karamu,horoeka,astelia} from './vegetation-underleaf.js'
import {scoria} from './vegetation-scoria.js'
import {kiokio,kawakawa,creeper} from './vegetation-native.js'
import {Surface,between,move,polar,vec,up,cross,tint,limb,blade,axisFor} from './vegetation-geometry.js'
import {jitterSeed,clamp,mix} from './world.js'

// Species with fronds, strap leaves or low, many-stemmed crowns use the
// same metre profile as the forest library. They keep their own silhouette
// out to the last level instead of acquiring a generic tree crown.
const turn=2.39996323
const side=a=>polar(a+Math.PI*.5,1)

// Each palm stem occupies whole repeats of the bark texture. Shift the
// UV origin to tag the main shaft without adding another attribute to
// the rootlets and old leaf bases drawn in the same batch.
function stem(g,points,radii,colour,level,rings=0,palmType=0){
  const start=g.uv.length
  limb(g,points,radii,[14,7,4][level],tint(colour),{
    root:true,rings,steps:[rings?11:4,2,1][level],phase:1.723
  })
  if(palmType)for(let i=start;i<g.uv.length;i+=2)g.uv[i]+=16*palmType
}

// Grow a blade along a bent keel. The two margins roll as it leans
// under its own weight, retaining a visible V even at the tip.
function strap(g,o,extend,drop,across,width,c,steps,twist=.24){
  const sides=steps>3?2:1
  let last
  for(let i=0;i<=steps;i++){
    const t=i/steps,pt=move(o,extend,t).addScaledVector(drop,t*t)
    const tangent=move(extend,drop,2*t).normalize()
    const normal=cross(across,tangent),edge=cross(tangent,normal)
    const x=move(edge,normal,twist*t).normalize()
    const n=cross(x,tangent)
    const r=width*(1.04-.74*t*t-(steps>3?.271:.135)*t**8)
    const start=g.p.length/3
    for(let k=0;k<=sides;k++){
      const u=k/sides-.5
      const p=move(pt,x,r*u).addScaledVector(n,Math.abs(u)*r*.381)
      g.vertex(p,move(n,x,-u*.82).normalize(),c,u+.5,t,.52+.64*t)
    }
    if(i)for(let j=0;j<sides;j++)g.quad(last+j,start+j)
    last=start
  }
}

// Washingtonia palms in median avenues have palmate fans rather than
// the feather-shaped fronds of nīkau or Canary Island date palms.
// Each fold of a fan shares its inner ply with its neighbour. Beyond
// the joint the cut margins separate and the thin tips curl downwards.
function palmate(g,centre,axis,across,h,span,c,level,rnd,dry){
  const folds=[25,13,8][level],width=(dry?2.21:2.994)/folds
  const sides=level?1:2,steps=[5,3,2][level]
  const normal=cross(across,axis)
  const contour=rnd(.27,.44)*(dry?1.49:1)
  for(let j=0;j<folds;j++){
    const theta=width*(j+.5-folds*.5)
    const shade=tint(c,rnd(.561,1.341))
    const bend=rnd(.198,.783),length=rnd(.72,1.079)
    const lower=g.vertex(centre,normal,shade,.5,0,.51)
    let previous=lower
    for(let k=1;k<=steps;k++){
      const f=k/steps,opened=Math.max(0,(f-.408)/.592)
      const r=span*f*mix(1,length,opened)
      const start=g.p.length/3
      const pointed=k===steps
      for(let i=0;i<=(pointed?0:sides);i++){
        const x=pointed?0:i/sides-.5
        const a=theta+width*x*(1-opened*opened*.623)
        const cs=Math.cos(a),sn=Math.sin(a)
        const extension=axis.clone().multiplyScalar(cs).addScaledVector(across,sn)
        const edge=across.clone().multiplyScalar(cs).addScaledVector(axis,-sn)
        const drop=(contour*(1+.793*sn*sn)+bend*opened)*h
        const d=r*(.772+.261*cs)
        const fold=x?0:.061*Math.sin(Math.PI*f)*span
        const p=move(centre,extension,d).addScaledVector(normal,fold)
        p.y=centre.y+(p.y-centre.y)*h-drop*f*f
        const tangent=move(extension,up,-2*f*drop/span)
        const n=cross(edge,tangent).addScaledVector(edge,x*1.06).normalize()
        g.vertex(p,n,shade,x+.5,f,.431+.799*f)
      }
      for(let i=0;i<sides;i++){
        if(k===1)g.i.push(previous,start+i+1,start+i)
        else if(pointed)g.i.push(previous+i,previous+i+1,start)
        else g.quad(previous+i,start+i)
      }
      previous=start
    }
  }
}

// Older petiole bases remain wrapped around the trunk of a short fan
// palm. Broken edges follow the phyllotaxis of the living leaves above.
function boots(g,level){
  if(level>1)return
  const random=jitterSeed(3185341)
  const chips=jitterSeed(208863)
  const n=level?109:222
  for(let i=0;i<n;i++){
    const f=i/n,y=.143+6.984*f
    const a=i*turn+random(-.063,.061)
    const around=side(a)
    const start=vec(.171*Math.min(1,y/4.4),y,0)
    const width=random(.116,.203)*(level?1.41:1)
    const base=move(start,polar(a,.248+.051*(1-f),-.176))
    const depth=.422+random(.017,.157)
    const joint=move(start,polar(a,depth,.058))
    const tip=move(joint,polar(a,random(.008,.142),random(.033,.234)))
    const axis=polar(a,1)
    const shade=random(.76,1.357)
    const c=tint(i%4?0xa8714a:0xc49768,shade)
    const lip=tint(i%4?0xd6b883:0xb47445,shade)
    const pin=chips(-.096,.07)
    const left=move(base,around,-width),right=move(base,around,width)
    const shoulder=move(joint,around,-width*.909),edge=move(joint,around,width*.851)
    const heel=move(tip,around,-width*.732),toe=move(tip,around,width*.461)
    const notch=between(joint,tip,chips(.123,.673))
    const fork=move(notch,around,pin*width)
    const fair=move(axis,up,-.227).normalize()
    const cut=move(axis,up,-.625).normalize()
    const s=chips(.08,.79)
    const low=g.vertex(left,fair,c,s,0,.48)
    g.vertex(right,fair,c,s+.17,0,.53)
    const root=g.vertex(shoulder,fair,c,s,.138,.84)
    const roll=clamp(.476-.012*f-depth,-.018,.063)
    const twist=move(joint,around,pin*width).addScaledVector(axis,roll)
    g.vertex(twist,cut,c,s+.076,.12,.656)
    g.vertex(edge,fair,c,s+.17,.138,.97)
    // The base wraps the stem. A split runs down between the two
    // woody flanges, exposing a narrow strand of lighter tissue.
    g.i.push(root,root+1,low,root+1,low+1,low,root+1,root+2,low+1)
    const v=g.vertex(heel,cut,c,s,.211,1.206)
    g.vertex(fork,cut,c,s+.086,.154,.82)
    g.vertex(toe,cut,c,s+.17,.211,1.19)
    g.i.push(v,root+1,root,v+1,root+2,root+1)
    if(level){
      g.i.push(v,v+1,root+1,v+1,v+2,root+2)
      continue
    }
    for(let e=0;e<2;e++){
      const outer=e?toe:heel
      const elbow=e?edge:shoulder
      const point=between(outer,elbow,chips(.028,.328))
      point.addScaledVector(around,(pin+(e?-.411:.716))*width*chips(.43,.793))
      const heading=move(cut,around,e?-.312:.372).normalize()
      const tipIndex=g.vertex(point,heading,c,s+.076,.211,.955)
      const first=v+e
      g.i.push(first,tipIndex,root+1+e,tipIndex,first+1,root+1+e)
      // The pale cut end rolls back towards the trunk.
      const sky=move(up,axis,chips(.089,.441)).normalize()
      const thickness=chips(.014,.048)
      const inner=move(point,axis,-thickness*.806)
      const lip0=g.vertex(outer,sky,lip,s,.221,1.039)
      g.vertex(point,sky,lip,s+.071,.221,.92)
      g.vertex(move(outer,axis,-thickness),sky,lip,s,.193,1.31)
      g.vertex(inner,sky,lip,s+.071,.193,1.15)
      if(e)g.quad(lip0,lip0+2)
      else g.quad(lip0+2,lip0)
      // Fold a narrow return along the inside edge of the split.
      const seam=g.vertex(fork,heading,lip,s+.086,.154,.68)
      if(e)g.i.push(seam,lip0+1,lip0+3)
      else g.i.push(seam,lip0+3,lip0+1)
    }
  }
}

function rootCollar(g,radius,level,woody=false){
  // Ragged rootlets creep down the old leaf bases on palms. A cabbage
  // tree develops a thicker, fluted foot around its underground stem.
  if(level===2)return
  const rnd=jitterSeed(woody?485:55901)
  const n=woody?6:19
  for(let j=0;j<n;j++){
    const a=(j+rnd(-.311,.311))*Math.PI*2/n
    const d=rnd(-.174,.174)
    const h=woody?rnd(.433,.821):rnd(.125,.358)
    const width=radius*(woody?rnd(.209,.292):rnd(.047,.084))
    const roots=[
      polar(a,radius*(woody?.545:.684),h),
      polar(a+d,radius*(woody?.956:.914),h*.554),
      polar(a+.56*d,radius*(woody?1.29:1.071),h*.209),
      polar(a+1.56*d,radius*(woody?1.816:1.18),-.246)
    ]
    if(level&&!woody&&j%3)continue
    const c=tint(woody?0x917464:0x83614e,rnd(.72,1.21))
    limb(g,roots,[width*.866,width,width*.63,width*.274],woody&&!level?6:3,c,
      {root:true,steps:woody&&!level?2:1,phase:a,shade:.937})
  }
}

// Cut lower leaves leave short, crossed petiole stubs. A narrow split
// points up the stem. Stagger the highest scar instead of a cut band.
function palmSheaths(g,level,tall){
  if(level===2)return
  const rand=jitterSeed(tall?5741:9423)
  const count=tall?287:254
  for(let i=0;i<count;i++){
    const f=i/count
    const y=.32+f*(tall?4.208:4.42)
    const a=turn*i+rand(-.176,.201)
    const p=vec(.018+.03*y,y,.025*y)
    const x=side(a),n=polar(a,1),lift=rand(.022,.078)
    const outer=rand(.321,.382)+.015*Math.cos(a*.981)
    const u=rand(.157,.224)*(level?1.189:1)
    const base=move(p,n,.209).addScaledVector(up,-.061)
    const outerEdge=move(p,n,outer).addScaledVector(up,lift)
    const lip=move(outerEdge,n,-.023).addScaledVector(up,-.026)
    const roll=move(n,up,-.176).normalize()
    const hue=tint(i%4?0xb9a08c:0xddc7b1,rand(.926,1.743))
    const split=rand(-.347,.386)
    if(f>.725+rand(0,.382)||level&&i%2)continue
    const id=g.vertex(move(base,x,-u*.932),roll,hue,.16,.39,.419)
    g.vertex(move(base,x,u*.861),roll,hue,.29,.39,.576)
    g.vertex(move(lip,x,split*u),n,hue,.23,.51,.648)
    g.vertex(move(outerEdge,x,-u).addScaledVector(up,split*.035),move(n,x,-.388).normalize(),hue,.16,.57,1.274)
    g.vertex(move(outerEdge,x,u).addScaledVector(up,-split*.038),move(n,x,.466).normalize(),hue,.29,.57,1.326)
    g.i.push(id,id+1,id+2,id,id+2,id+3,id+2,id+1,id+4)
    if(level)continue
    const top=move(p,n,.225).addScaledVector(up,lift*.86)
    g.vertex(top,up,hue,.23,.62,.619)
    g.i.push(id+3,id+2,id+5,id+2,id+4,id+5)
  }
}

// The UVs keep each vascular bundle attached to one fold. The integer
// offsets name the surface and the phyllotactic index, shared by every
// blade of a frond and stable across detail levels.
const fan=1,compactFan=2,nikauLeaf=3,feather=4,spent=5,sheath=6,raceme=7
function markFrond(g,start,kind,index){
  for(let i=start;i<g.uv.length;i+=2){
    g.uv[i]+=4*kind
    g.uv[i+1]+=4*index
  }
}

// Spent fronds hang in a narrow, broken skirt under the crown. Leave
// gaps in the dark fans, with individual torn strips curling inward
// near the trunk. The stems must meet the same scar at each level.
function fanSkirt(g,top,h,level,tall){
  const rng=jitterSeed(tall?261463:103319)
  for(let j=0;j<17;j++){
    const a=turn*j+rng(-.148,.159),edge=side(a)
    const q=(j+.1)/17
    const reach=h*(2.17-1.24*q+rng(.042,.868))
    const base=top.clone().add(polar(a,.188,-h*(1.191-.956*q)))
    const elbow=polar(a,rng(.352,.924),rng(-.593,.212)*h)
    const twist=move(polar(a,-rng(.021,.312),-reach*.39),edge,rng(-.19,.231))
    const shade=tint(j%3?0x594435:0x73604a,rng(.548,.899))
    if(level===2&&j%2)continue
    const start=g.uv.length
    strap(g,base,elbow,twist,edge,level?.188:.124,shade,level?2:4,.351)
    const joint=base.add(elbow).add(twist)
    const rnd=jitterSeed(j*61453+1239)
    const n=level===0?8:level===1?4:2
    for(let k=0;k<n;k++){
      const f=k/(n-1)-.5
      const dir=polar(a,rnd(.23,.673),-reach*rnd(.391,.696)).addScaledVector(edge,f*.916)
      const curl=polar(a,-rnd(.209,.696),-h*rnd(.387,.751)).addScaledVector(edge,f*rnd(-.4,.199))
      const c=tint(shade,rnd(.466,1.421))
      strap(g,joint,dir,curl,edge,[.164,.281,.652][level],c,level?2:4,rnd(-.632,.697))
    }
    markFrond(g,start,spent,53+j)
  }
}

function fanPalm(g,bark,level,tall,compact){
  // The outer leaves of the tall avenues start high on the stem. The
  // surveyed upper returns are concentrated in the last fifth of the
  // tree. Let the old desiccated petioles hang below the green fans.
  const random=jitterSeed(tall?7264:3986)
  const y=tall?9.064:compact?7.814:8.663
  const h=tall?.381:compact?.716:.454
  const top=vec(.186,y,.038)
  stem(bark,[vec(0,-1,0),vec(0,.012,0),vec(.025,.438,0),vec(.171,y*.59,.117),
    vec(.153,y*.873,.103),top],
    compact?[.651,.588,.489,.432,.38,.357]:[.464,.393,.299,.261,.239,.297],compact?0x936f53:0xc4b5a6,level,19.4,
    compact?4:tall?3:2)
  rootCollar(bark,compact?.588:.393,level)
  if(compact)boots(bark,level)
  else {
    fanSkirt(g,top,h,level,tall)
    palmSheaths(bark,level,tall)
  }
  const total=compact?51:42
  for(let j=0;j<total;j++){
    const f=j/(total-1),a=j*turn+random(-.162,.176)
    const dry=f<(compact?.053:.079)
    const elevation=-.653+2.19*Math.pow(f,.826)-(dry?.274:0)+random(-.173,.142)
    const base=top.clone().add(polar(a,compact?.231:.162,h*(f-.52)*.388))
    const reach=random(1.479,2.179)*(compact?.964:1)
    const centre=base.clone().add(polar(a,reach*Math.cos(elevation),reach*Math.sin(elevation)*h))
    const bow=random(.19,.534)*h
    const elbow=move(between(base,centre,.558),up,bow)
    elbow.add(polar(a+1.571,random(-.067,.117)))
    const bend=elevation-random(.079,.386)
    const rib=polar(a,Math.cos(bend),Math.sin(bend))
    const edge=side(a).applyAxisAngle(rib,random(-.247,.258))
    const pigment=compact?(dry?0x725745:0x536549):dry?0x694934:f<.272?0x5d562c:f<.693?0x656432:0x484c28
    const frond=tint(pigment,(compact?.59+.41*f:.461+.318*f)*random(.538,1.318))
    const span=random(1.476,1.891)*(dry?.817:1)
    // Every retained fan has identical veins and pose at all distances.
    // Do not reseed the canopy when we reduce the number of folds.
    if(level===1&&j%4===2||level===2&&j%5>1)continue
    const colour=tint(dry?0x846046:0x999053,.573+.341*f)
    if(level===2)limb(g,[base,centre],[.084,.061],3,colour)
    else limb(g,[base,elbow,centre],[.078,.049,.033],level?3:5,colour,{steps:level?1:2})
    const start=g.uv.length
    palmate(g,centre,rib,edge,h,span,frond,level,jitterSeed(621157+2789*j),dry)
    markFrond(g,start,dry?spent:compact?compactFan:fan,j)
  }
  if(level<2)for(let j=0;j<53;j++){
    const a=j*turn,o=top.clone().add(polar(a,compact?.346:.229,random(-.491,.03)*h))
    const old=polar(a,random(.314,.756),-random(.483,1.881)*h)
    const fall=polar(a-.14,-old.length()*.18,-.328*h)
    const col=tint(j%4?0x7d5943:0x987450,random(.53,1.014))
    if(level&&j%2)continue
    const start=g.uv.length
    strap(g,o,old,fall,side(a),level?.241:.171,col,level?2:4,.493)
    markFrond(g,start,spent,70+j)
  }
}

// Reuse the same UV range as each blade on a closed stem. The two
// ends of the wrap share a spatial point but retain u=0 and u=1.
function nikauPart(g,path,radii,sides,hue,kind,index,steps=1){
  const start=g.uv.length
  limb(g,path,radii,sides,hue,{steps})
  const width=g.uv[start+2*sides],length=g.uv.at(-1)
  for(let i=start;i<g.uv.length;i+=2){
    g.uv[i]=4*kind+g.uv[i]/width
    g.uv[i+1]=4*index+g.uv[i+1]/length
  }
}

// NZPCN's Algies Bay and Bushy Park photographs show the racemes
// attached to successive scars. Model a laden spike as a narrow,
// tapered curve. Its closely spaced berries resolve in the material.
function nikauBerries(g,crown,rnd){
  for(let j=0;j<3;j++){
    const a=j*turn
    const base=crown.clone().add(polar(a,.148,-.074-.212*j))
    const elbow=base.clone().add(polar(a,.103+.012*j,.038-.029*j))
    limb(g,[base,elbow],[.038,.021],5,tint(0x796743))
    for(let k=0;k<31;k++){
      const angle=a+turn*k+rnd(-.23,.23)
      const f=(k+rnd(.07,.86))/31
      const reach=rnd(.074,.281),r=rnd(.009,.019)
      const forward=rnd(.173,.332)*(1.1-.52*f),bend=rnd(-.531,.453)
      const drop=.543*f+rnd(-.153,.091)-(j===0?.063:0)
      const arch=rnd(.133,.531)
      const points=[],radii=[]
      for(let i=0;i<=5;i++){
        const t=i/5,arc=1.52*t-.52*t*t
        const p=polar(a,forward*arc,arch*t*(1-t)-drop*t*t)
        p.add(polar(angle+bend*t,reach*arc,t*.135*Math.sin(angle)))
        points.push(p.add(elbow).add(polar(angle,.014*(1-t),.009*Math.sin(k))))
        radii.push(r*(.638+.384*Math.sin(3.71*t))*rnd(.624,1.282))
      }
      nikauPart(g,points,radii,3,tint(0xe9ded8,rnd(.572,1.117)),raceme,k*4+j)
    }
  }
}

// Below pixel scale, replace pairs of folded pinnae with overlapping
// triangular vanes. Each base spans a length of the rib. Change angle
// and colour across the vein to retain the light and dark striping.
function featherEdge(g,path,spine,bow,a,colour,level,rng){
  const n=path.length-1
  const steps=level===1?25:13
  const width=(level===1?.869:1.083)/steps
  const edge=side(a)
  const on=t=>{
    const u=clamp(t,0,.9999)*n,k=Math.floor(u)
    return between(path[k],path[k+1],u-k)
  }
  for(let i=0;i<steps;i++)for(const sign of [-1,1]){
    const t=.137+.842*(i+rng(.082,.941))/steps
    const seam=on(t),base=on(t-width*.912),end=on(t+width*.901)
    const len=Math.pow(Math.sin(t*3.04),.729)*rng(.754,1.071)
    const tangent=move(spine,bow,2*t).normalize()
    const blade=move(edge,tangent,sign*.582).multiplyScalar(sign*len)
    blade.y+=len*rng(-.286,.075)
    const tip=move(seam,blade)
    const normal=move(cross(edge,tangent),edge,sign*rng(-1.083,.429)).normalize()
    const c=tint(colour,rng(.704,1.146)*(.69+t*.417))
    const k=g.vertex(base,normal,c,.036,.3,.594)
    g.vertex(end,normal,c,.964,.21,.83)
    g.vertex(tip,normal,c,.5,.93,1.263)
    if(sign>0)g.i.push(k,k+2,k+1)
    else g.i.push(k,k+1,k+2)
  }
}

// Tall, slender feather palms have a small smooth shaft and arching
// fronds. Keep the measured shaft free of the date palm's leaf bases.
// Independent random streams keep the same ribs at all three levels.
function plumePalm(g,bark,level){
  const growth=jitterSeed(39148),rnd=jitterSeed(13721)
  const top=vec(.116,7.016,-.053),crown=move(top,up,-.369)
  const trunk=[vec(0,-1.19,0),vec(0,0,0),vec(0,.456,0),vec(.016,3.78,-.043),crown]
  stem(bark,trunk,[.312,.277,.186,.162,.156],0xd4cab5,level,21.6,1)
  rootCollar(bark,.277,level)
  const cap=[crown,move(crown,up,.191),top,move(top,up,.212)]
  limb(g,cap,[.155,.214,.201,.093],[12,7,4][level],tint(0x637139),{steps:level?1:3})
  if(level<2)for(let j=0;j<(level?7:16);j++){
    const a=j*turn
    const base=crown.clone().add(polar(a,.118,-.293+j*.029))
    strap(g,base,polar(a,.234,.382),polar(a,-.115,-.136),side(a),.163,
      tint(0x938154,rnd(.5,.956)),level?2:4,.394)
  }
  for(let i=0;i<18;i++){
    const f=i/17,a=turn*i+growth(-.166,.166)
    const root=top.clone().add(polar(a,.103,f*.298-.203))
    const len=growth(.864,1.068)
    const r=(3.794-3.274*f**2.172)*(1-.321*Math.max(0,1-f/.23)**2)
    const spine=polar(a,len*r,len*(1.141+2.286*f))
    const bow=side(a).multiplyScalar(growth(-.31,.359))
    bow.y=-len*(3.327-3.118*f**.816)
    const n=[9,5,3][level],at=t=>move(root,spine,t).addScaledVector(bow,t*t)
    const path=Array.from({length:n+1},(_,j)=>at(j/n))
    const rachis=tint(i?0x9b9548:0x765941,.371+.579*f)
    limb(g,path,path.map((_,j)=>mix(.044,.007,j/n)),level?3:5,rachis)
    const c=tint(i===0?0x684c33:i<4?0x5a632f:0x52712e,growth(.76,1.136)*(.417+.562*f))
    const start=g.uv.length,style=i?feather:spent
    if(level){
      featherEdge(g,path,spine,bow,a,c,level,rnd)
      markFrond(g,start,style,i)
      continue
    }
    // Pinnae follow the outer bend of the rachis. Alternate their
    // angles in small groups, then let their tips hang freely.
    for(let j=0;j<37;j++)for(const sign of [-1,1]){
      const t=.112+(j+rnd(.049,.907))*.882/37
      const k=Math.floor(t*n)
      const p=between(path[k],path[k+1],t*n-k)
      const tangent=move(spine,bow,2*t).normalize()
      const spread=.871*Math.sin(3.049*t)**.72*rnd(.793,1.216)
      const dir=side(a).multiplyScalar(sign*spread).addScaledVector(tangent,spread*(.33+.32*t))
      dir.y+=spread*(.278+.349*Math.sin(j*1.628+sign)+rnd(-.13,.273))
      const fall=vec(0,-spread*rnd(.559,.904),0)
      blade(g,p,dir,tangent,rnd(.063,.099),fall,tint(c,rnd(.771,1.158)),4,.184,rnd(-.556,.414))
    }
    markFrond(g,start,style,i)
  }
}

// Nīkau. The youngest fronds rise almost vertically within the older
// ones. Leaflets sit close together and ascend along the midrib, giving
// each frond a narrow, folded profile. A juvenile palm has less exposed
// trunk, longer upright fronds and a less swollen sheath.
// https://www.nzpcn.org.nz/flora/species/rhopalostylis-sapida/
function nikauCrown(g,crown,young,level){
  const shaft=level?[-.041,.274,.762,1.009]:[-.041,.141,.297,.529,.762,.886,1.009]
  const radii=level?[.174,.342,.292,.154]:[.174,.277,.328,.347,.292,.238,.154]
  nikauPart(g,shaft.map(t=>move(crown,up,t)),radii.map(r=>r*(young?.654:.937)),
    [14,7,4][level],tint(0x607742),sheath,0,level?1:2)
  const fronds=young?12:16,shape=jitterSeed(young?1217:39368)
  for(let i=0;i<fronds;i++){
    // Keep each rachis and its folds aligned through all three levels.
    const f=i/(fronds-1),a=turn*i+shape(-.216,.237)
    const reach=((young?2.81:2.617)-2.431*f**1.573)*shape(.856,1.054)
    const height=mix(young?8.037:7.776,10.057,f)+shape(-.388,.248)*(1-f)
    const arc=(young?.781:.411)*(1-f*.56)
    const sweep=shape(-.417,.541),rise=(young?1.165:1.524)*(1-f)
    const source=move(crown,up,.53+.393*f).add(polar(a,young?.081:.127))
    const at=t=>move(source,side(a),sweep*t*t).add(
      polar(a,reach*t*(1-arc*(1-t)),t*(height-source.y+rise*(1-t))))
    const n=[10,5,3][level]
    const path=Array.from({length:n+1},(_,j)=>at(j/n))
    limb(g,path,path.map((_,j)=>mix(.055,.006,j/n)),level?3:5,tint(0x82734a,.514+f*.331))
    const pigment=f>.87?0x748744:f<.143?0x5e6a36:0x576d3a
    const colour=tint(pigment,shape(.761,1.086)*(.616+.394*f))
    const fold=shape(.176,.451)*(1+.171*f)
    const start=g.uv.length,count=[41,17,6][level]
    const rnd=jitterSeed(13861+i*4597)
    const across=side(a),heel=(young?.251:.197)+.034*Math.sin(a*.713)
    for(let j=0;j<count;j++)for(const sign of [-1,1]){
      const phase=(j+rnd(.203,.682)+(sign<0?.087:.257))/count
      const t=heel+(.982-heel)*phase,k=Math.floor(t*n)
      const p=between(path[k],path[k+1],t*n-k)
      const tangent=at(t+.005).sub(at(t-.005)).normalize()
      const face=cross(across,tangent)
      // The tips narrow and sweep forward. Keep opposing pinnae on
      // the same side of the rib's plane, with only a slight tip roll.
      const opening=(.684+.33*phase)*Math.min(1,.074+5.74*(1-phase))**.764
      const length=(young?1.408:1.164)*opening*rnd(.871,1.108)*(1-.394*f*f)
      const width=[.056,.143,.368][level]*(young?1.20:1)
      const dir=move(vec(),tangent,length*(.67+.136*phase))
        .addScaledVector(across,length*sign*(.648-.269*phase))
        .addScaledVector(face,length*(fold+.099*Math.sin(t*15)+rnd(-.128,.089)))
      const fall=move(vec(0,-length*rnd(.067,.237),0),face,-length*.164)
      blade(g,p,dir,tangent,width,fall,tint(colour,rnd(.771,1.193)),
        level?2:4,level?0:.167,rnd(-.318,.386))
    }
    markFrond(g,start,nikauLeaf,i)
  }
  if(!level&&!young)nikauBerries(g,crown,jitterSeed(934258))
}

function featherPalm(g,bark,form,level){
  const nikau=form.startsWith('nikau'),young=form==='nikauYoung'
  const rnd=jitterSeed(young?5196:nikau?934258:5183)
  const lean=polar(rnd(0,6.28),nikau?.174:.316)
  const h=young?4.14:nikau?6.211:7.946
  const top=move(vec(0,h,0),lean),crown=move(top,up,nikau?-.762:-.537)
  const trunk=[vec(0,-1.19,0),vec(0,0,0),vec(0,.43,0),move(vec(0,h*.49,0),lean,.318),crown]
  const scale=young?.694:nikau?.86:1.366
  stem(bark,trunk,[.432,.373,.276,.251,.243].map(r=>r*scale),0xd3c6b6,level,nikau?24.9:15.8,nikau?1:5)
  rootCollar(bark,.373*scale,level)
  if(nikau){nikauCrown(g,crown,young,level);return}
  const cap=[crown,move(crown,up,.274),top,move(top,up,.247)]
  limb(g,cap,[.302,.436,.377,.143],[14,7,4][level],tint(0x725635),{steps:level?1:4})
  if(level<2){
    const bases=jitterSeed(333615)
    // Overlap the old leaf bases on the upper stem. The lowest roots
    // of the fronds sit in these shoes, so they stay connected even
    // when viewed directly from below at the end of the path.
    const n=level?66:139
    for(let j=0;j<n;j++){
      const a=turn*j,f=j/n
      const p=between(trunk[3],crown,.293+f*.786).add(polar(a,.216))
      const extent=bases(.132,.226)+.226*f*f
      const d=polar(a,extent,.162+.162*f)
      const colour=tint(j%3?0x967448:0x86583e,.491+bases(0,.32))
      strap(g,p,d,polar(a,-.043,-.066),side(a),level?.257:.224,colour,level?2:4,.536)
    }
  }
  const total=52,spineRng=jitterSeed(90073)
  for(let i=0;i<total;i++){
    const a=turn*i+spineRng(-.209,.202),f=i/(total-1)
    const length=spineRng(.864,1.087)
    // Old date fronds descend beneath the stem cap. Mid-age fronds arch
    // out towards the full canopy radius while the youngest rise upright.
    const spread=(4.164-3.483*f**2.48)*(1-.497*Math.max(0,1-f/.287)**2)
    const r=length*spread
    const y=length*(.981+1.423*f)
    const drop=length*(3.041-2.898*f**1.091)
    const root=top.clone().add(polar(a,.204,.58*f-.371))
    const spine=polar(a,r,y)
    const bow=side(a).multiplyScalar(spineRng(-.474,.433)).addScaledVector(up,-drop)
    const at=t=>move(root,spine,t).addScaledVector(bow,t*t)
    const pigment=i<3?0x5e452d:i<9?0x4b4223:i<35?0x444623:0x4a4c24
    const colour=tint(pigment,spineRng(.716,1.117)*(.314+.5*f))
    // A single rib curves through the paired blades. At lower detail
    // derive the base from the reduced rib, so no leaf ever floats
    // below it at the midpoint of an arc.
    const n=[8,5,3][level]
    const path=Array.from({length:n+1},(_,j)=>at(j/n))
    limb(g,path,path.map((_,j)=>mix(.052,.008,j/n)),level?3:5,tint(0x81723f,.593+f*.298))
    const start=g.uv.length,style=i<3?spent:feather
    if(level){
      featherEdge(g,path,spine,bow,a,colour,level,rnd)
      markFrond(g,start,style,i)
      continue
    }
    const count=39
    for(let j=0;j<count;j++)for(const sign of [-1,1]){
      const t=.169+.804*(j+rnd(.087,.888))/count
      const k=Math.floor(t*n)
      const p=between(path[k],path[k+1],t*n-k),tangent=move(spine,bow,2*t).normalize()
      const length=1.022*Math.pow(Math.sin(t*2.98),.641)*rnd(.761,1.224)
      const shaft=side(a).multiplyScalar(length*sign).addScaledVector(tangent,length*.634)
        .addScaledVector(up,length*rnd(.062,.33))
      const fall=move(vec(0,-length*rnd(.33,.746),0),tangent,length*.107)
      const leaf=tint(colour,rnd(.79,1.157)*(.743+.667*t))
      blade(g,p,shaft,tangent,.107,fall,leaf,3,.21,rnd(-.473,.348))
    }
    markFrond(g,start,style,i)
  }
  if(level<2)for(let j=0;j<(level?14:31);j++){
    const a=j*turn
    const source=crown.clone().add(polar(a,.243,rnd(.098,.446)))
    const dir=polar(a,rnd(.324,.814),rnd(-.832,-.268))
    strap(g,source,dir,vec(0,-.181,0),side(a),rnd(.109,.183),tint(0x755c40,rnd(.57,1.187)),level?2:4,.46)
  }
}

function panicle(g,root,dir,bend,colour,rnd,plume=false){
  const mid=move(root,dir,.56)
  const tip=root.clone().add(dir).add(bend)
  const radius=plume?.031:.018
  limb(g,[root,mid,tip],[radius*2,radius,.007],3,tint(0xa48d55))
  const tangent=tip.clone().sub(mid).normalize()
  for(let j=0;j<15;j++){
    const t=j/14
    const base=between(mid,tip,t)
    const d=axisFor(tangent,j*turn).multiplyScalar((1.13-t)*(plume?.253:.361))
      .addScaledVector(tangent,rnd(.17,.337))
    const edge=cross(d,tangent)
    const fall=vec(0,rnd(-.12,.16),0)
    blade(g,base,d,edge,plume?.184:.12,fall,tint(colour,rnd(.63,1.21)),3,.128)
  }
}

function cabbage(g,bark,level,ribbon=false){
  // Old heads survive beyond consecutive splits. A small cluster of
  // rosettes shares each arm, often at quite different heights. The
  // oldest strap leaves droop against the stem below their live crown.
  const fork=vec(.278,3.618,.186)
  const hub=vec(.411,4.473,.131)
  stem(bark,[vec(0,-1.27,0),vec(0,-.008,0),vec(.013,.298,0),vec(.022,.633,-.014),vec(.048,1.806,-.037),
    vec(.133,2.843,-.074),fork,hub],
    [.612,.517,.422,.364,.334,.302,.325,.231],0xac947a,level)
  if(!ribbon)rootCollar(bark,.517,level,true)
  const heads=ribbon?
    [[.494,7.628,.62],[-.844,6.618,.776],[1.139,5.944,-.714]]:
    [[.314,7.913,.343],[-1.729,6.507,.152],[1.434,5.745,-1.23],
     [.971,6.869,1.898],[-.221,6.127,-1.78],[-1.317,5.649,1.157],[1.93,7.221,.042]]
  const stems=[]
  for(let j=0;j<heads.length;j++){
    const seed=54328+313*j
    const rnd=jitterSeed(seed)
    const young=!ribbon&&j>=4
    const tip=vec(...heads[j])
    const yaw=Math.atan2(tip.z-hub.z,tip.x-hub.x)
    const base=!young?(j===1||j===2?fork:hub):stems[[2,1,0][j-4]][1]
    const start=between(base,tip,.32).add(polar(yaw+.582,rnd(.063,.282),-.169))
    const upper=between(base,tip,.718).add(polar(yaw+.134,rnd(.093,.283),-.094))
    let path=[base,start,upper,tip]
    stems.push(path)
    const width=young?.134:j===0?.223:.184
    limb(bark,path,[width*1.068,width*.917,width*.716,width*.654],
      [9,6,4][level],tint(0xc7ae8e,rnd(.764,1.087)),{steps:level?1:3,closed:!level})
    const count=ribbon?108:young?88:114
    for(let i=0;i<count;i++){
      const f=i/(count-1)
      const theta=turn*i+rnd(-.153,.214)+yaw
      const axis=side(theta)
      const base=tip.clone().add(polar(theta,.064,.291*f-.08))
      const dead=f<.226,dt=clamp((f-.226)/.774,0,1)
      const colour=tint(dead?(i%3?0x896646:0x896e52):f<.567?0x5e7139:0x819444,
        rnd(.563,1.151)*(j<4?1:.884))
      const angle=dt*1.394+rnd(-.057,.18)
      const length=(ribbon?rnd(1.608,2.731):rnd(1.448,2.373))*(young?.816:1)
      const span=dead?rnd(.213,.802):Math.cos(angle)*length
      const rise=dead?rnd(-1.67,-.719):Math.sin(angle)*length+.271
      const dir=polar(theta,span,rise)
      const fall=move(axis.clone().multiplyScalar(rnd(-.176,.174)),up,
        dead?-.326:-(ribbon?3.141:1.922)*(1-f)*rnd(.747,1.289))
      const width=(ribbon?.916:1)*rnd(.812,1.143)*(dead?.918:1)
      const twist=rnd(-.664,.629)
      if(level===1&&i%2===1||level===2&&i%6!==0)continue
      strap(g,base,dir,fall,axis,[.112,.196,.429][level]*width,colour,[5,3,2][level],twist)
    }
    if(!ribbon&&!level&&j!==0&&j%3===0)
      panicle(g,tip,polar(yaw-.236,1.693,.823),vec(0,-.522,0),tint(0xd3c497),rnd)
  }
}

export const gardenForms=new Set([...gardenBedding,'camellia','citrus','dragon','fescue','raupo','pukio','karamu','horoeka','astelia','nest','creeper','basalt','stone','kiokio','kawakawa','fern','mamaku','nikau','nikauYoung','palm','plume','fan','fanTall','fanCompact','ti','lily','iris','flax','korari','toetoe','sedge','hedge','flowers','scrub','shrub','sideShrub','topiary','manawa','manawaTree'])
export const groundHugging=new Set([...gardenBedding,'fescue','raupo','pukio','kiokio','sedge','astelia','flax','korari','iris','lily','toetoe'])
export const leafyShrub=new Set(['creeper','shrub','sideShrub','hedge','flowers','scrub','topiary','manawa','manawaTree'])
export function plant(form,level,cache){
  if(form==='cypress')return uprightCypress(level)
  if(form==='manawa'||form==='manawaTree')return manawa(form,level,cache)
  if(form==='basalt'||form==='stone'){
    const stone=new Surface()
    scoria(stone,form==='basalt',level)
    return [[stone.geometry(),'treeWoodStone'+level]]
  }
  const roots=[],shoots=[]
  const bark=new Surface(),leaves=new Surface(),photos=new Surface()
  if(form.startsWith('fan'))fanPalm(leaves,bark,level,form==='fanTall',form==='fanCompact')
  else if(form==='fern'||form==='mamaku')treeFern(leaves,bark,level,form==='mamaku')
  else if(form==='plume')plumePalm(leaves,bark,level)
  else if(form.startsWith('nikau')||form==='palm')featherPalm(leaves,bark,form,level)
  else if(form==='citrus'||form==='camellia')standard(leaves,level,form==='citrus')
  else if(gardenBedding.includes(form))beddingPlant(leaves,form,level)
  else if(form==='creeper')creeper(leaves,photos,level,roots,shoots)
  else if(form==='kiokio')kiokio(leaves,level)
  else if(form==='kawakawa')kawakawa(leaves,level)
  else if(form==='karamu')karamu(leaves,level)
  else if(form==='horoeka')horoeka(leaves,level)
  else if(form==='astelia'||form==='nest')astelia(leaves,level,form==='nest')
  else if(form==='ti'||form==='dragon')cabbage(leaves,bark,level,form==='dragon')
  else if(form==='lily'||form==='iris')agapanthus(leaves,form==='lily',level)
  else if(form==='flax'||form==='korari')harakeke(leaves,level,form==='korari')
  else if(form==='pukio')pukio(leaves,level)
  else if(form==='raupo')raupo(leaves,level)
  else if(form==='sedge'||form==='toetoe'||form==='fescue')tussock(leaves,form,level)
  else if(form==='topiary')clipped(leaves,bark,photos,level,roots,shoots)
  else shrub(leaves,photos,form,level,roots,shoots)
  const parts=[]
  const palm=form.startsWith('fan')||form.startsWith('nikau')||form==='palm'||form==='plume'
  if(bark.i.length)parts.push([bark.geometry(),(palm?'treeWoodPalm':'treeWood')+level])
  if(leaves.i.length)parts.push([leaves.geometry(),(palm?'treeFlaxPalm':form==='fern'||form==='mamaku'?'treeSilver':'treeFlax')+level])
  if(photos.i.length){
    const g=photos.geometry()
    if(!level){
      g.setAttribute('shootRoot',new T.Float32BufferAttribute(roots,3))
      cache?.set(form,{cfg:{atlas:4},shoots})
    }
    parts.push([g,level?'treeGarden'+level:'treeBush'])
  }
  return parts
}
