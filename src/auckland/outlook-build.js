// Triangulation and height intervals use the same NZTM rings as the
// walking model. Vertex colours are packed sRGB. The two signed integers
// identify the 60 m street block that takes ownership when it is ready.
import {corners,edges,fascia,houseWall,housePeak,edgeLevel} from './roofs.js'
import {correctSheds,oldOutbuilding} from './architecture-shed-far.js'
import {serviceOutlook} from './architecture-service-far.js'
import {recoverRoof} from './architecture-recovery.js'
import {oldEnvelopes,correctedBlocks} from './architecture-recovery-far.js'
import {obsoleteShapes,shapeHash} from './architecture-clearance.js'
import {pakurangaRanges} from './terrain-pakuranga-survey.js'
import {pakurangaOutlook} from './outlook-pakuranga.js'
import {inletOutlook} from './outlook-taurarua.js'
import {stationOutlook,stationSheet} from './outlook-stations.js'
import {stationRanges} from './outlook-station-ranges.js'
import {oldTerraces,attachedOutlook} from './architecture-attached-far.js'
import {oldRoofLevels} from './roof-levels.js'
import {retailLevels} from './architecture-hall-mass.js'
import {oldHalls} from './architecture-hall-far.js'
import {completedCampbell,replaceExcavation} from './architecture-campbell-mass.js'
import {campbellOutlook} from './architecture-campbell-tower.js'
import {hallRoof} from './architecture-podium.js'
import {rooftop} from './architecture-rooftop.js'
import {portStructure} from './architecture-port.js'
import {railFronts} from './architecture-porters.js'
import {distantGarden} from './vegetation-glasshouse-distance.js'
import {bandShell} from './vegetation-rotunda-plan.js'
import {missingStems,appendStems} from './vegetation-pit-fill.js'
import {amendedCanopy} from './canopy-changes.js'
import {filterReturns} from './vegetation-returns.js'
import {missingCanopies,appendCanopies} from './vegetation-recovery.js'
import {airportBuilding,airportOutlook} from './airport-build.js'
import {ferryBuilding} from './ferry-architecture.js'
import {universityBuilding} from './university.js'
import {glenfield} from './architecture-glenfield.js'
import {stationRoof,civicWing} from './station-plans.js'
import {signature} from './architecture-signature.js'
import {profile,bays} from './architecture-elevation.js'
import {apartmentProfile} from './architecture-apartment-plan.js'
import {apartmentOutlook} from './architecture-apartment-far.js'
import {upperFloors,towerSide,separated,podiumHeight} from './architecture-towerlines.js'
import {clamp,pathBounds} from './world.js'
import {streetPaint} from './architecture-home-colour.js'
import {cityHeights} from './architecture-canyon.js'
import {bridgeClearances} from './archive.js'
import {graftonBridge} from './architecture-grafton.js'
import {graftonGlass} from './architecture-grafton-plan.js'
import {pembridgeHouse} from './architecture-pembridge.js'
import {waikohanga} from './architecture-waikohanga.js'
import {atkinCorner} from './architecture-atkin.js'
import {fickling,oldFickling} from './architecture-link-fickling.js'

