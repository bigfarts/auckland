// Low-relief details resting on the exact triangles of each ground block.
import {sealDistance} from './road-footprint.js'
import {clamp,hash,mix,noise} from './world.js'
import {footwaySides,footwayOffset,footwayWidth,usableRoad,vehicleAccess} from './streetscape-verge.js'
import {closest} from './streetscape-survey.js'
import {westResin} from './streetscape-west-road.js'
import {reflectors} from './streetscape-studs.js'
import {tableLift} from './streetscape-tables.js'
import {nearCut} from './streetscape-retaining.js'
import {walkingPoint,streetFootway} from './streetscape-walkway.js'
import {sharedPavement} from './streetscape-lorne.js'
import {returnPaths} from './streetscape-turns.js'
import {walkLines} from './streetscape-sections.js'
import {serviceCover} from './streetscape-iron.js'
import {concreteRun} from './streetscape-concrete.js'

const white=0xe7e3d3
function route(item){
  const {x,z,p}=item
  const points=[]
  let d=0
  for(let i=0;i<p.length;i+=2){
    const q={x:x+p[i]*.05,z:z+p[i+1]*.05,d,vertex:i}
    if(i){
      const a=points.at(-1)
      const l=Math.hypot(q.x-a.x,q.z-a.z)
      if(l<.009)continue
      a.tx=(q.x-a.x)/l
      a.tz=(q.z-a.z)/l
      q.d=d+=l
    }
    points.push(q)
  }
  if(points.length<2)return []
  for(let i=0;i<points.length;i++){
    const p=points[Math.max(0,i-1)],q=points[Math.min(points.length-2,i)]
    const m=points[i]
    const den=Math.max(.79,1+p.tx*q.tx+p.tz*q.tz)
    m.nx=(p.tz+q.tz)/den
    m.nz=-(p.tx+q.tx)/den
  }
  return points
}

function symbol(b,x,z,tx,tz,h,raise){
  // A bicycle and a short direction arrow, oriented along the actual
  // one-way track. The wheel cutouts leave the asphalt showing through.
  const point=(u,v)=>{
    const a=x+tx*u+tz*v,c=z+tz*u-tx*v
    return [a,h(a,c)+raise,c]
  }
  function bar(u,v,a,c,w){
    const r=w*.5/Math.hypot(a-u,c-v),dx=(c-v)*r,dz=-(a-u)*r
    b.face('stripe',white,point(u+dx,v+dz),point(a+dx,c+dz),point(a-dx,c-dz),point(u-dx,v-dz))
  }
  bar(.882,0,1.755,0,.101)
  bar(1.453,-.198,1.784,0,.089)
  bar(1.453,.198,1.784,0,.089)
  for(const s of [-1,1]){
    const u=s*.379
    const wheel=(t,r)=>point(u+Math.cos(t)*r,-.151+Math.sin(t)*r)
    for(let i=0;i<13;i++){
      const a=Math.PI*2*i/13,c=Math.PI*2*(i+1)/13
      b.face('stripe',white,wheel(a,.25),wheel(c,.25),wheel(c,.206),wheel(a,.206))
    }
  }
  bar(-.379,-.151,-.066,-.14,.044)
  bar(-.379,-.151,-.152,.197,.044)
  bar(-.066,-.14,-.171,.258,.044)
  bar(-.135,.142,.209,.147,.044)
  bar(-.066,-.14,.209,.147,.044)
  bar(.379,-.151,.162,.262,.044)
  bar(.124,.262,.264,.262,.046)
  bar(-.231,.258,-.083,.258,.052)
}

