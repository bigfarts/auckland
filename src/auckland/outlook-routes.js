import {loadingApron} from './architecture-loading-plan.js'
import {hockeyApron} from './architecture-hockey-apron.js'
import {hockeyPaths} from './streetscape-hockey-paths.js'
import {teamPaving} from './streetscape-team-areas.js'
import {domainPaint} from './streetscape-domain-apron.js'
import {spencer} from './architecture-spencer-plan.js'
import {sentinel} from './architecture-takapuna-plan.js'
import {gardens} from './architecture-kowhai-plan.js'
import {villagePaint} from './architecture-village-drive.js'
import {bankPaint} from './architecture-landing-office.js'
import {riverGround} from './architecture-riverhead-ground.js'
import {rewaGround} from './architecture-rewa-ground.js'
import {millPaint} from './architecture-mahunga-mill-yard.js'
import {priorityLanes} from './priority.js'
import {shoulderPaint} from './streetscape-shoulder.js'
import {surveyedDivider} from './streetscape-centre-gaps.js'
import {centrePaint} from './streetscape-centre.js'
import {lanesAcross} from './streetscape-markings.js'
import {driveFinish} from './streetscape-drive-finish.js'
import {sealedPath} from './streetscape-path-finish.js'
import {strokeWalk} from './streetscape-sections.js'
import {turnPaint} from './streetscape-turn-paint.js'
import {footwaySides,footwayOffset,footwayWidth} from './streetscape-verge.js'
import {unpackSheet} from './archive.js'
import {cutoutCover} from './parking-cutouts.js'
import {loadingPaint} from './streetscape-loading.js'
import {ridgePaving} from './architecture-ridge-gardens.js'
import {courtPaint} from './architecture-party-court.js'
import {deckWalk} from './architecture-lower-deck-plan.js'
import {siloYards} from './architecture-silo-yards.js'
import {sealedCircuit,cementCircuit} from './quay-terminal-paint.js'
import {workshopPaint} from './quay-workshop-paint.js'
import {tankYards} from './architecture-tank-yards.js'
import {nathanAprons} from './architecture-nathan-grounds.js'
import {domusAprons} from './architecture-domus-grounds.js'
import {loxley} from './architecture-loxley-plan.js'
import {northbridge} from './architecture-northbridge-plan.js'
import {awateaAprons} from './architecture-awatea-plan.js'
import {landingAprons} from './architecture-te-tiki-plan.js'
import {depotAprons} from './architecture-depot-plan.js'
import {mill} from './architecture-mahunga-mill-plan.js'
import {mahunga} from './architecture-mahunga-plan.js'
import {kawana,kawanaCrossing} from './architecture-kawana-plan.js'
import {parkingSurface,bayDividers} from './parking-surface.js'
import {hardstandTypes} from './streetscape-hardstand.js'
import {pakurangaApron} from './outlook-pakuranga.js'
import {druryMarkings} from './station-drury-markings.js'

