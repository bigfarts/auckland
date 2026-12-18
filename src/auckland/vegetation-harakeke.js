// Harakeke (Phormium tenax). The blades belong to overlapping flat
// fans, with the oldest pair bending back on either side. A flowering
// clump uses the same height convention, measured to the top of its
// kōrari. Morphology and proportions follow the NZPCN species account.
import {between,move,polar,vec,up,cross,tint,limb,blade,axisFor} from './vegetation-geometry.js'
import {jitterSeed} from './world.js'
import {habit,seasonalPart} from './vegetation-garden-calendar.js'

const turn=2.39996323
function leaf(g,level,base,angle,height,arc,age,width,twist,sweep,colour){
  const n=[9,5,3][level],half=!level?2:1
  const outward=polar(angle,1),normal=polar(angle+Math.PI/2,1)
  const curve=.051+.887*age**2.18
  const fold=.35-.16*age
  const w=width*[1,1.32,2.18][level]
  let last
  for(let j=0;j<=n;j++){
    const t=j/n,q=t*t
    const p=move(base,outward,arc*t*(.604+.396*t))
    p.y+=height*t*(1-curve*q)
    p.addScaledVector(normal,sweep*q)
    const tan=outward.clone().multiplyScalar(arc*(.604+.792*t))
    tan.addScaledVector(up,height*(1-3*curve*q)).addScaledVector(normal,2*sweep*t).normalize()
    const rib=cross(normal,tan)
    const edge=cross(tan,rib).applyAxisAngle(tan,twist*q)
    const face=cross(edge,tan)
    const idx=g.p.length/3
    if(j===n){
      g.vertex(p,face,colour,-3.5,1,.86)
      for(let k=0;k<half;k++)g.i.push(last+k,last+k+1,idx)
      break
    }
    const r=.5*w*(.924+.149*Math.sin(t*3.142)-.753*q*q)
    for(let k=0;k<=half;k++){
      const u=2*k/half-1
      const node=move(p,edge,u*r).addScaledVector(face,Math.abs(u)*r*fold)
      const direction=move(face,edge,-u*fold*1.74).normalize()
      // Negative U selects the longitudinal fibre and dark margin in
      // the common leaf shader, retaining the regular depth material.
      g.vertex(node,direction,colour,-3.5+.5*u,t,.323+.713*Math.min(1,1.43*t))
    }
    if(j)for(let k=0;k<half;k++)g.quad(last+k,idx+k)
    last=idx
  }
}

function bud(g,p,axis,dry,rnd){
  const w=dry?.028:.023,l=dry?rnd(.194,.318):rnd(.113,.172)
  const direction=axis.clone().normalize(),q=move(p,direction,l)
  const tip=dry?tint(0x382421):tint(0xb66b31)
  const colour=dry?tint(0x522c21):tint(0x9b402b,rnd(.81,1.138))
  const a=g.vertex(p,direction,colour,.5,0,.662)
  for(let i=0;i<3;i++){
    const edge=axisFor(direction,2.094395*i)
    g.vertex(move(between(p,q,.512),edge,w),edge,colour,i/3,.512)
    g.vertex(move(between(p,q,.871),edge,w*.731),edge,colour,i/3,.871)
  }
  const end=g.vertex(q,direction,tip,.5,1)
  for(let i=0;i<3;i++){
    const u=a+1+i*2,v=a+1+(i+1)%3*2
    g.i.push(a,v,u,u,v,v+1,u,v+1,u+1,u+1,v+1,end)
  }
}

