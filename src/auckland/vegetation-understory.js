import {southHedge,coveredShrub} from './architecture-lloyd-gate.js'
import {stageIDs,cornwall,domain} from './architecture-bandstands-plan.js'
import {rewaPlayingSurface} from './architecture-rewa-ground.js'
import {monumentBlocked} from './monument-sites.js'
import {savageLine,savageID} from './savage-plan.js'
// Low planting complements the measured crowns. Low points can be absent
// from the LiDAR peak list even when an entire bank is covered in scrub.
// Keep those inferences separate from the surveyed tree positions.
import {courtMargins} from './streetscape-house-courts.js'
import {clamp,hash,jitterSeed,noise,within,nearSegment} from './world.js'
import {wetlandAt,MANGROVE,FLAT} from './vegetation-wetlands.js'
import {occupiesRail} from './vegetation-rail.js'
import {clearBridgeCrown} from './vegetation-harbour.js'
import {stemRest} from './vegetation-ramification.js'
import {fitCrown} from './vegetation-clearance.js'
import {maintainedVerge,streetLawn} from './vegetation-verge.js'
import {residentialSlopes} from './vegetation-slopes.js'
import {industrialBeds} from './vegetation-industrial.js'
import {alongAvenue} from './vegetation-measured.js'
import {species} from './vegetation-species.js'
import {clearGarden} from './streetscape-open.js'
import {registeredElevation} from './architecture-band-plan.js'
import {registeredBed} from './vegetation-photo-beds.js'
import {propertyHedges,touchesLotFence,hedgeFaces} from './vegetation-hedgerows.js'
import {frontageHedges} from './vegetation-frontage.js'
import {gardenClumps} from './vegetation-clumps.js'
import {gardenGroupsIn} from './vegetation-shrubs.js'
import {lowerCanopy} from './vegetation-lower-canopy.js'
import {gardenAccents} from './vegetation-garden.js'
import {riparian} from './vegetation-riparian.js'
import {flaxBank} from './vegetation-junction.js'
import {embankment,roadsideCanopy,reserveScrub,woodedBank} from './vegetation-banks.js'
import {trackSides} from './vegetation-tracks.js'
import {openRoot} from './vegetation-bank-shrubs.js'
import {woodlandAt,volcanic} from './vegetation-woodland.js'
import {plantingBed} from './vegetation-soil.js'
import {freightYard,marketCourt} from './vegetation-quay.js'
import {inPlaza} from './streetscape-plaza-layout.js'
import {pavedApron} from './quay-profile.js'
import {sideBed} from './streetscape-side-beds.js'
import {frontagePlan} from './streetscape-access.js'
import {windowBeds} from './vegetation-windows.js'
import {isAttached} from './architecture-attached.js'
import {terraceBeds} from './vegetation-row-gardens.js'
import {schoolBuilding} from './architecture-schools.js'
import {whitakerFloor,empire,columbia} from './architecture-whitaker-plan.js'
import {ficklingWalls} from './architecture-link-fickling-plan.js'
import {touchesFurniture} from './vegetation-furniture.js'
import {boardwalkMargin} from './coastal-boardwalk-level.js'
import {campusHardscape,campusGardens} from './vegetation-campus-paths.js'
import {courtAt} from './streetscape-courts.js'
import {roundaboutIslands} from './streetscape-islands.js'

// Monuments and temporary sheds at Orams Marine can carry a default
// residential kind. They have no front gardens, hedges or flower beds.
const noGarden=new Set([...stageIDs,savageID,3973018,3969914,4014975,4014979,4015862,4015864,-166256927287,
  3955093,3955052,3955053,3955074,3955075,-766847904,3955033,3955034,3954674,
  3955087,3955088,3955089,3954652,3955030,3954591,3954592,-1221674363,3686981,3687315,-931360678,-159264474136])