const solid=18,top=19
class Envelope{
  constructor(){
    this.p=[]
    this.cells=[]
    this.colour=[]
    this.uv=[]
    this.tri=[]
    this.mode=solid
    this.level=3
  }
  cell(x,z){
    this.i=Math.floor(x/60)
    this.j=Math.floor(z/60)
  }
  vertex(q,rgb,form,u=0,v=0){
    this.p.push(q[0],q[1],q[2])
    this.cells.push(this.i,this.j)
    this.colour.push(rgb>>16,rgb>>8&255,rgb&255,form)
    this.uv.push(Math.round(u*60),Math.round(v*60))
  }
  face(_,rgb,a,b,c,d,uv){
    const i=this.p.length/3
    if(this.mode===top&&uv?.length===2){
      // Bit 7 on a roof denotes a common survey direction. The two
      // repeated small integers compress much better than separate UVs.
      this.vertex(a,rgb,top+128,uv[0],uv[1])
      this.vertex(b,rgb,top+128,uv[0],uv[1])
      this.vertex(c,rgb,top+128,uv[0],uv[1])
      this.tri.push(i,i+1,i+2)
      if(d){
        this.vertex(d,rgb,top+128,uv[0],uv[1])
        this.tri.push(i,i+2,i+3)
      }
      return
    }
    // Carry measured roof directions through to long-run seams. A few
    // very large hangars extend past the signed 16-bit texture range.
    const roofUV=this.mode===top&&uv&&!uv.some(a=>Math.abs(a)>545)?uv:null
    this.vertex(a,rgb,this.mode,roofUV?.[0],roofUV?.[1])
    this.vertex(b,rgb,this.mode,roofUV?.[2],roofUV?.[3])
    this.vertex(c,rgb,this.mode,roofUV?.[4],roofUV?.[5])
    this.tri.push(i,i+1,i+2)
    if(d){
      this.vertex(d,rgb,this.mode,roofUV?.[6],roofUV?.[7])
      this.tri.push(i,i+2,i+3)
    }
  }
  line(x,y,z,u,v,w,width,depth,rgb){
    const dx=u-x,dy=v-y,dz=w-z,r=Math.hypot(dx,dz),len=Math.hypot(r,dy)
    if(len<1e-4)return
    const c=r>1e-5?dx/r:1,s=r>1e-5?dz/r:0
    const corners=(a,b,h)=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([p,k])=>{
      const l=width*.5*p/len,t=depth*.5*k
      return [a-c*dy*l-s*t,b+r*l,h-s*dy*l+c*t]
    })
    const a=corners(x,y,z),b=corners(u,v,w)
    for(let k=0;k<4;k++){
      const m=(k+1)%4
      this.face('paint',rgb,a[k],a[m],b[m],b[k])
    }
  }
  panel(colour,form,cols,rows,a,b,c,d){
    const i=this.p.length/3
    this.vertex(a,colour,form,0,0)
    this.vertex(b,colour,form,cols,0)
    this.vertex(c,colour,form,cols,rows)
    this.vertex(d,colour,form,0,rows)
    this.tri.push(i,i+1,i+2,i,i+2,i+3)
  }
  wall(e,base,start,h,p,form,rows,foot){
    const i=this.p.length/3
    const parts=separated(e,p)
    if(parts){
      for(const {edge,material} of parts)this.wall(edge,base,start,h,material,material.form,rows,foot)
      return
    }
    if(p.suite&&apartmentOutlook(this,e,p,base,start,h,rows,foot))return
    const bottom=base+foot
    const w=e.w<1.08?1:bays(e.w,form,p.salt)
    const row=clamp(rows*(foot-start)/Math.max(.01,h-start),-48,0)
    const colour=form<2&&p.tint?p.tint:p.body
    if(e.w<1.08)form=solid
    // The unused high bits of the material byte recover wall edges in
    // the shader. Existing packs without those flags remain compatible.
    const tenant=(1+(p.salt??0)%59)/60
    this.vertex([e.x,bottom,e.z],colour,form+128,tenant,row)
    this.vertex([e.u,bottom,e.v],colour,form+160,w+tenant,row)
    this.vertex([e.u,base+h,e.v],colour,form+224,w+tenant,rows)
    this.vertex([e.x,base+h,e.z],colour,form+192,tenant,rows)
    this.tri.push(i,i+1,i+2,i,i+2,i+3)
  }
  finish(){
    if(!this.tri.length)return null
    return {
      position:Float32Array.from(this.p),
      owner:Int16Array.from(this.cells),
      colour:Uint8Array.from(this.colour),
      uv:Int16Array.from(this.uv),
      index:this.p.length>196605?Uint32Array.from(this.tri):Uint16Array.from(this.tri)
    }
  }
}

