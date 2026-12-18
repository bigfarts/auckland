// Hydrangea macrophylla: NZ Plant Conservation Network. Keep the
// decussate paired leaves, irregularly toothed margins and angular
// secondaries. Young blades still cup around the inflorescence.
import {jitterSeed} from './world.js'
import {habit,seasonalPart} from './vegetation-garden-calendar.js'
import {move,polar,tint,vec,limb,blade,cross,axisFor} from './vegetation-geometry.js'
const turn=2.39996323

// A floret has four broad overlapping sepals, each with a little
// downturned edge. Petal stalks converge on the centre of the dome.
export function blossom(g,tip,spread,colour,rnd,level){
  const from=g.uv.length
  const n=[33,11,6][level],count=level===2?3:4
  const phase=rnd(0,6.283)
  for(let j=0;j<n;j++){
    const side=(j+.4)/n,a=turn*j+phase
    const ny=.014+side*.97
    const normal=polar(a,Math.sqrt(1-ny*ny),ny)
    const u=axisFor(normal,phase+j*.76),v=cross(normal,u)
    const radius=spread*[.289,.511,.768][level]*rnd(.839,1.167)
    const mid=move(tip,normal,spread*rnd(.604,.772))
    const flower=tint(colour,rnd(.664,1.184)*(.539+.408*ny))
    if(!level){
      const stem=g.vertex(tip,v,flower,-1,0,.257)
      g.vertex(move(mid,u,-radius*.34),normal,flower,-1,.7,.527)
      g.vertex(move(mid,u,radius*.34),normal,flower,-1,.7,.469)
      g.i.push(stem,stem+1,stem+2)
    }
    const origin=g.vertex(mid,normal,flower,-1,0,.525)
    for(let k=0;k<count;k++){
      const angle=6.283185*(k+.098*(j%3))/count
      const reach=move(u.clone().multiplyScalar(Math.cos(angle)),v,Math.sin(angle))
      const width=cross(normal,reach).multiplyScalar(radius*(level?.689:.491))
      const p=move(mid,reach,radius*(level?1.043:.771)).addScaledVector(normal,.326*radius)
      const facing=move(normal,reach,-.362).normalize()
      const start=g.vertex(move(p,width,-1),facing,flower,-1,.677,.886)
      g.vertex(move(p,width),facing,flower,-1,.677,1.143)
      g.i.push(origin,start,start+1)
      if(!level){
        const fold=move(normal,reach,.218).normalize()
        g.vertex(move(p,reach,radius*(k%2?.337:.461)).addScaledVector(normal,-.134*radius),fold,flower,-1,1,1.042)
        g.i.push(start,start+2,start+1)
      }
    }
  }
  seasonalPart(g,from,habit.mophead,tip)
}

function serrate(g,base,angle,width,rnd,colour,height){
  const run=polar(angle,1),right=polar(angle+Math.PI*.5,1)
  const n=height>.58?12:7,span=(1.568+.253*height)*width
  const lift=1.319+.633*height,sag=1.979-.879*height
  const roll=rnd(-.719,.52),lean=rnd(-.19,.19)
  let previous
  for(let k=0;k<=n;k++){
    const t=k/n
    const p=move(base,run,span*t).addScaledVector(right,lean*t*t)
    p.y+=t*(lift-sag*t)
    const dir=move(run.clone().multiplyScalar(span),right,2*t*lean)
    dir.y=lift-2*sag*t
    dir.normalize()
    const across=move(right,dir,-right.dot(dir)).normalize().applyAxisAngle(dir,t*roll)
    const normal=cross(across,dir)
    const w=width*(.752-.213*t)*Math.pow(Math.sin(Math.PI*t),.727)
    const first=g.p.length/3
    if(!k||k===n)g.vertex(p,normal,colour,.5,t,k?.872:.526)
    else for(let j=-1;j<=1;j++){
      const teeth=j?(k%2?1.082:.91):1
      const mid=move(p,across,j*w*teeth)
      if(j)mid.addScaledVector(normal,-w*(.224+.076*Math.sin(39*t+j)))
      const facing=move(normal,across,j*(.425+.119*Math.sin(23*t+j))).normalize()
      g.vertex(mid,facing,colour,(j+1)*.5,t,(j?.874:1.089)*(.69+.317*Math.sqrt(t)))
    }
    if(k)for(let j=0;j<2;j++){
      if(k===1)g.i.push(previous,first+j+1,first+j)
      else if(k===n)g.i.push(previous+j,previous+j+1,first)
      else g.quad(previous+j,first+j)
    }
    previous=first
  }
}

export function hydrangea(g,level){
  const rnd=jitterSeed(9137),detail=jitterSeed(119),flowers=jitterSeed(38912)
  const stems=[14,11,7][level],tiers=[5,4,3][level]
  const heads=[8,7,6][level]
  for(let i=0;i<stems;i++){
    const a=i*turn+rnd(-.263,.213)
    const reach=i>=heads?rnd(1.319,2.212):.22+2.163*Math.sqrt(i/heads)
    const h=(i>=heads?rnd(6.36,8.63):rnd(8.715,9.351))-reach*.514
    const from=polar(a,.178,-.579),dir=polar(a,reach,h+.456)
    const tip=move(from,dir)
    if(!level)limb(g,[from,tip],[.094,.041],4,tint(0x655338))
    else blade(g,from,dir,polar(a+1.571,1),level===2?1.691:.718,vec(),tint(0x355129),2,0)
    const style=i%3===0?0x496b35:i%3===1?0x344f2d:0x42632f
    for(let j=0;j<tiers;j++){
      const f=(j+.39)/tiers
      const head=move(from,dir,.208+f*.719)
      const edge=detail(.777,1.129)*(1.329-.492*f)
      for(let k=0;k<2;k++){
        const theta=a+1.571*j+k*Math.PI+detail(-.274,.214)
        const size=edge*(1+[0,.071,.176][level])
        const c=tint(style,detail(.756,1.216)*(.498+.557*f))
        const anchor=g.uv.length
        if(!level)serrate(g,head,theta,size,detail,c,f)
        else{
          const d=polar(theta,size*1.666,1.01+f*.528)
          const fold=polar(theta,.136,-1.84+.777*f)
          blade(g,head,d,polar(theta+1.571,1),size*1.347,fold,c,2,0,.23)
        }
        seasonalPart(g,anchor,habit.pairedLeaves,head)
      }
    }
    if(i<heads){
      const colour=i%3===0?0xcdbde1:i%3===1?0x7870c3:0x8998db
      blossom(g,tip,rnd(.743,1.111),colour,flowers,level)
    }
  }
}
