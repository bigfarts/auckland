// Small garden standards. The stems, load-bearing forks and fruit-bearing
// shoots share one seed across all tiers. Random leaf details use another
// so moving through a garden never changes the disposition of the branch.
import {jitterSeed} from './world.js'
import {habit,seasonalPart} from './vegetation-garden-calendar.js'
import {vec,polar,between,move,up,tint,limb,blade,cross,axisFor} from './vegetation-geometry.js'
const turn=2.39996323

function fruit(g,p,r,c,level){
  const n=level?5:10
  const tiers=level?2:6
  let previous
  for(let k=0;k<=tiers+1;k++){
    const t=(k/(tiers+1)-.5)*Math.PI
    const h=Math.sin(t),w=Math.cos(t),start=g.p.length/3
    if(!k||k>tiers){
      g.vertex(move(p,up,h*r*1.28),vec(0,h,0),c,-1,k?1:0,.827+h*.174)
    }else for(let i=0;i<n;i++){
      const normal=polar(6.283185*i/n,w,h)
      const q=move(p,normal,r)
      q.y+=.113*h*r
      g.vertex(q,normal,c,-1,k/(tiers+1),.807+h*.191)
    }
    if(k)for(let i=0;i<n;i++){
      const j=(i+1)%n
      if(k===1)g.i.push(previous,start+i,start+j)
      else if(k>tiers)g.i.push(previous+j,previous+i,start)
      else g.i.push(previous+i,start+i,previous+j,previous+j,start+i,start+j)
    }
    previous=start
  }
}

function flower(g,p,axis,r,c,level){
  const n=level?6:15
  const m=g.vertex(p,axis,tint(0xecba61),.5,0,.714)
  for(let i=0;i<n;i++){
    const radial=axisFor(axis,i*turn),side=cross(axis,radial)
    const k=i<6?1:i<11?.741:.531
    const leaf=move(move(p,radial,r*k),axis,r*(1.4-k))
    const norm=move(axis,radial,-.384).normalize()
    const j=g.vertex(move(leaf,side,-r*.474*k),norm,c,0,.73,.827)
    g.vertex(move(leaf,side,r*.474*k),norm,c,1,.73,.917)
    g.i.push(m,j,j+1)
    if(!level){
      g.vertex(move(leaf,radial,.311*r*k).addScaledVector(axis,.228*r),norm,c,.5,1,1.132)
      g.i.push(j,j+2,j+1)
    }
  }
}

export function standard(g,level,citrus){
  const rnd=jitterSeed(citrus?93839:16399),leaf=jitterSeed(1232)
  const shoulder=citrus?2.04:1.21
  const trunk=[vec(0,-1.38,0),vec(.03,.21,0),vec(-.11,shoulder,.09),vec(.146,4.513,-.132)]
  const bark=tint(citrus?0x665233:0x625248)
  limb(g,trunk,[.287,.184,.152,.057],level?4:7,bark,{root:true,steps:level?1:2})
  const branches=citrus?16:17
  for(let i=0;i<branches;i++){
    const t=i/(branches-1)
    const a=turn*i+rnd(-.197,.272)
    const origin=between(trunk[2],trunk[3],t)
    const reach=(citrus?2.667:2.592)*Math.sqrt(1-t*t)*rnd(.848,1.156)
    const top=polar(a,reach,shoulder+1.671+(6.41-shoulder)*t+rnd(-.536,.456))
    const knee=move(between(origin,top,.451),polar(a+.573,.446,-.14))
    if(level<2)limb(g,[origin,knee,top],[.082,.061,.018],level?3:4,bark)
    for(let j=0;j<5;j++){
      const angle=a+j*turn+rnd(-.45,.311)
      const base=between(knee,top,.13+.217*j)
      const end=move(base,polar(angle,rnd(.527,1.218),rnd(.826,1.592)))
      const count=[9,6,4][level]
      const bearing=citrus?j===4&&i%3!==0||j===3&&i%5===1:j===4||j===3&&i%2===0
      const colour=citrus?i%3===0?0xb8b03b:0xdfb234:i%4===0?0xd56b6b:0xbf3e5c
      if(level===2&&j%2)continue
      if(!level)limb(g,[base,end],[.036,.008],3,bark)
      const axis=end.clone().sub(base).normalize()
      for(let k=0;k<count;k++){
        const f=(k+1)/count
        const th=angle+turn*k
        const origin=between(base,end,f)
        const across=axisFor(axis,th)
        const dir=move(across,axis,.516+.31*f).normalize()
        const edge=cross(dir,axis)
        const size=leaf(.509,.836)*[1,1.183,1.612][level]
        const fresh=k===count-1
        const green=citrus?fresh?0x809836:0x456324:fresh?0x5e8539:0x2b512d
        const c=tint(green,leaf(.741,1.231)*(.566+.371*f+.119*t))
        blade(g,origin,dir.multiplyScalar(size),edge,size*(citrus?.412:.488),
          vec(0,-.216*size,0),c,level?2:5,level?0:.164,.218)
      }
      if(!bearing)continue
      if(citrus){
        const root=between(base,end,.837)
        fruit(g,move(root,up,-.213),level?.248:.192,tint(colour,.876+.018*(i%5)),level)
      }else{
        const first=g.uv.length
        flower(g,end,axis,level?.372:.251,tint(colour),level)
        seasonalPart(g,first,habit.camellia,end)
      }
    }
  }
}
