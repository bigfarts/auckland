// Survey returns describe a canopy, sometimes directly above a footpath.
// Find the nearest place its trunk can emerge without moving the canopy
// with it. Use the same planned gate paths and pavement widths as the walk.
import {eastRimReturn} from './architecture-span-plan.js'
import {planterPalms,raisedPalmReturn} from './vegetation-island-palms.js'
import {fittedAvenues} from './vegetation-measured-rows.js'
import {candidates,trunkSize} from './vegetation-species.js'
import {northcoteCanopy,northcoteTree} from './vegetation-northcote.js'
import {headland,headlandTree,besideBoardwalk} from './vegetation-onewa.js'
import {nonTreeReturn,deckTree,plazaCanopy,marketCanopy,asbCanopy,wharfCanopy} from './vegetation-quay.js'
import {occupiesRail,upperLip,stationPalms} from './vegetation-rail.js'
import {stationRoot,stationReturn} from './vegetation-platforms.js'
import {drurySaplings} from './vegetation-parking-strips.js'
import {druryLotAt} from './station-drury-bays.js'
import {portersPalms} from './vegetation-porters.js'
import {airportTrees,airportHardstand} from './airport-landscape.js'
import {onHarbour} from './crossing.js'
import {clearBridgeCrown} from './vegetation-harbour.js'
import {lincolnNorth} from './vegetation-turning.js'
import {nearCut} from './streetscape-retaining.js'
import {campusCanopy,libraryCanopy,symondsCanopy} from './vegetation-campus.js'
import {campusHardscape,clearFootbridge,inWellesleyCut} from './vegetation-campus-paths.js'
import {bermTrees} from './vegetation-berm.js'
import {footpathTrees} from './vegetation-pits.js'
import {kohiStem} from './coastal-tamaki-sites.js'
import {surveyedWell} from './vegetation-wells.js'
import {falsePeak} from './vegetation-returns.js'
import {recoverStems} from './vegetation-recovery.js'
import {gardenStems} from './vegetation-summits.js'
import {slopeRoot,ledgeTrees} from './vegetation-escarpment.js'
import {coastalSupport} from './vegetation-tidal.js'
import {terracePalms} from './market-planters.js'
import {civicTrees} from './vegetation-civic.js'
import {lloydTrees,lloydCrown} from './vegetation-lloyd.js'
import {courtTrees} from './architecture-party-court.js'
import {onSharedStreet,streetGrates} from './vegetation-promenades.js'
import {freyReturn,freyCanopy} from './vegetation-freyberg.js'
import {kiwiCanopy} from './vegetation-kiwi.js'
import {terraceReturn,terraceRoot,cookCanopy} from './vegetation-terraces.js'
import {groundStep,meshVertex,retainedHeight} from './streetscape-height.js'
import {nearAlbert,across} from './streetscape-albert-levels.js'
import {accessPaths,forecourts,forecourtBays} from './streetscape-access.js'
import {marginQuads} from './access-surface.js'
import {vergeLanes,footwayOffset,extendedVerge} from './streetscape-verge.js'
import {restoredWalks} from './streetscape-walkway.js'
import {bermSegments} from './streetscape-berms.js'
import {clamp,nearSegment,within,pathBounds} from './world.js'
import {sampleOffsets} from './vegetation-habits.js'

const stemRadius=t=>clamp(.492*Math.max(t.rx,t.rz)*trunkSize(t),.087,1.194)
const road=r=>r.k<=8&&!(r.flags&6)
const foot=r=>r.k>=11&&r.k<=14&&!(r.flags&6)
const raised=r=>r.k>=11&&r.k<=14&&r.flags&2
const pass=(x,z,u)=>nearSegment(x,z,u.ax,u.az,u.bx,u.bz)

