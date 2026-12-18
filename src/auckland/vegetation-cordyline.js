import {between,tint,limb,move,vec,up,polar,cross,axisFor} from './vegetation-geometry.js'
import {seasonalPart,habit} from './vegetation-garden-calendar.js'
import {clamp,jitterSeed} from './world.js'

// Tī kōuka stays single-stemmed until its first flowering. Repeated
// blooms leave forks carrying independent rosettes and skirts.
// Heights are in the shared ten-metre frame. The canopy survey sets
// the final axes, so short and narrow plants need different leaf arcs.
const turn=2.39996323
// Each head stores its supporting joint, tip (x,y,z) and stem radius.
// Joints 0 and 1 are the upper and lower forks. Each new arm adds
// a joint where the next generation of stems can branch from it.
const stages={
  tiRosette:{reach:3.661,rise:5.202,blade:.147,count:207,heads:[
    [0,.091,5.078,.144,.218]
  ]},
  tiYoung:{reach:3.747,rise:3.363,blade:.117,count:225,heads:[
    [0,.171,7.091,.049,.251]
  ]},
  ti:{reach:2.214,rise:1.956,blade:.101,count:132,heads:[
    [0,.191,8.356,.316,.205],
    [1,-1.461,6.373,.913,.179],
    [1,1.079,6.871,-1.484,.194],
    [2,.923,7.541,1.371,.152],
    [4,-.419,5.612,-1.596,.139]
  ]},
  tiTall:{reach:2.328,rise:1.214,blade:.107,count:109,heads:[
    [0,1.207,9.218,1.694,.159],
    [1,-2.171,5.102,.421,.143],
    [0,2.063,6.809,-.881,.141],
    [2,.582,8.186,1.882,.115],
    [3,-1.271,5.684,-1.711,.118],
    [4,-.119,6.101,-1.911,.12],
    [2,-.743,7.504,1.616,.109]
  ]}
}

export function cordyline(g,bark,level,form,collar){
  const stage=stages[form],small=form==='tiRosette',tall=form==='tiTall'
  const young=small||form==='tiYoung'
  const fork=vec(.089,small?2.496:young?2.826:3.047,-.071)
  const hub=vec(young?.082:.278,small?3.182:young?4.68:tall?4.624:4.428,.193)
  const scale=small?.669:young?.739:tall?.877:1
  limb(bark,[vec(0,-1.38,0),vec(0,-.015,0),vec(.011,.276,0),vec(.018,.713,-.013),
    vec(.037,1.429,-.042),vec(.033,2.198,-.057),fork,hub],
    [.632,.51,.429,.379,.356,.342,.341,.252].map(r=>r*scale),
    [14,7,4][level],tint(0x978b81),{root:true,steps:[4,2,1][level],phase:1.723})
  collar(bark,.51*scale,level,true)
  const joints=[hub,fork]
  for(const [id,[socket,x,y,z,r]] of stage.heads.entries()){
    const base=joints[socket],tip=vec(x,y,z)
    const a=Math.atan2(z-base.z,x-base.x)
    const spread=young?.068:tall?.379:.244
    const elbow=between(base,tip,.344).add(polar(a+.674,spread,-.134))
    const neck=between(base,tip,.789).add(polar(a+.153,.787*spread,-.123))
    const end=move(tip,up,-.204)
    joints.push(elbow)
    limb(bark,[base,elbow,neck,end,tip],[r*1.064,r*.865,r*.745,r*.681,r*.732],
      [9,6,4][level],tint(0xb6a99b,id?.866:.968),{steps:level?1:3,closed:!level})
    rosette(g,level,tip,a,id,stage)
    if(!young&&(id===1||id===3||tall&&id===5))
      panicle(g,level,tip,a-.202,stage,id)
  }
}

