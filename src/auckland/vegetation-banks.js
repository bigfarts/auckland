// Long, narrow banks between ramps seldom contain a canopy peak, even
// where all of their 4 m survey cells contain dense low vegetation.
// Locate the slopes from the same shoulder stations used by the road.
import {pastureAt} from './vegetation-maunga.js'
import {trackEdge} from './vegetation-rail.js'
import {onFlaxBank} from './vegetation-junction.js'
import {species} from './vegetation-species.js'
import {clamp,hash,jitterSeed,mix,noise} from './world.js'

function shoulder(site,x,z){
  const segments=site.world.motorways?.near(x,z)
  if(!segments?.length)return
  let nearest=9,winner,level
  for(const {a,b,tx,tz,d,route} of segments){
    if(a.roof||b.roof)continue
    const u=x-a.x,v=z-a.z,along=u*tx+v*tz
    if(along<-.46||along>d+.46)continue
    const t=clamp(along/d,0,1),off=u*tz-v*tx
    const width=off<0?mix(a.right,b.right,t):mix(a.left,b.left,t)
    const gap=Math.abs(off)-width
    if(off>0&&gap> -1.48&&onFlaxBank(route.id,mix(a.len,b.len,t),gap))return {reserved:true}
    if(gap>=nearest)continue
    // At a grade-separated junction the closer centreline may be a
    // flyover or another tier beyond the bank. Test both shoulders.
    level??=site.elevation(x,z)
    const rise=mix(a.y,b.y,t)+off*mix(a.bank,b.bank,t)-level
    if(rise>3.61||rise< -7.31)continue
    nearest=gap
    winner={gap,tx,tz}
  }
  return winner
}

// Vary the dominant plant gradually over several adjacent cells.
// Avoid repeating the shape of the raster in the planting pattern.
function swath(x,z){
  const u=(x+z*.39)/9.2,v=(z-x*.39)/9.2
  const i=Math.floor(u),j=Math.floor(v)
  const row=k=>mix(noise(i,k,3317),noise(i+1,k,3317),u-i)
  return mix(row(j),row(j+1),v-j)
}

// Runners climb every face of a planted cutting. Fit a plane through
// the central root and points around the projected tips. At a
// convex edge or a retaining wall shorten the runners on the steeper
// axis so a mat cannot bridge the drop, even near a block seam.
const rim=Array.from({length:16},(_,k)=>[Math.cos(k*Math.PI/8),Math.sin(k*Math.PI/8)])
export function matFit(site,x,z,h,r,span,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const end=site.bedRadius(x,z,span,1.07)
  r=Math.min(r,end);span=end
  if(r<.253)return
  const y=site.elevation(x,z)
  const height=site.runners??=new Float64Array(16)
  const air=.055+.146*h,burial=.146+.353*h
  for(let k=0;k<5;k++){
    const u=.93*span,v=.93*r
    let a=0,b=0
    for(let j=0;j<16;j++){
      const [du,dv]=rim[j]
      const d=site.elevation(x+c*u*du+s*v*dv,z-s*u*du+c*v*dv)-y
      height[j]=d
      a+=du*d*.125
      b+=dv*d*.125
    }
    const gx=c*a/u+s*b/v,gz=-s*a/u+c*b/v
    const scale=Math.min(1,1.456/Math.max(.01,Math.hypot(gx,gz)))
    let along=0,across=0
    for(let j=0;j<16;j++){
      const [du,dv]=rim[j]
      const e=(a*du+b*dv)*scale-height[j]
      const gap=Math.abs(e)/(e>0?air:burial)
      along=Math.max(along,Math.abs(du)*gap)
      across=Math.max(across,Math.abs(dv)*gap)
    }
    // A narrow sill can meet the outer samples but leave a runner
    // suspended over a gully. Check intervening ground on wide mats.
    if(along<1&&across<1&&Math.max(r,span)>.927){
      for(let j=0;j<4;j++){
        const [du,dv]=rim[j*4]
        const u=.568*span*du,v=.568*r*dv
        const e=(a*du+b*dv)*.611*scale-(site.elevation(x+c*u+s*v,z-s*u+c*v)-y)
        const gap=Math.abs(e)/(e>0?air:burial)
        along=Math.max(along,Math.abs(du)*gap)
        across=Math.max(across,Math.abs(dv)*gap)
      }
    }
    if(along<1&&across<1)return {r,span,pitch:gx*scale,roll:gz*scale}
    if(along>=1)span*=clamp(.781/Math.sqrt(along),.387,.712)
    if(across>=1)r*=clamp(.781/Math.sqrt(across),.387,.712)
    if(r<.253||span<.253)return
  }
}