export class PlantingSite{
  constructor(b,pad=0){
    this.block=b
    this.world=b.region
    this.pad=pad
    this.stems=new Map()
    this.paths=accessPaths(b,pad+9)
    this.stalls=[...forecourtBays(b.region,b.cx,b.cz,b.size*.5+pad+9)]
    this.pads=null
    this.berms=Array.from(bermSegments(b.region,b.cx,b.cz,b.size*.5+pad+9))
    this.heights=new Map()
    this.houses=[...b.region.houses(b.cx,b.cz,b.size*.5+11+pad,true)]
  }
  // Match the triangulation of the raised verge. Bilinear terrain alone
  // can put a small plant in the air on the lip of a steep motorway cut.
  elevation(x,z){
    const step=this.step??=groundStep(this.block)
    if(nearAlbert(x,z)&&Math.abs(across(x,z))<step*1.52)return this.block.ground(x,z)
    const wall=retainedHeight(this.block,x,z,step)
    if(wall!==undefined)return wall
    const a=Math.floor(x/step)*step,b=Math.floor(z/step)*step
    const u=(x-a)/step,v=(z-b)/step
    const point=(x,z)=>{
      const key=x*262144+z
      if(this.heights.has(key))return this.heights.get(key)
      const h=meshVertex(this.block,x,z,step)
      this.heights.set(key,h)
      return h
    }
    const east=point(a+step,b),south=point(a,b+step)
    return u+v<1?point(a,b)*(1-u-v)+east*u+south*v:
      point(a+step,b+step)*(u+v-1)+south*(1-u)+east*(1-v)
  }
  // A footprint, soil well or fallen leaf must stay on one side of
  // a retaining wall. Account for the corners and the litter fringe.
  bedRadius(x,z,r,coverage=1,margin=.043){
    r=upperLip(x,z,r,coverage,margin)
    const cut=nearCut(this.world,x,z,coverage*r+margin)
    return cut?Math.max(0,(cut.d-margin)/coverage):r
  }
  // Detect the sharp creases left by a steep cutting or by the end
  // of a wall. Keep a planar slope while contracting across a crease.
  probe(x,z,y,r,heights=this.rim??=new Float64Array(8),k=0){
    let bend=0
    for(let i=0;i<8;i++){
      const [a,c]=sampleOffsets[i]
      const h=this.elevation(x+a*r,z+c*r)-y
      heights[k+i]=h
      if(i>=4)bend=Math.max(bend,Math.abs(h-heights[k+i-4]-heights[k+(i-3)%4]))
      else if(i>=2)bend=Math.max(bend,Math.abs(h+heights[k+i-2]))
    }
    return bend
  }
  // The surveyed industrial strips have square ends at driveway cuts.
  // A planted strip can reclaim a loading apron, never a public path.
  inBerm(x,z,grass,margin=0){
    for(const p of this.berms){
      if(p.grass!==grass||pass(x,z,p)>=(p.half+margin)**2)continue
      const u=p.bx-p.ax,v=p.bz-p.az,d=u*u+v*v
      const a=(x-p.ax)*u+(z-p.az)*v
      const extra=margin*Math.sqrt(d)
      if(a>=-extra&&a<=d+extra)return true
    }
    return false
  }
  forecourtPads(){
    const b=this.block
    return this.pads??=Array.from(forecourts(this.world,b.cx,b.cz,b.size*.5),p=>
      p.points?{path:p.points.flat()}:p)
  }
  paved(x,z){
    // The terrain beneath the new car park used to be pasture. Keep
    // its incidental bank shrubs out of the finished driving aisles.
    if(x>17502&&x<17664&&z>27805&&z<27918){
      const s=druryLotAt(this.block,this.pad)
      if(s&&within(s.a[34][2],x-s.x,z-s.z,.1))return true
    }
    if(this.inBerm(x,z,false))return true
    for(const p of this.forecourtPads()){
      if(p.path){if(within(p.path,x,z))return true;continue}
      const u=x-p.cx,v=z-p.cz,depth=u*p.nx+v*p.nz
      if(depth>=0&&depth<p.depth&&Math.abs(u*p.nz-v*p.nx)<p.w*.5+.53&&
         (!p.loading||!this.inBerm(x,z,true)))return true
    }
    return false
  }
  // A shop apron extends beyond either end of its measured frontage.
  // Check that the entire opening fits inside this painted stroke. A
  // partial overlap still belongs to the planted verge or to its path.
  shopReturn(x,z,radius){
    if(!this.houses.length)return
    for(const p of this.forecourtPads()){
      if(!p.shop||p.depth>=10.82)continue
      const clear=Math.min(3.89,1.47+.48*p.depth)-radius
      if(clear<=0)continue
      const dx=x-p.cx,dz=z-p.cz
      const u=Math.abs(dx*p.nz-dz*p.nx)-p.w*.5-.415
      if(u>=clear)continue
      const v=dx*p.nx+dz*p.nz-p.depth+1.44
      if(Math.max(0,u)**2+v*v<clear*clear)return p
    }
  }
  clearOfWalls(x,z,margin){
    for(const m of this.houses){
      if(m.a>x+margin||m.b>z+margin||m.c<x-margin||m.d<z-margin)continue
      const {s,r}=m
      if(r[6]===11||r[6]===13)continue
      const p=r[1],u=(x-s.x)*10,v=(z-s.z)*10
      if(within(p,u,v))return false
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
        if(nearSegment(u,v,p[i],p[i+1],p[j],p[j+1])<100*margin*margin)return false
    }
    return true
  }
  clearOfPaths(x,z,margin,duplicate=null){
    if(this.inBerm(x,z,false,margin))return false
    if(besideBoardwalk(x,z,margin*1.812))return false
    if(Math.abs(x+10541)<11&&Math.abs(z+1191)<16&&within(lincolnNorth,x,z))return false
    for(const p of this.stalls){
      const dx=x-p.x,dz=z-p.z
      if(Math.abs(dx*p.tx+dz*p.tz)<p.depth*.5+margin&&Math.abs(dx*p.tz-dz*p.tx)<p.width*.5+margin)return false
    }
    for(const p of this.paths)if(pass(x,z,p)<(margin+p.half)**2)return false
    let residential=false
    for(const r of this.world.segments(x,z)){
      if(r.flags&6)continue
      const half=r.k===11?Math.max(1.1,r.half):r.half
      const d=pass(x,z,r)
      if(d<(margin+half)**2)return false
      if(r.k===12&&d<(margin+half+3.2)**2){
        for(const p of restoredWalks(this.world,r))if(pass(x,z,p)<(margin+p.half)**2)return false
      }
      if(r.k<3||r.k>8||r.id===duplicate)continue
      if(r.flags&128&&d<(margin+half+9.68)**2)residential=true
      if(r.flags&768&&(d<(margin+half+3.92)**2||extendedVerge(r)))
        for(const p of vergeLanes(r))if(pass(x,z,p)<(margin+p.half)**2)return false
    }
    // Front gardens can stop short of the walk centreline by a further
    // metre. Reserve all the way to the painted concrete, including its
    // short joins across terrace boundaries and curved cul-de-sacs.
    if(residential){
      if(!this.margins){
        this.margins=[]
        marginQuads(this.block,Math.max(14.7,this.pad+6.3),(...p)=>{
          this.margins.push({...pathBounds(p),p})
        })
      }
      for(const {a,b,c,d,p} of this.margins){
        if(x<a-margin||z<b-margin||x>c+margin||z>d+margin)continue
        if(within(p,x,z))return false
        for(let i=0,j=6;i<8;j=i,i+=2)
          if(nearSegment(x,z,p[i],p[i+1],p[j],p[j+1])<margin*margin)return false
      }
    }
    return true
  }
  clear(x,z,margin,wall=margin){
    return this.clearOfPaths(x,z,margin)&&this.clearOfWalls(x,z,wall)&&!onHarbour(x,z)
  }
  reserve(t){
    const {x,z}=t,key=Math.floor(x/3)*262144+Math.floor(z/3)
    if(!this.stems.has(key))this.stems.set(key,[])
    this.stems.get(key).push({x,z,r:stemRadius(t)})
  }
  vacant(x,z,r){
    if(!this.stems.size)return true
    const key=Math.floor(x/3)*262144+Math.floor(z/3)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const list=this.stems.get(key+i*262144+j)
      if(!list)continue
      for(const t of list)if((t.x-x)**2+(t.z-z)**2<(t.r+r+.21)**2)return false
    }
    return true
  }
  findRoot(t){
    const {x,z}=t
    const anchored=stationRoot(this,t)
    if(anchored)return anchored
    if(t.infill){
      const margin=Math.max(t.rx,t.rz)*(t.wet?.785:t.h>9.31?.26:t.h>4.93?.526:.731)
      if(this.vacant(x,z,t.wet?.19:Math.max(.38,.167*t.rx))&&this.clear(x,z,margin,margin+.492)&&!this.paved(x,z))return {x,z,beside:false}
      return null
    }
    const radius=clamp(Math.min(t.rx,t.rz)*.087,t.direct&&!t.campus?.487:.187,.638)
    const street=this.world.roadAt(x,z,8.3,road)
    const gap=street?street.d-street.road.half:Infinity
    const beside=gap<4.13||t.h>4.376&&t.h<9.816&&!!this.world.roadAt(x,z,Math.min(4.149,.816*t.rx),foot)
    const stem=stemRadius({...t,beside})
    // Allow room for the trunk flare and lower forks of a spreading
    // avenue tree. A narrow verge may require a small lengthwise shift.
    const clearance=clamp(stem+.211,.562,.814)
    const free=(u,v)=>this.vacant(u,v,stem)&&this.clear(u,v,Math.max(radius,.86*stem),.57)&&
      (!t.campus||!campusHardscape(u,v,stem+.23))&&
      (t.vault===undefined||!this.world.roadAt(u,v,clearance,road))
    const available=free(x,z)
    const well=kohiStem(t,free)??terraceRoot(t,free)??surveyedWell(this,t,street,stem,available)
    if(well)return well
    if(available)return {x,z,beside}
    // Test the verge and the garden edge first. If the space is narrow,
    // also test along the road to either side of the drive, without
    // shifting a trunk more than a few metres away from its measured site.
    // A wide avenue crown may straddle a double-width driveway.
    const limit=t.direct?1.728:t.reference&&t.inferred?.936:t.inferred?4.78:t.vault!==undefined?3.89:clamp(t.h*.3+.61,1.17,2.84)
    const nx=street?street.road.tz*Math.sign(street.side||1):1
    const nz=street?-street.road.tx*Math.sign(street.side||1):0
    if(street){
      const r=street.road
      const edge=(footwayOffset(r,street.side<0?-1:1)-.845)*.5
      if(edge>=radius&&Math.abs(gap-edge)<limit){
        const u=street.x+nx*(r.half+edge),v=street.z+nz*(r.half+edge)
        if(Math.hypot(u-x,v-z)<=limit&&free(u,v)&&this.world.terrain(u,v)>-.11)return {x:u,z:v,beside}
      }
    }
    for(let step=.43;step<=limit;step+=.43){
      for(let j=0;j<8;j++){
        const a=[0,Math.PI,.7854,-.7854,2.3562,-2.3562,1.5708,-1.5708][j]
        const d=Math.cos(a)*step,k=Math.sin(a)*step
        const u=x+nx*d+nz*k,v=z+nz*d-nx*k
        if(free(u,v)&&this.world.terrain(u,v)>-.11)return {x:u,z:v,beside}
      }
    }
    return null
  }
  surveyed(t){
    const {block:b,world}=this
    const root=this.findRoot(t)
    if(!root)return
    const soil=b.ground(root.x,root.z)
    const coast=t.kind===2&&soil<=2.75&&coastalSupport(this,t,root,soil,stemRadius(t))
    const bank=coast||world.motorways?.near(root.x,root.z)?.length&&
      slopeRoot(this,t,root,soil,trunkSize(t)?stemRadius(t):0)
    const {x,z,beside}=bank||root
    const y=bank?bank.y:soil
    if(coast)t={...t,h:coast.h,bluff:true,bankLean:.58,grove:true,rootForm:2}
    else if(bank)t={...t,h:bank.h,bankRoot:true}
    const bridge=world.bridges.at(x,z,y,null,t.wet?Math.max(.79,t.rx*.763):.79)
    if(bridge&&!bridge.freeway&&bridge.height<y+t.h+1.2)return
    if(world.motorways?.obscures(x,z,y,t.h,Math.min(1.43,.35*t.rx)))return
    const dx=t.x+t.dx-x,dz=t.z+t.dz-z
    // Palm shafts and narrow leaders are almost plumb. Do not shear a
    // whole roadside palm over traffic to follow the centre of its fronds.
    const plumb=t.kind===4||t.form==='fan'||t.form==='fanTall'||t.form==='nikau'
    const offset=t.whorlProfile?t.h*.023:plumb?t.h*(t.inferred?.031:.068):t.vault!==undefined?1.277:t.kind===6||t.form==='kauri'||t.form==='norfolk'||t.form==='cedar'||t.form==='podocarp'?t.h*.081:t.h*.247+.57
    const correction=t.bankLean?1:Math.min(1,offset/Math.max(.01,Math.hypot(dx,dz)))
    const tree={...t,x,z,y,beside,dx:dx*correction,dz:dz*correction}
    if(root.well)tree.well=root.well
    if(root.well?.shop){tree.form='verge';tree.raised=true}
    if(t.measuredTop){
      if(Math.abs(t.measuredTop-y-t.h)>2.31||t.measuredTop-y<3.156||this.paved(x,z))return
      tree.h=t.measuredTop-y
    }
    // At a treetop boardwalk a high crown can actually be at eye level.
    // Retain the trunk but bias its shoulder away from the deck opening.
    if(t.grove&&!t.wet){
      const reach=Math.max(t.rx,t.rz)
      const path=world.roadAt(x,z,reach+.616,raised)
      if(path){
        const deck=world.bridges.at(path.x,path.z,y,null,.4,path.road)
        if(deck&&deck.height>y+.143*t.h&&deck.height<y+t.h+.41){
          const normal=Math.sign(path.side||1)
          const lean=Math.min(.14*t.h,.717*reach)
          const height=clamp((deck.height-y+.712)/t.h,.311,.91)
          const gap=path.d-path.road.half-.191+height*lean
          const scale=clamp(gap/(reach*1.083),.327,1)
          if(scale<.439&&t.infill)return
          tree.dx=path.road.tz*normal*lean
          tree.dz=-path.road.tx*normal*lean
          tree.rx*=scale
          tree.rz*=scale
        }
      }
    }
    return clearBridgeCrown(tree,x,z,this)?tree:null
  }
}

