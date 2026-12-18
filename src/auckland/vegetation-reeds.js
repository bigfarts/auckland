// Emergent plants at the transition from the saturated bank to standing
// water. Leaf widths, habit and flower spikes follow the NZPCN species
// accounts for Carex secta and Typha orientalis.
import {jitterSeed} from './world.js'
import {between,move,polar,up,vec,tint,limb,cross} from './vegetation-geometry.js'

const angle=2.39996323

function arch(g,o,a,h,reach,curve,w,twist,n,col,folded){
  const direction=polar(a,1),across=polar(a+Math.PI/2,1)
  const half=folded?2:1
  let last
  for(let i=0;i<=n;i++){
    const t=i/n,k=t*t
    const p=move(o,direction,reach*t*(.58+.42*t))
    p.y+=h*t*(1.-curve*k)
    const tan=move(direction.clone().multiplyScalar(reach*(.58+.84*t)),up,h*(1.-3*curve*k)).normalize()
    const edge=across.clone().applyAxisAngle(tan,twist*k)
    const face=cross(edge,tan)
    const u=g.p.length/3
    if(i===n){
      g.vertex(p,face,col,-3.5,1,.974)
      for(let j=0;j<half;j++)g.i.push(last+j,last+j+1,u)
      break
    }
    const width=.5*w*(.84+.291*Math.sin(3.14159*t)-.671*k*k)
    const light=.354+.664*Math.min(1,t*1.28)
    for(let j=0;j<=half;j++){
      const s=2*j/half-1
      const q=move(p,edge,width*s).addScaledVector(face,.316*width*Math.abs(s))
      g.vertex(q,move(face,edge,-.376*s).normalize(),col,-4+j/half,t,light)
    }
    if(i)for(let j=0;j<half;j++)g.quad(last+j,u+j)
    last=u
  }
}

// Spent leaves interlock around the exposed pedestal. The lower ends
// turn towards the bank or trail into the water instead of forming a
// hard circular edge. Avoid widening the maximum leaf span.
function skirt(g,level){
  const rnd=jitterSeed(3704),n=[83,27,9][level]
  for(let i=0;i<n;i++){
    const a=i*angle+rnd(-.224,.279)
    const age=rnd()
    const p=polar(a,rnd(.833,1.187),rnd(1.534,2.796))
    const sweep=rnd(-.593,.571),h=rnd(1.39,3.167)
    const span=rnd(.073,.166)*[1,1.948,3.08][level]
    const bend=rnd(.337,.893)
    const c=tint(age<.421?0x453622:age<.737?0x614c2a:0x8a713b,rnd(.487,.846))
    let last
    const steps=level===2?2:3
    for(let j=0;j<=steps;j++){
      const f=j/steps,th=a+f*sweep
      const q=move(p,polar(th,bend*f*(1.641-.641*f),f*(.337-h*f)))
      const edge=polar(th+Math.PI/2,span*(1-.676*f))
      const normal=polar(th,.941,.338)
      const light=.779+.183*Math.sin(4*f)
      const k=g.vertex(move(q,edge,-1),normal,c,-4,f,light)
      g.vertex(move(q,edge,1),normal,c,-3,f,light*.691)
      if(j)g.quad(last,k)
      last=k
    }
  }
}

// Pūkio. The oldest brown leaves collapse around a raised, fibrous
// pedestal, with much finer arching blades in a fresh outer spray.
export function pukio(g,level){
  const rnd=jitterSeed(85329)
  const trunk=tint(0x4d3b24)
  limb(g,[vec(0,-.87,0),vec(0,1.837,0),vec(.051,2.44,.052)],
    [1.096,.934,.814],level?6:12,trunk,{root:true})
  skirt(g,level)
  const count=[171,59,19][level],n=[7,4,3][level]
  for(let i=0;i<count;i++){
    const angle0=i*angle+rnd(-.417,.417)
    const f=rnd(),w=rnd(.031,.066)*[1,2.47,5.71][level]
    const dead=i%6===2||f>.823&&rnd()<.416
    const base=polar(angle0,rnd(.24,1.19),rnd(1.63,2.576))
    const reach=dead?rnd(1.34,2.59):.444+f*rnd(2.81,4.13)
    const h=dead?rnd(3.09,5.97):rnd(6.412,8.64)
    const drop=dead?rnd(1.38,1.77):.073+1.23*f
    const colour=tint(dead?0x977241:i%8===0?0x92873e:i%5<3?0x71863a:0x758535,rnd(.61,1.084))
    arch(g,base,angle0,h,reach,drop,w,rnd(-1.26,1.175),n,colour,!level&&i%3===0)
  }
}

function flower(g,base,a,h,age,level){
  const upper=move(base,polar(a,.713,h))
  const mid=move(between(base,upper,.46),polar(a+.623,-.174))
  const axis=upper.clone().sub(mid).normalize()
  const r=level?.064:.041
  limb(g,[base,mid,upper],[r*1.279,r,r*.79],level?3:5,tint(0x838446))
  const end=move(upper,axis,1.13+age*.47)
  const w=level?.142:.084
  const colour=tint(age>.64?0x8a633b:0x623b24)
  const rise=move(upper,axis,.076),cap=move(end,axis,-.109)
  if(level===2){
    limb(g,[upper,end],[w,w*.81],3,colour)
    return
  }
  limb(g,[upper,rise,cap,end],[.032,w,w*.92,.029],level?4:7,colour)
  const male=move(end,axis,age>.58?.433:1.03)
  limb(g,[end,move(end,axis,.071),male],[.021,.038,.014],level?3:5,tint(0xa79557))
}

// Raupō. The stalks form loose colonies with erect, slightly twisted
// blades on the two sides of a fan. The older margin falls outward.
export function raupo(g,level){
  const count=[9,7,5][level]
  const rnd=jitterSeed(71527)
  for(let i=0;i<count;i++){
    const k=i*angle
    const base=polar(k,.34+Math.sqrt(i)*.741,-.773)
    const a=rnd(-3,3)
    const size=i%3===0?rnd(.938,1.071):rnd(.697,.963)
    const seeds=jitterSeed(17409+i*3997)
    for(let j=0;j<[8,5,3][level];j++){
      const age=(j*5%8+seeds(.043,.921))/8
      const th=a+(j%2?Math.PI:0)+seeds(-.377,.381)
      const o=move(base,polar(th,seeds(.053,.338)))
      const dead=age>.821&&seeds()<.592
      const height=seeds(8.77,11.42)*size
      const width=seeds(.083,.171)*[1,1.54,3.22][level]
      const reach=.514+age*seeds(.913,2.064)
      const colour=tint(dead?0x997b42:i%3===0?0x738348:0x7c8d56,seeds(.76,1.079))
      const curve=.014+age*age*seeds(.237,dead?.956:.429)
      arch(g,o,th,height,reach,curve,width,seeds(-1.429,1.418),[7,4,2][level],colour,!level)
    }
    if(i%3===0||i===4)flower(g,base,a,size*rnd(7.24,8.741),rnd(),level)
  }
}