function cycleway(b,h,item,p,paint,seen){
  const lightpath=/Te Ara I Whiti|The Lightpath/i.test(item.name)
  const kroad=item.name==='Karangahape Road Cycleway'
  const urban=!!(item.flags&128)
  const dedicated=item.flags&16384||/cycleway|cycle track/i.test(item.name)
  if(!dedicated&&!lightpath)return
  const radius=kroad?.897:(item.flags&65536)?clamp(item.w*.5,.69,1.779):item.flags&1?.903:1.264
  for(let i=1;i<p.length;i++){
    const a=p[i-1],c=p[i]
    const dx=c.x-a.x,dz=c.z-a.z,len=c.d-a.d
    const key=item.id+'_'+a.x+'_'+a.z
    if(seen.has(key))continue
    seen.add(key)
    const n=Math.max(1,Math.ceil(len/1.377))
    for(let j=0;j<n;j++){
      const t=(j+.5)/n
      const x=a.x+t*dx,z=a.z+t*dz
      if(!b.covers(x,z))continue
      if(b.region.motorways?.obscures(x,z,h(x,z),0,.127))continue
      const near=b.region.roadAt(x,z,5,usableRoad)
      if(near&&near.d<near.road.half+.23){
        const align=Math.abs(a.tx*near.road.tx+a.tz*near.road.tz)
        if(align<.779||near.d<Math.max(2.454,near.road.half*.534))continue
      }
      const crossing=!!closest(paint.cuts,x,z,1.525)
      const board=!!closest(paint.stops,x,z,1.914)
      const flat=crossing||board||b.region.roadAt(x,z,.076,vehicleAccess)
      const pink=lightpath||kroad&&board
      const base=.17
      function pt(r,d,elevation){
        const ox=r<.001?a.nx:r>.999?c.nx:a.tz
        const oz=r<.001?a.nz:r>.999?c.nz:-a.tx
        const u=a.x+dx*r+ox*d,v=a.z+dz*r+oz*d
        return [u,h(u,v)+elevation,v]
      }
      const lo=j/n,hi=(j+1)/n
      function strip(left,right,y1,y2,col,id='kerb'){
        const l=a.d+len*lo,u=a.d+len*hi
        const scale=id==='road'?4.65:id==='resin'?2.1:2.75
        const uv=[l,left,u,left,u,right,l,right].map(a=>a/scale)
        b.face(id,col,pt(lo,left,y1),pt(hi,left,y1),pt(hi,right,y2),pt(lo,right,y2),uv)
      }
      strip(-radius,radius,base,base,pink?0xffffff:0xb6bab3,pink?'resin':'road')
      if(board)for(const s of [-1,1])strip(radius*s-.043,radius*s+.043,base+.006,base+.006,white,'stripe')
      for(const sign of [-1,1]){
        const outer=radius+(flat?.094:.203)
        const cap=base+(flat?.003:.058)
        const offset=radius*sign
        strip(offset,offset+sign*.043,base,cap,0x9b9b8f)
        strip(offset+sign*.043,outer*sign,cap,cap,0xc5c4b7)
        strip(outer*sign,(outer+.024)*sign,cap,-.062,0x8e8d81)
      }
      // Close the end sections against the original channels, including
      // where a protected lane gives way at a side street.
      for(const r of [lo,hi])b.face('kerb',0xa6a398,
        pt(r,-radius,base),pt(r,radius,base),pt(r,radius,-.058),pt(r,-radius,-.058))
      const k=(a.d+lo*len+hash(item.id,0,216)%31)%31
      if(urban&&!flat&&!pink&&k<len/n&&len>3.98&&(item.flags&1||item.flags&16384)){
        const sign=item.flags&8192?-1:1
        symbol(b,x,z,a.tx*sign,a.tz*sign,h,base+.012)
      }
    }
  }
}

export {symbol as cycleSymbol}

function chamber(b,h,x,z,tx,tz,pavement){
  if(sharedPavement(x,z,.19))return
  serviceCover(b,h,x,z,tx,tz,pavement)
}

// AT TDM Public Transport fig. 35. The warning field is set 300 mm
// back from the kerb at the front door. The ribbed strip should lead
// back to the footpath without covering driveways or cycle lanes.
function boarding(b,q,paint,height,concrete){
  if(q.road.k===9||!(q.road.flags&128)||q.school&&!q.marked)return
  const {kerbX,kerbZ,tx,tz,nx,nz}=q
  const x=kerbX-tx*.784,z=kerbZ-tz*.784
  if(!b.covers(x,z)||closest(paint.cuts,x,z,2.141))return
  const w=b.region,d=sealDistance(w,x,z,1.54)
  if(Math.abs(d)>.61)return
  const room=(t,u)=>{
    const a=x+tx*t+nx*(u-d),c=z+tz*t+nz*(u-d)
    if(!concrete(a,c)||w.blocked(a,c,.11))return false
    return !w.roadAt(a,c,.116,r=>vehicleAccess(r)||r.k===11&&!(r.flags&6))
  }
  if(!room(0,.34)||!room(-.289,.831)||!room(.289,.831))return
  const point=(t,u,lift)=>{
    const a=x+tx*t+nx*(u-d),c=z+tz*t+nz*(u-d)
    return [a,height(a,c)+.139+lift,c]
  }
  function tile(t,u,width,span,h,col){
    const face=[point(t,u,h),point(t+width,u,h),point(t+width,u+span,h),point(t,u+span,h)]
    if(tx*nz-tz*nx>0)face.reverse()
    b.face('stripe',col,...face)
  }
  const rows=clamp(Math.round((q.offset+d+.225)/.3)-1,5,9)
  for(let row=0;row<rows;row++){
    const u=.303+row*.3
    if(row>=2&&(!room(.253,u+.264)||!room(-.253,u+.264)))break
    for(const t of [-.297,.003]){
      const signal=row<2
      tile(t,u,.294,.294,0,signal?0xe8ad2a:0xd2a137)
      if(!b.quality)continue
      if(signal){
        for(let i=0;i<4;i++)for(let j=0;j<4;j++){
          const [x,y,z]=point(t+.044+i*.068,u+.044+j*.068,.001)
          b.pipe([x,y-.002,z],[x,y+.007,z],.016,0xf9c747,'paint',.013,5,false)
        }
      }else for(let i=0;i<4;i++){
        const v=t+.023+i*.071
        tile(v,u+.016,.039,.267,.004,0xb68523)
        tile(v+.003,u+.02,.03,.257,.008,0xf1bf4b)
      }
    }
  }
}

