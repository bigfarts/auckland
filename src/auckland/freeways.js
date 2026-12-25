import {fitEllerslie} from './terrain-ellerslie.js'
import {fitHarbourApproach} from './terrain-harbour.js'
import {fitMotorwayBanks,cutSupport} from './terrain-link-walls.js'
import {fitGullyRamps,gullyExit} from './terrain-gully.js'
import {junctionShoulders} from './streetscape-ramps.js'
import {fitJunctions,joinWeight,junctionBed} from './terrain-joins.js'
import {clamp,mix} from './world-math.js'
const key=(i,j)=>i*32768+j
const sector=240
const resolution=30
const divisions=sector/resolution
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)

// The payload is little endian and the JSON table does not need alignment.
// Lazily decode only the pieces of road within walking distance. Each
// adjacent page reads the same centimetre stations on a shared edge.
export class Freeways{
  constructor(raw){
    this.pages=new Map()
    this.index=new Map()
    this.ids=new Set()
    this.routes=new Map()
    if(!raw)return
    const v=this.data=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
    const size=v.getUint32(4,true)
    this.start=16+size
    if(v.getUint32(0)!==0x414b4d31||v.getUint32(12,true)!==36||
       raw.byteLength!==this.start+36*v.getUint32(8,true))throw Error('Invalid motorway survey')
    const list=JSON.parse(new TextDecoder().decode(raw.subarray(16,this.start)))
    for(const [id,k,lanes,flags,speed,name,first,count,a,b,c,d,ref,dest,to,next=[],signs=[]] of list){
      const route={id,k,lanes,flags,speed,name,first,count,ref,dest,to,next,signs}
      route.length=v.getFloat32(this.start+36*(first+count-1)+32,true)
      // The survey repeats the last covered station as the first open
      // station of the next way. Keep both sides of each portal distinct
      // from the through tunnel and from an upper, crossing carriageway.
      const roof=i=>v.getUint8(this.start+36*(first+i)+31)
      if(count>1&&roof(0)&&!roof(1))route.openAtStart=true
      if(count>1&&roof(count-1)&&!roof(count-2))route.openAtEnd=true
      this.routes.set(id,route)
      this.ids.add(id)
      for(let i=Math.floor((a-27)/sector);i<=Math.floor((c+27)/sector);i++)
        for(let j=Math.floor((b-27)/sector);j<=Math.floor((d+27)/sector);j++){
          const page=key(i,j)
          if(!this.index.has(page))this.index.set(page,[])
          this.index.get(page).push(route)
        }
    }
    this.shoulders=junctionShoulders(this)
    fitEllerslie(this)
    fitHarbourApproach(this)
    fitJunctions(this)
    fitGullyRamps(this)
    fitMotorwayBanks(this)
  }
  station(index){
    const adjusted=this.shoulders?.get(index)
    if(adjusted)return {...adjusted}
    const v=this.data,p=this.start+36*index
    const half=v.getInt16(p+16,true)*.001
    return {x:v.getInt32(p,true)*.01,z:v.getInt32(p+4,true)*.01,y:v.getInt16(p+8,true)*.01,
      nx:v.getInt16(p+10,true)*.0001,nz:v.getInt16(p+12,true)*.0001,bank:v.getInt16(p+14,true)*.0001,
      half,lane:v.getInt16(p+18,true)*.001,right:half+v.getInt16(p+20,true)*.001,
      left:half+v.getInt16(p+22,true)*.001,lift:v.getInt16(p+24,true)*.01,
      goreR:v.getInt8(p+26)*.02,goreL:v.getInt8(p+27)*.02,wall:v.getUint8(p+28),
      inkR:v.getUint8(p+29)/255,inkL:v.getUint8(p+30)/255,roof:v.getUint8(p+31),
      len:v.getFloat32(p+32,true)}
  }
  page(x,z){
    const i=Math.floor(x/sector),j=Math.floor(z/sector)
    const id=key(i,j),routes=this.index.get(id)
    if(!routes)return null
    if(this.pages.has(id))return this.pages.get(id)
    const ox=i*sector,oz=j*sector
    const cells=Array.from({length:divisions**2},()=>[]),parts=new Map()
    const page={ox,oz,cells,parts}
    for(const route of routes){
      const v=this.data
      let prev
      for(let i=0;i<route.count;i++){
        const pos=this.start+36*(i+route.first)
        const u=v.getInt32(pos,true)*.01-ox
        const w=v.getInt32(pos+4,true)*.01-oz
        if(u< -29||u>sector+29||w< -29||w>sector+29){prev=null;continue}
        const b=this.station(route.first+i),a=prev
        prev=b
        if(!a)continue
        const d=Math.hypot(a.x-b.x,a.z-b.z)
        if(!(d>.07))continue
        const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
        const s={a,b,x,z,d,route,tx:(b.x-a.x)/d,tz:(b.z-a.z)/d,
          first:i===route.startAt+1,last:i===route.endAt,i,
          street:i<=route.startAt||i>route.endAt||i>=route.gullyFrom,
          onDeck:i<=route.deckStart||i>route.deckEnd||i>=route.gullyFrom}
        if(x>=ox&&z>=oz&&x<ox+sector&&z<oz+sector){
          const block=key(Math.floor(x/60),Math.floor(z/60))
          if(!parts.has(block))parts.set(block,[])
          parts.get(block).push(s)
        }
        const radius=Math.max(a.left,a.right,b.left,b.right)+9.+d*.5
        for(let p=Math.max(0,Math.floor((x-ox-radius)/resolution));p<=Math.min(divisions-1,Math.floor((x-ox+radius)/resolution));p++){
          for(let q=Math.max(0,Math.floor((z-oz-radius)/resolution));q<=Math.min(divisions-1,Math.floor((z-oz+radius)/resolution));q++){
            cells[p+divisions*q].push(s)
          }
        }
      }
    }
    this.pages.set(id,page)
    if(this.pages.size>80)this.pages.delete(this.pages.keys().next().value)
    return page
  }
  owned(cx,cz){
    return this.page(cx,cz)?.parts.get(key(Math.floor(cx/60),Math.floor(cz/60)))
  }
  near(x,z){
    const page=this.page(x,z)
    if(!page)return null
    return page.cells[Math.floor((x-page.ox)/resolution)+divisions*Math.floor((z-page.oz)/resolution)]
  }
  at(x,z,ground,prior=null,margin=.06,exclude=null){
    const list=this.near(x,z)
    if(!list)return null
    let winner=null,best=Infinity
    for(const s of list){
      const {a,b,tx,tz,d,route}=s
      if(route===exclude||s.onDeck)continue
      const u=x-a.x,v=z-a.z
      const along=u*tx+v*tz
      if(along< -2.53||along>d+2.53)continue
      const t=clamp(along/d,0,1)
      const off=u*tz-v*tx
      const radius=off<0?mix(a.right,b.right,t):mix(a.left,b.left,t)
      if(Math.abs(off)>radius+margin)continue
      let y=mix(a.y,b.y,t)+off*mix(a.bank,b.bank,t)
      if(s.street&&Math.abs(ground-y)<.64)y=this.cut(x,z,ground)-.052
      const delta=prior===null?0:Math.abs(prior-y-.052)
      if(prior!==null&&delta>1.17&&Math.abs(ground-prior)<delta-.285)continue
      const inside=a.roof||b.roof
      if(prior===null&&inside&&ground>y+2.83)continue
      const score=delta+Math.abs(off)/radius*.314+Math.abs(along-t*d)
      if(score>best)continue
      best=score
      winner={route,off,radius,height:y,dist:mix(a.len,b.len,t),inside:!!inside,freeway:true}
    }
    return winner
  }
  // Pair each unprotected shoulder with the facing side of its neighbour.
  // Both sheets evaluate the same world-space level and share the distance
  // from the fork for chevrons. Cached per station, independent of block LOD.
  seam(p,route){
    if(p.hatch)return
    p.hatch=[p.len,p.len]
    p.blend=[0,0]
    for(let j=0;j<=1;j++){
      const gore=j?p.goreL:p.goreR
      if(!gore&&(p.wall&(1<<j)))continue
      const r=j?p.left:-p.right
      const x=p.x+p.nx*r,z=p.z+p.nz*r,y=p.y+p.bank*r
      const start=gore<0?p.len-route.length:p.len
      p.hatch[j]=start
      let best=1.63
      for(const lane of this.near(x,z)||[]){
        if(lane.route===route||lane.street)continue
        const {a,b,d,tx,tz}=lane
        if(p.nx*tz-p.nz*tx<.712)continue
        const u=x-a.x,v=z-a.z
        const along=u*tx+v*tz
        if(along<-.58||along>d+.58)continue
        const fraction=clamp(along/d,0,1)
        const off=u*tz-v*tx
        if(off*r>=0)continue
        const radius=j?mix(a.right,b.right,fraction):mix(a.left,b.left,fraction)
        const edge=Math.abs(radius-Math.abs(off))
        if(edge>1.13)continue
        const rise=mix(a.y,b.y,fraction)+off*mix(a.bank,b.bank,fraction)-y
        const score=Math.abs(along-fraction*d)+edge+Math.abs(rise)
        if(score>=best||Math.abs(rise)>.839)continue
        best=score
        p.blend[j]=rise*.508
        const s=mix(a.len,b.len,fraction)-(gore<0?lane.route.length:0)
        if(Math.abs(s-start)<21.)p.hatch[j]=.5*(start+s)
      }
    }
  }
  // Drape the natural ground below the new running surface. Keep the
  // overburden above a tunnel and the terrain under a viaduct intact.
  cut(x,z,h){
    const list=this.near(x,z)
    if(!list)return h
    let surface=h,join=null,weight=0
    let contact=0,coverage=0,strength=0,seal=Infinity
    for(const {a,b,d,tx,tz,first,last,route,street} of list){
      if(street)continue
      if(first&&route.entry){
        const w=joinWeight(route.entry,x,z)
        if(w>weight){join=route.entry;weight=w}
      }
      if(last&&route.exit){
        const w=joinWeight(route.exit,x,z)
        if(w>weight){join=route.exit;weight=w}
      }
      const u=x-a.x,v=z-a.z
      const along=u*tx+v*tz
      if(along< -5.3||along>d+5.3)continue
      const t=clamp(along/d,0,1),off=u*tz-v*tx
      const r=off<0?mix(a.right,b.right,t):mix(a.left,b.left,t)
      const side=Math.abs(off)-r,end=along-t*d
      const gap=Math.hypot(Math.max(0,side),end)
      if(gap>=5.)continue
      const y=mix(a.y,b.y,t)+off*mix(a.bank,b.bank,t)
      if(y>h+.57||h-y>4.96||((a.roof||b.roof)&&h>y+1.25))continue
      if(route.id===966648934&&a.len<17&&off<0&&side>0&&h-y>.65)continue
      // Leave the clearance trench inside the lane. Restore the verge
      // to the local crossfall where the survey supports the shoulder.
      // Blend station profiles through a bend, extrapolating the grade
      // to avoid a step where the nearest segment changes.
      if(!a.roof&&!b.roof&&!(route.flags&2)&&side> -2.74&&side<3.92&&Math.abs(end)<1.82&&h-y<.89){
        const ring=ease((side+2.74)/1.94)*ease((3.92-side)/2.92)
        const support=ease((.89-(h-y))/.48)*ease((h-y+.57)/.23)
        const amount=ring*support*ease((1.82-Math.abs(end))/1.69)
        const w=amount*amount
        // A grass verge is raised by 132 mm over the asphalt datum.
        // Meet both finishes within a few cm of the 52 mm road deck.
        const tangent=y+(b.y-a.y)*end/d
        const lip=tangent-.02-(a.clearance||0)
        contact+=lip*w
        // The verge of the upper carriageway can be closer to a grid
        // point than the lower shoulder in a tight median. Keep that
        // weighted contact level beneath the lower running surface.
        if(side<.79&&Math.abs(end)<1.28){
          const taper=ease((.79-side)/.86)*ease((1.28-Math.abs(end))/1.24)
          seal=Math.min(seal,lip+(1-taper)*.77)
        }
        coverage+=w
        strength=Math.max(strength,amount)
      }
      let w=clamp((5-gap)*.46,0,1)
      if(route.entry&&a.len-route.entry.p.len<7)w*=clamp((a.len+along-route.entry.p.len+1.6)*.5,0,1)
      if(route.exit&&route.exit.p.len-b.len<7)w*=clamp((route.exit.p.len-a.len-along+1.6)*.5,0,1)
      surface=Math.min(surface,mix(h,Math.max(h-2.98,y-.228),w*w*(3-2*w)))
    }
    if(coverage>0){
      const rise=contact/coverage-surface
      // An adjacent lower lane takes precedence in a split-level cut.
      surface=Math.min(seal,surface+rise*strength*ease((1.2-rise)/.53))
    }
    if(surface<h-.05&&this.bankCuts?.edges.length){
      const preserve=cutSupport(this.bankCuts,x,z)
      if(preserve)surface=mix(surface,h,preserve)
    }
    const adjusted=join?junctionBed(join,x,z,h,surface,weight):surface
    if(x>1761&&x<1776&&z> -53&&z< -38)return gullyExit(x,z,adjusted)
    return adjusted
  }
  obscures(x,z,y,h=0,margin=.6,exclude=null,depth=1.36){
    const list=this.near(x,z)
    if(!list)return false
    for(const {a,b,d,tx,tz,route,street} of list){
      if(route===exclude||street)continue
      const u=x-a.x,v=z-a.z,along=u*tx+v*tz
      if(along< -1.82||along>d+1.82)continue
      const t=clamp(along/d,0,1),off=u*tz-v*tx
      if(Math.abs(off)>(off<0?mix(a.right,b.right,t):mix(a.left,b.left,t))+margin)continue
      const gap=mix(a.y,b.y,t)+off*mix(a.bank,b.bank,t)-y
      if(gap> -depth&&gap<h+2.05)return true
    }
    return false
  }
}