// A leaf grows along a circular arc. Increasing the tangent towards
// the tip bends an older blade down without stretching it. Local
// vertical pitch compensates for the aspect ratio of the measured tree.
function rosette(g,level,tip,bearing,id,stage){
  const rnd=jitterSeed(1749+id*619)
  const size=id?rnd(.863,1.061):1
  const n=Math.round(stage.count*size)
  const tilt=rnd(-.237,.287),skirt=rnd(.181,.271)
  for(let j=0;j<n;j++){
    const age=(j+.5)/n
    const dry=age+rnd(-.047,.048)<skirt,open=clamp((age-skirt)/(1-skirt),0,1)
    const a=bearing+j*turn+rnd(-.103,.106)
    let scale=size*rnd(.787,1.148)*(dry?rnd(.412,1.184):1-.147*open**3)
    if(stage===stages.tiRosette)scale=Math.min(scale,dry?.678:age<.27?.877:1.124)
    const width=stage.blade*rnd(.724,1.271)*(dry?.816:1)
    const light=rnd(.626,1.196)*(.681+.426*age)
    const colour=tint(dry?(j%3?0x846447:0x705a3d):open<.12?0x586333:age<.618?0x486333:age<.863?0x577835:0x6f8a43,light)
    const start=dry?rnd(1.89,2.593):
      .192+1.847*(1-open)**1.484+rnd(-.173,.178)+tilt*Math.cos(a-bearing)
    const turnThrough=dry?rnd(3.196,3.623)-start:
      .151+(1-open)**1.07*rnd(.327,.972)
    const twist=rnd(-1.153,1.172),sway=rnd(-.201,.208)
    const kink=rnd(-.139,.146)*(dry?1.426:1-open)
    if(level===1&&j%2||level===2&&j%6)continue
    const base=move(tip,polar(a,.042,-.154+.134*age))
    const edge=polar(a+Math.PI*.5,1)
    const span=scale*stage.reach,rise=scale*stage.rise
    const fold=level?1:2
    const count=level===2?2:level?3:dry?6:open<.357?5:4
    let previous
    for(let i=0;i<=count;i++){
      const f=i/count,angle=start+turnThrough*f
      const r=span*(Math.cos(start)-Math.cos(angle))/turnThrough
      const dy=rise*(Math.sin(angle)-Math.sin(start))/turnThrough
      const p=move(base,polar(a,r,dy)).addScaledVector(edge,span*f*(sway*f+kink*Math.sin(5.45*f)))
      const tangent=polar(a,span*Math.sin(angle),rise*Math.cos(angle))
        .addScaledVector(edge,span*(2*sway*f+kink*(Math.sin(5.45*f)+5.45*f*Math.cos(5.45*f)))).normalize()
      const normal=cross(edge,tangent).applyAxisAngle(tangent,twist*f*f)
      const ix=g.p.length/3
      if(i===count){
        const end=open<.136&&j%3===1?tint(0x957b49,light):colour
        g.vertex(p,normal,end,.5,1,dry?.947:1.222)
        for(let j=0;j<fold;j++)g.i.push(previous+j,previous+j+1,ix)
      }else{
        const side=cross(tangent,normal)
        const d=width*(1.027+.053*Math.sin(Math.PI*f)-.922*f**3)*[1,1.981,4.696][level]
        const lip=.59-.382*f
        for(let k=0;k<=fold;k++){
          const u=k/fold-.5
          const point=move(p,side,d*u).addScaledVector(normal,Math.abs(u)*d*lip)
          const n=move(normal,side,-2*u*lip).normalize()
          g.vertex(point,n,colour,u+.5,f,(.481+.727*f**.687)*(u?.942:1.128))
        }
        if(i)for(let j=0;j<fold;j++)g.quad(previous+j,ix+j)
      }
      previous=ix
    }
  }
}

// Tiny white florets sit along branching racemes. Join their stems
// before marking the entire spray with one seasonal attachment so the
// expanding head and its cast shadow stay connected to the rosette.
function panicle(g,level,root,bearing,stage,id){
  const from=g.uv.length
  const rnd=jitterSeed(id*2541+391),a=bearing+(id===3?1.046:-.723)
  const d=stage.reach,h=stage.rise
  const mid=move(root,polar(a,.384*d,.569*h))
  const tip=move(mid,polar(a+.13,.512*d,.499*h))
  const tangent=tip.clone().sub(mid).normalize()
  limb(g,[root,mid,tip],[.051,.037,.013],level?3:5,tint(0xafaf6e))
  const n=23
  for(let j=0;j<n;j++){
    const t=(j+.5)/n
    const p=between(mid,tip,t)
    const axis=axisFor(tangent,j*turn+.461)
    const edge=cross(tangent,axis)
    const span=d*rnd(.236,.391)*(1-.82*t)
    const wing=move(p,axis,span).addScaledVector(tangent,d*rnd(.119,.227))
    const count=7
    if(!level||level===1&&!(j%2))limb(g,[p,wing],[.016,.007],3,tint(0xc7bd85))
    for(let i=0;i<count;i++){
      const f=(i+.4)/count
      const start=between(p,wing,f)
      const dir=move(tangent,edge,(i%2?1:-1)*rnd(.327,1.421)).normalize()
      const end=move(start,dir,rnd(.116,.202)*d)
      const c=tint(0xffefcd,rnd(.686,1.206))
      const width=rnd(.023,.043),lean=rnd(-.425,.476)
      if(level===1&&(j%2||i%3)||level===2&&(j%4||i!==5))continue
      const r=level===2?.204:level?.081:width
      const steps=level?2:5
      const base=level===2?p:start
      const side=cross(dir,axis)
      let previous
      for(let k=0;k<=steps;k++){
        const f=k/steps
        const point=between(base,end,f)
        const edge=side.clone().applyAxisAngle(dir,lean+1.976*f)
        const normal=cross(edge,dir)
        const first=g.p.length/3
        if(!k||k===steps){
          g.vertex(point,normal,c,.5,f,k?.961:.354)
          if(k)g.i.push(previous,previous+1,first)
        }else{
          const flare=r*(1.214-.507*f)
          g.vertex(move(point,edge,-flare*(k%2?1.192:.496)),normal,c,0,f,k%2?1.237:.682)
          g.vertex(move(point,edge,flare*(k%2?.512:1.196)),normal,c,1,f,k%2?.544:1.176)
          if(k===1)g.i.push(previous,first+1,first)
          else g.quad(previous,first)
        }
        previous=first
      }
    }
  }
  seasonalPart(g,from,habit.cordyline,root)
}
