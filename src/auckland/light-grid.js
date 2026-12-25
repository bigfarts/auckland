// Rasterise the survey to Albedo+opacity cells in WASM memory. Heights
// are NZVD metres. Grid columns are x+z*n; the vertical stride is n*n.
import {shopLight} from './architecture-shop-light.js'
import {parkingBay} from './architecture-open-bays.js'
import {courtSurfaces} from './architecture-court-roofs.js'
import {airlink} from './architecture-airlink-plan.js'
import {identitySite,identityTop} from './architecture-identity.js'
import {surveyRoof} from './architecture-roof-survey.js'
import {appearanceFor} from './architecture-appearance.js'
import {surveyTone} from './architecture-colour.js'
import {canopyCell} from './canopy-light.js'
import {boundaryGrid} from './boundary-light.js'
import {District} from './batch.js'
import {bridgeClearances,keyOf,workerSheet} from './archive.js'
import {airportVolumes} from './airport-grid.js'
import {landingVolumes} from './ferry-volumes.js'
import {byronVolumes} from './architecture-byron-light.js'
import {highBayPitch} from './architecture-high-bay-plan.js'
import {millEnvelope} from './architecture-support.js'
import {closedHeight,siloSurvey} from './architecture-silo-plan.js'
import {loaderSite,terminalTop} from './architecture-loader-plan.js'
import {workshop,workshopHeight,workshopHost} from './architecture-port-workshop-plan.js'
import {loadingID,loadingPlan,loadingColumn} from './architecture-loading-plan.js'
import {maintenancePlan,maintenanceColumn} from './architecture-maintenance-plan.js'
import {cargoOffice,cargoHeight} from './architecture-port-office-plan.js'
import {station,straddleStation} from './architecture-straddle-plan.js'
import {forklifts,forkHost} from './architecture-forklifts-plan.js'
import {annexSite,annexTop} from './architecture-annex-plan.js'
import {portBin,binHeight,binRoom} from './architecture-terminal-bin-plan.js'
import {eastportHost,eastportPass,eastportTop} from './architecture-eastport-plan.js'
import {campusVolumes,campusShelters} from './university-volumes.js'
import {serviceRole} from './architecture-service-plan.js'
import {profile} from './architecture-elevation.js'
import {correctedTrees} from './vegetation-sites.js'
import {accessPaths,forecourts} from './streetscape-access.js'
import {streetParking} from './parking.js'
import {clamp} from './world.js'

// The meshing workers need the outlying ridge pages, but most of
// those packets never intersect either light volume. Region.at/near
// go through get(), so decode each packet only on its first actual
// query. Queries across a sheet boundary still see the full survey.
export class LightSheets extends Map{
  insert(packet){
    const {raw}=packet
    const header=new DataView(raw.buffer,raw.byteOffset,12)
    this.set(keyOf(header.getInt32(4,true),header.getInt32(8,true)),packet)
  }
  get(id){
    const value=super.get(id)
    if(value?.task!=='insert')return value
    const sheet=workerSheet(value)
    this.set(id,sheet)
    return sheet
  }
}

const paint=(r,g,b,a=253)=>(r+g*256+b*65536+a*16777216)>>>0
const grass=paint(21,32,10,255),street=paint(17,18,18,255),sea=paint(7,14,17,255)
const sand=paint(74,62,39,255),pavement=paint(61,59,53,255),parking=paint(43,42,39,255)
const deck=paint(34,35,33),bark=paint(19,16,12),house=paint(92,90,82)
const roof=paint(43,46,45),car=paint(27,32,35),moss=paint(14,21,10,255)
function colour(hex,exposure){
  if(!hex)return roof
  const rgb=u=>Math.min(180,Math.round(3+exposure*255*Math.pow(((u&255)/255+.055)/1.055,2.4)))
  return paint(rgb(hex>>16),rgb(hex>>8),rgb(hex))
}

