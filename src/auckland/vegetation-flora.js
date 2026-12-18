import {standard} from './vegetation-standards.js'
import {gardenBedding,beddingPlant} from './vegetation-bedding.js'
import {pukio,raupo} from './vegetation-reeds.js'
import * as T from '../../vendor/three/three.module.js'
import {harakeke} from './vegetation-harakeke.js'
import {treeFern} from './vegetation-fern.js'
import {manawa} from './vegetation-manawa.js'
import {karamu,horoeka,astelia} from './vegetation-underleaf.js'
import {scoria} from './vegetation-scoria.js'
import {kiokio,kawakawa,creeper} from './vegetation-native.js'
import {Surface,between,move,polar,vec,up,cross,tint,limb,blade,spray,axisFor} from './vegetation-geometry.js'
import {jitterSeed,clamp,mix} from './world.js'

// Species with fronds, strap leaves or low, many-stemmed crowns use the
// same metre profile as the forest library. They keep their own silhouette
// out to the last level instead of acquiring a generic tree crown.
const turn=2.39996323
const side=a=>polar(a+Math.PI*.5,1)

function stem(g,points,radii,colour,level,rings=0){
  limb(g,points,radii,[14,7,4][level],tint(colour),{
    root:true,rings,steps:[rings?11:4,2,1][level],phase:1.723
  })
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
    const shade=tint(c,rnd(.796,1.144))
    const bend=rnd(.158,.501),length=rnd(.83,1.063)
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
        const drop=(contour*(1+.53*sn*sn)+bend*opened)*h
        const d=r*(.772+.261*cs)
        const fold=x?0:.061*Math.sin(Math.PI*f)*span
        const p=move(centre,extension,d).addScaledVector(normal,fold)
        p.y=centre.y+(p.y-centre.y)*h-drop*f*f
        const tangent=move(extension,up,-2*f*drop/span)
        const n=cross(edge,tangent).addScaledVector(edge,x*1.06).normalize()
        g.vertex(p,n,shade,x+.5,f,.681+.32*f)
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
  const n=level?109:222
  for(let i=0;i<n;i++){
    const f=i/n,y=.143+6.984*f
    const a=i*turn+random(-.063,.061)
    const around=side(a)
    const start=vec(.171*Math.min(1,y/4.4),y,0)
    const width=random(.116,.203)*(level?1.41:1)
    const base=move(start,polar(a,.248+.051*(1-f),-.176))
    const joint=move(start,polar(a,.422+random(.017,.157),.058))
    const tip=move(joint,polar(a,random(.008,.142),random(.033,.234)))
    const c=tint(i%4?0x745641:0x937159,random(.67,1.184))
    const n0=polar(a,1)
    const first=g.p.length/3
    g.vertex(move(base,around,-width),n0,c,0,0,.61)
    g.vertex(move(base,around,width),n0,c,1,0,.68)
    g.vertex(move(joint,around,-width*.909),n0,c,0,.7,.88)
    g.vertex(move(joint,around,width*.851),n0,c,1,.7,.89)
    g.quad(first+2,first)
    const n1=move(n0,up,-.71).normalize()
    g.vertex(move(tip,around,-width*.732),n1,c,.02,1,1.37)
    g.vertex(move(tip,around,width*.461),n1,c,.9,1,1.38)
    g.quad(first+4,first+2)
  }
}

function fanPalm(g,bark,level,tall,compact){
  const random=jitterSeed(tall?7264:3986),detail=jitterSeed(622158)
  const y=tall?8.733:compact?7.847:7.48
  const h=tall?.464:compact?.724:.973
  const top=vec(.186,y,.038)
  stem(bark,[vec(0,-1,0),vec(0,.012,0),vec(0,.438,0),vec(.171,y*.59,0),top],
    compact?[.651,.588,.489,.432,.357]:[.437,.389,.272,.209,.174],compact?0x936f53:0xd1bca7,level,19.4)
  if(compact)boots(bark,level)
  const total=(compact?[51,31,18]:[37,27,18])[level]
  for(let j=0;j<total;j++){
    const f=j/(total-1),a=j*turn+random(-.17,.224)
    const dry=f<(compact?.052:.063)
    const elevation=-.716+2.191*Math.pow(f,.849)-(dry?.351:0)+(compact?.126*Math.sin(j*8.137):0)
    const facing=polar(a,Math.cos(elevation),Math.sin(elevation))
    const o=top.clone().add(polar(a,.093,h*(f-.52)*.285))
    const centre=move(o,facing,random(1.099,1.761)*(compact?1.132:1))
    centre.y=o.y+(centre.y-o.y)*h
    const pigment=compact?(dry?0x735a46:0x586443):(dry?0x88603d:0x697e46)
    const frond=tint(pigment,(.641+.457*f)*random(.733,1.174))
    limb(g,[o,centre],[.064,.036],level?3:5,tint(0x8e8949,.623+.319*f))
    palmate(g,centre,facing,side(a),h,random(1.319,1.773),frond,level,detail,dry)
  }
  if(level<2)for(let j=0;j<(level?16:57);j++){
    const a=j*turn,o=top.clone().add(polar(a,.198,random(-.45,.01)*h))
    strap(g,o,polar(a,random(.249,.637),-random(.51,1.626)*h),vec(0,-.387*h,0),
      side(a),.174,tint(0x8d6a47,random(.54,1.036)),3)
  }
}