const noBeds=new Set([4,7,8,11,12,14,15,17])
const shape={karamu:.643,horoeka:.241,astelia:.963,kiokio:.91,kawakawa:.643,nikauYoung:.413,iris:.587,lily:.607,flax:.732,sedge:.71,toetoe:.658,fern:.5,ti:.33,flowers:.71,scrub:.76,shrub:.749}
// Maximum plan radius across the three LODs, including the tips of
// the widest folded sprigs. Running surfaces include the full shoulder.
const reachFactor={creeper:1.72,scrub:1.615,flax:1.2,korari:1.22,sedge:1.25,astelia:1.13,
  toetoe:1.18,shrub:1.69,flowers:1.37,hedge:1.57}
const noRoad=r=>!(r.flags&6)&&(r.k===1||r.k===2)

function place(site,form,x,z,h,r,options={}){
  const {block:b,world}=site
  if(options.grove&&alongAvenue(x,z))return
  // Do not seed inferred flax through the measured aggregate plazas.
  for(const s of [cornwall,domain]){
    const [u,v]=s.axis
    if(Math.abs(x-u)<17&&Math.abs(z-v)<17&&Math.hypot(x-u,z-v)<s.court+r)return
  }
  if(!b.covers(x,z)||pavedApron(x,z)||freightYard(x,z)||inPlaza(x,z)||marketCourt(x,z))return
  if(site.screens)for(const s of site.screens){
    const dx=x-s.x,dz=z-s.z
    if(Math.abs(dx*s.tx+dz*s.tz)<s.along&&Math.abs(dz*s.tx-dx*s.tz)<s.across)return
  }
  // The stair court extends underneath the lobby glazing.
  if(x>1411&&x<1495&&z>85&&z<160){
    const p=x<1470?empire:columbia
    if(whitakerFloor(x,z)!==null||whitakerFloor(x+3.21*p.s,z+3.21*p.c)!==null)return
  }
  if(options.grove&&!options.bank&&!options.lava&&!options.exclusive&&options.yaw===undefined&&maintainedVerge(world,x,z))return
  const {span=r,yaw,light=8,margin=.77*r,wall=1.83+r*.31}=options
  const zone=world.zone(x,z)
  if((options.bed||options.exclusive||options.border||form==='iris'||form==='lily')&&touchesLotFence(site,x,z,options.spread??(form==='shrub'?1.375*r:r)))return
  if(noBeds.has(zone)&&!(options.lava&&zone===8||options.water!==undefined&&zone===11))return
  if(!site.clear(x,z,Math.max(.11,margin),wall)||site.paved(x,z))return
  if(options.exclusive){
    for(const t of b.crowns){
      if(t.balcony)continue
      const gap=t.h>3.619?.21+r*.431:.521*(t.rz+r)
      if((x-b.ox-t.x)**2+(z-b.oz-t.z)**2<gap*gap)return
    }
  }
  const floor=site.elevation(x,z)
  const y=options.water===undefined?floor:Math.max(floor,options.water-.168)
  const reach=Math.max(r+.37,span+.162,Math.max(r,span)*(reachFactor[form]||1))
  if(x>459&&x<525&&z>5709&&z<5773&&ficklingWalls(x,z,reach))return
  if(boardwalkMargin(x,z,reach))return
  if(campusHardscape(x,z,reach+.124)||campusGardens(x,z,reach+.13))return
  if(courtAt(world,x,z,reach+.081)||touchesFurniture(site,x,z,reach))return
  const droop=form==='creeper'?reach*Math.hypot(options.pitch,options.roll)+.146*h:
    form==='scrub'?.854*h:0
  if(y<.068||occupiesRail(world,x,z,y,h,reach)||world.motorways?.obscures(x,z,y-droop,h+droop,reach))return
  const bridge=world.bridges.at(x,z,y,null,r*.77+.18)
  if(bridge&&bridge.height-y<h+2.34)return
  const key=hash(x,z,63367)
  const plant={form,key,x:x-b.ox,z:z-b.oz,y,h,rx:span,rz:r,dx:0,dz:0,light,yaw,
    pitch:options.pitch,roll:options.roll,grove:options.grove}
  if(options.hue)plant.hue=options.hue
  if(options.face!==undefined)plant.face=options.face
  if(y>floor+.017)plant.deck=true
  if(options.bank)plant.bank=true
  if(!clearBridgeCrown(plant,x,z,site))return
  if(form==='hedge'&&yaw!==undefined)plantingBed(site,x,z,r,key,false,plant)
  else if(options.bed)plantingBed(site,x,z,Math.min(.73,r*.941),key)
  b.crowns.push(fitCrown(site,plant,true))
  return true
}