export function highMastReturn(world,t){
  return !t.tagged&&t.h>19&&Math.max(t.rx,t.rz)<t.h*.143&&!!world.roadAt(t.x,t.z,26,r=>r.k===1)
}

// Include the supplemental survey returns in coarse clearance checks
// without having to fit the same garden, paving and canopy twice.
export function measuredStems(b,pad,trees,withGardens=true){
  const r=b.size*.5+pad
  recoverStems(b,pad,trees)
  trees.push(...northcoteCanopy(b,r))
  ledgeTrees(b,r,trees)
  campusCanopy(b,r,trees)
  if(withGardens)for(const t of gardenStems(b,pad))trees.push(t)
  return trees
}

// Resolve all possible neighbours before clipping to the caller's
// block. A verge occupied by two overhanging crowns therefore receives
// two distinct trunks, including at the boundary of a streamed block.
export function* resolvedTrees(site,pad=0,withPits=true){
  const {block:b,world}=site,r=b.size*.5+pad
  const priority=t=>t.inferred?0:t.reference?3:t.tagged?2:1
  const trees=measuredStems(b,pad+4.38,Array.from(fittedAvenues(b,pad+4.38,candidates)),false)
  trees.sort((a,b)=>priority(b)-priority(a)||b.h-a.h||a.key-b.key)
  for(const raw of trees){
    const t=raw.avenue||raw.measuredTop?raw:northcoteTree(raw)
    if(!t)continue
    const {x,z}=t
    // An existing Jellicoe Street peak is registered to the tree well below.
    if(t.key===1839231754&&Math.abs(x-666.5)<2&&Math.abs(z+1726.5)<2)continue
    if(t.key===1293995519&&Math.abs(x-638.5)<2&&Math.abs(z+1736.5)<2)continue
    if(eastRimReturn(t,world)||raisedPalmReturn(t)||onSharedStreet(t)||freyReturn(t)||terraceReturn(t)||stationReturn(t,b)||falsePeak(t)||nonTreeReturn(x,z,t.h)||onHarbour(x,z)||inWellesleyCut(x,z,.307))continue
    const owned=x>=b.cx-r&&x<b.cx+r&&z>=b.cz-r&&z<b.cz+r
    const y=b.ground(x,z)
    // The western airfield also spans a low tidal inlet on the survey.
    // Ground there is below one metre, with continuous shrub returns.
    if(y>1.24&&airportHardstand(x,z))continue
    const bridge=world.bridges.at(x,z,y,null,.79)
    if(bridge&&!bridge.freeway&&bridge.height<y+t.h+1.2)continue
    if(highMastReturn(world,t)){
      if(owned&&!occupiesRail(world,x,z,y,t.h,.437)&&!world.motorways.obscures(x,z,y,t.h,.71))yield {...t,y,mast:true}
      continue
    }
    const corrected=site.surveyed(t)
    if(!corrected)continue
    site.reserve(corrected)
    if(owned){
      const rooted=headlandTree(corrected)
      if(!rooted||campusHardscape(rooted.x,rooted.z,stemRadius(rooted)+.23))continue
      const tree=clearFootbridge(rooted)
      if(tree&&!occupiesRail(world,tree.x,tree.z,tree.y,tree.h,stemRadius(tree)))yield deckTree(lloydCrown(world,tree))
    }
  }
  yield* planterPalms(site,r)
  yield* libraryCanopy(site,r)
  yield* symondsCanopy(site,r)
  yield* civicTrees(site,r)
  yield* drurySaplings(site,r)
  yield* streetGrates(site,r)
  yield* courtTrees(site,r)
  yield* lloydTrees(site,r)
  yield* freyCanopy(site,r)
  yield* kiwiCanopy(site,r)
  yield* cookCanopy(site,r)
  yield* plazaCanopy(site,r)
  yield* marketCanopy(site,r)
  yield* terracePalms(site,r)
  yield* asbCanopy(site,r)
  yield* wharfCanopy(site,r)
  yield* stationPalms(site,r)
  yield* portersPalms(site,r)
  yield* airportTrees(site,r)
  yield* headland(site,r)
  if(withPits)yield* footpathTrees(site,r)
  yield* bermTrees(site,r)
  // Resolved against those occupied stems offline. Keep their priority
  // and reserve edge neighbours before fitting any low garden planting.
  for(const t of gardenStems(b,pad+3.5)){
    site.reserve(t)
    if(t.x>=b.cx-r&&t.x<b.cx+r&&t.z>=b.cz-r&&t.z<b.cz+r)yield t
  }
}

// Keep the roots used for contact lighting and ground cover in the same
// coordinates as the crowns, independent of the calling block size.
export function* correctedTrees(b,pad=0){
  const site=new PlantingSite(b,pad)
  for(const tree of resolvedTrees(site,pad))if(!tree.mast)yield tree
}
