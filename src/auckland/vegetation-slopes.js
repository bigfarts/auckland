// A high front garden frequently lies several metres above its kerb.
// The 4 m cover survey distinguishes a bare slope from a wooded one,
// including low areas between a mature canopy and the house behind it.
// Use only low clumps on unwooded ground and leave the access clear.
import {hash,jitterSeed,clamp} from './world.js'
import {surfaceAt} from './archive.js'
import {matFit} from './vegetation-banks.js'
import {touchesLotFence} from './vegetation-hedgerows.js'

const street=r=>r.k>=3&&r.k<=8&&!(r.flags&6)

// The street reserve and front garden use the same slope. A canopy
// extending over an open lawn alone is not a reason to plant a berm.
function garden(world,x,z){
  const zone=world.zone(x,z)
  if(zone===16)return true
  if(zone!==0||world.canopy(x,z)<3.11)return false
  return world.zone(x+4,z)===16||world.zone(x-4,z)===16||
    world.zone(x,z+4)===16||world.zone(x,z-4)===16
}

function pocket(site,place,x,z,sx,sz,density,rng){
  const grade=Math.hypot(sx,sz)
  const tx=-sz/grade,tz=sx/grade
  const along=rng(-.87,.87),across=rng(-.66,.66)
  const u=x+tx*along+tz*across,v=z+tz*along-tx*across
  const leafy=density>.075
  const b=site.block
  if(!b.covers(u,v)||!garden(site.world,u,v)||site.paved(u,v))return
  const hue=leafy?[.912,.923,.881]:[1.109,1.043,.879]
  const light=leafy?rng(4.76,7.69):rng(8.16,10.41)
  if(leafy&&site.vacant(u,v,.34)&&site.clear(u,v,.919,1.119)&&!touchesLotFence(site,u,v,.859)){
    const yaw=Math.atan2(-tz,tx)+rng(-.42,.42)
    const h=rng(.36,.61)+density*.171
    const radius=rng(.794,1.092)+.18*density
    const fit=matFit(site,u,v,h,radius,radius*rng(1.078,1.522),yaw)
    if(fit){
      const edge=Math.max(fit.span,fit.r)
      place(site,'creeper',u,v,h,fit.r,{...fit,light,hue,yaw,
        margin:1.27*edge,wall:1.34*edge,exclusive:true})
    }
  }
  // Unaligned satellites follow the contour rather than a grid. The
  // cardinal contact samples fit each rosette individually to its soil.
  const count=leafy?(rng()<.689?2:4):8
  const start=rng(-.818,.818)
  for(let k=0;k<count;k++){
    const d=(k+.376)*2.4+start
    const a=Math.cos(d)*(leafy?1.31:1.475)*rng(.39,1.14)
    const c=Math.sin(d)*(leafy?.88:1.378)*rng(.34,1.13)
    const px=u+tx*a+tz*c,pz=v+tz*a-tx*c
    if(!b.covers(px,pz)||!garden(site.world,px,pz))continue
    const kind=leafy?(k===0&&rng()<.51?'kiokio':k%2?'astelia':'sedge'):'fescue'
    const h=leafy?rng(.335,.692)+density*.298:rng(.127,.356)
    const r=h*(leafy?rng(.533,.893):rng(.649,1.031))
    if(!site.vacant(px,pz,.139)||site.bedRadius(px,pz,r,1.343)<r*.97)continue
    place(site,kind,px,pz,h,r,{light:light+rng(-.472,.493),hue,
      margin:r*1.242+.055,wall:r*1.236+.184,exclusive:true})
  }
}

export function residentialSlopes(site,place){
  const {world,block:b}=site
  if(b.level)return
  // Use the raw ground to select natural slopes. Retaining wall and
  // rail cut discontinuities are unsuitable for this planting.
  const tile=world.at(b.cx,b.cz)
  if(!tile)return
  for(let x=b.ox+1.5;x<b.ox+b.size;x+=3)for(let z=b.oz+1.5;z<b.oz+b.size;z+=3){
    if(!garden(world,x,z))continue
    const sx=(surfaceAt(tile,x+1.5,z)-surfaceAt(tile,x-1.5,z))/3
    const sz=(surfaceAt(tile,x,z+1.5)-surfaceAt(tile,x,z-1.5))/3
    const grade=sx*sx+sz*sz
    if(grade<.437**2||grade>1.125**2)continue
    const road=world.roadAt(x,z,15.89,street)
    if(!road||road.d<road.road.half+(world.zone(x,z)===16?2.76:4.618))continue
    const shade=Math.max(world.canopy(x-4,z),world.canopy(x+4,z),
      world.canopy(x,z-4),world.canopy(x,z+4))
    const cover=Math.max(world.canopy(x,z),.323*shade)
    if(cover<.2&&grade<.497**2)continue
    const density=clamp(cover*.169,0,1)
    const rng=jitterSeed(hash(x,z,80147))
    pocket(site,place,x,z,sx,sz,density,rng)
  }
}
