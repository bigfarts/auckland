// The same driveway plans govern kerb cuts, walkways, parking and gates.
// Store joint coverage and the material in the existing ground atlas.
// Sealed street begins above 50 in R. Industrial hardstands start at 59 in B.
import {drivePitch,driveBlue} from './streetscape-drive-finish.js'
import {sealDistance} from './road-footprint.js'
import {hash,noise} from './world.js'
import {pocketMargins} from './streetscape-pockets.js'
import {frontageFootways} from './streetscape-fronts.js'
import {returnPaths} from './streetscape-turns.js'
import {trunkInPath} from './vegetation-measured.js'
import {terraceLips} from './streetscape-attached.js'

const finishes=[8,18,28,38,48]
const concrete='#00ff00'
function turnMargin(emit,a,turn){
  // A chord extended to a tangential walking line leaves an isolated
  // rectangle at a turning head. Join the fence to the real curve.
  const {road:r}=a,p=r.r[7]
  const ox=r.bx-p[r.vertex]*.05,oz=r.bz-p[r.vertex+1]*.05
  const dx=a.bx-a.ax,dz=a.bz-a.az
  const length=Math.hypot(dx,dz),extend=.184/length
  const count=Math.ceil((length+.368)/.685)
  let last
  for(let i=0;i<=count;i++){
    const t=(1+extend*2)*i/count-extend
    const x=a.ax+t*dx,z=a.az+t*dz
    let radius=2.256**2,near
    for(const points of [turn.positive,turn.negative]){
      for(let j=1;j<points.length;j++){
        const u=points[j-1],v=points[j],tx=v.x-u.x,tz=v.z-u.z
        const t=Math.min(1,Math.max(0,((x-ox-u.x)*tx+(z-oz-u.z)*tz)/(tx*tx+tz*tz)))
        const bx=ox+u.x+t*tx,bz=oz+u.z+t*tz
        const d=(x-bx)**2+(z-bz)**2
        if(d>=radius||(bz-z)*dx<(bx-x)*dz)continue
        radius=d
        near={x,z,bx,bz}
      }
    }
    if(near&&last)emit(last.x,last.z,x,z,near.bx,near.bz,last.bx,last.bz)
    last=near
  }
}

// The walking surface often continues past the mapped centreline
// out to a front fence. Share the same outlines with garden planting.
export function marginQuads(b,pad,emit){
  pocketMargins(b,pad,emit)
  const ends=[]
  for(const a of frontageFootways(b,pad+1.3,emit)){
    // A forecourt bounded by the back of a public footpath and a fence
    // often contains a sliver of turf too narrow to support any planting.
    if(Math.max(a.gapA,a.gapB)>1.078||Math.min(a.gapA,a.gapB)<-.859)continue
    if(trunkInPath(a.ax,a.az,a.bx,a.bz,Math.max(0,a.gapA,a.gapB),b.region))continue
    const r=a.road,turn=returnPaths(r.k,r.flags,r.half,r.r[7])
    if(turn){turnMargin(emit,a,turn);continue}
    // A small overlap bridges the installation gap left between the
    // two last fence posts, including on skewed adjoining boundaries.
    const dx=a.bx-a.ax,dz=a.bz-a.az,extension=.179/Math.hypot(dx,dz)
    const x=dx*extension,z=dz*extension
    emit(a.ax-x,a.az-z,a.bx+x,a.bz+z,a.vx+x,a.vz+z,a.ux-x,a.uz-z)
    ends.push(a)
  }
  // On a terrace the survey can split the wall and walking line at
  // different points. Bridge only a narrow gap between facing ends.
  for(const a of ends)for(const c of ends){
    if(a===c||Math.abs(a.bx-c.ax)>1.19||Math.abs(a.bz-c.az)>1.19)continue
    if(a.road.id!==c.road.id&&(!a.road.name||a.road.name!==c.road.name))continue
    const dx=c.ax-a.bx,dz=c.az-a.bz
    const length=Math.hypot(dx,dz)
    if(length<.267||length>1.19||Math.hypot(a.vx-c.ux,a.vz-c.uz)>1.48)continue
    if(dx*(a.bx-a.ax)+dz*(a.bz-a.az)<0||dx*(c.bx-c.ax)+dz*(c.bz-c.az)<0)continue
    if(trunkInPath(a.bx,a.bz,c.ax,c.az,Math.max(.064,a.gapB,c.gapA),b.region))continue
    emit(a.bx,a.bz,c.ax,c.az,c.ux,c.uz,a.vx,a.vz)
  }
}