function building(b,s,r){
  if(r[0]===3674386)r=civicWing(r)
  if(Array.isArray(r[9]))r=recoverRoof(r)
  if(r[6]===3)r=retailLevels(r)
  if(r[0]===3972549)r=replaceExcavation(r)
  const [id,path,low,wallDm,topDm,tint,k,n,shape,facade,levels=[],holes=[]]=r
  if(graftonGlass(id)){
    if(id===-429541501)graftonBridge(b)
    return
  }
  const m={...pathBounds(path,.1,s.x,s.z),id,r,s}
  b.cell(m.x,m.z)
  if(pembridgeHouse(b,id)||waikohanga(b,id)||atkinCorner(b,id)||fickling(b,id))return
  if(completedCampbell(r))return campbellOutlook(b)
  const under=bridgeClearances.get(id)
  const base=Math.max(low,under??-1000)*.1
  if(distantGarden(b,id))return
  if(bandShell(b,id))return
  if(portStructure(b,m,base))return
  if(railFronts(b,m,base))return
  if(airportBuilding(b,m))return
  if(ferryBuilding(b,m))return
  if(universityBuilding(b,m))return
  if(glenfield(b,m))return
  if(stationRoof(id))return
  if(attachedOutlook(b,m))return
  const domestic=Array.isArray(facade)
  const p=domestic?{body:facade[0],salt:facade[1],form:facade[2],podium:facade[2],residential:true}:profile(m)
  // Direct skyline towers share the room plan with the walking mesh.
  // Already packed midrise cells continue to use integrated window bays.
  if(!domestic&&p.height>22)apartmentProfile(m,p)
  if(p.special==='obelisk'){signature(b,p,179.9);return}
  if(p.special==='patrick'||p.special==='trinity'||p.special==='mary'){signature(b,p,base);return}
  if(p.special==='stadium'){signature(b,p,37.8);return}
  if(id===4014979||id===4014975)return
  const museum=p.special==='museum'
  const outline=corners(path,s),lines=edges(outline)
  if(lines.length<3)return
  // As in the walking geometry, a long narrow covered pavement has a
  // roof but no walls. The tall contour at a shop canopy belongs to the
  // adjoining buildings. A footbridge is carried by its own deck.
  if(k===11&&!p.special&&levels.length){
    if(under!=null)return
    let area=0,length=0
    for(const e of lines){
      area+=(e.x-m.x)*(e.v-m.z)-(e.u-m.x)*(e.z-m.z)
      length+=e.w
    }
    if(length>63&&Math.abs(area)<length*4.83){
      const y=base+clamp(wallDm*.1,2.88,13.8)
      b.mode=top
      hallRoof(b,m,outline,[],lines,y,y,0,tint)
      b.mode=solid
      for(const e of lines)b.line(e.x,y-.087,e.z,e.u,y-.087,e.v,.195,.184,0x505453)
      return
    }
  }
  const wall=museum?15.1:domestic?houseWall(r,outline,lines):podiumHeight(p,wallDm*.1)
  const pitch=p.storey||(k===6?5.8:p.residential?3.181:3.563)
  const floors=domestic?clamp(n,1,Math.max(1,Math.floor(wall/2.383))):
    !p.storey&&n>0&&wall/n>2.52&&wall/n<4.7?n:Math.max(1,Math.round(wall/pitch))
  const voids=holes.map(q=>corners(q,s)).filter(q=>q.length>=3)
  b.mode=top
  const summit=domestic?base+housePeak(r,outline,lines):museum?base+wall:base+wall+(topDm-wallDm)*.1
  const height=hallRoof(b,m,outline,voids,lines,base+wall,summit,
    museum?0:shape,museum?0x777778:tint)
  b.mode=solid
  const forms=[lines,...voids.map(q=>edges(q.reverse()))]
  for(const ring of forms)for(const e of ring){
    const eave=domestic?edgeLevel(e,height)-base:wall
    const rows=domestic&&eave>wallDm*.1+1.37?Math.max(1,Math.round(eave/3.098)):floors
    b.wall(e,base,0,eave,p,p.podium,rows,under==null?-6.86:.039)
    if(height.style)fascia(b,e,base+eave,height,p.body,p.trim,false)
  }
  const layers=!museum&&levels.length?upperFloors(s,p,wall,levels):[]
  for(const {ring,walls,start,h,rows} of layers){
    for(const e of walls){
      const q=towerSide(p,e)
      b.wall(e,base,start,h,q,q.form,rows,start-.047)
    }
    b.mode=top
    hallRoof(b,m,ring,[],walls,base+h,base+h,0,tint,h)
    b.mode=solid
  }
  if(!domestic)rooftop(b,m,lines,outline,voids,height,layers,base,p)
  if(p.special)signature(b,p,base,layers)
}

export function blocks(items){
  const b=new Envelope()
  for(const [i,j,buildings] of items){
    const s={x:i*1200,z:j*1200}
    for(const shape of buildings)building(b,s,shape)
    airportOutlook(b,i,j,buildings)
  }
  return b.finish()
}