export function lightGrid(region,grid,options,wide,centre,day=46){
  const {n,h,below,quality,spacing,ratio}=options
  const step=spacing*(wide?ratio:1)
  const {x:cx,z:cz,y:cy}=centre
  const span=n*step,half=span/2,N=n*n
  const x0=cx-half,z0=cz-half,y0=cy-below*step
  const id=y=>Math.floor((y-y0)/step)
  const b=new District(region,x0,z0,span,wide?2:1,quality)
  const base=new Uint32Array(N)
  const levels=new Int32Array(N)
  const cells=[],cuts=[]
  const clip=u=>clamp(Math.ceil(u-.5),0,n)
  // Even–odd rule supports courtyards and islands. No canvas quantisation
  // at survey coordinates far from the centre of Auckland.
  function polygon(x,z,s,rings,write){
    let lo=n,hi=0
    cells.length=0
    for(const path of rings){
      for(let i=0,j=path.length-2;i<path.length;j=i,i+=2){
        if(path[i+1]===path[j+1])continue
        const a=(path[j]*s+x-x0)/step,d=(path[j+1]*s+z-z0)/step
        const u=(path[i]*s+x-x0)/step,v=(path[i+1]*s+z-z0)/step
        const left=clip(Math.min(d,v)),right=clip(Math.max(d,v))
        if(left===right)continue
        lo=Math.min(lo,left)
        hi=Math.max(hi,right)
        cells.push(left,right,a,d,(u-a)/(v-d))
      }
    }
    for(let j=lo;j<hi;j++){
      cuts.length=0
      for(let i=0;i<cells.length;i+=5){
        if(j>=cells[i]&&j<cells[i+1])cuts.push(clip(cells[i+2]+(j+.5-cells[i+3])*cells[i+4]))
      }
      cuts.sort((a,b)=>a-b)
      for(let i=1;i<cuts.length;i+=2)
        for(let k=cuts[i-1];k<cuts[i];k++)write(j*n+k)
    }
  }
  function rectangle(x,z,tx,tz,hw,hd,write){
    const u=tx*hd,v=tz*hd,a=tz*hw,d=-tx*hw
    polygon(x,z,1,[[-u-a,-v-d,u-a,v-d,u+a,v+d,-u+a,-v+d]],write)
  }
  const nearby=[...region.near(cx,cz,half+9)]
  for(const sheet of nearby){
    const {x,z}=sheet
    for(const [k,,path] of sheet.a){
      if(k!==8&&k!==17&&k!==7)continue
      polygon(x,z,.1,[path],i=>base[i]=k===8?sand:k===17?pavement:parking)
    }
  }
  if(!wide){
    for(const {ax,az,bx,bz,half:width} of accessPaths(b,6)){
      const l=Math.hypot(bx-ax,bz-az)
      if(l>.05)rectangle((ax+bx)*.5,(az+bz)*.5,(bx-ax)/l,(bz-az)/l,width,l*.5,i=>base[i]=pavement)
    }
    for(const p of forecourts(region,cx,cz,half)){
      if(p.points)polygon(0,0,1,[p.points.flat()],i=>base[i]=parking)
      else rectangle(p.cx+p.nx*p.depth*.5,p.cz+p.nz*p.depth*.5,p.nx,p.nz,p.w*.5,p.depth*.5,i=>base[i]=parking)
    }
  }
  for(const sheet of nearby){
    const {x,z}=sheet
    for(const paths of sheet.c)polygon(x,z,.02,paths,i=>base[i]=street)
  }
  for(let j=0;j<n;j++)for(let u=0;u<n;u++){
    const x=x0+(u+.5)*step,z=z0+(j+.5)*step
    const ground=b.ground(x,z),index=u+j*n
    let col=base[index]
    if(ground<-.1)col=sea
    if(!col){
      const pavementWidth=!wide&&region.roadAt(x,z,5,r=>(r.k<=14||r.k===16)&&!(r.flags&6))
      if(pavementWidth&&pavementWidth.d<=pavementWidth.road.half+(pavementWidth.road.k<9?2.45:.21))col=pavement
      else col=region.canopy(x,z)>3?moss:grass
    }
    const last=levels[index]=clamp(id(Math.max(-.04,ground)-step*.5+.05),-1,h-1)
    for(let y=0;y<=last;y++)grid[index+y*N]=col
    const bridge=region.bridges.at(x,z,ground)
    if(bridge&&bridge.height>ground+.21){
      const a=Math.max(last+1,id(bridge.height-1.02)),k=Math.min(h-1,id(bridge.height))
      for(let y=a;y<=k;y++)grid[index+y*N]=deck
    }
  }
  for(const m of region.houses(cx,cz,half,true)){
    const {r,s}=m
    const [fid,path,root,wall,top,tone,kind,,,,layers=[],holes=[]]=millEnvelope(r)
    const canopy=kind===11||kind===13||kind===9&&serviceRole(fid)==='carport'
    const raised=bridgeClearances.get(fid)
    const ground=Math.max(root,raised??-1000)*.1
    const home=kind===1||kind===2||kind===9
    const style=home?null:profile(m)
    const building=home?house:colour(style.body,style.form<=1?.52:.74)
    const finish=colour(appearanceFor(fid)?.roof??surveyTone(r,s)??tone,.91)
    const y=id(ground+(wall*.66+top*.34)*.1)
    const low=canopy?y:raised!=null?id(ground):0
    function block(l,high){
      return index=>{
        const a=Math.max(levels[index]+1,l)
        const c=Math.min(high,h-1)
        for(let k=a;k<=c;k++)grid[index+k*N]=k===high?finish:building
      }
    }
    if(fid===loadingID&&loadingPlan(r)){
      polygon(s.x,s.z,.1,[path],index=>{
        const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
        const [base,top]=loadingColumn(x,z)
        block(base?id(base):0,id(top))(index)
      })
      continue
    }
    if(fid===-1050249811&&maintenancePlan(r)){
      polygon(s.x,s.z,.1,[path],index=>{
        const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
        const [low,high,top]=maintenanceColumn(x,z)
        block(id(low),id(high))(index)
        if(top!=null)block(id(top),id(top))(index)
      })
      continue
    }
    if(fid===3920703&&straddleStation(r)){
      const active=(outline,paint)=>polygon(0,0,1,[outline],index=>{
        const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
        const [u,v]=station.local(x,z)
        paint(index,u,v)
      })
      const {left,right,top,end,point,height,lean}=station
      const width=Math.max(.28,step*.5)
      const wall=index=>block(0,id(17.36))(index)
      // Keep a full light cell for each thin wall and leave the mouth
      // and the passage below the lower return open to exterior light.
      const rect=(x,z,u,v)=>[...point(x,z),...point(u,z),...point(u,v),...point(x,v)]
      for(const side of [top,end])polygon(0,0,1,[rect(left,side-width,right,side+width)],wall)
      polygon(0,0,1,[rect(left-width,top,left+width,end)],wall)
      active(rect(left,top,right,end),(i,u,v)=>block(id(height(u,v)-.143),id(height(u,v)))(i))
      active(rect(right,end-width,station.tip,end+width),(i,u)=>block(0,id(station.shield(u)))(i))
      active(station.cover,(i,u,v)=>block(id(lean(u,v)-.098),id(lean(u,v)))(i))
      continue
    }
    if(fid===3920707&&forkHost(r)){
      const {l,r:edge,a,d,rect,local,height,low:outbuildings,covers}=forklifts
      const paint=(roof,base,surface)=>polygon(0,0,1,[rect(...roof)],index=>{
        const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
        const [u,v]=local(x,z),y=surface(u,v)
        const solid=base&&u>=base[0]&&u<=base[2]&&v>=base[1]&&v<=base[3]
        block(solid?0:id(y-.116),id(y))(index)
      })
      paint(forklifts.edge,[l,a,edge,d],height)
      for(const part of outbuildings)paint(part.edge,part.base,part.h)
      for(const part of covers)paint(part.edge,null,part.h)
      continue
    }
    if(fid===3920709&&cargoOffice(r)){
      polygon(s.x,s.z,.1,[path],index=>{
        const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
        block(0,id(cargoHeight(x,z)))(index)
      })
      continue
    }
    if(fid===3920705&&workshopHost(r)){
      polygon(s.x,s.z,.1,[path,...holes],index=>{
        const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
        const last=id(workshopHeight(x,z))
        for(let k=levels[index]+1;k<=Math.min(h-1,last);k++)grid[index+k*N]=k===last?finish:building
      })
      polygon(s.x,s.z,.1,holes,block(id(workshop.bridge.soffit),id(8.72)))
      continue
    }
    const bin=kind===6&&siloSurvey(r)
    const terminal=(fid===3920715||fid===3920717)&&loaderSite.unit(r)
    const annex=(fid===-165253605588||fid===-165253725987)&&annexSite.unit(r)
    const centre=fid===3920719&&eastportHost(r)
    if(bin?.grounded||terminal||annex||centre){
      const floor=terminal?.open?id(terminal.eave-.46):low
      polygon(s.x,s.z,.1,[path],index=>{
        const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
        const high=id(centre?eastportTop(x,z):annex?annexTop(annex,x,z):terminal?terminalTop(terminal,x,z):closedHeight(bin,x,z))
        const open=(centre||annex?.through)&&eastportPass(x,z)
        const a=Math.max(levels[index]+1,open?id(8.54):floor),last=Math.min(h-1,high)
        for(let k=a;k<=last;k++)grid[index+k*N]=k===high?finish:building
      })
      if(annex?.barrel&&binRoom(region))polygon(0,0,1,[portBin.path],index=>{
        const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
        const [lo,hi]=binHeight(x,z)
        block(id(lo),id(hi))(index)
      })
      continue
    }
    const volumes=airportVolumes(fid)??landingVolumes(fid)??campusVolumes(fid)??byronVolumes(r)
    const link=kind===11&&airlink(r)
    if(link){
      polygon(s.x,s.z,.1,[path],block(id(link.soffit),id(link.top)))
      continue
    }
    const awning=kind===11&&identitySite(r)
    // Sparse rafters cast their own shadows, with clear sky between them.
    if(awning?.frame)continue
    if(awning?.slope||awning?.vault||awning?.step){
      polygon(s.x,s.z,.1,[path],index=>{
        const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
        const k=id(identityTop(awning,x,z))
        if(k>levels[index]&&k<h)grid[index+k*N]=finish
      })
      continue
    }
    if(volumes){
      for(const v of volumes){
        if(v.east<x0||v.south<z0||v.x>x0+span||v.z>z0+span)continue
        polygon(0,0,1,[v.path],block(id(v.bottom),id(v.top)))
      }
      continue
    }
    const roof=raised==null&&surveyRoof(m)
    if(roof){
      // Scan each facet into the same cells as ordinary roofs. A
      // triangle's plane includes vertex rounding, so even narrow parts
      // join without passing light through the base of a step.
      for(const {a,b,c,dx,dz,gx,gz} of roof.faces){
        const paint=colour(appearanceFor(fid,Math.hypot(gx,gz))?.roof??tone,.91)
        polygon(0,0,1,[[a[0],a[2],b[0],b[2],c[0],c[2]]],index=>{
          const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
          const high=id(a[1]+(x-a[0])*dx+(z-a[2])*dz)
          const l=Math.max(levels[index]+1,low),last=Math.min(high,h-1)
          for(let k=l;k<=last;k++)grid[index+k*N]=k===high?paint:building
        })
      }
      continue
    }
    const bay=parkingBay(m)
    if(bay){
      if(bay.wall)polygon(0,0,1,[bay.wall],block(low,y))
      const paint=colour(bay.tint,.91)
      polygon(0,0,1,[bay.ring.flat()],index=>{
        const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
        const k=id(bay.top(x,z))
        if(k>levels[index]&&k<h)grid[index+k*N]=paint
      })
      continue
    }
    const shop=raised==null&&!canopy&&shopLight(m,region,style)
    if(shop){
      if(shop.cover)continue
      if(shop.canopies){
        polygon(0,0,1,[shop.path],block(low,y))
        for(const shade of shop.canopies)
          polygon(0,0,1,[shade.path],block(id(shade.base),id(shade.top)))
      }else{
        const soffit=Math.min(y,id(shop.underside))
        polygon(0,0,1,[shop.path],block(low,soffit))
        polygon(s.x,s.z,.1,[path],block(soffit,y))
      }
    }else polygon(s.x,s.z,.1,[path,...holes],block(low,y))
    // A measured canopy occupies one cell vertically, leaving the
    // courtyard underneath open to side light and pedestrians.
    if(holes.length)for(const court of courtSurfaces(m)??[]){
      const paint=colour(court.colour,.91)
      for(const {a,b,c,dx,dz} of court.roof.faces){
        polygon(0,0,1,[[a[0],a[2],b[0],b[2],c[0],c[2]]],index=>{
          const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
          const k=id(a[1]+(x-a[0])*dx+(z-a[2])*dz)
          if(k>levels[index]&&k<h)grid[index+k*N]=paint
        })
      }
    }
    const pitch=style?.highBay&&highBayPitch(r,s)
    for(const [rise,layer] of layers){
      if(layer!==pitch?.path)polygon(s.x,s.z,.1,[layer],block(y,id(ground+rise*.1)))
      else polygon(s.x,s.z,.1,[layer],index=>{
        const x=x0+(index%n+.5)*step,z=z0+(Math.floor(index/n)+.5)*step
        const high=id(pitch.height(x,z))
        const l=Math.max(levels[index]+1,y),last=Math.min(high,h-1)
        for(let k=l;k<=last;k++)grid[index+k*N]=k===high?finish:building
      })
    }
  }
  for(const v of campusShelters){
    if(v.east<x0||v.south<z0||v.x>x0+span||v.z>z0+span)continue
    const low=id(v.bottom),high=Math.min(h-1,id(v.top))
    const clay=colour(0x9b5246,.91)
    polygon(0,0,1,[v.path],index=>{
      for(let k=Math.max(low,levels[index]+1);k<=high;k++)grid[index+k*N]=clay
    })
  }
  if(!wide){
    boundaryGrid(b,grid,levels,n,h,step,x0,z0)
    streetParking(b)
    for(const [,k,x,y,z,yaw] of b.cars){
      rectangle(x,z,Math.sin(yaw),Math.cos(yaw),.859,k===5?2.25:1.94,index=>{
        for(let i=Math.max(0,id(y+.134));i<=Math.min(h-1,id(y+(k===5?1.96:1.37)));i++)grid[index+i*N]=car
      })
    }
  }
  const trunks=wide?region.trees(cx,cz,half+14):correctedTrees(b,10)
  for(const t of trunks){
    const {x,z,h:rise,dx,dz}=t
    const y=t.y??b.ground(x,z)
    const rx=.938*t.rx,rz=.938*t.rz,ry=.359*rise
    if(rx<.19||rz<.19||ry<.09)continue
    const leaf=canopyCell(t,day,step,rx*rz*ry)
    const ax=x+dx-x0,az=z+dz-z0
    const start=clip((ax-rx)/step),end=clip((ax+rx)/step)
    const first=clip((az-rz)/step),last=clip((az+rz)/step)
    for(let j=first;j<last;j++)for(let i=start;i<end;i++){
      const index=i+j*n
      const s=1-(((j+.5)*step-az)/rz)**2-(((i+.5)*step-ax)/rx)**2
      if(s<=0)continue
      const centre=y+rise-ry,r=Math.sqrt(s)*ry
      const low=Math.max(levels[index]+1,id(centre-r)),top=Math.min(h-1,id(centre+r))
      for(let k=low;k<=top;k++){
        const pos=index+k*N
        if(!grid[pos])grid[pos]=leaf
      }
    }
    if(!wide&&rise>step*6&&b.covers(x,z)){
      const index=Math.floor((x-x0)/step)+Math.floor((z-z0)/step)*n
      const thick=rise>13?bark:paint(20,17,14,124)
      for(let k=levels[index]+1;k<Math.min(h,id(y+rise*.49));k++)grid[index+k*N]=thick
    }
  }
  return {x0,z0,y0,step}
}