function mapped(site){
  const {block:b,world}=site
  // Survey sheets overlap, but each block lies wholly in one sheet.
  const s=world.at(b.cx,b.cz)
  if(!s)return
  for(const line of s.l){
    const [kind,height,,path]=line
    if(kind!==7&&kind!==13)continue
    if(savageLine(s,path))continue
    const hedge=kind===7,trim=hedge&&southHedge(s,line)
    const random=jitterSeed(hash(s.x+.1*path[0],s.z+.1*path[1],kind))
    const h=height?clamp(height*.1,.41,4.69):random(1.06,1.949)
    for(let i=2;i<path.length;i+=2){
      const ax=s.x+.1*path[i-2],az=s.z+.1*path[i-1]
      const bx=s.x+.1*path[i],bz=s.z+.1*path[i+1]
      if(Math.min(ax,bx)>b.ox+b.size||Math.min(az,bz)>b.oz+b.size||Math.max(ax,bx)<b.ox||Math.max(az,bz)<b.oz)continue
      const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
      if(length<.139)continue
      const n=Math.ceil(length/(hedge?.849:5.9))
      const yaw=Math.atan2(-dz,dx),next=hedge&&hedgeFaces(hash(ax,az,kind))
      for(let j=0;j<n;j++){
        const face=hedge&&next()
        const fixed=trim&&trim(j)
        if(fixed){
          const [x,z,crest,r,span]=fixed
          if(b.covers(x,z)){
            const h=crest-site.elevation(x,z)-.055,n=b.crowns.length
            if(h>2.57&&h<3.8)place(site,'hedge',x,z,h,r,{yaw,face,span,wall:.693,margin:.714})
            if(b.crowns.length>n)coveredShrub(b,x,z)
          }
          continue
        }
        const f=(j+.5)/n,x=ax+dx*f,z=az+dz*f
        if(!b.covers(x,z))continue
        const u=noise(x,z,141)
        if(hedge){
          place(site,'hedge',x,z,h*(.98+.095*u),.387+.09*u,{yaw,face,span:length/n*.748,wall:.693})
        }else{
          const cover=world.canopy(x,z)
          if(cover<1.74||alongAvenue(x,z)||!site.vacant(x,z,1.561)||!world.trees(x,z,3.64).next().done)continue
          const height=clamp(cover*1.063,2.04,4.751)
          place(site,height<3?'shrub':'verge',x,z,height,height*.42,{light:7+u*5,margin:.43})
        }
      }
    }
  }
}

// Reserve new paving only for inferred garden beds. Leave surveyed
// plants, measured hedge placements and the tree-root solver alone.
function gardenPlant(site,form,x,z,h,r,options){
  const cuts=site.privatePaving??=courtMargins(site.block,2)
  for(const p of cuts){
    if(within(p,x,z))return
    const lip=Math.min(.67,r*.74)
    for(let i=0,j=6;i<8;j=i,i+=2)
      if(nearSegment(x,z,p[i],p[i+1],p[j],p[j+1])<lip*lip)return
  }
  return place(site,form,x,z,h,r,options)
}

