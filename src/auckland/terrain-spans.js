import {joinedSpans} from './terrain-span-data.js'
import {spanWays,spanPieces} from './terrain-span-geometry.js'
import {deckCorners,cornerHeight,cornerMesh} from './terrain-corners.js'
import {railSlab} from './terrain-deck-caps.js'

const key=(x,z)=>Math.floor(x/60)*32768+Math.floor(z/60)
const mix=(a,b,t)=>a+(b-a)*t
const ids=new Set(joinedSpans.flatMap(([a,b])=>[a,b]))
function add(index,k,value){
  if(!index.has(k))index.set(k,[])
  index.get(k).push(value)
}
function meet(s,sign,length){
  const side=sign===1?'sharedLeft':'sharedRight'
  s[side]=(s[side]||0)+length
}

// Some mapped carriageway widths include an adjacent pavement or
// cycle lane. These share an edge even when the polygons overlap and
// there is no unmeshed interval to fill. Keep barriers off that inner
// edge while preserving the outside edge of the footbridge.
function overlappingRails(bridges){
  for(const list of bridges.owners.values())for(const path of list){
    const p=path.route
    if(p.k<11||p.k>13||p.pink)continue
    for(const road of bridges.cells.get(key(path.x,path.z))||[]){
      const r=road.route
      if(r.k>9&&!(r.k===11&&p.k===12)||r.pink||r.id===8371382)continue
      const dot=road.tx*path.tx+road.tz*path.tz
      if(Math.abs(dot)<.963)continue
      const x=path.x-road.a.x,z=path.z-road.a.z
      const t=road.tx*x+road.tz*z,v=road.tz*x-road.tx*z
      const half=path.d*.5*Math.abs(dot)
      const length=Math.min(road.d,t+half)-Math.max(0,t-half)
      if(length<=.01)continue
      const edge=r.half+(r.k>9?.04:.25)
      if(Math.abs(v)<edge-p.half-.5||Math.abs(v)>edge+p.half+.09)continue
      const y=mix(road.a.y,road.b.y,t/road.d)
      if(Math.abs(y-(path.a.y+path.b.y)*.5)>.43)continue
      const side=Math.sign(v)
      meet(road,side,length)
      meet(path,-side*Math.sign(dot),length)
      // When the mapped roadway includes the footway, a probe just
      // outside its *outer* edge can still hit that same road. Keep
      // the longest supporting overlap and the corresponding rim.
      if(!p.ramp&&r.k<=9&&Math.abs(v)+p.half+.04>=edge-.157&&
        length>Math.max(path.d*.29,path.rim?.length||0)){
        path.rim={side:side*Math.sign(dot),road:r,length}
      }
    }
  }
}

// Profiles use the adjacent vertices themselves. There are no separate
// samples to round or resnap at chunk boundaries. Both levels of an
// overpass remain independently selectable after closing the upper slab.
export function joinDecks(bridges){
  const ways=spanWays(bridges,ids)
  overlappingRails(bridges)
  const owners=new Map(),cells=new Map()
  for(const row of joinedSpans){
    const sections=spanPieces(ways,row)
    for(const s of sections){
      const {a,b,p,q,tx,tz,nx,nz,side,other}=s
      // The full Symonds Street box also replaces the old infill
      // between individual carriageway and crossing centre lines.
      if(a.route.symonds||b.route.symonds||a.route.gully||b.route.gully||a.route.estuary||b.route.estuary)continue
      if(a.route.pakuranga||b.route.pakuranga)continue
      s.kind=row[5]
      s.start=s===sections[0]
      s.end=s===sections.at(-1)
      const u=(p.u+q.u)*.5,v=(p.l+p.r+q.l+q.r)*.25
      const x=u*tx+v*nx,z=u*tz+v*nz
      const r=.5*(q.u-p.u)+Math.max(p.w,q.w)+Math.abs(q.l-p.l)+.1
      meet(a,side,q.u-p.u)
      meet(b,other,q.u-p.u)
      add(owners,key(x,z),s)
      for(let i=Math.floor((x-r)/60);i<=Math.floor((x+r)/60);i++)
        for(let j=Math.floor((z-r)/60);j<=Math.floor((z+r)/60);j++)add(cells,i*32768+j,s)
    }
  }
  const corners=deckCorners(ways)
  for(const s of corners){
    for(let i=Math.floor((s.x-5)/60);i<=Math.floor((s.x+5)/60);i++)
      for(let j=Math.floor((s.z-5)/60);j<=Math.floor((s.z+5)/60);j++)add(cells,i*32768+j,s)
  }
  return {owners,cells,corners}
}