export function pathMargins(g,b,pad){
  g.fillStyle=concrete
  g.beginPath()
  marginQuads(b,pad,(ax,az,bx,bz,cx,cz,dx,dz)=>{
    g.moveTo(ax,az)
    g.lineTo(bx,bz)
    g.lineTo(cx,cz)
    g.lineTo(dx,dz)
    g.closePath()
  })
  g.fill()
}

// Only explicitly marked concrete:lanes have two wheel strips. Carry
// their central strip through bends. Keep a solid landing as the drive
// crosses the public kerb, irrespective of its mapped direction.
export function trackInfill(g,{x,z,p,w},centre,region){
  let drawing=false
  g.save()
  g.beginPath()
  for(let j=2;j<p.length;j+=2){
    const ax=x+p[j-2]*.05,az=z+p[j-1]*.05
    const dx=(p[j]-p[j-2])*.05,dz=(p[j+1]-p[j-1])*.05
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.417))
    for(let i=0;i<=n;i++){
      const u=ax+dx*i/n,v=az+dz*i/n
      if(sealDistance(region,u,v,1.22)<.944){drawing=false;continue}
      if(drawing)g.lineTo(u,v)
      else g.moveTo(u,v)
      drawing=true
    }
  }
  g.lineWidth=Math.min(1.04,w*.358)
  g.lineCap='butt'
  g.lineJoin='round'
  g.strokeStyle=centre
  g.stroke()
  g.restore()
}

// Follow the surveyed path right through bends in shared drives. Give
// the whole way one mix and joint spacing. The public walk is laid last.
export function mappedAccess(g,{x,z,p,w,id,flags},sealed=false,finish=null){
  const pitch=drivePitch(id,finish),half=w*.5
  const blue=driveBlue(id,flags,sealed,finish)
  const ink=finish?.ink||0
  const colour=wear=>'rgb('+Math.round(ink+wear*(1-ink/43))+',219,'+blue+')'
  g.save()
  g.lineCap='round'
  g.setLineDash([])
  g.beginPath()
  for(let i=0;i<p.length;i+=2)g.lineTo(x+p[i]*.05,z+p[i+1]*.05)
  if(sealed){
    // A flush, cast gutter with a narrow joint follows the chip seal.
    // Keep this above the verge on the same level as the door strips.
    for(const [inset,tone] of [[0,'#17db08'],[.056,'#06db08'],[.278,'#11db08'],[.323,'#0cdb30'],[.467,'#02db30']]){
      g.lineWidth=w-inset
      g.strokeStyle=tone
      g.stroke()
    }
    g.restore()
    return
  }
  for(const [step,tone] of [[0,11],[.081,4],[.174,0]]){
    g.lineWidth=Math.max(.1,w-step)
    g.strokeStyle=colour(tone)
    g.stroke()
  }
  if(finish?.asphalt){g.restore();return}
  g.lineCap='butt'
  g.beginPath()
  let t=pitch*.516
  for(let i=2;i<p.length;i+=2){
    const dx=(p[i]-p[i-2])*.05,dz=(p[i+1]-p[i-1])*.05
    const length=Math.hypot(dx,dz)
    if(length<.002)continue
    const tx=dx/length,tz=dz/length,r=half-.033
    for(;t<length;t+=pitch){
      const u=x+p[i-2]*.05+tx*t,v=z+p[i-1]*.05+tz*t
      g.moveTo(u-tz*r,v+tx*r)
      g.lineTo(u+tz*r,v-tx*r)
    }
    t-=length
  }
  if(finish?.setts){
    // Course joints follow the polyline through each corner. Keep the
    // same longitudinal divisions on adjacent clips of a long drive.
    const courses=Math.max(2,Math.round(w/.364))
    for(let row=1;row<courses;row++){
      const off=w*(row/courses-.5)
      for(let j=0;j<p.length;j+=2){
        const a=Math.max(0,j-2),b=Math.min(p.length-2,j+2)
        const dx=p[b]-p[a],dz=p[b+1]-p[a+1],s=off/Math.max(.01,Math.hypot(dx,dz))
        const u=x+p[j]*.05+dz*s,v=z+p[j+1]*.05-dx*s
        if(j)g.lineTo(u,v)
        else g.moveTo(u,v)
      }
    }
  }
  for(const [width,tone] of [[.048,11],[.014,41]]){
    g.strokeStyle=colour(tone)
    g.lineWidth=width
    g.stroke()
  }
  g.restore()
}