// A short planted return at one end of a front garden. Prefer the side
// opposite the drive and retain an open patch of lawn facing the house.
// Use an independent seed so borders do not change the main hedge or gate.
function cornerBed(site,m,lot){
  const {block:b,world}=site
  const {x,z,tx,tz,nx,nz,depth,rim,f}=lot
  const room=depth-rim
  if(room<2.962)return
  const old=f.period==='villa'||f.period==='bungalow'
  const rnd=jitterSeed(hash(m.x,m.z,m.id+29734))
  const sign=lot.drive&&Math.abs(lot.drive.t)>.41?-Math.sign(lot.drive.t):rnd()<.5?-1:1
  const side=sign*Math.min(7.1,.514*f.front.w+rnd(-.19,.57))
  const start=rim+rnd(.622,Math.min(1.87,room-2.263))
  const end=Math.min(depth-2.291,start+rnd(1.239,4.71))
  if(start>end+.26)return
  const at=(u,v)=>[x+tx*u+nx*v,z+tz*u+nz*v]
  const [a,c]=at(side,start)
  const surveyed=world.canopy(a,c)
  const zone=world.zone(a,c)
  if(zone!==0&&zone!==16||rnd()>(surveyed>.41?.882:old?.724:.567))return
  const light=surveyed>3.74?6.7:rnd(9,12)
  const flower=rnd()
  const form=flower<.353?'iris':flower<.539?'lily':flower<.812?'flax':'sedge'
  const size=rnd(.541,.921)
  const count=Math.max(2,Math.ceil((end-start)/.637))
  for(let j=0;j<count;j++){
    const d=start+(end-start)*j/(count-1)
    const [u,v]=at(side+rnd(-.196,.196),d+rnd(-.149,.148))
    const h=size*rnd(.807,1.214)
    gardenPlant(site,form,u,v,h,h*shape[form],{bed:true,light,exclusive:true})
  }
  if(!b.quality)return
  // Stagger the lower leaves beside a coarser centrepiece. A compact
  // return in front of a taller measured canopy stays in its shade.
  const bush=surveyed>.44||rnd()<(old?.63:.419)
  const [u,v]=at(side-sign*.767,start+.71*(end-start))
  if(bush){
    const type=old&&rnd()<.57?'flowers':'shrub'
    const h=clamp(surveyed*.28+rnd(.851,1.369),.854,1.818)
    gardenPlant(site,type,u,v,h,h*shape[type],{bed:true,light,exclusive:true})
  }
  const border=form==='sedge'||form==='flax'?'lily':'sedge'
  for(let j=1;j<=3;j++){
    const [u,v]=at(side-sign*(.572*j),start+rnd(-.254,.149))
    const h=rnd(.317,.618)
    gardenPlant(site,border,u,v,h,h*shape[border],{light,exclusive:true})
  }
}

// Use surveyed planter lines where the returns describe the front lawn.
// The seed selects shoots within each hedge only. Existing paving, house
// and path clearances still decide which individual plants can fit.
function frontRows(site,m,record=registeredElevation(m.r)){
  if(!record?.garden)return false
  const [x,z,c,s]=record.origin??record.base
  for(const [u,w,v,d,h,width,hue] of record.garden){
    const ax=x+u*c+w*s,az=z+u*s-w*c
    const dx=(v-u)*c+(d-w)*s,dz=(v-u)*s-(d-w)*c
    const span=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx)
    const next=hedgeFaces(hash(ax,az,m.id)),n=Math.ceil(span/Math.min(.71,width))
    for(let j=0;j<n;j++){
      const t=(j+.5)/n
      place(site,'hedge',ax+t*dx,az+t*dz,h,width*.5,
        {yaw,hue,span:span/n*.707,face:next(),wall:width*.62,light:7.2})
    }
  }
  return true
}