function stalk(g,level,base,a,top,dry,rnd){
  const dark=tint(dry?0x392e23:0x552c22)
  const phase=polar(a+.83,rnd(.421,1.571))
  const at=t=>between(base,top,t).addScaledVector(phase,t*(t-1))
  const n=dry?7:9
  const collar=t=>.61+.378*t
  const axis=Array.from({length:n},(_,i)=>at(collar(i/n)))
  const trunk=level?[base,at(.59),top]:[base,at(.391),...axis,top]
  const girth=trunk.map((_,i)=>(level===2?.061:.042)*(1-.72*(i/(trunk.length-1))**1.41))
  limb(g,trunk,girth,level?3:5,dark)
  for(let i=0;i<n;i++){
    const spread=(1.124-.741*i/n)*rnd(.842,1.184)
    const side=a+Math.PI*(i%2)+rnd(-.491,.494)
    const start=axis[i]
    const mid=move(start,polar(side,.481*spread,.456*spread))
    const bow=move(mid,polar(side+.187,rnd(.237,.392)*spread,.117*spread))
    const end=move(bow,polar(side+.322,.112*spread,.557*spread))
    const pods=jitterSeed(6438+i*1935+(dry?217:0))
    if(level===2){
      if(i%3!==0)limb(g,[start,end],[.049,.041],3,dark)
      continue
    }
    if(level)limb(g,[start,bow,end],[.026,.018,.012],3,dark)
    else{
      limb(g,[start,mid,bow,end],[.023,.017,.014,.008],4,dark)
      // One dry bract wraps each joint. The long parallel terminal
      // cluster closes the otherwise bare end of the main stem.
      const across=polar(side+Math.PI/2,1)
      blade(g,start,polar(side,.182,.538),across,.101,vec(0,-.085,0),tint(0x634235),3,.191)
    }
    const k=dry?6:11
    for(let j=0;j<k;j++){
      const f=(j+.279)/k
      const p=f<.32?between(mid,bow,f/.32):between(bow,end,(f-.32)/.68)
      const direction=polar(side+turn*j,pods(.381,.831),pods(.652,1.237)).normalize()
      if(!level)bud(g,p,direction,dry,pods)
      else if(j%2===0)blade(g,p,direction.multiplyScalar(.291),axisFor(direction,side),
        .132,vec(),dry?dark:tint(0x934331),2,0)
    }
  }
  if(!level)for(let i=0;i<10;i++){
    const p=between(axis.at(-1),top,i*.1)
    const direction=polar(i*turn,.38,.87)
    bud(g,p,direction,dry,rnd)
  }
}

export function harakeke(g,level,flower){
  const rng=jitterSeed(flower?741617:128113)
  const scale=flower?.647:1
  const fans=flower?10:8
  for(let i=0;i<fans;i++){
    const angle=i*turn+rng(-.423,.423)
    const direction=angle+rng(-.644,.636)
    const centre=polar(angle,rng(.398,1.096),-.766)
    const stature=scale*rng(10.518,12.32)
    const cool=rng()>.563
    const n=flower?15:13
    for(let j=0;j<n;j++){
      const sign=j%2?1:-1
      const age=(j+rng(.078,.949))/n
      const base=move(centre,polar(direction,sign*age*.308))
      const angle=direction+(sign<0?Math.PI:0)+rng(-.261,.251)
      const arc=(.261+3.247*age**.58)*rng(.867,1.083)
      const height=stature*rng(.941,1.043)*(.919+.078*age)
      const dry=age>.813&&rng()<.631
      const width=rng(.208,.323)
      const twist=rng(-1.512,1.498)
      const sweep=rng(-.719,.683)
      const light=rng(.791,1.167)*(1.039-.261*age)
      if(level===1&&j%3===1||level===2&&(j%4!==1||i%3===2))continue
      const c=tint(dry?0x77583b:cool?0x495e48:0x586437,light)
      leaf(g,level,base,angle,height,arc,age,width,twist,sweep,c)
    }
  }
  if(flower)for(let i=0;i<3;i++){
    const a=i*turn+.37
    const base=polar(a,i?.817:.343,-.617)
    const top=polar(a,i?1.891:.818,i?9.537-.196*i:10.013)
    const first=g.uv.length
    stalk(g,level,base,a,top,i!==2,jitterSeed(76253+383*i))
    if(i===2)seasonalPart(g,first,habit.flax,base)
  }
}