// Several low plants can share a survey return on the narrow strip
// below a cut. Look in different parts of that cell for clear gaps
// around the existing shrubs. Keep the lower layer below the measured
// cover and well clear of neighbouring road shoulders.
function fringe(site,i,j,canopy,theme,tone,place){
  const rnd=jitterSeed(hash(i,j,28371))
  const age=clamp(.628*canopy,.357,1)
  const start=rnd(-Math.PI,Math.PI)
  let room=canopy>1.496?4:3
  for(let k=0;k<7&&room;k++){
    const a=start+k*2.39996323
    const d=.342+.644*Math.sqrt(k)
    const x=i+Math.cos(a)*d,z=j+Math.sin(a)*d
    if(!site.vacant(x,z,.284))continue
    const choice=.429*theme+.571*rnd()
    const young=canopy>1.176&&choice>.678
    const form=young?'karamu':choice<.296?'sedge':choice<.471?'astelia':'flax'
    const h=young?Math.min(canopy*.934,rnd(1.126,2.067)):
      Math.min(canopy+.217,rnd(.392,.836)+.433*age)
    const r=h*rnd(.664,.836)
    if(site.bedRadius(x,z,r,.76)<r)continue
    const du=site.elevation(x+.48,z)-site.elevation(x-.48,z)
    const dv=site.elevation(x,z+.48)-site.elevation(x,z-.48)
    if(du*du+dv*dv>1.48**2)continue
    const hue=theme<.447?[1.116,.941,.884]:[.936,1.052,1.217]
    const light=tone+rnd(-1.021,1.136)
    if(place(site,form,x,z,h,r,{light,hue,grove:true,margin:r,exclusive:true}))room--
  }
}

// A continuous shrub layer is prominent across several lanes. Select
// one crown from each measured 4 m cell of motorway scrub, extending
// inland to the shoulders of ramps, drainage ponds and maintenance
// tracks. This group keeps a coarse silhouette in the outer blocks.
const openRoad=r=>r.k<=2&&!(r.flags&6)
export function roadsideCanopy(site,place){
  const {world,block:b}=site
  if(!world.motorways?.page(b.cx,b.cz)||!world.roadAt(b.cx,b.cz,37+b.size*.718,openRoad))return
  for(let i=b.ox+2;i<b.ox+b.size;i+=4)for(let j=b.oz+2;j<b.oz+b.size;j+=4){
    if(world.zone(i,j)!==5)continue
    const h=world.canopy(i,j)
    if(h<(b.quality?1.16:2.61)||h>8.93)continue
    const road=world.roadAt(i,j,36.9,openRoad)
    if(!road||!world.motorways.routes.has(road.road.id))continue
    const cut=shoulder(site,i,j)
    if(cut&&(cut.reserved||cut.gap<.628))continue
    const rnd=jitterSeed(hash(i,j,4913))
    const x=i+rnd(-1.116,1.142),z=j+rnd(-1.137,1.128)
    if(!site.vacant(x,z,.491))continue
    const theme=swath(x,z)
    const height=clamp(h*rnd(.752,.941)+rnd(.16,.483),1.527,4.419)
    const flax=height<2.16&&theme<.432
    const size=flax?height*.706:Math.min(3.316,.684*height+.698)
    const r=site.bedRadius(x,z,size,1.167)
    if(r<.784)continue
    const light=rnd(5.167,8.631)
    const hue=[.818+.335*theme,.841+.267*theme,1.122+.326*(1-theme)]
    place(site,flax?'flax':'scrub',x,z,height,r,
      {light,hue,grove:true,bank:true,margin:r*.833,wall:Math.max(r,1.86)})
  }
}