function fruit(g,p,r,colour){
  const i=g.p.length/3
  g.vertex(move(p,up,r),up,colour,.5,1)
  const down=up.clone().negate()
  g.vertex(move(p,down,r),down,colour,.5,0,.67)
  for(let j=0;j<4;j++){
    const n=polar(j*Math.PI*.5,1)
    g.vertex(move(p,n,r*.887),n,colour,j*.25,.5,.86)
    const a=i+2+j,b=i+2+(j+1)%4
    g.i.push(i,b,a,i+1,a,b)
  }
}

function nikauBerries(g,crown,rnd){
  for(let j=0;j<3;j++){
    const a=j*turn
    const base=crown.clone().add(polar(a,.148,-.025))
    const elbow=base.clone().add(polar(a,.376,.031))
    limb(g,[base,elbow],[.04,.023],4,tint(0xa76a42))
    for(let k=0;k<14;k++){
      const pt=elbow.clone().add(polar(turn*k,rnd(.119,.329),rnd(-.63,-.331)))
      limb(g,[elbow,pt],[.014,.006],3,tint(0x886040))
      for(let i=0;i<8;i++){
        const at=between(elbow,pt,.293+.089*i).add(polar(i*turn,.032))
        fruit(g,at,rnd(.023,.039),tint(i%4?0xb73317:0xd36923,rnd(.656,1.13)))
      }
    }
  }
}

