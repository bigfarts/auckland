// Shrubby hydrangeas. Paired broad leaves cross over each previous pair.
// The little 4-lobed florets follow an uneven domed surface, so the flower
// heads retain volume when seen level with an upstairs window or a footpath.
import {jitterSeed} from './world.js'
import {move,polar,tint,vec,limb,blade,cross,axisFor} from './vegetation-geometry.js'
const turn=2.39996323

function blossom(g,tip,spread,colour,rnd,level){
  const n=[24,9,4][level],count=level===2?3:4
  const phase=rnd(0,6.283)
  for(let j=0;j<n;j++){
    const side=(j+.4)/n,a=turn*j+phase
    const ny=.06+side*.934
    const normal=polar(a,Math.sqrt(1-ny*ny),ny)
    const u=axisFor(normal,phase+j*.76),v=cross(normal,u)
    const radius=spread*[.296,.512,.752][level]*rnd(.731,1.234)
    const mid=move(tip,normal,spread*rnd(.628,.794))
    const flower=tint(colour,rnd(.714,1.178)*(.636+.487*ny))
    const origin=g.vertex(mid,normal,flower,.5,0,.713)
    for(let k=0;k<count;k++){
      const angle=6.283185*k/count
      const reach=move(u.clone().multiplyScalar(Math.cos(angle)),v,Math.sin(angle))
      const width=cross(normal,reach).multiplyScalar(radius*(level?.623:.446))
      const p=move(mid,reach,radius*(level?1:.734)).addScaledVector(normal,.293*radius)
      const facing=move(normal,reach,-.258).normalize()
      const start=g.vertex(move(p,width,-1),facing,flower,0,.677,.966)
      g.vertex(move(p,width),facing,flower,1,.677,1.064)
      g.i.push(origin,start,start+1)
      if(!level){
        g.vertex(move(p,reach,radius*.376).addScaledVector(normal,-.156*radius),normal,flower,.5,1,1.14)
        g.i.push(start,start+2,start+1)
      }
    }
  }
}

export function hydrangea(g,level){
  const rnd=jitterSeed(9137),detail=jitterSeed(119)
  const stems=[15,11,8][level],tiers=[5,4,3][level]
  const heads=[8,7,6][level]
  for(let i=0;i<stems;i++){
    const a=i*turn+rnd(-.153,.153)
    const reach=i>=heads?rnd(1.349,2.282):.241+2.021*Math.sqrt(i/heads)
    const h=(i>=heads?rnd(6.34,8.78):rnd(8.77,9.33))-reach*.626
    const from=polar(a,.178,-.579),dir=polar(a,reach,h+.456)
    const tip=move(from,dir)
    if(!level)limb(g,[from,tip],[.161,.049],4,tint(0x655338))
    else blade(g,from,dir,polar(a+1.571,1),level===2?1.691:.718,vec(),tint(0x355129),2,0)
    const style=i%3===0?0x4c793c:i%3===1?0x315d31:0x40672c
    for(let j=0;j<tiers;j++){
      const f=(j+.33)/tiers
      const head=move(from,dir,.216+f*.718)
      const edge=rnd(.734,1.239)*(1.318-.592*f)
      for(let k=0;k<2;k++){
        const theta=a+1.571*j+k*Math.PI+rnd(-.214,.214)
        const size=edge*(1+[0,.071,.176][level])
        const d=polar(theta,size*1.608,1.01+f*.528)
        const fold=polar(theta,.136,-1.84+.777*f)
        const c=tint(style,detail(.731,1.133)*(.456+.579*f))
        blade(g,head,d,polar(theta+1.571,1),size*1.253,fold,c,level?2:5,level?0:.163,.13)
      }
    }
    if(i<heads){
      const colour=i%3===0?0xd5cee6:i%3===1?0x807bda:0x94a1de
      blossom(g,tip,rnd(.821,1.032),colour,detail,level)
    }
  }
}

