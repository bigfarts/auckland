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
    const pigment=compact?(dry?0x725745:0x536549):dry?0x8e663f:f<.292?0x52694c:0x728252
    const frond=tint(pigment,(.68+.47*f)*random(.723,1.193))
    const span=random(1.476,1.891)*(dry?.817:1)
    // Every retained fan has identical veins and pose at all distances.
    // Do not reseed the canopy when we reduce the number of folds.
    if(level===1&&j%4===2||level===2&&j%5>1)continue
    const colour=tint(dry?0x846046:0x999053,.573+.341*f)
    if(level===2)limb(g,[base,centre],[.084,.061],3,colour)
    else limb(g,[base,elbow,centre],[.078,.049,.033],level?3:5,colour,{steps:level?1:2})
    palmate(g,centre,rib,edge,h,span,frond,level,jitterSeed(621157+2789*j),dry)
  }
  if(level<2)for(let j=0;j<53;j++){
    const a=j*turn,o=top.clone().add(polar(a,compact?.346:.229,random(-.491,.03)*h))
    const old=polar(a,random(.314,.756),-random(.483,1.881)*h)
    const fall=polar(a-.14,-old.length()*.18,-.328*h)
    const col=tint(j%4?0x7d5943:0x987450,random(.53,1.014))
    if(level&&j%2)continue
    strap(g,o,old,fall,side(a),level?.241:.171,col,level?2:4,.493)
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
  const lean=polar(rnd(0,6.28),nikau?.174:.316)
  const h=young?5.78:nikau?6.211:7.946
  const top=move(vec(0,h,0),lean),crown=move(top,up,nikau?-.762:-.537)
  const trunk=[vec(0,-1.19,0),vec(0,0,0),vec(0,.43,0),move(vec(0,h*.49,0),lean,.318),crown]
  const scale=young?.824:nikau?.86:1.366
  stem(bark,trunk,[.432,.373,.276,.251,.243].map(r=>r*scale),0xd3c6b6,level,nikau?24.9:15.8,nikau?1:5)
  rootCollar(bark,.373*scale,level)
  const cap=[crown,move(crown,up,.274),top,move(top,up,.247)]
  const collar=nikau?[.212,.342,.292,.154]:[.302,.436,.377,.143]
  limb(g,cap,collar,[14,7,4][level],tint(nikau?0x61773d:0x725635),{steps:level?1:4})
  if(!nikau&&level<2){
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
  const total=young?14:nikau?18:39
  for(let i=0;i<total;i++){
    const a=turn*i+spineRng(-.209,.202),f=i/(total-1)
    const length=spineRng(.864,1.087)
    const r=length*(nikau?2.793-2.064*f:3.781-2.594*f**1.44)
    const y=length*(nikau?(young?2.921:2.486)+f*1.579:1.282+f*1.194)
    const drop=length*(nikau?1.472-1.216*f:2.67-2.389*f**.81)
    const root=top.clone().add(polar(a,.13,i*(nikau?.006:.0039)))
    const spine=polar(a,r,y)
    const bow=side(a).multiplyScalar(spineRng(-.474,.433)).addScaledVector(up,-drop)
    const at=t=>move(root,spine,t).addScaledVector(bow,t*t)
    const pigment=nikau?0x687c40:i<6?0x786740:0x637c49
    const colour=tint(pigment,spineRng(.716,1.117)*(.614+.394*f))
    // A single rib curves through the paired blades. At lower detail
    // derive the base from the reduced rib, so no leaf ever floats
    // below it at the midpoint of an arc.
    const n=[8,5,3][level]
    const path=Array.from({length:n+1},(_,j)=>at(j/n))
    limb(g,path,path.map((_,j)=>mix(.052,.008,j/n)),level?3:5,tint(0x90874b,.593+f*.298))
    const count=(nikau?[38,17,6]:[34,16,6])[level]
    for(let j=0;j<count;j++)for(const sign of [-1,1]){
      const t=.169+.804*(j+rnd(.087,.888))/count
      const k=Math.floor(t*n)
      const p=between(path[k],path[k+1],t*n-k),tangent=move(spine,bow,2*t).normalize()
      const length=(nikau?.984:.96)*Math.pow(Math.sin(t*2.98),.813)*rnd(.761,1.224)
      const shaft=side(a).multiplyScalar(length*sign).addScaledVector(tangent,length*.306)
        .addScaledVector(up,length*(nikau?rnd(.188,.761):rnd(.062,.33)))
      const fall=move(vec(0,-length*rnd(.33,.746),0),tangent,length*.107)
      const leaf=tint(colour,rnd(.79,1.157))
      blade(g,p,shaft,tangent,[.073,.163,.441][level],fall,leaf,level?2:4,level?0:.21,rnd(-.473,.348))
    }
  }
  if(!level&&nikau&&!young)nikauBerries(g,crown,rnd)
  if(level<2&&!nikau)for(let j=0;j<(level?14:31);j++){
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

export const gardenForms=new Set([...gardenBedding,'camellia','citrus','dragon','fescue','raupo','pukio','karamu','horoeka','astelia','nest','creeper','basalt','stone','kiokio','kawakawa','fern','mamaku','nikau','nikauYoung','palm','fan','fanTall','fanCompact','ti','lily','iris','flax','korari','toetoe','sedge','hedge','flowers','scrub','shrub','topiary','manawa','manawaTree'])
export const groundHugging=new Set([...gardenBedding,'fescue','raupo','pukio','kiokio','sedge','astelia','flax','korari','iris','lily','toetoe'])
export const leafyShrub=new Set(['creeper','shrub','hedge','flowers','scrub','topiary','manawa','manawaTree'])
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
  else if(form==='lily'||form==='iris')agapanthus(leaves,form==='lily',level)
  else if(form==='flax'||form==='korari')harakeke(leaves,level,form==='korari')
  else if(form==='pukio')pukio(leaves,level)
  else if(form==='raupo')raupo(leaves,level)
  else if(form==='sedge'||form==='toetoe'||form==='fescue')tussock(leaves,form,level)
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
