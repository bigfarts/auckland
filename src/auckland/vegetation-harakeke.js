// Harakeke (Phormium tenax). The blades belong to overlapping flat
// fans, with the oldest pair bending back on either side. A flowering
// clump uses the same height convention, measured to the top of its
// kōrari. Morphology and proportions follow the NZPCN species account.
import {between,move,polar,vec,up,cross,tint,limb,blade,axisFor} from './vegetation-geometry.js'
import {jitterSeed} from './world.js'
import {habit,seasonalPart} from './vegetation-garden-calendar.js'

const turn=2.39996323
// Channelled basal sheaths open out into broad blades. Only the upper
// third of a mature leaf falls back, with thin strips at a worn tip
// parting to either side of the vascular fibres. Keep all detail inside
// the planting envelope, especially along the CMJ traffic barriers.
function leaf(g,level,base,angle,height,arc,age,width,twist,sweep,colour,dry,seed){
  const rnd=jitterSeed(seed)
  const n=level===2?3:level?5:age<.21?6:age>.61?10:8
  const half=level?1:2
  const outward=polar(angle,1),normal=polar(angle+Math.PI/2,1)
  const hinge=rnd(.486,.702),weathered=dry||age>.347&&rnd()<.429
  const tear=!level&&weathered&&rnd()<(dry?.664:.41)
  const curved=.039+.64*age**1.941
  const curl=(dry?.32:.259)*age**1.549
  const lap=rnd(-.143,.172),wind=rnd(-.229,.301)
  const w=width*[.932,1.293,2.11][level]
  const shade=weathered?tint(dry?0x836335:rnd()<.57?0x9a733d:0x68512a,rnd(.426,.951)):colour
  const darkEdge=weathered&&rnd()<.571?(rnd()<.5?1:-1):0
  let last
  for(let j=0;j<=n;j++){
    const t=j/n,q=t*t
    // Fall back along the direction of the fan. Roll the end about
    // its own tangent, keeping the two halves joined at the raised keel.
    const bent=Math.max(0,(t-hinge)/(1-hinge))
    const p=move(base,outward,arc*t*(.402+.721*t-.123*q))
    p.y+=height*(t*(1-curved*q)-curl*bent*bent)
    const wave=.77*lap*Math.sin(Math.PI*t)
    p.addScaledVector(normal,sweep*q+wave)
    const tan=outward.clone().multiplyScalar(arc*(.402+1.442*t-.369*q))
    tan.addScaledVector(up,height*(1-3*curved*q-2*curl*bent/(1-hinge)))
      .addScaledVector(normal,2*sweep*t+2.419*lap*Math.cos(Math.PI*t)).normalize()
    const rib=cross(normal,tan)
    const roll=twist*t*(.273+.727*t)+wind*Math.sin(4.061*t)
    const edge=cross(tan,rib).applyAxisAngle(tan,roll)
    const face=cross(edge,tan)
    const idx=g.p.length/3
    if(j===n){
      if(!tear){
        g.vertex(p,face,shade,-3.5,1,.914)
        for(let k=0;k<half;k++)g.i.push(last+k,last+k+1,idx)
      }else for(let k=0;k<2;k++){
        const sign=k?1:-1
        const q=move(p,edge,sign*w*rnd(.14,.597)).addScaledVector(tan,rnd(-.218,.072))
        q.y-=rnd(.026,.231)
        const i=g.vertex(q,move(face,edge,rnd(-.397,.387)).normalize(),shade,-3.5+.174*sign,1,.827)
        g.i.push(last+k,last+k+1,i)
      }
      break
    }
    const fold=.21+.516*(1-t)**2-.093*age
    const r=.5*w*(.929+.193*Math.sin(t*3.063)-.697*q*t)
    const light=.277+.758*Math.min(1,1.32*t)
    for(let k=0;k<=half;k++){
      const u=2*k/half-1
      const edgeWear=darkEdge!==0&&u===darkEdge&&j+2===n
      const worn=weathered&&(edgeWear||j===n-1&&tear)
      const node=move(p,edge,u*r*(edgeWear?.757:1)).addScaledVector(face,Math.abs(u)*r*fold)
      const direction=move(face,edge,-u*fold*1.772).normalize()
      // Negative U selects the longitudinal fibre and pigmented margin
      // in the common strap material, retaining the regular depth pass.
      const c=worn?shade:colour
      g.vertex(node,direction,c,-3.5+.5*u,t,light*(k===1&&!level?1.104:.974))
    }
    if(j)for(let k=0;k<half;k++)g.quad(last+k,idx+k)
    last=idx
  }
}

// NZPCN describes the woody 3-sided erect capsules and the red six-
// tepalled flowers. Open a few tips so the cream filament stands clear
// of the bract. Older capsules stay black on the persistent kōrari.
function bud(g,p,axis,dry,rnd){
  const open=!dry&&rnd()<.557
  const w=dry?rnd(.023,.036):rnd(.019,.027)
  const l=dry?rnd(.193,.361):rnd(.101,.178)
  const direction=axis.clone().normalize()
  const q=move(p,direction,l)
  const tip=dry?tint(0x2e2724):tint(0xb85531)
  const colour=dry?tint(rnd()<.67?0x372523:0x4a3228):tint(0x902e1e,rnd(.814,1.163))
  const count=open?4:3
  const a=g.vertex(p,direction,colour,-1,0,.499)
  const radial=[]
  for(let i=0;i<count;i++){
    const edge=axisFor(direction,6.283185*i/count)
    radial.push(edge)
    g.vertex(move(between(p,q,.436),edge,w),edge,colour,-1,.431,i%2?.874:1.044)
    g.vertex(move(between(p,q,.873),edge,w*(open?.919:.731)),edge,colour,-1,.813)
  }
  const end=g.vertex(q,direction,tip,-1,1)
  for(let i=0;i<count;i++){
    const u=a+1+i*2,v=a+1+(i+1)%count*2
    g.i.push(a,v,u,u,v,v+1,u,v+1,u+1,u+1,v+1,end)
    if(!open)continue
    const edge=radial[i]
    const q1=move(q,edge,1.241*w).addScaledVector(direction,rnd(.011,.024))
    const k=g.vertex(q1,move(direction,edge,-.667).normalize(),tip,-1,1)
    g.i.push(u+1,v+1,k)
  }
  if(open){
    const c=tint(0xc78b40),edge=radial[0]
    const stem=move(q,direction,rnd(.039,.068))
    const k=g.vertex(move(q,edge,.005),edge,c,-1,0)
    g.vertex(move(q,edge,-.005),edge,c,-1,0)
    g.vertex(stem,direction,c,-1,1)
    g.i.push(k,k+1,k+2)
  }
}

function stalk(g,level,base,a,top,dry,rnd){
  const dark=tint(dry?0x362f2b:0x522b21)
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
      const c=tint(dry?0x76532e:cool?0x405c47:0x4a6136,light)
      leaf(g,level,base,angle,height,arc,age,width,twist,sweep,c,dry,4271+i*127+j*973)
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
