// Detect unpaved pedestrian and service passages between two commercial
// blocks. Geography is measured here and surface evidence checked offline
// in passage_survey.py. No pairing or obstacle searches in the renderer.
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {corners,edges} from '../../src/auckland/roofs.js'
import {commercialUse} from '../../src/auckland/architecture-retail-use.js'
import {forecourts} from '../../src/auckland/streetscape-access.js'
import {roadLayers} from '../../src/auckland/paving.js'
import {lotLines} from '../../src/auckland/streetscape-lot-lines.js'
import {measuredStems} from '../../src/auckland/vegetation-measured.js'
import {nearSegment,within} from '../../src/auckland/world.js'
import {onPad} from './shop_sites.mjs'

const {world,keys,area,get}=district()
const openings=new WeakMap()
const role=r=>commercialUse(r)?4:r[6]
const business=r=>[4,5,6].includes(role(r))
function walls(m){
  if(!openings.has(m))openings.set(m,edges(corners(m.r[1],m.s)))
  return openings.get(m)
}
// e and f face the public footway. The flanking walls a and b run
// inland from their adjacent corners. Take axes through the mean of
// both, preserving the taper and any setback between the shop rows.
function passage(m,n,e,f,a,b){
  if(f.w<4||b.w<4.5||e.nx*f.nx+e.nz*f.nz<.96||a.nx*b.nx+a.nz*b.nz>-.989)return
  const length=Math.hypot(a.nz-b.nz,b.nx-a.nx)
  const nx=(a.nz-b.nz)/length,nz=(b.nx-a.nx)/length
  if(e.nx*nx+e.nz*nz>-.97||f.nx*nx+f.nz*nz>-.97)return
  const cx=(a.x+b.u)*.5,cz=(a.z+b.v)*.5
  const u=(x,z)=>(x-cx)*nz-(z-cz)*nx,v=(x,z)=>(x-cx)*nx+(z-cz)*nz
  const xy=(t,d)=>[cx+nz*t+nx*d,cz-nx*t+nz*d]
  const lo=v(a.x,a.z),hi=v(b.u,b.v)
  const back=Math.min(v(a.u,a.v),v(b.x,b.z))
  if(Math.abs(lo)>1.2||back<4.5||back>42)return
  const rate=(u(a.u,a.v)-u(a.x,a.z))/(v(a.u,a.v)-lo)
  const side=d=>u(a.x,a.z)+(d-lo)*rate
  const other=d=>u(b.u,b.v)-(d-hi)*rate
  const span=d=>side(d)-other(d)
  if(Math.min(span(0),span(back))<1.65||Math.max(span(0),span(back))>5.6)return
  const mouth=world.roadAt(cx,cz,5,r=>[10,12,9,21].includes(r.k)&&!(r.flags&14)&&
    (r.flags>>10&3)!==2&&Math.abs(r.tx*nx+r.tz*nz)<.21,true)
  if(!mouth)return
  const q=mouth.road
  // For industrial pairs insist on a mapped service road or parking
  // aisle. A path passing two sheds does not imply a hardstand.
  if(![role(m.r),role(n.r)].includes(4)&&q.k!==9&&q.k!==21)return
  const meets=v(mouth.x,mouth.z)
  if(meets>Math.max(lo,hi)+q.half||meets< -q.half-3.1||
    Math.min(mouth.t,q.len-mouth.t)<.5*span(0))return
  const start=meets+q.half*.48
  if(back-start<4)return
  const ref=[xy(side(start)+.08,start),xy(other(start)-.08,start),
    xy(other(back)-.08,back),xy(side(back)+.08,back)]
  const radius=back*.5+8
  const [x,z]=xy(0,back*.5)
  const b0=new District(world,x-radius,z-radius,radius*2,0,1)
  const {areas}=roadLayers(b0)
  const pads=[...forecourts(world,x,z,radius)].filter(p=>!p.passage)
  const cover=(x,z)=>pads.some(p=>onPad(p,x,z))||
    areas.some(a=>a.k!==8&&within(a.p,x-a.x,z-a.z,.1)&&!a.holes?.some(h=>within(h,x-a.x,z-a.z,.1)))||
    !!world.roadAt(x,z,.03,r=>!(r.flags&6)&&r.k>=3&&(r.k<=14||r.k===21))
  const trees=[...world.trees(x,z,radius),...measuredStems(x,z,radius)]
  const fences=[...lotLines(world,x,z,radius+25,1)].filter(p=>p.k!==2||p.height)
  const step=.6
  let bare=0,worst=0
  let ground
  const width=span(back*.5)
  for(let d=Math.max(start,Math.abs(lo))+.23;d<back-.1;d+=step){
    const y=world.terrain(...xy(0,d))
    if(ground!=null)worst=Math.max(worst,Math.abs(y-ground))
    if(worst>.14)return
    ground=y
    for(const t of [-.37,0,.37]){
      const [x,z]=xy(t*span(d),d)
      if(world.blocked(x,z,.1)||Math.abs(y-world.terrain(x,z))>.28||
        trees.some(p=>(x-p.x)**2+(z-p.z)**2<.33)||
        fences.some(p=>nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<.39))return
      if(!cover(x,z))bare+=step*width/3
    }
  }
  if(bare<5.5)return
  return {id:m.id,owner:[+m.x.toFixed(2),+m.z.toFixed(2)],other:n.id,adjacent:[+n.x.toFixed(2),+n.z.toFixed(2)],k:[role(m.r),role(n.r)],
    path:q.id,kind:q.k,half:q.half,cx,cz,nx,nz,width,start,back,ref,bare,worst}
}

const seen=new Set()
for(const key of process.argv.length>2?process.argv.slice(2):keys){
  const s=get(key)
  if(!s?.b.some(business))continue
  area(s.x+600,s.z+600,795)
  for(const m of world.houses(s.x+600,s.z+600,600)){
    if(!business(m.r)||seen.has(m.id))continue
    seen.add(m.id)
    const left=walls(m)
    for(let i=0;i<left.length;i++){
      const e=left[i],a=left[(i+1)%left.length]
      if(e.w<4||a.w<4.5||e.nz*a.nx-e.nx*a.nz<.96)continue
      for(const n of world.houses(a.x,a.z,6.3,true)){
        if(m.id===n.id||!business(n.r))continue
        const right=walls(n)
        for(let j=0;j<right.length;j++){
          const f=right[j],b=right[(j+right.length-1)%right.length]
          if(Math.abs(a.x-f.x)>6.3||Math.abs(a.z-f.z)>6.3)continue
          const slot=passage(m,n,e,f,a,b)
          if(slot)console.log(JSON.stringify(slot))
        }
      }
    }
  }
}
