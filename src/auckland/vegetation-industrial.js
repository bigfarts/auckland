// Industrial front gardens occupy narrow breaks in the loading aprons.
// Use measured crown heights only where both aerial colour and the
// elevation survey indicate planting. Species and trim are inferred.
import rows from './vegetation-industrial-data.js'
import {hash,jitterSeed,nearSegment} from './world.js'

const cache=new WeakMap()
function profile(tile){
  if(cache.has(tile))return cache.get(tile)
  const result=[]
  cache.set(tile,result)
  const encoded=rows[tile.i+'_'+tile.j]
  if(!encoded)return result
  const raw=atob(encoded)
  // Seven bytes per return. X and Z in 25 mm units, heading, spread
  // in cm with the trim flag in the high bit, height in 20 mm units.
  for(let p=0;p<raw.length;p+=7){
    const x=tile.x+.025*(raw.charCodeAt(p)+256*raw.charCodeAt(p+1))
    const z=tile.z+.025*(raw.charCodeAt(p+2)+256*raw.charCodeAt(p+3))
    const w=raw.charCodeAt(p+5)
    result.push({x,z,yaw:raw.charCodeAt(p+4)*Math.PI/128,
      width:(w&127)*.01,trimmed:!!(w&128),height:raw.charCodeAt(p+6)*.02})
  }
  return result
}

function openFront(site,x,z,yaw){
  // Keep views along a side road and through a turning or driveway
  // entrance, including a driveway inferred from an observed garage.
  const c=Math.cos(yaw),s=-Math.sin(yaw)
  let parallel=false
  for(const r of site.world.segments(x,z)){
    if(r.flags&6||r.k>9&&r.k!==21&&r.k!==17)continue
    const gap=Math.sqrt(nearSegment(x,z,r.ax,r.az,r.bx,r.bz))-r.half
    if(r.k>8){
      if(gap<(r.k===17?4.7:2.23))return false
    }else if(Math.abs(c*r.tx+s*r.tz)<.834){
      if(gap<7.34)return false
    }else if(gap<9.71)parallel=true
  }
  if(!parallel)return false
  for(const p of site.paths)if(p.drive&&nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<(p.half+2.14)**2)return false
  return true
}

export function industrialBeds(site,place){
  const b=site.block
  if(b.level===2||!site.berms.some(p=>p.grass))return
  for(const tile of site.world.near(b.cx,b.cz,b.size*.5)){
    for(const {x,z,width,height,yaw,trimmed} of profile(tile)){
      if(!b.covers(x,z)||!site.inBerm(x,z,true)||site.paved(x,z))continue
      if(!site.pads.some(p=>{
        if(!p.loading)return false
        const u=x-p.cx,v=z-p.cz,d=u*p.nx+v*p.nz
        return d>.096&&d<p.depth-.096&&Math.abs(u*p.nz-v*p.nx)<p.w*.5+.43
      }))continue
      if(!site.vacant(x,z,.197)||!openFront(site,x,z,yaw))continue
      if(b.crowns.some(t=>!t.deck&&(t.x+b.ox-x)**2+(t.z+b.oz-z)**2<.487**2))continue
      const seed=hash(x,z,24173),rnd=jitterSeed(seed)
      const form=trimmed?'hedge':seed%5===0?'kawakawa':seed&1?'scrub':'shrub'
      const span=trimmed?.476:rnd(.617,.971)
      const full=width*(trimmed?.868:rnd(.774,.871))
      const h=height*(form==='kawakawa'?1.148:1.066)
      const hue=trimmed?[.77,.896,.753]:[.879,.982,.917]
      const light=rnd(5.33,8.16)
      const angle=yaw+(seed&2?Math.PI:0)
      for(const k of [1,.779,.609]){
        const r=full*k
        const reach=1.208*Math.max(r,span*k)+.073
        if(site.bedRadius(x,z,r,1.41)<r*.9||!site.clearOfPaths(x,z,reach))continue
        if(place(site,form,x,z,h,r,{span:span*k,yaw:angle,hue,light,margin:reach,wall:reach+.159}))break
      }
    }
  }
}