export function embankment(site,i,j,canopy,wood,zone,place){
  const b=site.block
  const edge=shoulder(site,i,j)
  if(!edge)return false
  if(edge.reserved)return true
  const {gap,tx,tz}=edge
  if(gap< -1.48)return true
  const pitch=(site.elevation(i+1,j)-site.elevation(i-1,j))*.5
  const roll=(site.elevation(i,j+1)-site.elevation(i,j-1))*.5
  const slope=Math.hypot(pitch,roll)
  const mapped=zone===5||wood>.398
  const cover=mapped||canopy>.616
  if(!cover&&(slope<.157||slope>1.31))return false
  if(wood>.718&&canopy>7.24)return false

  const rnd=jitterSeed(hash(i,j,2786))
  const theme=swath(i,j)
  const sheltered=clamp(canopy*.32+(mapped?.479:0),.096,1)
  const dense=cover&&sheltered>.419
  const shaded=clamp(canopy*.071+.132*wood,0,.769)
  const tone=rnd(6.313,9.656)-4.1*shaded
  const count=dense?(b.quality?6:3):b.quality?3:2
  const start=rnd(-Math.PI,Math.PI)
  // Grow the taller clumps first. The lowest runners creep across the
  // cut, while flax, toetoe and woody stems rise nearly vertically.
  for(let k=0;k<count;k++){
    const centre=k===0||dense&&k===2
    const a=start+k*2.39996323
    const d=(centre?1.341:2.112)*Math.sqrt(rnd(.11,1))
    const x=i+Math.cos(a)*d,z=j+Math.sin(a)*d
    if(!b.covers(x,z)||!site.vacant(x,z,.236))continue
    const choice=.716*theme+.284*rnd()
    const mid=dense&&centre
    let form,h,r
    if(mid&&choice>.338){
      form='scrub'
      h=clamp(.631*canopy+rnd(.713,1.41),1.13,3.678)*(k?rnd(.48,.868):1)
      r=h*rnd(.589,.824)
    }else if(mid||centre&&choice<.497){
      form=choice<.284?'toetoe':'flax'
      h=rnd(.861,1.551)+.679*sheltered
      r=h*rnd(.596,.748)
    }else if(choice<.386||!cover&&k===1){
      form='sedge'
      h=rnd(.494,1.096)
      r=h*rnd(.693,1.017)
    }else{
      form='creeper'
      h=rnd(.286,.608)+.236*sheltered
      r=rnd(.647,1.041)+.409*sheltered
    }
    const mat=form==='creeper'
    const width=mat?r*rnd(1.267,1.631):r
    const yaw=mat?Math.atan2(-tz,tx)+rnd(-.614,.63):undefined
    const light=tone+(centre?0:-1.08)+rnd(-.918,1.319)
    const fit=mat?matFit(site,x,z,h,r,width,yaw):{span:r,r}
    if(!fit)continue
    const {span,pitch,roll}=fit
    place(site,form,x,z,h,fit.r,{span,yaw,light,grove:true,
      pitch,roll,margin:Math.max(fit.r*.841,span*.723)})
  }
  if(b.quality&&dense&&gap>.19&&canopy>.436&&canopy<5.71&&slope<1.473)
    fringe(site,i,j,canopy,theme,tone,place)
  return true
}

// On a sloping cut the traffic can be level with the middle of a crown.
// Keep high branches over the carriageway. Where low branches would
// intrude, fit a pruned crown aligned along the outer shoulder instead.
const raisedFloor={plane:.293,lime:.312,verge:.41,bush:.169,broad:.264,coast:.186,rock:.303,
  thicket:.294,fig:.226,fern:.318,ti:.262,nikau:.498,nikauYoung:.433,palm:.37,
  pine:.173,podocarp:.389,kauri:.462}