// Compact canopy measurements are decoded in a worker so a flight across
// a city boundary only uploads the visible instance buffers.
export function forest(i,j,count,view){
  const extra=missingStems(i,j,count,view)
  const recovered=missingCanopies(i,j,count,view)
  const size=(count+(extra?.length??0)+(recovered?.length??0))*4
  if(!size)return null
  const stem=new Float32Array(size)
  const spread=new Uint8Array(size),kind=new Uint8Array(size)
  for(let k=0;k<count;k++){
    const t=k*4,o=16+k*14
    const x=view.getUint16(o,true)*.02-24+i*1200,z=view.getUint16(o+2,true)*.02-24+j*1200
    stem[t]=x
    stem[t+1]=view.getInt16(o+4,true)/32
    stem[t+2]=z
    stem[t+3]=view.getUint8(o+6)*.25
    spread[t]=view.getUint8(o+7)
    spread[t+1]=view.getUint8(o+8)
    spread[t+2]=view.getUint8(o+9)
    spread[t+3]=view.getUint8(o+10)
    kind[t]=view.getUint8(o+11)
    kind[t+1]=view.getUint8(o+12)
    kind[t+2]=view.getUint8(o+13)
    kind[t+3]=(Math.floor(x*9.371)*37+Math.floor(z*7.373)*11)&255
  }
  const trees={stem,spread,kind}
  if(extra?.length)appendStems(trees,count,extra)
  if(recovered?.length)appendCanopies(trees,count+(extra?.length??0),recovered)
  return filterReturns(i,j,trees)
}
function unpack(i,j,b){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength)
  const n=v.getUint32(0,true),len=v.getUint32(4,true)
  if(b.byteLength!==8+n*16+len)throw Error('Invalid roof data')
  const stations=stationSheet(i,j)
  if(!n&&!stations)return null
  const p=b.subarray(8)
  const s=new Int8Array(p.buffer,p.byteOffset,p.length)
  const prior=oldTerraces(i,j,p,n,len,oldEnvelopes(i,j,p,n))
  const halls=oldHalls(i,j,p,n,len,oldRoofLevels(i,j,p,n,len,prior))
  const sheds=serviceOutlook(i,j,p,n,len,oldOutbuilding(i,j,p,n,len,halls))
  const roofs=oldFickling(i,j,p,n,len,sheds)
  const priorShapes=pakurangaRanges(i,j,p,n,len,obsoleteShapes(i,j,p,n,len,roofs),shapeHash)
  const rows=stationRanges(i,j,p,n,len,priorShapes)
  const flyover=j===5&&(i===8||i===9)
  const taurarua=i===3&&j===-1
  let extra
  if(roofs||flyover||taurarua||stations){
    const delta=new Envelope()
    const sheet={x:1200*i,z:1200*j}
    if(roofs)for(const q of roofs)building(delta,sheet,q.r)
    if(taurarua){
      delta.mode=solid
      inletOutlook(delta,i,j)
    }
    if(stations){
      delta.mode=solid
      stationOutlook(delta,i,j,stations)
    }
    if(flyover){
      delta.mode=solid
      pakurangaOutlook(delta,i,j)
    }
    extra=delta.finish()
  }
  if(!n&&!extra)return null
  const count=n+(extra?extra.position.length/3:0),size=len+(extra?extra.index.length:0)
  const position=new Int16Array(count*3),owner=new Int16Array(count*2),colour=new Uint8Array(count*4)
  const uv=new Int16Array(count*2),index=count<=65535?new Uint16Array(size):new Uint32Array(size)
  for(let k=0;k<n;k++){
    position[k*3]=p[k]|p[n+k]<<8
    position[k*3+1]=p[2*n+k]|p[3*n+k]<<8
    position[k*3+2]=p[4*n+k]|p[5*n+k]<<8
    owner[k*2]=i*20+s[6*n+k]
    owner[k*2+1]=j*20+s[7*n+k]
    colour[k*4]=p[8*n+k]
    colour[k*4+1]=p[9*n+k]
    colour[k*4+2]=p[10*n+k]
    colour[k*4+3]=p[11*n+k]
    uv[k*2]=p[12*n+k]|p[13*n+k]<<8
    uv[k*2+1]=p[14*n+k]|p[15*n+k]<<8
  }
  correctSheds(position,p,n)
  if(rows||extra){
    const kept=correctedBlocks(i,j,n,rows||[],extra,position,owner,colour,uv,index,s,len)
    return {position,owner,colour,uv,index:kept}
  }
  let prev=0
  for(let k=0;k<len;k++)index[k]=prev+=s[16*n+k]
  return {position,owner,colour,uv,index}
}
const decoder=new TextDecoder()
export function outlook(raw,all,changes){
  if(all){
    const {cells,skyline}=JSON.parse(decoder.decode(raw))
    const city=blocks(skyline)
    streetPaint(city)
    if(city)city.heights=cityHeights(city)
    return {cells,city}
  }
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  const version=view.getUint32(0)
  if(version!==0x414b5631&&version!==0x414b5632)throw Error('Invalid panorama')
  const i=view.getInt16(4,true),j=view.getInt16(6,true)
  const count=view.getUint32(8,true),start=16+14*count
  const size=view.getUint32(12,true)
  const rawCity=raw.subarray(start,start+size)
  const city=version===0x414b5632?unpack(i,j,rawCity):blocks([[i,j,JSON.parse(decoder.decode(rawCity))]])
  streetPaint(city)
  // AKV2 building offsets always refer to the native record count.
  // The worker uses a separate tree view only for a matching revision.
  const page=amendedCanopy(view,changes)
  return {i,j,city,trees:forest(i,j,page.getUint32(8,true),page)}
}
