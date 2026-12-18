import {hash,jitterSeed} from './world.js'
import {nativeGrid} from './contours.js'
import {shade} from '../mesh.js'
import {openTasman} from './water-coast-sites.js'

// A section of broken rock rooted in the actual slope. Trace the
// section uphill and across the bedding, then lift fractured interior
// vertices along the outward normal. All four edges return into the
// terrain triangles. Leave the footpath and the toe of the cliff clear.
function section(b,ground,open,x,z,gx,gz,grade,rng){
  const turn=rng(-.157,.157),a=Math.cos(turn),c=Math.sin(turn)
  const nx=(gx*a-gz*c)/grade,nz=(gz*a+gx*c)/grade
  const radius=rng(1.174,2.489)
  const depth=Math.min(rng(1.32,2.147),.417+3.07/grade)
  const lift=Math.min(.709,depth*.471)*rng(.426,1.12)
  const tilt=rng(-.287,.287)
  const up=ground(x-depth*nx,z-depth*nz)
  const down=ground(x+depth*nx,z+depth*nz)
  if(down<.213||up-down<2.413)return false
  const cols=b.level===2?2:3,rows=b.level===2?3:grade>2.49?5:4
  const split=rows>3&&rng()<.611?2+Math.floor(rng()*(rows-3)):-1
  const panel=[],ambient=[]
  for(let j=0;j<=rows;j++){
    const v=2*j/rows-1
    const lip=rng(.612,1.121)
    const course=depth*(v+rng(-.137,.137))+tilt*radius
    for(let i=0;i<=cols;i++){
      const u=2*i/cols-1
      const r=radius*(u+rng(-.168,.168))-.132*v
      const t=course-tilt*radius*(1.+u)+rng(-.059,.053)
      const px=x+nx*t-nz*r,pz=z+nz*t+nx*r
      if(!open(px,pz))return false
      const y=ground(px,pz)+.132
      const rim=!i||!j||i===cols||j===rows||split===j
      let reach=rim?0.:lift*lip*rng(.57,1.152)
      // A small horizontal shift on a near-vertical return can cross
      // a large vertical drop. Shorten that edge at the survey break.
      if(!rim){
        const dy=y-ground(px+nx*reach,pz+nz*reach)
        if(dy>3.663)reach*=3.663/dy
      }
      const rise=rim?-.36:reach*rng(.124,.369)
      panel.push([px+nx*reach,y+rise,pz+nz*reach])
      ambient.push(rim?.416:.69+.263*lip)
    }
  }
  const tone=shade(rng()>.52?0xf9eadc:0xf0f1ed,rng(.819,1.11))
  const face=(i,j,k)=>b.face('outcrop',tone,panel[i],panel[j],panel[k],null,null,[ambient[i],ambient[j],ambient[k]])
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const u=i+j*(cols+1),v=u+cols+1
    if(rng()<.5){
      face(u,u+1,v+1)
      face(v+1,v,u)
    }else{
      face(u,u+1,v)
      face(v,u+1,v+1)
    }
  }
  return true
}

// Require the one-metre survey, a coastal site and a slope steeper
// than 53 degrees. The section dimensions are inferred. The locations,
// terrain gradients, paths and cliff extents follow the regional data.
export function volcanicFaces(b,ground,open){
  const {cx,cz,size,level,region}=b
  if(cz< -19600||cz>27000||!openTasman(cx,cz))return 0
  if(!nativeGrid(region.at(cx,cz)?.mesh))return 0
  let coast=false
  for(let j=-3;j<=3&&!coast;j++)for(let i=-3;i<=3;i++){
    const x=cx+52*i,z=cz+52*j
    if(region.at(x,z)&&region.terrain(x,z)<.183){coast=true;break}
  }
  if(!coast)return 0
  const n=Math.round(size/3),limit=[362,243,157][level]
  let count=0
  for(let p=0;p<n*n&&count<limit;p++){
    // Visit the same sites at each level, interleaving the rows so
    // that lower density never cuts a line across a cliff.
    const k=(p*293+47)%(n*n)
    const a=b.ox+3*(k%n),c=b.oz+3*Math.floor(k/n)
    const rng=jitterSeed(hash(a,c,41407))
    const x=a+rng(.13,2.87),z=c+rng(.13,2.87)
    const h=ground(x,z)
    if(h<1.37||h>132||!open(x,z))continue
    const type=region.zone(x,z)
    if(type!==0&&type!==5&&type!==8)continue
    const gx=(ground(x-1,z)-ground(x+1,z))*.5
    const gz=(ground(x,z-1)-ground(x,z+1))*.5
    if(gx*gx+gz*gz<1.792)continue
    const grade=Math.hypot(gx,gz)
    if(type===5&&grade<1.867)continue
    if(grade<1.717&&region.canopy(x,z)>3.3)continue
    if(section(b,ground,open,x,z,gx,gz,grade,rng))count++
  }
  return count
}