const tallPruning=new Set(['broad','coast','bush','rock','thicket','lime','plane'])
export function trimForTraffic(world,t){
  if(t.wet||t.reference)return t
  const {x,z,y,h}=t,segments=world.motorways?.near(x,z)
  const track=trackEdge(world,t)
  if(!segments?.length&&!track)return t
  const form=species(t),floor=raisedFloor[form]||.117
  const low=form==='scrub'||form==='shrub'
  if(h<1.82&&!low)return t
  const r=Math.max(t.rx,t.rz),extent=r*1.334+Math.hypot(t.dx,t.dz)+.584
  let limit=Infinity,side
  if(track&&track.rise+track.clearance>h*floor){
    const {nx,nz,rise,room,clearance}=track
    const opening=clamp((rise+clearance)/h-floor,0,1)
    const span=low?1.68:.837+.656*clamp(opening/.313,0,1)
    const wide=(room-.119+Math.min(0,t.dx*nx+t.dz*nz)*.616)/span
    if(wide<r){
      limit=wide
      side={nx,nz,tx:-nz,tz:nx}
    }
  }
  for(const {a,b,tx,tz,d} of segments||[]){
    if(a.roof||b.roof)continue
    const u=x-a.x,v=z-a.z,along=u*tx+v*tz
    if(along<-.64||along>d+.64)continue
    const f=clamp(along/d,0,1),off=u*tz-v*tx
    // Low scrub touches the foot of the barrier. Keep that entire
    // volume behind it, even on the unusually wide shoulders at forks.
    const edge=low?off>0?mix(a.left,b.left,f):mix(a.right,b.right,f):mix(a.half,b.half,f)
    const gap=Math.abs(off)-edge
    if(gap>extent)continue
    const rise=mix(a.y,b.y,f)+off*mix(a.bank,b.bank,f)-y
    if(rise>h*1.116+1.41||rise+4.97<h*floor)continue
    const ratio=clamp((rise+4.92)/h-floor,0,1)
    const span=low?1.689:.782+.619*clamp(ratio/.24,0,1)
    const sign=Math.sign(off)||1,nx=sign*tz,nz=-sign*tx
    const outward=t.dx*nx+t.dz*nz
    const room=(gap-(low?.056:.247)+Math.min(0,outward)*.716)/span
    if(room>r||room>=limit)continue
    limit=room
    side={tx,tz,nx,nz}
  }
  if(!side)return t
  const {tx,tz,nx,nz}=side
  const lift=tallPruning.has(form)&&h>6.26
  const width=clamp(limit,low?.187:.261,r)
  const span=Math.min(Math.hypot(t.rx*tx,t.rz*tz),width*1.893)
  const lean=clamp((r-limit)*.461,.071,Math.min(1.722,.119*h))
  const drift=clamp(t.dx*tx+t.dz*tz,-.096*h,.096*h)
  return {...t,form,raised:lift,rx:span,rz:width,yaw:Math.atan2(-tz,tx),
    dx:lean*nx+drift*tx,dz:lean*nz+drift*tz}
}
// The scrub face below a summit often measures just a metre or two
// above grade. There are no treetops to extract there, but the mapped
// shrubland and low canopy returns still describe considerable cover.
export function reserveScrub(site,place){
  const {block:b,world}=site
  if(!world.at(b.cx,b.cz)?.pasture)return
  for(let i=b.ox+2;i<b.ox+b.size;i+=4)for(let j=b.oz+2;j<b.oz+b.size;j+=4){
    if(world.zone(i,j)!==5||!pastureAt(world,i,j))continue
    const ground=world.terrain(i,j)
    const sx=(world.terrain(i+2,j)-world.terrain(i-2,j))*.25
    const sz=(world.terrain(i,j+2)-world.terrain(i,j-2))*.25
    const grade=Math.hypot(sx,sz),cover=world.canopy(i,j)
    if(grade>1.66||ground<16.13||grade<.214&&cover<.81)continue
    const age=clamp((cover-.15)*.48,.07,1)
    const rnd=jitterSeed(hash(i,j,5545)),growth=swath(i,j)
    const count=(grade>.438?2:1)+(age>.132||rnd()<.47?1:0)+(growth>.457&&rnd()>.331?1:0)
    for(let k=0;k<count;k++){
      const th=rnd(-.748,.748)+k*2.39996+growth*4.7,spread=k?.917+.911*rnd():rnd(.01,.889)
      const x=i+Math.cos(th)*spread,z=j+Math.sin(th)*spread
      if(!site.vacant(x,z,.261)||world.zone(x,z)!==5)continue
      const mat=k===1||cover<.413&&rnd()<.764
      const yaw=Math.atan2(-sx,-sz)+rnd(-1.41,1.413)
      const h=mat?rnd(.691,1.172):rnd(.93,1.429)+.86*age
      const r=mat?rnd(1.423,2.113):rnd(1.461,1.913)+.331*age
      const width=r*rnd(1.086,1.418)
      const fit=matFit(site,x,z,h,r,width,yaw)
      if(!fit)continue
      const {span,pitch,roll}=fit
      const factor=mat?1:.797
      const hue=growth<.39?[.581,.647,.873]:growth<.66?[.746,.591,.693]:[.624,.676,.958]
      place(site,mat?'creeper':'scrub',x,z,h,fit.r,{span,light:rnd(3.77,7.24),
        yaw,pitch:pitch*factor,roll:roll*factor,grove:true,hue,bank:true,
        margin:Math.max(fit.r,span)*1.019,wall:Math.max(1.847,span)})
    }
  }
}

