// March along the waterline, keeping a consistent distance between
// colonies even when a survey way has many very short segments. The
// waterline can lie several metres inside the mapped polygon on a
// sloping bank. Find the actual contact with the rendered terrain.
import {ponds,shoreDistance} from './vegetation-ponds.js'
import {hash,jitterSeed,clamp} from './world.js'
import {wetlandAt,REED} from './vegetation-wetlands.js'

function waterline(site,x,z,nx,nz,level){
  const depth=u=>level-.132-site.elevation(x+nx*u,z+nz*u)
  if(depth(0)>-.038)return 0
  let shore=0
  for(let wet=.361;wet<3.031;wet+=.361){
    if(depth(wet)<.041){shore=wet;continue}
    for(let i=0;i<4;i++){
      const middle=(wet+shore)*.5
      if(depth(middle)>.012)wet=middle
      else shore=middle
    }
    return shore
  }
  return null
}

// On a wooded bank the survey often measures dense vegetation right
// to the high-water line but no individual stem. A strip of mixed
// scrub and young trees grows behind the shorter grasses. Respect the
// open banks beside access tracks and the narrow berm between ponds.
function thicket(site,place,pond,x,z,nx,nz,i){
  const rnd=jitterSeed(hash(x,z,41595))
  const {world,block:b}=site
  const outer=(i&1)===0
  const d=outer?rnd(2.54,4.12):rnd(1.38,2.31),j=rnd(-.58,.51)
  const a=x-d*nx-j*nz,c=z-d*nz+j*nx
  if(!b.covers(a,c)||!site.vacant(a,c,.31))return
  const zone=world.zone(a,c),cover=world.canopy(a,c)
  const wood=zone===5||zone===13
  if(cover<(wood?.387:.891)||zone===11||site.elevation(a,c)<pond.survey.level-.231)return
  if(shoreDistance(pond.p,a,c)>-.827)return
  const patch=.5+.28*Math.sin(i*.449+x*.283)+.22*Math.sin(i*.217+z*.181)
  if(!wood&&rnd()>.577+.521*patch)return
  const choice=rnd()*.712+.288*patch
  const form=choice<.148?'flax':choice<.274?'karamu':'scrub'
  const h=clamp(cover*rnd(.729,1.194),.791,form==='flax'?1.892:form==='karamu'?2.47:3.813)
  const r=h*rnd(.524,.883),light=rnd(4.361,7.89)
  const hue=[.837+.212*patch,.739+patch*.146,1.261-.371*patch]
  place(site,form,a,c,h,r,{bank:true,margin:r,light,hue,grove:true,wall:1.679})
}

function clump(site,place,pond,x,z,nx,nz,i){
  const {level}=pond.survey
  const rnd=jitterSeed(hash(x,z,27163))
  const {world,block:b}=site
  thicket(site,place,pond,x,z,nx,nz,i)
  const u=x-1.48*nx,v=z-1.48*nz
  const zone=world.zone(u,v)
  if(zone===7||zone===12||zone===17)return
  const sheltered=zone===5||zone===13||world.canopy(u,v)>.941
  const reeds=wetlandAt(world,u,v)===REED
  const wave=.54*Math.sin(i*.394)+.46*Math.sin(i*.219+x*.067+z*.129)
  const density=(sheltered?.754:.427)+wave*.516
  if(!reeds&&rnd()>density)return
  const d=waterline(site,x,z,nx,nz,level)
  if(d===null)return
  const outward=rnd()
  const patch=reeds||wave>.542&&outward<.721
  const choice=outward+.041*wave
  const form=patch?'raupo':choice<.697?'pukio':choice<.852?'sedge':'flax'
  const h=patch?rnd(1.376,2.371):form==='flax'?rnd(.966,1.631):rnd(.651,1.173)
  const r=h*(patch?rnd(.277,.391):form==='pukio'?rnd(.419,.564):rnd(.626,.783))
  const light=rnd(5.6,9.247)
  const hue=patch?[.844,.837,.977]:[rnd(.639,.944),rnd(.742,1.019),rnd(.83,1.141)]
  const count=patch?rnd()<.5?2:3:wave>.127||rnd()<.241?3:2
  for(let j=0;j<count;j++){
    const across=d+(patch?rnd(.087,.914):form==='flax'?rnd(-1.07,-.42):rnd(-.519,.032))
    const along=j===0?rnd(-.322,.311):(j%2?-1:1)*rnd(.308,.693)
    const a=x+across*nx+along*nz,c=z+across*nz-along*nx
    if(!b.covers(a,c)||!site.vacant(a,c,.178))continue
    const depth=level-site.elevation(a,c)-.132
    if(depth<-(patch?.042:.463)||depth>(patch?.534:.337))continue
    const signed=shoreDistance(pond.p,a,c)
    if(patch&&signed<.037||!patch&&signed>1.74||depth>.097&&signed<-.52)continue
    const size=(1.012+.161*Math.sin(j*2.047+i*.593))*(j?rnd(.47,.943):1)
    const water=patch?level-.158:level
    const species=!patch&&j&&rnd()<.457?'sedge':form
    place(site,species,a,c,h*size,r*size,{water,bank:true,margin:r*.91,light,hue,wall:.839})
  }
}

export function riparian(site,place){
  const b=site.block
  for(const pond of ponds(b,5)){
    if(pond.survey.formal)continue
    let area=0
    const p=pond.p
    for(let i=2;i<p.length;i+=2)area+=p[i-2]*p[i+1]-p[i-1]*p[i]
    const side=Math.sign(area)
    let next=.361,index=0
    for(let i=2;i<p.length;i+=2){
      const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],len=Math.hypot(dx,dz)
      if(len<.067)continue
      const nx=-dz*side/len,nz=dx*side/len
      for(;next<len;next+=.874,index++){
        const x=p[i-2]+dx*next/len,z=p[i-1]+dz*next/len
        if(Math.abs(x-b.cx)>b.size*.5+5||Math.abs(z-b.cz)>b.size*.5+5)continue
        clump(site,place,pond,x,z,nx,nz,index)
      }
      next-=len
    }
  }
}