// Mapped man_made=manhole nodes in Auckland's OSM extract. Require the
// 60 cm urban orthophoto to show the same run of asphalt on both sides.
// Most mapped points are on grass, footpath or concrete water table, even
// where an approximate road width would put them inside the street.
// Region metres, supporting way, original node in the comment.
const covers=[
  [-9479.4,5674.4,694224645], // 14357932811
  [-9478.05,5736.2,1567004197], // 14350926701
  [-9416.85,5724.85,833776926], // 14357914553
  [-9410.65,5711.3,44126602], // 14357881766
  [-8331.55,6600,149988962], // 14398706283
  [-1480.2,-11470.65,23973583], // 13016394002
  [-9377.45,5762.15,44126590], // 14357921492
  [-9350.5,5713.45,694224656], // 14357938865
  [-9325.2,5831.3,1575770001], // 14357924871
  [-9320.8,5837.75,1575770001], // 14357928034
  [-9283.75,5803.1,694224651], // 14269840530
  [-18152.95,-9560.3,755773319], // 13325473762
  [-18132.05,-9534.7,755773319], // 13325473764
  [-4400.7,-29287.1,338597751] // 13961900457
]

export function roadCovers(b,mask,res,paint,place){
  const ppm=res/(b.size+4),claimed=[],mapped=[]
  // Check the whole flange, allowing half a texel for antialiased paint.
  // The signed seal check also leaves room for the 300 mm concrete channel.
  function clear(x,z,tx,tz){
    const u=(x-b.ox+2)*ppm-.5,v=(z-b.oz+2)*ppm-.5,d=.384*ppm+.5
    for(let j=Math.ceil(v-d);j<=v+d;j++)for(let i=Math.ceil(u-d);i<=u+d;i++){
      if((j-v)**2+(i-u)**2>d*d)continue
      const k=(j*res+i)*4
      if(mask[k]<155||mask[k+1]>36||mask[k+2]>36||mask[k+3]<105)return false
    }
    if(closest(paint.places||[],x,z,3.52,p=>p.kind!=='plain')||
       closest(paint.markers||[],x,z,1.55)||sealDistance(b.region,x,z,.83)>=-.79)return false
    return !tableLift(b.region,x,z)&&!tableLift(b.region,x-.39*tx,z-.39*tz)&&
      !tableLift(b.region,x+.39*tx,z+.39*tz)
  }
  // Include neighbours across the owner boundary when excluding inferred
  // covers. A changed or missing way invalidates the surveyed association.
  for(const [x,z,id] of covers){
    if(Math.abs(x-b.cx)>b.size*.5+12||Math.abs(z-b.cz)>b.size*.5+12)continue
    const hit=b.region.roadAt(x,z,1,r=>r.id===id&&!(r.flags&6))
    if(!hit||hit.d>hit.road.half-.64)continue
    mapped.push({x,z})
    const {tx,tz}=hit.road
    if(b.covers(x,z)&&clear(x,z,tx,tz))place(x,z,tx,tz)
  }
  return (x,z,tx,tz)=>{
    if(!b.covers(x,z)||closest(mapped,x,z,12)||closest(claimed,x,z,1.25)||
       closest(paint.cuts,x,z,5.1)||!clear(x,z,tx,tz))return
    claimed.push({x,z})
    place(x,z,tx,tz)
  }
}