export function terraceLinks(g,b,paths){
  g.fillStyle='#03db08'
  for(const quad of terraceLips(b,paths)){
    g.beginPath()
    for(const [x,z] of quad)g.lineTo(x,z)
    g.closePath()
    g.fill()
  }
}

export function finishFor(path){
  const {ax,az,bx,bz,drive,side,deck,half}=path
  const anchor=path.entryPath||path.priorPad||path
  // Units in one terraced block share the same installed finish.
  const seed=path.row?hash(path.row,317,39):hash(Math.round(anchor.ax*10),Math.round(anchor.az*10),39)
  const length=Math.hypot(bx-ax,bz-az)
  const age=noise(seed,73,31)
  // Cast concrete, exposed river aggregate, brick, charcoal or asphalt.
  // Prefer the measured tone. Where full-width uninterrupted paving
  // is visible in the ortho, keep the crossing solid through the garden.
  const kind=path.oxide?2:path.driveTone?(path.driveTone===3?4:path.driveTone-1):
    path.patio?(age<.524?1:0):deck?0:drive?(age<.465?0:age<.725?1:age<.805?2:age<.902?3:4):
    (age<.622?0:age<.783?1:age<.934?2:3)
  const strips=!!path.grassCentre||!!(!path.fullPaving&&side&&drive&&length>8.3&&half>1.17&&noise(seed,4,27)<.228)
  return {kind,strips,seed,length}
}
// Recessed doors expose a few metres of the actual foyer to the street.
// Suppress turf inside the glass, clipping the mask to the measured
// shell at narrow ends and through courtyards.
function foyer(g,{door,m}){
  const {e,t,x,z,nx,nz}=door,half=Math.min(2.72,e.w*.5-Math.abs(t)-.17)
  if(half<.4)return
  const p=m.r[1]
  g.save()
  g.beginPath()
  for(let i=0;i<p.length;i+=2)g.lineTo(m.s.x+p[i]*.1,m.s.z+p[i+1]*.1)
  g.closePath()
  g.clip()
  g.transform(nz,-nx,nx,nz,x,z)
  g.fillStyle='#00c400'
  g.fillRect(-half,-3.08,2*half,3.35)
  g.restore()
}

// The wide private slab and the narrower crossing follow different
// axes. Ease each side into that lane instead of leaving the square
// heel of the slab on a bank. This only trims the old rectangle. Stay
// inside the collision and planting clearances for both approaches.
function clipApron(g,lane,ax,az,tx,tz,half,start,stop){
  const dx=lane.bx-lane.ax,dz=lane.bz-lane.az
  const along=dx*tx+dz*tz
  if(along<=stop+.35)return
  const slope=(dx*tz-dz*tx)/along
  const offset=(lane.ax-ax)*(tz-slope*tx)-(lane.az-az)*(tx+slope*tz)
  const overlap=lane.half*Math.hypot(1,slope)-.101
  g.beginPath()
  g.moveTo(-half,start)
  for(const side of [-1,1]){
    // A narrow shoulder fades earlier. The wide side continues past
    // the doorway before turning to follow the edge of the driveway.
    const gap=half-side*(offset+slope*stop)-overlap
    const lead=Math.max(0,Math.min(1,(gap-.38)/1.74))
    const end=stop*(.72+.28*lead)
    const run=Math.min(stop*(.52-.09*lead),4.32)
    const laneEdge=z=>side*(offset+slope*z)+overlap
    if(side>0)g.lineTo(Math.min(half,laneEdge(stop)),stop)
    for(let i=0;i<=16;i++){
      const t=side<0?i/16:1-i/16,z=end-run*(1-t)
      const ease=t*t*(3-2*t)
      const w=half+Math.min(0,laneEdge(z)-half)*ease
      g.lineTo(side*w,z)
    }
    if(side<0)g.lineTo(-Math.min(half,laneEdge(stop)),stop)
    else g.lineTo(half,start)
  }
  g.closePath()
  g.clip()
}

