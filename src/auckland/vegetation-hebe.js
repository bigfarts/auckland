// Low border hebes. Auckland Botanic Gardens describes the 'Wiri Mist'
// and 'Wiri Charm' selections, their close-set evergreen spear leaves,
// short flower spikes, summer bloom and occasional second autumn flush.
// Use them as models, without assigning a cultivar to a surveyed site.
import {jitterSeed} from './world.js'
import {habit,seasonalPart} from './vegetation-garden-calendar.js'
import {move,between,polar,axisFor,tint,up,vec,blade,limb,tau} from './vegetation-geometry.js'

const turn=2.39996323
const side=a=>polar(a+Math.PI*.5,1)

function flowers(g,origin,axis,level,seed){
  const rnd=jitterSeed(seed)
  const from=g.uv.length
  const length=rnd(1.127,1.693)
  const pale=tint(0xeee8dc,rnd(.822,1.148))
  const bud=tint(0xc4a6b6)
  const end=move(origin,axis,length)
  if(level){
    const span=level===1?.481:.627
    const a=axisFor(axis,1.07)
    const k=g.vertex(origin,axis,pale,-1,0,.584)
    const n=level===1?3:2
    for(let i=0;i<n;i++){
      const edge=a.clone().applyAxisAngle(axis,tau*i/n)
      g.vertex(move(between(origin,end,.636),edge,.5*span),edge,pale,-1,.641,.91)
    }
    const tip=g.vertex(end,axis,bud,-1,1)
    for(let i=0;i<(level===1?n:1);i++){
      const p=k+i+1,q=k+1+(i+1)%n
      g.i.push(k,q,p,p,q,tip)
    }
  }else{
    // Flowering from the base upward. Leave the tip tightly furled.
    const mid=move(origin,axis,.583*length),green=tint(0x77904f)
    const support=g.uv.length
    limb(g,[origin,mid,end],[.037,.026,.014],3,green)
    g.uv.fill(-1,support)
    for(let i=0;i<13;i++){
      const t=.271+i*.059
      const edge=axisFor(axis,i*turn)
      const n=move(edge,axis,.47+1.95*t*t*t).normalize()
      const p=move(origin,axis,t*length)
      const centre=move(p,n,.071)
      const size=rnd(.087,.129)*(i>9?.53:1)
      const col=i>9?bud:pale
      const k=g.vertex(p,n,col,-1,0,.673)
      for(let j=0;j<4;j++){
        const tangent=axisFor(n,j*Math.PI*.5+.263)
        const lip=move(centre,tangent,size*(j===1?.84:1.039))
        g.vertex(lip,move(n,tangent,.434).normalize(),col,-1,1,1.021)
        g.i.push(k,k+1+j,k+1+((j+1)%4))
      }
    }
  }
  seasonalPart(g,from,habit.hebe,origin)
}

// The oldest basal shoots radiate from the root. Attach several
// branches to each one, rising from the skirt to the centre of the mound.
export function hebe(g,level){
  const n=7,leaders=[]
  for(let i=0;i<n;i++){
    const a=i*tau/n
    const o=polar(a,.113,-.655)
    const foot=polar(a,.756,.872)
    const end=polar(a,1.181,5.327)
    if(!level)limb(g,[o,foot,end],[.113,.081,.042],3,tint(0x64402b))
    leaders.push([foot,end])
  }
  // Preserve tip locations and petal dates at every distance.
  for(let i=0;i<36;i++){
    if(level&&i%(level+1))continue
    const rnd=jitterSeed(178741+i*1931)
    const a=turn*i+rnd(-.135,.136)
    const f=(i+rnd(.127,.842))/36
    const pair=Math.round(a*n/tau)%n
    const [base,middle]=leaders[(pair+n)%n]
    const p=between(base,middle,f*rnd(.415,.893))
    const width=3.284*Math.sqrt(1.-Math.pow(Math.max(0,f-.14)/.873,2))
    const top=polar(a,width*rnd(.86,1.036),2.266+6.097*f+rnd(-.236,.326))
    const d=top.clone().sub(p),axis=d.clone().normalize()
    if(!level)limb(g,[p,top],[.069,.027],3,tint(0x6e432b))
    else blade(g,p,d,side(a),level===2?2.971:1.832,vec(),tint(0x294522),2,0)
    const seed=rnd(0,tau)
    if(i>=4&&(i%3===0||i%5===0)&&(level<2||i%6===3)){
      const spike=move(axis,up,.69).normalize()
      flowers(g,between(p,top,.951),spike,level,83254+i*6337)
    }
    // Opposite pairs turn through a right angle at each node. The
    // youngest pairs clasp the terminal bud, older leaves fall outwards.
    const pairs=[9,4,2][level]
    for(let j=0;j<pairs;j++){
      const t=(j+.559)/pairs
      const node=between(p,top,.078+.927*t)
      const edge=axisFor(axis,seed+j*Math.PI*.5+rnd(-.157,.164))
      for(const sign of [-1,1]){
        const fan=edge.clone().multiplyScalar(sign)
        const length=rnd(.764,1.12)*(1-.314*t)*[1,1.436,1.96][level]
        const dir=move(fan,axis,.379+1.314*t).addScaledVector(up,.243)
          .normalize().multiplyScalar(length)
        const hue=t>.876?0x819742:j%3?0x456930:0x4c743b
        const c=tint(hue,rnd(.689,1.127)*(.414+.497*t+.239*f))
        const across=axis.clone().cross(fan).normalize()
        const section=length*rnd(.341,.46)*[1,1.137,1.396][level]
        blade(g,node,dir,across,section,vec(0,-length*.117,0),c,level?2:3,0,.183*sign)
      }
    }
  }
}