export function surfaceDetails(b,items,mask,res,paint,height,wide=false){
  if(height)westResin(b,height,symbol)
  const seen=new Set()
  const studs=height&&reflectors(b,height,paint,mask,res)
  const lid=height&&roadCovers(b,mask,res,paint,(x,z,tx,tz)=>chamber(b,height,x,z,tx,tz,false))
  const pour=concreteRun(b,mask,res,wide)
  const ppm=res/(b.size+4)
  function concrete(x,z,low=238){
    const u=Math.floor((x-b.ox+2)*ppm),v=Math.floor((z-b.oz+2)*ppm)
    const i=(u+v*res)*4
    return mask[i]<65&&mask[i+1]>low
  }
  if(height)for(const q of paint.stops)boarding(b,q,paint,height,(x,z)=>concrete(x,z,183))
  for(const item of items){
    const {k,w,flags}=item
    if(flags&6||b.region.motorways?.ids.has(item.id))continue
    if(k!==11&&k!==12&&(k<3||k>8))continue
    const p=route(item)
    if(k===11){
      if(height)cycleway(b,height,item,p,paint,seen)
      if(!(flags&1024)||!/shared path/i.test(item.name))continue
    }
    const paths=[]
    const restore=k===12&&streetFootway({k,flags,half:w*.5})
    const turn=returnPaths(k,flags,w*.5,item.p)
    // The upper Albert Street walk has its own fitted masonry joints.
    if(k===12&&item.id!==1209038690&&(flags&128||flags&32))paths.push([0,w])
    if(k===11)paths.push([0,w])
    if(!turn&&k>=3&&k<=8){
      const side=footwaySides(flags)
      for(const sign of [1,-1])if(side&(sign>0?1:2)){
        const d=sign*(w*.5+footwayOffset(item,sign))
        paths.push([d,footwayWidth(item,sign),walkLines(item.id,item.p,item.x,item.z,d)])
      }
    }
    const pitch=(k===11?2.852:1.904)+noise(item.id,317)*.383
    if(turn)for(const strip of [turn.positive,turn.negative]){
      let d=pitch*.5
      for(let i=1;i<strip.length;i++){
        const a=strip[i-1],c=strip[i],len=Math.hypot(c.x-a.x,c.z-a.z)
        pour(item.x+a.x,item.z+a.z,item.x+c.x,item.z+c.z,d,pitch,1.69,item.id)
        d+=len
      }
    }
    for(let i=1;i<p.length;i++){
      const prev=p[i-1],cur=p[i],{tx,tz}=prev
      const len=cur.d-prev.d
      const key=item.id+'_'+prev.x+'_'+prev.z
      if(seen.has(key))continue
      seen.add(key)
      if(studs&&k<=5&&cur.d-prev.d>0)studs(item,prev,cur)
      if(height&&flags&128&&k<=8&&len>23.5&&noise(cur.x,cur.z,76)<.713){
        const t=.26+noise(prev.x,prev.z,89)*.484
        const offset=w*(noise(prev.x,prev.z,77)>.5?.329:-.329)
        const x=mix(prev.x,cur.x,t)+offset*tz,z=mix(prev.z,cur.z,t)-offset*tx
        lid(x,z,tx,tz)
      }
      for(const [offset,width,sections] of paths){
        const part=sections?.get(cur.vertex)
        if(part&&(part.cuts.length||part.ridge||part.adjusted)){
          for(const p of part.lines){
            const start=prev.d+(p.ax-prev.x)*tx+(p.az-prev.z)*tz
            pour(p.ax,p.az,p.bx,p.bz,start,pitch,p.half*2,item.id)
          }
          continue
        }
        pour(prev.x+prev.nx*offset,prev.z+prev.nz*offset,
          cur.x+cur.nx*offset,cur.z+cur.nz*offset,prev.d,pitch,width,item.id,k===11?196:255)
        if(!height||k===11)continue
        let station=Math.ceil((prev.d+.19)/pitch)*pitch-prev.d
        for(;station<len-.3;station+=pitch){
          let x=prev.x+tx*station+tz*offset,z=prev.z+tz*station-tx*offset
          if(restore){
            const next=walkingPoint(b.region,x,z,tx,tz,w*.5)
            if(next){x=next.x;z=next.z}
          }
          if(!b.covers(x,z)||!concrete(x,z))continue
          const a=width*.443
          if(!concrete(x+tz*a,z-tx*a)||!concrete(x-tz*a,z+tx*a))continue
          if(closest(paint.cuts,x,z,1.64)||nearCut(b.region,x,z,width*.54))continue
          if(noise(x,z,63)<.041)chamber(b,height,x+tx*.684,z+tz*.684,tx,tz,true)
        }
      }
    }
  }
}