export function accessFinish(g,path,close){
  if(path.lobby)foyer(g,path.lobby)
  if(path.maskOnly)return
  if(path.fire)return // The station plan already paints the full apron.
  const {ax,az,bx,bz,drive,half,joined,deck}=path
  const {kind,strips,seed,length}=finishFor(path)
  if(!(length>.056))return
  const tx=(bx-ax)/length,tz=(bz-az)/length
  const green=drive?219:255,blue=finishes[kind]
  const ink=path.padInk||0
  const colour=wear=>'rgb('+Math.round(ink+wear*(1-ink/44))+','+green+','+blue+')'
  g.save()
  // The surveyed private slab can be wider near the house. Clip the
  // jointed finish to both measured ends, including after a rotation.
  if(path.slab){
    if(path.gateFill){
      const [a,b,c,d]=path.gateFill
      g.fillStyle=colour(0)
      g.beginPath()
      g.moveTo(...a)
      g.lineTo(...b)
      g.lineTo(...c)
      g.lineTo(...d)
      g.closePath()
      g.fill()
    }
    g.beginPath()
    const profile=path.slab,n=profile.length
    const corner=(p,q,r)=>{
      // Keep the step connection square. Ease the two outer corners
      // inside the surveyed outline where the narrower walk joins.
      const to=other=>{
        const dx=other[0]-q[0],dz=other[1]-q[1]
        const inset=.247/Math.hypot(dx,dz)
        return [q[0]+dx*inset,q[1]+dz*inset]
      }
      g.lineTo(...to(p))
      g.quadraticCurveTo(...q,...to(r))
    }
    g.moveTo(...profile[n-1])
    for(let i=0;i<n-2;i++)corner(profile[(i+n-1)%n],profile[i],profile[i+1])
    g.lineTo(...profile[n-2])
    g.closePath()
    g.clip()
  }
  g.transform(tz,-tx,tx,tz,ax,az)
  g.fillStyle=colour(0)
  const start=path.slab?-half:drive?-.172:-.235
  const extension=path.slab?half:path.slot?.056:joined?half*.412:path.walkEnd??.16
  const stop=path.lawnStart??length+extension
  if(path.courtLane)clipApron(g,path.courtLane,ax,az,tx,tz,half,start,stop)
  // Join a surveyed gate and the wider mouth at the dropped kerb.
  // Extend the paint through the seal at constant width. The ramp
  // and its wear strips use the same pair of endpoints.
  const mouth=path.kerbHalf??half
  const run=path.kerbRun
  if(run){
    g.beginPath()
    g.moveTo(-half,start)
    g.lineTo(-half,0)
    g.lineTo(-mouth,run)
    g.lineTo(-mouth,stop)
    g.lineTo(mouth,stop)
    g.lineTo(mouth,run)
    g.lineTo(half,0)
    g.lineTo(half,start)
    g.closePath()
    g.fill()
  }else g.fillRect(-half,start,2*half,stop-start)
  // Dark transverse slabs set in a pale path. Keep the underlying
  // clearance continuous through the narrow strips between stones.
  if(path.slabs){
    const [count,pitch,depth,first]=path.slabs
    for(let i=0;i<count;i++){
      const z=first+i*pitch
      g.fillStyle='rgb(6,255,18)'
      g.fillRect(.061-half,z,2*half-.122,depth)
      if(close){
        g.fillStyle='rgb(24,255,18)'
        g.fillRect(.061-half,z,2*half-.122,.034)
      }
    }
    g.restore()
    return
  }
  if(path.landing){
    const {sign,l,r,a,c}=path.landing
    g.beginPath()
    g.moveTo(sign*(half-.058),l)
    g.lineTo(sign*(half+a),l)
    g.lineTo(sign*(half+c),r)
    g.lineTo(sign*(half-.058),r)
    g.closePath()
    g.fill()
  }
  if(strips){
    // Wheel strips meet in a single splayed entry rather than leaving
    // grass through the crossing from kerb to property.
    const from=path.grassCentre?.[0]??.717
    const span=path.grassCentre?Math.min(path.grassCentre[1],length-.413)-from:Math.max(.8,length-4.51)
    const width=path.grassCentre?.[2]??Math.min(.915,2*half-1.62)
    g.fillStyle='#002000'
    if(span>0)g.fillRect((path.grassCentre?.[3]??0)-width*.5,from,width,span)
    g.fillStyle=colour(0)
  }
  if(!close){g.restore();return}
  g.lineCap='butt'
  g.setLineDash([])
  function rule(wear,width){
    g.lineWidth=width
    g.strokeStyle=colour(wear)
    g.stroke()
  }
  // Grime on borders and the two tyre tracks. Keep these on the drive
  // rather than carrying their orientation onto an intersecting path.
  g.beginPath()
  for(const sign of [-1,1]){
    const at=sign*(half-.021)
    g.moveTo(at,start)
    if(run){
      g.lineTo(at,0)
      g.lineTo(sign*(mouth-.021),run)
    }
    g.lineTo(sign*(mouth-.021),stop)
  }
  rule(9,.04)
  if(drive&&!deck){
    g.beginPath()
    for(const sign of [-1,1]){
      const u=(path.wheel??path.grassCentre?.[3]??0)+sign*Math.min(half-.211,.765)
      g.moveTo(u,start)
      g.bezierCurveTo(u-.067,length*.38,u+.08,length*.77,u,stop)
    }
    rule(4,.385)
    rule(7,.224)
  }
  // The atlas has a single red channel for wear and cut coverage. Lay
  // the joints last so a wheel passing over them cannot fill the cuts.
  const pitch=kind===2?.113:kind===3?.407:(drive?2.5:1.27)+noise(seed,3,18)*.52
  const across=kind===2?.222:kind===3?.611:0
  const end=Math.floor(stop/pitch)
  // Fine joints follow each boundary, including on diagonal lots. Limit
  // tiny tesserae to the rolling high-resolution mask.
  const brick=across&&g.getTransform().a**2+g.getTransform().b**2>500
  if(!strips&&kind!==4&&(!across||brick)){
    const columns=across?Math.ceil(half/across):0
    g.beginPath()
    for(let j=0;j<=end;j++){
      const s=j*pitch
      if(s>.05){
        const extent=run?half+(mouth-half)*Math.min(1,s/run):half
        g.moveTo(-extent,s);g.lineTo(extent,s)
      }
      if(across)for(let i=-columns;i<=columns;i++){
        const u=(i+(j%2)*.5)*across
        if(Math.abs(u)+.014>=half)continue
        g.moveTo(u,s);g.lineTo(u,Math.min(s+pitch,stop))
      }
    }
    if(half>1.95&&!across&&!deck){
      const panels=path.courtHouse?Math.max(2,Math.round(half*2/2.8)):2
      for(let i=1;i<panels;i++){
        const u=half*(2*i/panels-1)
        g.moveTo(u,start);g.lineTo(u,stop)
      }
    }
    if(!across)rule(13,.048)
    rule(44,across?.013:.017)
  }
  if(path.unit){
    // Small amount of weathering below the cladding and sill.
    const grime=g.createLinearGradient(0,.033,0,.279)
    grime.addColorStop(0,'rgba(36,'+green+','+blue+',.79)')
    grime.addColorStop(.41,'rgba(12,'+green+','+blue+',.38)')
    grime.addColorStop(1,'rgba(8,'+green+','+blue+',0)')
    g.fillStyle=grime
    g.fillRect(-half,-.05,half*2,.33)
  }
  g.restore()
}
