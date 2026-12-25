import {lloydGrade} from './architecture-lloyd-plan.js'
import {pergolaGrade} from './architecture-pergola-plan.js'
import {platformGrade} from './architecture-bandstands-plan.js'
import {loadingGrade} from './architecture-loading-plan.js'
import {hockeyGrade} from './architecture-hockey-apron.js'
import {courtGrade} from './architecture-court-flight.js'
import {atSavage,savageGrade,savageID,savageBlocked} from './savage-plan.js'
import {nearGully,gullyGrade} from './terrain-gully.js'
import {whitakerGrade} from './architecture-whitaker-plan.js'
import {pembridgeGrade} from './architecture-pembridge-plan.js'
import {upperFootpath} from './architecture-waikohanga-plan.js'
import {officeGrade} from './architecture-link-office-plan.js'
import {ficklingGrade} from './architecture-link-fickling-plan.js'
import {silverdaleNear,silverdaleGrade} from './terrain-silverdale.js'
import {freyGrade,nearFrey} from './architecture-public-frey-plan.js'
import {bathGrade,nearBaths} from './architecture-public-baths-plan.js'
import {walkingPose} from './arrival.js'
import {inReserve,raisedReserve} from './stokes-levels.js'
import {stokesPoint} from './stokes.js'
import {ledgeOffset} from './shore-ledges.js'
import {beachGrade,nearBoardwalk} from './coastal-boardwalk-level.js'
import {seawallBed} from './onewa-levels.js'
import {atPort,quayGrade} from './quay-profile.js'
import {seatHeight} from './abutments.js'
import {retainedTerrain} from './streetscape-retaining.js'
import {trackGrade} from './streetscape-track-grade.js'
import {approachGrade} from './station-earthworks.js'
import {northernBank} from './terrain-portals.js'
import {quadGrade,libraryGrade} from './university-grade.js'
import {nearAlbert,albertTerrain} from './streetscape-albert-levels.js'
import {nearMemorial,memorialGrade} from './architecture-memorial-plan.js'
import {winterFloor} from './vegetation-glasshouse-plan.js'
import {SPAN,cellOf,keyOf,surfaceAt} from './archive.js'
import {clamp,hash,pathBounds,within,nearSegment} from './world-math.js'
export {clamp,mix,hash,noise,pathBounds,within,nearSegment,yawTo,jitterSeed} from './world-math.js'