// Keep road edges and the lane split legible when the orthophoto is
// magnified. Two channels store asphalt coverage and lighter concrete or
// road paint respectively. Use the complete surveyed kerb polygons
// including holes, shared roads, paths and cycleways on a metric apron.
export function roadPage(raw,n,integrated=false){
  const s=unpackSheet(raw,integrated)
  const {areas,aisles,sites:lots,cuts}=parkingSurface(s)
  const yards=landingAprons(s,tankYards(s,siloYards(s,lots)))
  const village=gardens.aprons(s,northbridge.aprons(s,loxley.aprons(s,domusAprons(s,yards))))
  const lane=spencer.aprons(s,sentinel.aprons(s,village))
  const depots=depotAprons(mahunga,s,awateaAprons(s,nathanAprons(s,lane)))
  const sites=depotAprons(kawana,s,depotAprons(mill,s,depots))
  if(!s.r.length&&!s.c.length&&!s.b.length&&!areas.length&&!sites.length)return null
  const canvas=new OffscreenCanvas(n,n)
  const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  const a=n/1204
  g.setTransform(a,0,0,a,a*2,a*2)
  g.lineCap='round';g.lineJoin='round'
  const line=(p,scale,width,colour,offset=0,dash=null,walk=0)=>{
    g.beginPath()
    const sections=walk&&strokeWalk(g,walk,p,s.x,s.z,offset,true)
    if(!sections)for(let k=0;k<p.length;k+=2){
      let u=p[k]*scale,v=p[k+1]*scale
      if(offset!==0){
        const m=Math.max(k-2,0),q=Math.min(k+2,p.length-2)
        const dx=p[q]-p[m],dz=p[q+1]-p[m+1]
        const b=offset/Math.max(.01,Math.hypot(dx,dz))
        u+=b*dz;v-=b*dx
      }
      if(k)g.lineTo(u,v)
      else g.moveTo(u,v)
    }
    g.lineWidth=width
    g.strokeStyle=colour
    if(dash)g.setLineDash(dash)
    g.stroke()
    if(dash)g.setLineDash([])
  }
  deckWalk(g,s,true)
  loadingPaint(g,s,'#d70000','#00ba00')
  // Replace the strips of pale driveway through the low resolution
  // photos of car parks. Leave a little ortho texture in the asphalt.
  if(areas.length||sites.length){
    const finish=hardstandTypes(s),bays=[]
    const loop=p=>{
      g.moveTo(p[0]*.1,p[1]*.1)
      for(let j=2;j<p.length;j+=2)g.lineTo(p[j]*.1,p[j+1]*.1)
      g.closePath()
    }
    for(const [,material,p,holes] of sites){
      g.beginPath()
      loop(p)
      for(const hole of holes)loop(hole)
      g.fillStyle=material<0?'#00ba00':'#d70000'
      g.fill('evenodd')
    }
    for(let i=0;i<areas.length;i++){
      if(!areas[i])continue
      const [k,,p]=s.a[i]
      if(k!==7)continue
      g.beginPath()
      loop(p)
      g.fillStyle=finish[i]<0?'#00ba00':'#d70000'
      if(cuts?.[i]){
        for(const hole of cuts[i].holes)loop(hole)
        g.fill('evenodd')
      }else g.fill()
      if(areas[i]===2)bays.push({p,x:0,z:0})
    }
    bayDividers(g,bays,'#ffed00',.128)
  }
  if(s.i===21&&s.j===-6)domainPaint(g,{roadWhite:'#ffed00',tar:'#d70000'},null,0,s)
  if(s.i===11&&s.j===4)teamPaving(g,{old:'#00ba00',concrete:'#00cf00'},null,0,s)
  if(s.j===-11&&(s.i===-3||s.i===-4))hockeyPaths(g,'#00cf00',null,0,s)
  if(s.i===4&&s.j===4)loadingApron(g,'#00cf00',null,0,s)
  if(s.j===-11&&s.i===-4)hockeyApron(g,'#00cf00',null,0,s)
  courtPaint(g,s,true)
  ridgePaving(g,s,true)
  const roads=[],pavedPaths=[]
  for(let i=0;i<s.r.length;i++){
    const r=s.r[i]
    const [id,k,size,lanes,flags,speed,name,trace]=r
    if(flags&6||k===17)continue
    const path=k===21?kawanaCrossing(s,r)??trace:trace
    const w=size*.01
    if(k<=9||k===16){
      const side=footwaySides(flags)
      if(side&&k>=3&&k<=8){
        if(side&1)line(path,.05,footwayWidth(r,1,1.61),'#00d500',w*.5+footwayOffset(r,1),null,id)
        if(side&2)line(path,.05,footwayWidth(r,-1,1.61),'#00d500',-w*.5-footwayOffset(r,-1),null,id)
      }
      if(k===9)line(path,.05,w,sealedCircuit(s,r)?'#d70000':'#007400')
      if(k<=5||k===6&&speed>60||k===16)roads.push(r)
    }else if(sealedPath(id,k,flags)){
      pavedPaths.push(r)
    }else if(k!==15){
      const finish=k===21&&driveFinish(id,k,flags,aisles[i])
      if(finish){
        // Keep the aerial itself visible through mapped grass tracks.
        if(finish.far)line(path,.05,w,finish.far)
      }else line(path,.05,w,(flags>>10&3)===2?'#005100':k!==21?'#00cf00':aisles[i]?'#d70000':'#008900')
    }
  }
  // Match the surface precedence of the full- and medium-detail blocks.
  for(const r of pavedPaths)line(r[7],.05,r[2]*.01,'#d70000')
  if(s.j===5&&(s.i===8||s.i===9))pakurangaApron(g,s)
  if(s.i===-12&&s.j===-10)riverGround(g,null,0,s)
  if(s.i===10&&s.j===15)rewaGround(g,null,0,s)
  if(s.i===2&&s.j===-2)workshopPaint(g,null,s)
  if(s.i===5&&s.j===3)villagePaint(g,{roadWhite:'#ffed00',roadAmber:'#ffda00',tar:'#d70000'},null,0,s)
  if(s.i===1&&s.j===12)bankPaint(g,{roadWhite:'#ffed00',roadAmber:'#ffda00',tar:'#d70000'},null,0,s)
  if(s.i===3&&s.j===8)millPaint(g,{roadWhite:'#ffed00',roadAmber:'#ffda00',tar:'#d70000'},null,0,s)
  if(s.i===14&&s.j===23&&areas[34]){
    // This lot postdates the aerial. Its asphalt is already in area
    // 34. Share the stripe positions and the source geometry checks
    // with the street mesh before clipping to the public road kerbs.
    const page={cx:s.x+600,cz:s.z+600,size:1200,region:{near:()=>[s]}}
    g.save()
    const p=s.a[34][2]
    g.beginPath()
    g.moveTo(p[0]*.1,p[1]*.1)
    for(let k=2;k<p.length;k+=2)g.lineTo(p[k]*.1,p[k+1]*.1)
    g.closePath()
    g.clip()
    g.translate(-s.x,-s.z)
    druryMarkings(g,page,0,{roadWhite:'#ffed00',roadAmber:'#ffda00',tar:'#d70000'})
    g.restore()
  }
  if(s.c.length){
    g.beginPath()
    for(const polygon of s.c)for(const path of polygon){
      g.moveTo(path[0]*.02,path[1]*.02)
      for(let i=2;i<path.length;i+=2)g.lineTo(path[i]*.02,path[i+1]*.02)
      g.closePath()
    }
    g.fillStyle='#ff0000'
    g.fill('evenodd')
    g.strokeStyle='#90bd00';g.lineWidth=.269
    g.stroke()
    g.clip('evenodd')
    centrePaint(g,s.x,s.z)
    turnPaint(g,s)
    g.lineCap='butt'
    const drawn=new Set(),shoulders=new Set()
    for(const [id,k,size,lanes,flags,speed,name,path] of roads){
      if(flags&64)continue
      const w=size*.01
      if(k===4||k===5){
        const item={id,k,w,lanes,flags,speed,p:path,x:s.x,z:s.z}
        if(priorityLanes(g,item))continue
        shoulderPaint(g,item,shoulders,true)
      }
      const {count,pitch,median,single}=lanesAcross(w,lanes,flags,name,id)
      for(let j=1;j<count;j++){
        const centre=!single&&j*2===count
        if(centre&&(k===4||k===5)&&lanes===2&&surveyedDivider(g,
          {id,k,w,lanes,flags,speed,p:path,x:s.x,z:s.z},.149,'#ffdf00',true,drawn))continue
        if(centre&&median>.05){
          for(const side of [-1,1])line(path,.05,.141,'#ffde00',side*median)
        }else line(path,.05,.149,'#ffdf00',(j-.5*count)*pitch,centre?[3.22,6.83]:[2.55,5.21])
      }
      if(speed>65||k<=2)for(const side of [-1,1])line(path,.05,.157,'#fff100',side*(w*.5-.42))
    }
  }
  if(s.i===1&&s.j===-2)cementCircuit(g,null,s)
  const input=g.getImageData(0,0,n,n).data
  // Use the two spare nibbles for contact shade at the surveyed eaves
  // and the density of hard surfaces. A 4:4:4:4 page uses exactly the
  // same storage as the former two-channel 8-bit road image.
  const m=n>>1
  const context=new OffscreenCanvas(m,m).getContext('2d',{alpha:false,willReadFrequently:true})
  const b=m/1204
  context.setTransform(b,0,0,b,b*2,b*2)
  context.lineJoin='round'
  context.beginPath()
  function ring(p){
    context.moveTo(p[0]*.1,p[1]*.1)
    for(let i=2;i<p.length;i+=2)context.lineTo(p[i]*.1,p[i+1]*.1)
    context.closePath()
  }
  for(const record of s.b){
    if(record[6]===13)continue
    ring(record[1])
    if(record[11])for(const hole of record[11])ring(hole)
  }
  for(const [width,colour] of [[9.7,'#230000'],[5.4,'#540000'],[2.47,'#a30000'],[.91,'#d90000']]){
    context.strokeStyle=colour
    context.lineWidth=width;context.stroke()
  }
  context.fillStyle='#ff0000'
  context.fill('evenodd')
  const walls=context.getImageData(0,0,m,m).data
  const output=new Uint16Array(n*n),land=new Uint8Array(300*300)
  // 0..3 under canopy, 4..6 lawn, 7..10 mixed, 11..15 paved.
  const cover=[8,14,15,5,6,2,6,15,7,5,10,7,8,3,11,11,8,13]
  for(let i=0;i<land.length;i++){
    const t=s.zone[i],height=s.cover[i]
    land[i]=height>14&&t!==1&&t!==2&&t!==7?2:cover[t]??8
  }
  cutoutCover(s,cuts,land)
  const cell=new Uint16Array(n)
  for(let k=0;k<n;k++)cell[k]=Math.min(299,Math.max(0,Math.floor(((k+.5)/a-2)*.25)))
  // A single half-resolution contact texel covers four mask pixels.
  // Pack the two rows together without assuming host byte order.
  for(let j=0,v=0;j<n;j+=2){
    const row=cell[j]*300,next=cell[j+1]*300
    for(let i=0,p=j*n;i<n;i+=2,p+=2,v+=4){
      const a=p*4,b=a+n*4,shade=walls[v]&240,u=cell[i],w=cell[i+1]
      output[p]=(input[a]&240)<<8|(input[a+1]&240)<<4|shade|land[row+u]
      output[p+1]=(input[a+4]&240)<<8|(input[a+5]&240)<<4|shade|land[row+w]
      output[p+n]=(input[b]&240)<<8|(input[b+1]&240)<<4|shade|land[next+u]
      output[p+n+1]=(input[b+4]&240)<<8|(input[b+5]&240)<<4|shade|land[next+w]
    }
  }
  return output
}