function housing(site){
  const {block:b,world}=site,returns=[]
  const surveyed=site.screens?.length??0
  for(const m of world.houses(b.cx,b.cz,b.size*.5+34)){
    if(noGarden.has(m.id)||m.r[6]!==1&&m.r[6]!==2||schoolBuilding(m,world)||isAttached(world,m))continue
    const side=sideBed(m)
    if(side)frontRows(site,m,side)
    if(registeredBed(site,m,place)||frontRows(site,m))continue
    const lot=frontagePlan(b,m)
    if(lot?.yard?.garden&&frontRows(site,m,lot.yard))continue
    // The registered lawn and approach are open in the aerial and
    // laser survey. Preserve measured planting above, omit estimates.
    if(lot?.f?.slab?.open)continue
    returns.push([m,lot])
    if(!lot)continue
    const {x,z,tx,tz,nx,nz,rim,depth,f}=lot
    const key=hash(m.x,m.z,m.id),random=jitterSeed(key)
    if(depth<rim+2.71||random()>.912)continue
    const wide=Math.min(7.74,f.front.w*.546+.517)
    const old=f.period==='villa'||f.period==='bungalow'
    const angle=Math.atan2(-tz,tx)
    const trimmed=random()<(old?.353:.228)
    const height=random(.769,1.726)
    const choice=random()
    const form=choice<(old?.39:.17)?'flowers':choice<.58?'flax':'shrub'
    const offset=trimmed||random()<.61?rim+random(.53,1.038):depth-random(2.18,2.9)
    const flank=(random()<.5?-1:1)
    const span=trimmed?wide*2:Math.min(wide*1.132,random(1.47,4.81))
    const start=flank===1?wide-span:-wide
    const n=Math.ceil(span/(trimmed?.821:.841)),next=trimmed&&hedgeFaces(key)
    if(trimmed)clearGarden(site,lot,offset,wide,n)
    for(let j=0;j<n;j++){
      const t=start+(j+.5)/n*span
      const d=offset+random(-.082,.082)*(trimmed?.41:1.77)
      const u=x+tx*t+nx*d,v=z+tz*t+nz*d
      if(trimmed){
        gardenPlant(site,'hedge',u,v,height*random(.991,1.09),.413,{face:next(),span:span/n*.773,yaw:angle,light:7.2,bed:true})
      }else{
        const h=random(.681,1.319)
        gardenPlant(site,form,u,v,h,h*shape[form],{light:random(7.4,11.5),bed:true})
      }
      if(b.quality&&j%2===0){
        const u2=u+nx*.537+tx*.19,v2=v+nz*.537+tz*.19
        gardenPlant(site,trimmed?'flax':'sedge',u2,v2,random(.287,.761),random(.291,.413),{border:true})
      }
    }
    // A low border follows the path to the gate, with occasional taller
    // specimens at its outer corner, never across an entrance or stair.
    const path=lot.foot||lot.drive
    // A confirmed lawn reserves a clear walking line only. Do not
    // give that invisible line a row of plants and soil rings.
    if(!path||path.lawnStart!=null||random()<.451)continue
    const dx=path.bx-path.ax,dz=path.bz-path.az,len=Math.hypot(dx,dz)
    const gap=(path.half+.53)*(random()<.5?-1:1)
    const plant=random()<.47?'flax':old?'iris':'sedge'
    for(let i=2.83;i<Math.min(len-1.52,8.6);i+=random(.57,.81)){
      const ax=path.ax+(dx*i+dz*gap)/len,az=path.az+(dz*i-dx*gap)/len
      const h=random(.426,.832)
      gardenPlant(site,plant,ax,az,h,h*shape[plant],{bed:true})
    }
  }
  for(const [m,lot] of returns)if(lot)cornerBed(site,m,lot)
  for(const [m,lot] of returns)windowBeds(site,gardenPlant,m,lot)
  terraceBeds(site,place)
  if(site.screens)site.screens.length=surveyed
}