function segments(s){
  const n=30
  const cells=Array.from({length:n*n},()=>[])
  for(const r of s.r){
    const [id,k,w,lanes,flags,speed,name,p]=r
    const half=w*.005
    let offset=0
    for(let i=2;i<p.length;i+=2){
      const a=p[i-2]*.05,b=p[i-1]*.05,c=p[i]*.05,d=p[i+1]*.05
      const len=Math.hypot(c-a,d-b)
      if(len<.012)continue
      const road={id,k,name,half,lanes,flags,speed,ax:a+s.x,az:b+s.z,
        bx:c+s.x,bz:d+s.z,len,tx:(c-a)/len,tz:(d-b)/len,offset,vertex:i,r}
      offset+=len
      const i0=Math.max(0,Math.floor((Math.min(a,c)-16)/40))
      const i1=Math.min(n-1,Math.floor((Math.max(a,c)+16)/40))
      const j0=Math.max(0,Math.floor((Math.min(b,d)-16)/40))
      const j1=Math.min(n-1,Math.floor((Math.max(b,d)+16)/40))
      for(let j=j0;j<=j1;j++)for(let l=i0;l<=i1;l++)cells[j*n+l].push(road)
    }
  }
  return cells
}
function buildings(s){
  return s.b.map(r=>{
    const rect=pathBounds(r[1],.1,s.x,s.z)
    return {...rect,id:r[0],r,s}
  })
}
function lots(s){
  const map=new Map()
  for(const m of s.houses??=buildings(s)){
    for(let i=Math.floor((m.a-1)/32);i<=Math.floor((m.c+1)/32);i++){
      for(let j=Math.floor((m.b-1)/32);j<=Math.floor((m.d+1)/32);j++){
        const key=i*32768+j
        if(!map.has(key))map.set(key,[])
        map.get(key).push(m)
      }
    }
  }
  return map
}
function plants(s){
  const list=[],a=s.plants
  for(let i=0;i<a.length;i+=9){
    const x=s.x+a[i]+256*a[i+1]+.5,z=s.z+a[i+2]+256*a[i+3]+.5
    const kind=a[i+8]&7,h=a[i+4]*.2
    const rx=a[i+5]/12,rz=a[i+6]/12
    list.push({x,z,h,rx,rz,kind,dx:((a[i+7]&15)-8)*.5,dz:((a[i+7]>>4)-8)*.5,
      light:(a[i+8]>>3)&15,grove:!!(a[i+8]&128),key:hash(x,z)})
  }
  return list
}
// A sheet's lists are in survey order. Each column and row stores a
// cumulative bit mask of the records starting or ending before that
// boundary. Intersecting four masks gives candidates in the same order,
// including a building spanning several bins. Exact tests below retain
// the original half-open centre or closed overlap boundary.
const bands=32
const band=x=>Math.max(0,Math.min(bands-1,Math.floor(x/(SPAN/bands))))
function bandMasks(s,items,bounds){
  const words=(items.length+31)>>>5,stride=words*bands
  const bits=new Uint32Array(stride*4)
  for(let i=0;i<items.length;i++){
    const p=items[i],word=i>>>5,bit=1<<(i&31)
    const x0=band((bounds?p.a:p.x)-s.x),z0=band((bounds?p.b:p.z)-s.z)
    const x1=bounds?band(p.c-s.x):x0,z1=bounds?band(p.d-s.z):z0
    bits[x0*words+word]|=bit
    bits[(2*bands-1-x1)*words+word]|=bit
    bits[(2*bands+z0)*words+word]|=bit
    bits[(4*bands-1-z1)*words+word]|=bit
  }
  // The upper-bound masks are laid out in reverse, so all four use
  // the same forward scan. A query needs only four words per 32 items.
  for(let row=0;row<4;row++){
    const next=(row+1)*stride
    for(let i=next-stride+words;i<next;i++)bits[i]|=bits[i-words]
  }
  return bits
}
function *windowItems(s,items,bits,x,z,r){
  const words=(items.length+31)>>>5
  const a=band(x+r-s.x)*words,b=(2*bands-1-band(x-r-s.x))*words
  const c=(2*bands+band(z+r-s.z))*words,d=(4*bands-1-band(z-r-s.z))*words
  for(let k=0;k<words;k++){
    let mask=bits[a+k]&bits[b+k]&bits[c+k]&bits[d+k]
    while(mask){
      const i=31-Math.clz32(mask&-mask)
      yield items[(k<<5)+i]
      mask&=mask-1
    }
  }
}
export class Region{
  constructor(tiles=new Map()){
    this.tiles=tiles
  }
  at(x,z){
    return this.tiles.get(keyOf(Math.floor(x/SPAN),Math.floor(z/SPAN)))
  }
  *near(x,z,rx,rz=rx){
    for(let j=Math.floor((z-rz)/SPAN);j<=Math.floor((z+rz)/SPAN);j++){
      for(let i=Math.floor((x-rx)/SPAN);i<=Math.floor((x+rx)/SPAN);i++){
        const s=this.tiles.get(keyOf(i,j))
        if(s)yield s
      }
    }
  }
  terrain(x,z){
    const s=this.at(x,z),raw=surfaceAt(s,x,z)
    if(nearAlbert(x,z))return albertTerrain(x,z,raw)
    if(x>2106&&x<2188&&z>403&&z<472)return winterFloor(x,z,raw)
    if(nearMemorial(x,z))return memorialGrade(x,z,raw)
    const seats=this.bridges?.seats
    const base=s&&s.trackIndex!==null?trackGrade(this,s,x,z,raw):raw
    const grade=seats?seatHeight(seats,this,x,z,base):base
    const baseHeight=s&&s.retaining!==null?retainedTerrain(this,s,x,z,grade):grade
    const full=s?.ledges?baseHeight+ledgeOffset(s.ledges,x,z):baseHeight
    const h=s?.trackIndex?approachGrade(this,x,z,full):full
    if(s&&(x>13341&&x<13370&&z>5833&&z<5866||
      x>13304&&x<13324&&z>5777&&z<5797))return lloydGrade(s,x,z,h)
    if(s&&x>5532&&x<5649&&z>5398&&z<5489)return loadingGrade(s,x,z,h)
    if(s&&x> -3686&&x< -3661&&z> -12383&&z< -12358)return hockeyGrade(s,x,z,h)
    if(s&&x> -490&&x< -479&&z> -19069&&z< -19056)return courtGrade(s,x,z,h)
    if(s&&x>3486&&x<3553&&z>4396&&z<4431)return pergolaGrade(s,x,z,h)
    if(s&&(x>3437&&x<3466&&z>4355&&z<4384||
      x>16918&&x<16924&&z>23708&&z<23716||
      x>2278&&x<2291&&z>287&&z<298))return platformGrade(s,x,z,h)
    if(s&&atSavage(x,z))return savageGrade(x,z,h)
    if(nearBoardwalk(x,z))return beachGrade(x,z,h)
    if(nearGully(x,z))return gullyGrade(x,z,h)
    if(x>1411&&x<1495&&z>74&&z<160)return whitakerGrade(x,z,h)
    if(x>1711&&x<1764&&z>65&&z<183)return officeGrade(x,z,h)
    if(x>459&&x<523&&z>5712&&z<5777)return ficklingGrade(x,z,h)
    if(x>1546&&x<1597&&z> -184&&z< -128)
      return pembridgeGrade(x,z,upperFootpath(x,z,h))
    if(silverdaleNear(x,z))return silverdaleGrade(x,z,h)
    if(s&&nearFrey(x,z))return freyGrade(x,z,h)
    if(s&&nearBaths(x,z))return bathGrade(x,z,h)
    if(s&&atPort(x,z))return quayGrade(x,z,h)
    if(x>1660&&x<1818&&z> -527&&z< -420)return quadGrade(x,z,h)
    if(x>1764&&x<1778&&z> -553&&z< -539)return libraryGrade(x,z,h)
    if(x> -2074&&x< -2055&&z> -11956&&z< -11924)return northernBank(x,z,h)
    if(s&&x> -177&&x< -44&&z< -3214&&z> -3354){
      const y=x< -79&&z> -3312?stokesPoint(x,z,h):h
      if(inReserve(x,z))return raisedReserve(x,z,y)
      if(z> -3312)return y
    }
    return z< -3329&&z> -3350?seawallBed(x,z,h):h
  }
  zone(x,z){
    const s=this.at(x,z)
    return s?s.zone[Math.floor((x-s.x)*.25)+300*Math.floor((z-s.z)*.25)]:11
  }
  canopy(x,z){
    const s=this.at(x,z)
    return s?s.cover[Math.floor((x-s.x)*.25)+300*Math.floor((z-s.z)*.25)]*.4:0
  }
  *houses(x,z,radius,overlap=false){
    // The indexed point belongs to the walking block on its right at
    // an exact sheet boundary. Keep the original sheet in the search
    // even when a revised outline has moved the centre across the seam.
    // The full sheet audit checks 10 m and 1 m of centre spill. Physical
    // outlines can reach 164 m east, 360 m west and 140 m north/south.
    const west=overlap?164:10,east=overlap?360:10
    for(const s of this.near(x+(east-west)*.5,z,radius+(east+west)*.5,radius+(overlap?140:1))){
      const list=s.houses??=buildings(s)
      const items=overlap&&radius<=1
        ?(s.lots??=lots(s)).get(Math.floor(x/32)*32768+Math.floor(z/32))||[]
        :list.length>=96&&radius<280
          ?windowItems(s,list,s.houseMasks??=bandMasks(s,list,true),x,z,radius):list
      for(const m of items){
        if(overlap?m.a>x+radius||m.b>z+radius||m.c<x-radius||m.d<z-radius:
          m.x<x-radius||m.z<z-radius||m.x>=x+radius||m.z>=z+radius)continue
        yield m
      }
    }
  }
  *trees(x,z,radius){
    for(const s of this.near(x,z,radius)){
      const list=s.trees??=plants(s)
      const items=list.length>=96&&radius<280
        ?windowItems(s,list,s.treeMasks??=bandMasks(s,list,false),x,z,radius):list
      for(const t of items){
        if(t.x<x-radius||t.z<z-radius||t.x>=x+radius||t.z>=z+radius)continue
        yield t
      }
    }
  }
  *segments(x,z,radius=14){
    const seen=radius>16?new Set():null
    const reach=seen?radius:0
    for(const s of this.near(x,z,reach)){
      const lo=Math.max(0,Math.floor((x-s.x-reach)/40))
      const hi=Math.min(29,Math.floor((x-s.x+reach)/40))
      const first=Math.max(0,Math.floor((z-s.z-reach)/40))
      const last=Math.min(29,Math.floor((z-s.z+reach)/40))
      if(!s.segments)s.segments=segments(s)
      for(let j=first;j<=last;j++)for(let i=lo;i<=hi;i++){
        for(const a of s.segments[j*30+i]){
          if(seen){
            if(seen.has(a))continue
            seen.add(a)
          }
          yield a
        }
      }
    }
  }
  roadAt(x,z,radius=15,filter=null,centre=false){
    let best=radius,road=null,t=0,d=0
    for(const a of this.segments(x,z,radius)){
      if(filter?!filter(a):a.flags&4)continue
      const pos=clamp(a.tx*(x-a.ax)+a.tz*(z-a.az),0,a.len)
      const dist=Math.hypot(x-a.ax-pos*a.tx,z-a.az-pos*a.tz)
      const metric=centre?dist:dist-a.half
      if(metric<best){best=metric;road=a;t=pos;d=dist}
    }
    if(!road)return null
    const px=road.ax+t*road.tx,pz=road.az+t*road.tz
    return {road,t,d,side:(x-px)*road.tz-(z-pz)*road.tx,x:px,z:pz}
  }
  blocked(x,z,margin=.18,include=null){
    if(atSavage(x,z)&&savageBlocked(x,z,margin))return true
    for(const m of this.houses(x,z,margin,true)){
      if(m.id===savageID)continue
      const {s,r}=m
      if(r[6]===11||r[6]===13||include&&!include(m))continue
      if(within(r[1],x-s.x,z-s.z,.1)&&!r[11]?.some(h=>within(h,x-s.x,z-s.z,.1)))return true
      if(margin>0){
        const q=r[1],u=(x-s.x)*10,v=(z-s.z)*10
        for(let i=0,j=q.length-2;i<q.length;j=i,i+=2){
          if(nearSegment(u,v,q[j],q[j+1],q[i],q[i+1])<margin*margin*100)return true
        }
      }
    }
    return false
  }
  name(x,z){
    // Prefer the signposted path we are on. In the CMJ, a motorway
    // underneath can otherwise win by its half width alone.
    const path=this.roadAt(x,z,.511,a=>a.k>=10&&a.k<=13&&a.name&&!(a.flags&6))
    if(path)return path.road.name
    const near=this.roadAt(x,z,39,a=>a.k<=10&&a.name&&!(a.flags&6))
    if(near)return near.road.name
    let name='',d=Infinity
    for(const s of this.near(x,z,250)){
      for(const [u,v,title] of s.u){
        const q=(s.x+u-x)**2+(s.z+v-z)**2
        if(q<d){name=title;d=q}
      }
    }
    return name||'Auckland'
  }
  spawn(x,z,faceAddress=false,roadName='',occupied){
    return walkingPose(this,x,z,faceAddress,roadName,occupied)
  }
}
