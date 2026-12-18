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

// The Auckland Botanic Gardens collection includes Camellia japonica
// ‘Takanini’. Build overlapping cups around a folded anemone centre.
// The older perimeter petals turn out, catching a pale edge highlight.
function flower(g,p,axis,r,c,level){
  if(level){
    const n=level===1?8:5
    const m=g.vertex(p,axis,c,.5,0,.432)
    for(let i=0;i<n;i++){
      const radial=axisFor(axis,i*6.283185/n)
      const side=cross(axis,radial)
      const out=move(p,radial,r*(i%2?.937:1.086)).addScaledVector(axis,r*.493)
      const norm=move(axis,radial,-.384).normalize()
      const w=r*(level===1?.472:.693)
      const j=g.vertex(move(out,side,-w),norm,c,0,.73,.853)
      g.vertex(move(out,side,w),norm,c,1,.73,1.093)
      g.i.push(m,j,j+1)
      if(level===1){
        g.vertex(move(out,radial,.214*r).addScaledVector(axis,-.124*r),axis,c,.5,1,1.114)
        g.i.push(j,j+2,j+1)
      }
    }
    return
  }
  for(let layer=0;layer<3;layer++){
    const n=layer===2?6:7
    for(let i=0;i<n;i++){
      const t=6.283185*i/n+turn*layer
      const radial=axisFor(axis,t+.096*Math.sin(i*3.71))
      const side=cross(axis,radial)
      const len=r*(1.171-.376*layer+.064*Math.cos(5*t))
      const roll=Math.sin(i*1.761+layer*2.11)
      const w=r*(.643-.187*layer+.042*roll)
      const h=r*(.491+.267*layer+.131*roll)
      const m=g.vertex(move(p,axis,.031*layer*r),axis,c,.5,0,.337)
      let prev=m
      for(let j=1;j<=2;j++){
        const f=j===1?.462:.861
        const rise=j===1?.844*h:h
        const slope=j===1?.817+.26*layer:.133+.146*layer
        const base=move(p,radial,f*len).addScaledVector(axis,rise)
        const norm=move(axis,radial,-slope).normalize()
        const first=g.p.length/3
        for(let k=-1;k<=1;k++){
          const span=k*w*(j===1?.694:1)
          const tuck=k===0?0:.124*w+.312*roll*span
          const q=move(base,side,span).addScaledVector(norm,tuck)
          const edge=move(norm,side,-.434*k-.262*roll).normalize()
          g.vertex(q,edge,c,.5+.5*k,f,(.573+.608*f)*(.931+.126*k))
        }
        if(j===1)g.i.push(prev,first,first+1,prev,first+1,first+2)
        else for(let k=0;k<2;k++)g.quad(first+k,prev+k)
        prev=first
      }
      const tip=move(p,radial,len).addScaledVector(axis,h+r*(.119*layer-.141))
      const k=g.vertex(tip,move(axis,radial,.382-.227*layer).normalize(),c,.5,1,1.151)
      g.i.push(prev,k,prev+1,prev+1,k,prev+2)
    }
  }
}

// Small white summer flowers and the rounded yellow winter fruit of
// a garden Meyer lemon, after Auckland Botanic Gardens' Citrus × meyeri.
function blossom(g,p,axis,r,level){
  const white=tint(0xeadfce)
  const centre=move(p,axis,r*.159)
  const k=g.vertex(centre,axis,tint(0xe0ac38),.5,0,.779)
  for(let i=0;i<5;i++){
    const radial=axisFor(axis,i*1.256637)
    const across=cross(axis,radial)
    const a=move(centre,radial,r*.769).addScaledVector(axis,.388*r)
    const norm=move(axis,radial,-.34).normalize()
    const j=g.vertex(move(a,across,-r*.33),norm,white,0,.71,.859)
    g.vertex(move(a,across,r*.33),norm,white,1,.71,.987)
    g.i.push(k,j,j+1)
    if(!level){
      g.vertex(move(a,radial,.269*r),axis,white,.5,1)
      g.i.push(j,j+2,j+1)
    }
  }
}

function lemon(g,root,r,c,level){
  const v=move(root,up,-r*1.319)
  if(!level){
    const base=move(root,up,-r*.174)
    const shade=tint(0x63733b)
    limb(g,[root,base],[r*.073,r*.059],3,shade)
    for(let i=0;i<5;i++){
      const dir=polar(i*1.25664,r*.411,-.125*r)
      blade(g,base,dir,cross(dir,up),r*.257,vec(0,-.119*r,0),shade,2,0)
    }
  }
  fruit(g,v,r,c,level)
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
      const colour=citrus?i%3===0?0xcdaf34:0xe4b127:i%4===0?0xd17178:i%2?0xb33355:0x992849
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
          vec(0,-.216*size,0),c,level?2:k%3===0?4:3,level?0:.194,.284)
      }
      if(!bearing)continue
      if(citrus){
        const root=between(base,end,.837),from=g.uv.length
        lemon(g,root,(level?.239:.191)*(.873+.041*(i%6)),tint(colour,.876+.018*(i%5)),level)
        seasonalPart(g,from,habit.meyer,root)
        const offset=g.uv.length
        blossom(g,end,axis,level?.149:.098,level)
        if(!level&&i%3===1){
          const adjacent=between(base,end,.813)
          blossom(g,adjacent,move(axis,axisFor(axis,angle),.531).normalize(),.079,level)
        }
        seasonalPart(g,offset,habit.citrusBloom,end)
      }else{
        const first=g.uv.length
        flower(g,end,axis,(level?.337:.257)*(.817+.049*(i%7)),tint(colour),level)
        seasonalPart(g,first,habit.camellia,end)
      }
    }
  }
}