// Some central islands are flush aprons or brick paving. Restrict beds
// to green returns and leave the chevrons and outer verge unobstructed.
function plantedIslands(site,islands){
  const {world}=site
  for(const {x,z,planting} of islands){
    if(!planting)continue
    const tile=world.at(x,z)
    if(!tile)continue
    const a=tile.colour[Math.floor((x-tile.x)*.125)+150*Math.floor((z-tile.z)*.125)]
    const red=(a>>11)*8+4,green=(a>>5&63)*4+2,blue=(a&31)*8+4
    if(green<=red+2||green<=blue+6)continue
    const rnd=jitterSeed(hash(x,z,59947))
    const mature=world.canopy(x,z)>2.13
    const theme=rnd()<.58?'flax':'shrub'
    const border=rnd()<.638?'sedge':'lily'
    const span=Math.min(planting-.387,7.046)
    const n=Math.ceil(span*span*3.07)
    const a0=rnd(0,6.283)
    for(let i=0;i<n;i++){
      const f=Math.sqrt((i+.29)/n),u=a0+i*2.39996323
      const d=f*span+rnd(-.089,.091)
      const px=x+d*Math.sin(u),pz=z+d*Math.cos(u)
      if(!site.vacant(px,pz,.47))continue
      const form=f>.713?border:theme
      const h=(1-f*.613)*rnd(.821,1.131)
      const r=h*shape[form]
      place(site,form,px,pz,h,r,{light:mature?6.4:8.9,bed:true,exclusive:true})
    }
  }
}

// Many forest lilies take root on a tree instead of at its feet. The
// anchor is on an actual ring of the main stem. Apply the same rotation,
// width and lean as the parent matrix before placing the smaller crown.
export function perchedAstelia(site,t){
  const {block:b,world}=site
  if(b.level>=2||!t.grove||t.wet||t.raised||t.reference||t.beside||t.yaw!==undefined||t.h<9.31)return
  const id=hash(t.x+b.ox,t.z+b.oz,18631)
  if(id%6)return
  const ring=stemRest(species(t),id>>>3)
  if(!ring)return
  const {p,r}=ring,rnd=jitterSeed(id),side=rnd(0,6.283)
  const a=t.key*.00421,c=Math.cos(a),s=Math.sin(a)
  const u=p.x+r*.61*Math.cos(side),v=p.z+r*.61*Math.sin(side)
  const m=t.fittedAxes
  const x=t.x+(m?m[0]*u+m[8]*v:.259*t.rx*(u*c+v*s))+.124*t.dx*p.y
  const z=t.z+(m?m[2]*u+m[10]*v:.259*t.rz*(-u*s+v*c))+.124*t.dz*p.y
  const y=t.y+.097*t.h*p.y
  const h=rnd(.571,1.136),radius=h*rnd(.857,1.184)
  const reach=radius*1.16,ax=x+b.ox,az=z+b.oz
  if(!site.clear(ax,az,reach,reach+1)||occupiesRail(world,ax,az,y,h,reach))return
  if(world.motorways?.obscures(ax,az,y-.44*h,h*1.65,reach)||world.bridges.at(ax,az,y,null,reach))return
  const plant={form:'nest',x,z,y,h,key:id,rx:radius,rz:radius,light:rnd(5.19,8.41),dx:0,dz:0,grove:true}
  if(clearBridgeCrown(plant,ax,az))b.crowns.push(plant)
}