function featherPalm(g,bark,form,level){
  const nikau=form.startsWith('nikau'),young=form==='nikauYoung'
  const rnd=jitterSeed(young?5196:nikau?934258:5183)
  const spineRng=jitterSeed(young?1217:nikau?39368:90073)
  const lean=polar(rnd(0,6.28),nikau?.174:.319)
  const h=young?5.78:nikau?6.211:7.02
  const top=move(vec(0,h,0),lean),crown=move(top,up,-.76)
  const trunk=[vec(0,-1.19,0),vec(0,0,0),vec(0,.43,0),move(vec(0,h*.49,0),lean,.318),crown]
  const scale=young?.824:nikau?.86:1.336
  stem(bark,trunk,[.432,.373,.276,.251,.243].map(r=>r*scale),0xd3c6b6,level,nikau?24.9:15.8)
  const cap=[crown,move(crown,up,.274),top,move(top,up,.247)]
  const collar=nikau?[.212,.342,.292,.154]:[.246,.409,.387,.142]
  limb(g,cap,collar,[14,7,4][level],tint(nikau?0x536636:0x6d5629),{steps:level?1:4})
  if(!nikau&&level<2){
    const bases=jitterSeed(333615)
    // Phoenix retains an overlapping pattern of old cut leaf bases on
    // the upper stem, above the weathered, comparatively smooth bole.
    const n=level?51:132
    for(let j=0;j<n;j++){
      const a=turn*j,f=j/n
      const p=between(trunk[3],crown,.142+f*.96).add(polar(a,.249))
      const extent=bases(.132,.226)+.17*f*f
      const d=polar(a,extent,.199+.241*f)
      const colour=tint(j%3?0x977148:0x876039,.543+bases(0,.329))
      strap(g,p,d,polar(a,-.041,-.112),side(a),level?.279:.195,colour,level?2:4,.536)
    }
  }
  const total=young?13:nikau?17:34
  for(let i=0;i<total;i++){
    const a=turn*i+spineRng(-.218,.216),f=i/(total-1)
    const length=spineRng(.866,1.078)
    const r=length*(nikau?2.743-1.979*f:3.87-2.74*f)
    const y=length*(nikau?(young?2.928:2.51)+f*1.63:2.1+f*1.88)
    const drop=length*(nikau?1.497-1.268*f:4.729-4.081*f)
    const root=top.clone().add(polar(a,.136,i*.006))
    const spine=polar(a,r,y)
    const bow=side(a).multiplyScalar(spineRng(-.4,.4)).addScaledVector(up,-drop)
    const at=t=>move(root,spine,t).addScaledVector(bow,t*t)
    const colour=tint(nikau?0x687c40:0x627541,spineRng(.67,1.106)*(.61+.43*f))
    const path=Array.from({length:[9,5,3][level]},(_,j)=>at(j/[8,4,2][level]))
    limb(g,path,path.map((_,j)=>mix(.057,.008,j/(path.length-1))),level?3:5,tint(0x8b9447,.68+f*.32))
    const count=(nikau?[41,17,6]:[39,18,6])[level]
    for(let j=0;j<count;j++)for(const sign of [-1,1]){
      const t=.18+.788*(j+rnd(.08,.86))/count
      const p=at(t),tangent=move(spine,bow,2*t).normalize()
      const l=(nikau?.984:1.149)*Math.pow(Math.sin(t*2.98),.83)*rnd(.75,1.21)
      const shaft=side(a).multiplyScalar(l*sign).addScaledVector(tangent,l*.229)
        .addScaledVector(up,l*(nikau?rnd(.139,.754):rnd(.04,.28)))
      const fall=vec(0,-l*rnd(.38,.73),0)
      const leaf=tint(colour,rnd(.78,1.16))
      blade(g,p,shaft,tangent,[.067,.164,.457][level],fall,leaf,level?2:4,level?0:.21,rnd(-.437,.359))
    }
  }
  if(!level&&nikau&&!young)nikauBerries(g,crown,rnd)
  if(!level&&!nikau)for(let j=0;j<28;j++){
    const a=j*turn
    const source=crown.clone().add(polar(a,.187,rnd(.14,.53)))
    const dir=polar(a,rnd(.27,.67),rnd(-1.45,-.466))
    strap(g,source,dir,vec(0,-.264,0),side(a),rnd(.09,.173),tint(0x79583a,rnd(.41,1.04)),3)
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
  const rnd=jitterSeed(54328)
  const fork=vec(.39,4.17,.276)
  stem(bark,[vec(0,-1.71,0),vec(0,0,0),vec(0,.43,0),vec(.18,2.81,-.061),fork],
    [.53,.49,.382,.347,.318],0xb49f87,level)
  for(let j=0;j<(ribbon?3:5);j++){
    const a=j*turn+.76
    const tip=polar(a,j<1?.497:rnd(1.175,2.19),j<1?7.757:rnd(5.38,7.41))
    if(ribbon){tip.x*=.581;tip.z*=.581}
    const middle=between(fork,tip,.584).add(polar(a+.39,.373,-.339))
    limb(bark,[fork,middle,tip],[.21,.162,.143],[9,6,4][level],tint(0xc6ad91),{steps:level?1:5})
    const count=[97,43,14][level]
    for(let i=0;i<count;i++){
      const f=i/(count-1)
      const theta=turn*i+rnd(-.153,.214)
      const axis=side(theta)
      const base=tip.clone().add(polar(theta,.091,f*.289))
      const old=f<.223
      const green=tint(f<.48?0x687137:0x84904b,rnd(.57,1.111))
      const colour=old?tint(0x8a704e,rnd(.526,1.07)):green
      const angle=clamp((f-.225)*2.07,0,1.56)
      const length=ribbon?rnd(1.511,2.572):rnd(1.22,2.08)
      const span=old?rnd(.19,.617):Math.cos(angle)*length
      const rise=old?rnd(-1.64,-.716):Math.sin(angle)*length+.43
      const dir=polar(theta,span,rise)
      const fall=vec(0,old?-.294:-(ribbon?3.317:1.913)*(1-f),0)
      const width=ribbon?.842:1
      strap(g,base,dir,fall,axis,[.102,.179,.368][level]*width,colour,[6,3,2][level],rnd(-.64,.64))
    }
    if(!ribbon&&!level&&j%2===0)panicle(g,tip,polar(a,1.94,.979),vec(0,-.53,0),tint(0xded7ac),rnd)
  }
}

// Small clumps in sunburnt turf. Arch old straw out to the sides and
// let young green blades push up through it in narrow uneven fans.
function fescue(g,level){
  const rnd=jitterSeed(231772)
  const counts=[53,23,10],width=[.213,.364,.783]
  for(let i=0;i<counts[level];i++){
    const a=i*turn+rnd(-.317,.37)
    const angle=a+rnd(-.628,.628)
    const age=rnd(.07,.981)
    const p=polar(a,age*rnd(.669,1.474),-.922)
    const radius=rnd(2.415,3.403)*age
    const h=rnd(6.24,10.38)+.37*(1-age)
    const tip=polar(angle,radius,h)
    const bend=polar(angle+turn,rnd(-.38,.3),-age*age*h*.883)
    const old=age>.786||age>.527&&rnd()<.28
    const colour=tint(old?(age>.87?0xba925c:0xad9b64):i%2?0x758533:0x70843e,rnd(.55,1.12))
    strap(g,p,tip,bend,side(a),width[level]*rnd(.768,1.194),colour,level?2:3,rnd(-.682,.451))
  }
}

function grass(g,form,level){
  const plume=form==='toetoe'
  const rnd=jitterSeed(plume?128444:5291)
  const count=[86,27,9][level]
  for(let i=0;i<count;i++){
    const fan=i%7
    const a=turn*fan+rnd(-.173,.173)
    const angle=i*turn
    const spread=rnd()
    const off=polar(a,.396,-.715)
    const span=4.03*spread+rnd(-.54,.494)
    const height=rnd(6.38,10.21)
    const base=off.clone().add(polar(angle,rnd(.053,.399)))
    const dir=polar(angle,span,height)
    const bend=vec(0,-height*spread*.835,0)
    const old=spread>.811&&rnd()<.59
    const colour=tint(old?0xa48854:plume?0xa4a059:0x899142,rnd(.546,1.127))
    const width=.145*[1,1.74,2.92][level]*rnd(.783,1.25)
    strap(g,base,dir,bend,side(angle),width,colour,[3,2,2][level],rnd(-.821,.873))
  }
  if(plume&&level<2)for(let i=0;i<(level?3:6);i++){
    const a=turn*i
    const tip=polar(a,rnd(1.53,3.497),rnd(8.125,11.06))
    const o=vec(0,-.52,0),joint=between(o,tip,.74).add(polar(a,-.357,.811))
    limb(g,[o,joint],[.041,.03],3,tint(0x947947))
    panicle(g,joint,tip.clone().sub(joint),vec(0,-.279,0),tint(0xdcd0aa),rnd,true)
  }
}

function trumpet(g,start,axis,colour,rnd){
  const length=rnd(.246,.387),r=rnd(.096,.138)
  const base=move(start,axis,length*.54),centre=move(start,axis,length)
  const first=g.vertex(start,axis,colour,.5,0,.592)
  for(let j=0;j<6;j++){
    const edge=axisFor(axis,j*Math.PI/3)
    const previous=move(centre,edge,r*.76)
    const petal=move(centre,axis,r*.816).addScaledVector(axisFor(axis,(j+.5)*Math.PI/3),r*1.112)
    g.vertex(move(base,edge,.041),edge,colour,.5,.51,.741)
    g.vertex(previous,edge,colour,.15,.769,.918)
    g.vertex(petal,move(edge,axis,-.461).normalize(),colour,.82,1,1.216)
    const a=first+1+j*3,b=first+1+(j+1)%6*3
    g.i.push(first,a,b,a,a+1,b,b,a+1,b+1,a+1,a+2,b+1)
  }
}

// Garden borders carry long, glossy arching foliage beneath fine blooms.
// Grow a handful of individual trumpets from each flowering stalk.
function lilies(g,white,level){
  const random=jitterSeed(white?64291:97373)
  const bloom=jitterSeed(white?34298:61466)
  const green=white?0x496837:0x456039
  const count=[61,27,11][level]
  for(let j=0;j<count;j++){
    const t=j*turn,a=t+random(-.31,.36)
    const f=random(.1,1)
    const root=polar(t,random(.13,1.16),-.961)
    const span=.618+3.369*f
    const dir=polar(a,span,random(6.32,8.694))
    const curl=polar(a+.8,-.271,-dir.y*(.261+.608*f))
    const c=tint(green,random(.791,1.379)*(.81+.354*f))
    strap(g,root,dir,curl,side(a),[.344,.691,1.126][level]*random(.777,1.216),c,
      [5,3,2][level],random(-.71,.772))
  }
  const heads=white?2:3
  for(let j=0;j<heads;j++){
    const a=j*turn+.518
    const root=polar(a,.327,-.538),tip=polar(a,j?.917:1.439,j?7.14-j*.41:8.63)
    const colour=white?0xe6e1cf:j===1?0x7174ca:0x898bdd
    limb(g,[root,between(root,tip,.741).add(polar(a,-.338)),tip],[.063,.058,.042],level?3:5,tint(0x6b843d))
    const n=[25,14,8][level]
    for(let i=0;i<n;i++){
      const y=(i/(n-1))*1.47-.472
      const axis=polar(i*turn+j,Math.sqrt(1-y*y),y).normalize()
      const end=move(tip,axis,bloom(.523,.934))
      const c=tint(colour,bloom(.744,1.131))
      if(!level){
        limb(g,[tip,end],[.011,.007],3,tint(0x718545))
        trumpet(g,end,axis,c,bloom)
      }else{
        const span=axis.clone().multiplyScalar(level===2?1.43:1.21)
        blade(g,tip,span,axisFor(axis,a),level===2?.812:.589,vec(0,-.082,0),c,2,0)
      }
    }
  }
}

// Evergreen standards pruned to a closely rounded crown. Keep one
// enclosed mass of foliage, with small shoots projecting beyond the cut.
function clipped(g,bark,photos,level,roots,shoots){
  const random=jitterSeed(38749)
  const top=vec(.154,4.24,.058)
  stem(bark,[vec(0,-1.12,0),vec(),vec(.084,1.79,.129),top],
    [.418,.293,.217,.114],0x8c7351,level)
  if(!level)for(let j=0;j<12;j++){
    const a=j*turn,start=between(vec(),top,random(.263,.672))
    const end=polar(a,random(1.82,2.297),random(3,6.456))
    const elbow=between(start,end,.53).add(polar(a+1.381,.361,.091))
    limb(bark,[start,elbow,end],[.094,.067,.021],5,tint(0xb99f81),{steps:2})
  }
  const count=[188,87,31][level]
  for(let j=0;j<count;j++){
    const sine=(j+.5)/count*2-1
    const a=j*turn+random(-.133,.134)
    const dir=polar(a,Math.sqrt(1-sine*sine),sine)
    const light=.691+.392*sine+random(.046,.331)
    const size=random(1.497,2.019)*[1,1.431,2.174][level]
    const o=move(vec(0,5.227,0),dir,4.084-size*.911)
    o.y=5.227+(o.y-5.227)*1.128
    const axis=dir.clone().addScaledVector(up,.296).normalize()
    const edge=axisFor(axis,random(-1.49,1.49))
    spray(photos,o,edge,axis,size*1.357,size,tint(0xf2edc1,light),1,2-level)
    if(!level){
      shoots.push({o,u:edge,v:axis,r:size,bias:light,shade:.951})
      while(roots.length<photos.p.length)roots.push(o.x,o.y,o.z)
      const start=move(o,axis,size*.402)
      for(let k=0;k<5;k++){
        const d=axis.clone().multiplyScalar(random(.479,1.186)).addScaledVector(edge,random(-.56,.596))
        const c=tint(k===3?0x839848:0x586b35,light)
        blade(g,start,d,axisFor(d.clone().normalize(),k*1.874),.361,vec(0,-.136,0),c,3,.31)
      }
    }
  }
}

function shrub(g,photos,form,level,roots,shoots){
  const trim=form==='hedge',flowers=form==='flowers',scrub=form==='scrub'
  const rnd=jitterSeed(trim?458:flowers?17432:scrub?1231:729)
  const count=trim?53:scrub?46:39
  const n=Math.ceil(count/[1,2.4,4.9][level])
  for(let i=0;i<n;i++){
    const f=rnd(.06,1),a=i*turn+rnd(-.27,.27)
    const reach=(trim?2.62:3.18*Math.sqrt(1-f*f))*rnd(.718,1.124)
    const y=(trim?6.61:6.78)*f
    const end=polar(a,reach,y),base=polar(a,reach*.092,-.916)
    if(!level){
      const mid=between(base,end,.573).add(polar(a+1.281,.315,.282))
      limb(g,[base,mid,end],[.078,.046,.014],4,tint(0x4b3d2e))
    }
    for(let j=0;j<(level?2:3);j++){
      const s=between(base,end,(j?.731:1)*[1,.856,.731][level])
      const tilt=a+j*2.14
      const v=polar(tilt,rnd(.18,.84),rnd(.46,1.12)).normalize()
      const u=axisFor(v,rnd(-1.16,1.28))
      const size=rnd(2.094,3.319)*[1,1.397,1.722][level]
      const box=flowers&&f>.456&&j===0?4:scrub&&i===23&&j===0?2:1
      const bias=rnd(.74,1.134)
      const col=tint(scrub?0xe3e5b5:0xf9f6df,bias*(.479+f*.538))
      spray(photos,s,u,v,size*1.239,size,col,box,2-level)
      if(!level){
        if(box===1){
          shoots.push({o:s,u,v,r:size,bias,shade:.443+f*.52})
          while(roots.length<photos.p.length)roots.push(s.x,s.y,s.z)
        }else while(roots.length<photos.p.length)roots.push(photos.p[roots.length])
      }
      if(!level&&j===0)for(let k=0;k<3;k++){
        const dir=polar(tilt+turn*k,rnd(.286,.543),rnd(-.17,.58))
        const root=move(s,v,rnd(.361,.888)*size)
        const c=tint(scrub?0x667036:0x527033,rnd(.688,1.03)*(.49+.463*f))
        blade(g,root,dir,axisFor(dir.clone().normalize(),rnd(-1.38,1.26)),.231,vec(0,-.13,0),c,4,.241)
      }
    }
  }
  if(trim)for(const geo of [g,photos])for(let i=0;i<geo.p.length;i+=3){
    const cap=4.12+.15*Math.sin(geo.p[i+1]*1.56)
    geo.p[i]=clamp(geo.p[i],-cap,cap)
    geo.p[i+2]=clamp(geo.p[i+2],-cap,cap)
    geo.p[i+1]=Math.min(geo.p[i+1],9.13+.18*Math.cos(geo.p[i]*1.59))
  }
}

export const gardenForms=new Set([...gardenBedding,'camellia','citrus','dragon','fescue','raupo','pukio','karamu','horoeka','astelia','nest','creeper','basalt','stone','kiokio','kawakawa','fern','mamaku','nikau','nikauYoung','palm','fan','fanTall','fanCompact','ti','lily','iris','flax','korari','toetoe','sedge','hedge','flowers','scrub','shrub','topiary','manawa','manawaTree'])
export const groundHugging=new Set([...gardenBedding,'fescue','raupo','pukio','kiokio','sedge','astelia','flax','korari','iris','lily','toetoe'])
export const leafyShrub=new Set(['creeper','shrub','hedge','flowers','scrub','topiary','manawa','manawaTree'])
export function plant(form,level,cache){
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
  else if(form.startsWith('nikau')||form==='palm')featherPalm(leaves,bark,form,level)
  else if(form==='citrus'||form==='camellia')standard(leaves,level,form==='citrus')
  else if(gardenBedding.includes(form))beddingPlant(leaves,form,level)
  else if(form==='creeper')creeper(leaves,photos,level,roots,shoots)
  else if(form==='kiokio')kiokio(leaves,level)
  else if(form==='kawakawa')kawakawa(leaves,level)
  else if(form==='karamu')karamu(leaves,level)
  else if(form==='horoeka')horoeka(leaves,level)
  else if(form==='astelia'||form==='nest')astelia(leaves,level,form==='nest',strap)
  else if(form==='ti'||form==='dragon')cabbage(leaves,bark,level,form==='dragon')
  else if(form==='lily'||form==='iris')lilies(leaves,form==='lily',level)
  else if(form==='flax'||form==='korari')harakeke(leaves,level,form==='korari')
  else if(form==='pukio')pukio(leaves,level)
  else if(form==='raupo')raupo(leaves,level)
  else if(form==='fescue')fescue(leaves,level)
  else if(form==='sedge'||form==='toetoe')grass(leaves,form,level)
  else if(form==='topiary')clipped(leaves,bark,photos,level,roots,shoots)
  else shrub(leaves,photos,form,level,roots,shoots)
  const parts=[]
  const palm=form==='fan'||form==='fanTall'||form.startsWith('nikau')||form==='palm'
  if(bark.i.length)parts.push([bark.geometry(),(palm?'treeWoodPalm':'treeWood')+level])
  if(leaves.i.length)parts.push([leaves.geometry(),(form==='fern'||form==='mamaku'?'treeSilver':'treeFlax')+level])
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