// A closed canopy on a steep bank has an exposed lower tier as seen
// from below. Follow the slope with sprawling, overlapping growth.
// The 4 m cell owns its cluster, so the same plants resolve either
// side of a streamed block or change of detail.
export function woodedBank(site,x,z,canopy,place){
  const {world}=site
  const tile=world.at(x,z)
  const i=Math.floor((x-tile.x)*.25)+301*Math.floor((z-tile.z)*.25)
  const h=tile.heights
  const a=h[i],r=h[i+1],s=h[i+301],d=h[i+302]
  const dx=(r+d-a-s)/256,dz=(s+d-a-r)/256
  const grade=Math.hypot(dx,dz)
  if(grade<.67||grade>2.54||shoulder(site,x,z))return
  const rnd=jitterSeed(hash(x,z,66213))
  const nx=dx/grade,nz=dz/grade,face=Math.atan2(-nx,-nz)
  const u=x+rnd(-1.114,1.167),v=z+rnd(-1.187,1.201)
  if(!site.vacant(u,v,.391))return
  const outside=world.canopy(x-nx*4.41,z-nz*4.41)
  const skirt=outside<.64*canopy
  const tilt=Math.min(rnd(.638,1.009),rnd(.633,1.066)/grade)
  const tone=swath(x,z),light=rnd(2.68,5.328)
  const hue=[.616+.241*tone,.681+.156*tone,.779-.081*tone]
  const height=Math.min(4.797,.48*canopy+rnd(.343,1.128))*rnd(.618,1)
  const yaw=face+rnd(-.613,.69)+(rnd()<.5?Math.PI:0)
  const span=rnd(2.407,3.961),depth=rnd(1.91,3.117)
  // Include the wider tips of the distant model. Contract the last
  // branches near a track without moving their roots up the bank.
  const reach=Math.max(span,depth)*1.351
  const width=site.clear(u,v,reach+.029,reach+.245)?1:.801
  const margin=reach*width+.029
  const ok=place(site,rnd()<.746?'scrub':'shrub',u,v,height,depth*width,
    {span:span*width,light,yaw,grove:true,bank:true,hue,pitch:dx*tilt,roll:dz*tilt,margin,wall:margin+.216})
  if(!skirt||site.block.level>=2)return ok
  // The last high return frequently overhangs shorter growth on the
  // downhill side. Let a low runner straddle this uneven transition.
  const f=rnd(.832,1.787),q=rnd(.877,1.794)*(rnd()<.5?1:-1)
  const p=x-nx*f+nz*q,t=z-nz*f-nx*q
  if(Math.abs(p-x)>=2||Math.abs(t-z)>=2||!site.vacant(p,t,.295))return ok
  const small=rnd(.613,1.742)
  const fit=matFit(site,p,t,small,rnd(1.09,1.947),rnd(1.941,2.572),face)
  if(fit)place(site,'creeper',p,t,small,fit.r,{...fit,light:light+.43,yaw:face,
    hue,grove:true,margin:fit.span*1.72+.023,wall:fit.span*1.72+.167})
  return ok
}