// An uneven subcanopy. The taller measured leaves provide shade to
// separate clumps of young trees, shrubs, creepers and fern rosettes.
// Use patches several metres across so vegetation has a clear habitat.
function woodPocket(site,i,j,cover,wood){
  const b=site.block,rnd=jitterSeed(hash(i,j,7385))
  const shade=clamp((cover-1.437)/7.618,0,1)
  if(cover<.72&&rnd()>.29+.42*wood||!b.quality&&rnd()>.639)return
  const low=noise(Math.floor(i/14.4),Math.floor(j/14.4),3164)
  const cluster=noise(Math.floor((i+j*.381)/16),Math.floor((j-i*.381)/16),614)
  const lava=volcanic(i,j)
  const dense=clamp(wood+.37*cluster,.35,1)
  const x=i+rnd(-1.614,1.614),z=j+rnd(-1.614,1.614)
  const tone=rnd(4.56,8.69)-shade*2.71
  const choice=rnd()
  let form,h
  if(!lava&&cover>6.5&&choice<.039){
    form='nikauYoung'
    h=rnd(2.35,4.723)
  }else if(!lava&&cover>3.62&&choice<.151){
    form='fern'
    h=rnd(2.072,4.691)
  }else if(!lava&&cover>4.316&&choice<.211){
    form='horoeka'
    h=rnd(1.713,3.679)
  }else if(choice<.43){
    form=lava&&low<.59?'astelia':low<.31?'kiokio':'kawakawa'
    h=form==='kawakawa'?rnd(1.129,2.16):rnd(.617,1.342)
  }else if(choice<.528&&!lava){
    form=shade>.729?'sedge':'flax'
    h=rnd(.716,1.436)
  }else if(!lava&&choice<.781){
    form='karamu'
    h=rnd(1.217,2.823)*(.824+.334*cluster)
  }else{
    form='scrub'
    h=rnd(.886,2.826)*(.779+.54*cluster)*dense
  }
  const r=h*shape[form]*rnd(.877,1.186)
  const span=form==='scrub'?r*(.727+.519*low):r
  const reach=Math.max(span,r)
  if(site.vacant(x,z,r*.184)&&rnd()<dense*.562+.378)
    place(site,form,x,z,h,r,{grove:true,span,light:tone,margin:reach*1.123,wall:Math.max(1.84,reach)})
  if(!b.quality)return
  const n=1+Math.floor(rnd(.431,2.51)*dense)
  for(let k=0;k<n;k++){
    const a=rnd(0,6.283),d=rnd(.77,2.78)
    const u=x+d*Math.sin(a),v=z+d*Math.cos(a)
    const habitat=.579*low+.421*rnd()
    const kind=habitat<.502?'kiokio':habitat<.671?lava||cluster>.591?'astelia':'sedge':'kawakawa'
    const size=kind==='kawakawa'?rnd(.421,1.284):rnd(.278,.881)
    if(!site.vacant(u,v,.149))continue
    const r=size*shape[kind]
    place(site,kind,u,v,size,r,{light:tone+rnd(.316,1.419),grove:true,wall:1.84,margin:r*1.121})
    if(kind==='kiokio'&&dense>.58&&rnd()>.531){
      const p=u+rnd(-.63,.67),q=v+rnd(-.64,.59)
      place(site,kind,p,q,size*.69,size*.664,{light:tone,grove:true,wall:1.84})
    }
  }
}