const verge=w=>Math.max(0,Math.min(w*.69,w-1.27))
const island=(w,high)=>Math.max(0,Math.min(high?.251:.823,w*.5-.146))
const kerb=(w,high)=>(high?.76:.125)*Math.min(1,w/.66)
// The cycleways and public footways share their walking surface (4).
// Retain a solid barrier where an adjacent bus lane or private access
// has its own grade (5). Both sides meet the actual surveyed edge.
const divider=w=>Math.min(.255,w*.423)
const crest=(h,y)=>.5*(h+y)+Math.min(1.014,.832+.5*Math.abs(h-y))
export function spanAt(list,x,z,ground,prior,best,preferred,ceiling=null){
  if(!list)return best
  for(const s of list){
    if(s.corner){
      if(preferred&&s.route.id!==preferred.id&&s.route.name!==preferred.name)continue
      const y=cornerHeight(s,x,z)
      if(y==null||(ceiling!=null?y-.052<ground||y-.052>ceiling:y<ground-.39)||best&&best.height>y-.28)continue
      if(prior!=null&&Math.abs(y-prior)>1.04&&Math.abs(ground-prior)<Math.abs(y-prior))continue
      best={height:y-.052,route:s.route,off:0,radius:3,dist:0,span:true}
      continue
    }
    const {p,q,kind}=s
    const u=x*s.tx+z*s.tz
    if(u<p.u||u>q.u)continue
    const t=(u-p.u)/(q.u-p.u)
    const across=x*s.nx+z*s.nz-mix(p.l,q.l,t),w=mix(p.w,q.w,t)
    if(across<0||across>w||w<1e-7)continue
    const h=mix(p.h,q.h,t),y=mix(p.y,q.y,t),high=kind===2
    const path=kind===3&&across>=mix(verge(p.w),verge(q.w),t)
    const route=(path||kind!==3&&across>w*.5?s.b:s.a).route
    if(preferred&&route.id!==preferred.id&&!(route.name&&route.name===preferred.name))continue
    let level=kind===3?path?y:h:mix(h,y,across/w)
    if((kind===1||high)&&Math.abs(across-w*.5)<=island(w,high))level+=kerb(w,high)
    if(kind===5)level=Math.abs(across-w*.5)<divider(w)?crest(h,y):across<w*.5?h:y
    if(ceiling!=null?level-.052<ground||level-.052>ceiling:level<ground-.39)continue
    if(prior!=null){
      const delta=Math.abs(level-prior)
      if(delta>1.04&&Math.abs(ground-prior)<delta)continue
      if(best&&Math.abs(best.height+.052-prior)<delta-.28)continue
    }else if(best&&best.height>level+.12)continue
    best={height:level-.052,route,off:across-w*.5,radius:w*.5,dist:u-p.u,span:true}
  }
  return best
}

export function spanMeshes(b){
  const decks=b.region.bridges?.decks
  if(!decks)return
  for(const s of decks.corners)if(b.covers(s.x,s.z))cornerMesh(b,s)
  const list=decks.owners.get(key(b.cx,b.cz))
  if(!list)return
  for(const s of list){
    const {p,q,kind,tx,tz,nx,nz}=s
    const pos=(a,v,y)=>[tx*a.u+nx*v,y,tz*a.u+nz*v]
    const slab=railSlab(s.a.route.id)||(kind>=4?.287:Math.min(1.45,.27+s.a.route.half*.161))
    const other=kind>=3?.287:railSlab(s.b.route.id)||Math.min(1.45,.27+s.b.route.half*.161)
    const high=kind===2
    const profile=a=>{
      const point=(d,y)=>pos(a,a.l+d,y)
      const row=[point(0,a.h-slab),point(0,a.h)]
      if(kind===3){
        // A paved shoulder and an independent, surveyed pavement level.
        const edge=verge(a.w)
        row.push(point(edge,a.h),point(edge,a.y))
      }else if(kind===5){
        const m=divider(a.w),u=a.w*.5-m,v=a.w*.5+m,top=crest(a.h,a.y)
        row.push(point(u,a.h),point(u+m*.43,top),point(v-m*.43,top),point(v,a.y))
      }else if(kind===1||high){
        const m=island(a.w,high),rise=kerb(a.w,high)
        const u=a.w*.5-m,v=a.w*.5+m
        const y=mix(a.h,a.y,u/Math.max(.0001,a.w)),z=mix(a.h,a.y,v/Math.max(.0001,a.w))
        const bevel=high?m*.49:Math.min(.023,m*.1)
        row.push(point(u,y),point(u+bevel,y+rise),point(v-bevel,z+rise),point(v,z))
      }
      row.push(point(a.w,a.y),point(a.w,a.y-other))
      return row
    }
    const l=profile(p),r=profile(q),n=l.length-1
    const strip=(i,j,id,col,pitch,shade=1)=>{
      const a=l[i],c=r[i],d=r[j],e=l[j]
      const order=s.side<0?[a,e,d,c]:[a,c,d,e]
      const uv=order.flatMap(v=>[(v[0]*nx+v[2]*nz)/pitch,(v[0]*tx+v[2]*tz)/pitch])
      const tint=shade===1?null:[shade,shade,shade,shade]
      b.face(id,col,...order,uv,tint)
    }
    strip(n,0,'plaster',0x686764,2.8,.72)
    if(kind===4||kind===5&&s.a.route.k===12)strip(1,2,'path',0xe7e4dd,2.8)
    else if(kind!==3||verge(p.w)>0||verge(q.w)>0)strip(1,2,'road',0xe7e6df,4.65)
    if(kind===3){
      strip(2,3,'kerb',0x97928a,2.8,.67)
      strip(3,4,'path',0xe7e4dd,2.8)
    }else if(kind&&kind!==4){
      strip(2,3,'pierFace',0xada69c,2.4,.78)
      strip(3,4,'path',0xc6bfb1,2.8)
      strip(4,5,'pierFace',0xada69c,2.4,.78)
      if(kind===5)strip(5,6,'path',0xe7e4dd,2.8)
      else strip(5,6,'road',0xe7e6df,4.65)
    }
    if(s.start)b.face('kerb',0x948f85,l[0],l[1],l[n-1],l[n])
    if(s.end)b.face('kerb',0x948f85,r[0],r[1],r[n-1],r[n])
    if(kind===1||high||kind===5){
      if(s.start)b.face('kerb',0x9c968d,l[2],l[3],l[4],l[5])
      if(s.end)b.face('kerb',0x9c968d,r[2],r[3],r[4],r[5])
    }
  }
}