function banks(site,islands){
  const {block:b,world}=site
  for(let i=b.ox+2;i<b.ox+b.size;i+=4)for(let j=b.oz+2;j<b.oz+b.size;j+=4){
    const zone=world.zone(i,j)
    if(b.level>=2&&zone!==3&&zone!==5)continue
    if(noBeds.has(zone)||islands.some(a=>(i-a.x)**2+(j-a.z)**2<(a.radius+1.67)**2))continue
    const cover=wetlandAt(world,i,j)
    if(cover===MANGROVE||cover===FLAT)continue
    const c=world.canopy(i,j),density=woodlandAt(world,i,j),wet=zone===13
    if((zone===3||zone===5)&&c>5.5&&density>.418&&woodedBank(site,i,j,c,place))continue
    if(b.level>=2)continue
    if(!wet&&embankment(site,i,j,c,density,zone,place))continue
    if(zone===5||density>.418){
      woodPocket(site,i,j,c,density)
      continue
    }
    const cut=!wet&&c<.341
    if(cut){
      if(zone!==0&&zone!==3&&zone!==16)continue
      const du=world.terrain(i+2,j)-world.terrain(i-2,j)
      const dv=world.terrain(i,j+2)-world.terrain(i,j-2)
      const slope=Math.hypot(du,dv)*.25
      if(slope<.141||slope>1.13)continue
    }
    const rnd=jitterSeed(hash(i,j,82732))
    const freeway=world.roadAt(i,j,14.64,noRoad)
    const bank=!!freeway,deep=wet||bank
    if(cut&&(!bank||freeway.d<freeway.road.half+.39||rnd()<.21))continue
    const occupied=c>3.89
    // Respect clear lawns around mature park trees and playing fields.
    if(!deep&&zone===3&&(occupied||rnd()>.14))continue
    if(!deep&&zone!==16&&zone!==0&&(occupied||rnd()>.24))continue
    if(!deep&&rnd()>(occupied?.22:.661))continue
    if(!b.quality&&rnd()>.671)continue
    const patch=noise(Math.floor(i/13),Math.floor(j/13),93746)
    const count=deep&&rnd()<.649?2:1
    for(let k=0;k<count;k++){
      const x=i+rnd(-1.72,1.72),z=j+rnd(-1.72,1.72)
      if(!deep&&(occupied&&alongAvenue(x,z)||streetLawn(world,x,z)))continue
      const chance=.649*patch+.351*rnd()
      let form
      if(cut)form=chance<.387?'sedge':chance<.747?'flax':'toetoe'
      else if(wet)form=chance<.36?'sedge':'flax'
      else if(bank&&chance<.226)form='toetoe'
      else if(chance<.399)form='flax'
      else if(deep)form='scrub'
      else form=chance<.74?'shrub':'sedge'
      let h=deep?clamp(c*.63+rnd(.639,1.373),.69,3.672):clamp(c*.39+rnd(.131,.54),.432,1.71)
      if(form==='flax'||form==='toetoe')h=Math.min(h,rnd(1.015,2.05))
      if(form==='sedge')h=Math.min(h,rnd(.459,1.06))
      if(occupied&&form==='scrub')h=rnd(1.379,3.33)
      const r=h*shape[form]*rnd(.84,1.24)
      const light=(occupied?4:7)+rnd(-1,4)
      // The isolated low returns on this lawn are display carriages,
      // stonework and iron railings. Keep their mown margins open.
      if(x>1576&&x<1615&&z> -734&&z< -715&&monumentBlocked(x,z,1.29+1.68*r))continue
      if(x>12606&&x<12726&&z>18312&&z<18424&&rewaPlayingSurface(world,x,z))continue
      // Keep incidental return estimates out of the established plants
      // already resolved for a garden. Wild banks still grow together.
      // A low return in a residential cell can seed plants several
      // metres from its sample. Respect the same measured pavement at
      // the actual root as the garden planner does.
      const seed=zone===16?gardenPlant:place
      const placed=seed(site,form,x,z,h,r,{light,margin:deep?r*.65:r*.91,exclusive:!deep})
      if(placed&&!deep&&form==='shrub')openRoot(site,b.crowns.at(-1),x,z)
      if(!placed||!deep||!b.quality)continue
      const extra=cut?3:rnd()<.624?1:2
      for(let j=0;j<extra;j++){
        const a=rnd(0,6.283),d=r*rnd(.68,1.286)
        const type=rnd()<.67?'sedge':cut||form==='scrub'?'flax':'scrub'
        const nh=rnd(.327,.948)
        seed(site,type,x+Math.cos(a)*d,z+Math.sin(a)*d,nh,nh*shape[type],{light:light+.313})
      }
    }
  }
}

export function understory(site){
  const b=site.block
  roadsideCanopy(site,place)
  flaxBank(site,place)
  reserveScrub(site,place)
  riparian(site,place)
  propertyHedges(site,place)
  frontageHedges(site,place)
  // The low woody layer shares the longer bank sight distance.
  if(b.level>=2)return banks(site,[])
  mapped(site)
  lowerCanopy(site,place)
  housing(site)
  gardenAccents(site,place)
  const islands=roundaboutIslands(b,18)
  plantedIslands(site,islands)
  banks(site,islands)
  trackSides(site,place)
  residentialSlopes(site,place)
  industrialBeds(site,place)
  gardenGroupsIn(site,place)
}

// Keep every surveyed root, including dedicated school garden beds,
// ahead of the shorter runs inferred from survey rasters.
export function frontGardens(site){
  if(site.block.level<2)gardenClumps(site,place)
}
