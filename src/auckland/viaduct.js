import {clamp,mix,noise} from './world.js'
import {gantry} from './gantries.js'
import {forkPhase} from './streetscape-ramps.js'
import {pierOnTrack} from './terrain-rail.js'
import {railSlab} from './terrain-deck-caps.js'
import {junctionRamp} from './streetscape-junction-cut.js'
import {hasPortal} from './streetscape-portals.js'
import {V} from '../mesh.js'
function at(p,r=0,h=0){
  const extent=r<0?p.right:p.left
  const adjust=p.blend?.[r<0?0:1]||0
  return [p.x+p.nx*r,p.y+.052+p.bank*r+h+adjust*clamp(Math.abs(r)/extent,0,1),p.z+p.nz*r]
}
const edge=(p,k)=>k<0?-p.right:p.left
const openSide=(a,c,k)=>!!(k<0?a.goreR||c.goreR:a.goreL||c.goreL)
function point(a,b,t){
  const p={}
  for(const key of ['x','z','y','nx','nz','bank','right','left','half','lane','len'])p[key]=mix(a[key],b[key],t)
  return p
}
function traverse(a,b,step,offset,draw){
  for(let s=Math.ceil((a.len-offset)/step)*step+offset;s<b.len-.0001;s+=step){
    if(s<a.len-.0001)continue
    draw(point(a,b,(s-a.len)/(b.len-a.len)),Math.round((s-offset)/step))
  }
}
function asphalt(b,a,c,covered){
  const mesh=b.batch('motorway')
  const chain=mesh.chain??=[]
  const right=-a.right,farR=-c.right,left=a.left,farL=c.left
  const uv=[right,a.len,farR,c.len,farL,c.len,left,a.len].map(x=>x/4.65)
  const shade=(covered?.327:1)
  const ny=(c.y-a.y)/Math.max(.1,c.len-a.len)
  const normal=p=>V(ny*p.nz-p.bank*p.nx,1,-ny*p.nx-p.bank*p.nz).normalize()
  const u=normal(a),v=normal(c)
  b.face('motorway',0xfafafa,at(a,right),at(c,farR),at(c,farL),at(a,left),uv,[shade,shade,shade,shade],[u,v,v,u])
  const lining=mesh.lining??=[],kerbs=mesh.kerbs??=[]
  for(const p of [a,c,c,a]){
    chain.push(forkPhase(p,0),forkPhase(p,1))
    lining.push(p.half,p.lane,p.inkR,p.inkL)
    kerbs.push(p.right,p.left,p.goreR,p.goreL)
  }
}
function concrete(b,a,c){
  const u=a.len/2.38,v=c.len/2.38
  // Longitudinally continuous swept concrete, including the stepped
  // base and battered face of a concrete median barrier.
  return (side,l,h,r,d,col,lo=1,hi=1,id='pierFace')=>{
    const f=edge(a,side),g=edge(c,side)
    const k=Math.hypot(h-d,r-l)/2.38
    const pp=(p,e,t,y)=>at(p,e+t*side,y)
    b.face(id,col,pp(a,f,l,h),pp(c,g,l,h),pp(c,g,r,d),pp(a,f,r,d),
      [u,h/2.38,v,h/2.38,v,h/2.38+k,u,h/2.38+k],[lo,lo,hi,hi])
  }
}
function bufferEnd(b,p,r,grade){
  // Deformable cushion at the leading nose. A dark concertina section
  // sits between two closed, scalloped cheeks and an end target.
  const pos=at(p,r,.09)
  b.at(...pos,Math.atan2(p.nz,-p.nx),()=>{
    b.box(0,.071,1.27,.813,.104,3.47,0x4e4b46)
    b.box(0,.431,1.406,.719,.551,3.156,0x504e47)
    b.box(0,.425,2.976,.756,.779,.411,0xd1a322)
    b.box(0,.829,2.988,.811,.058,.447,0xe8b72d)
    if(b.level!==2){
      b.box(0,.407,3.186,.7,.709,.038,0x2b2b24)
      for(const side of [-1,1]){
        for(const y of [.075,.401]){
          const bottom=p.nose?.025:.291,top=p.nose?.291:.025
          b.line(side*.336,y+bottom,3.216,0,y+top,3.216,.111,.022,0xf3c429)
        }
        for(let i=0;i<5;i++){
          const x=side*(.388-i*.018),z=.138+i*.562
          b.box(x,.428,z,.079,.568,.519,0xb4ad9e,'metal')
          for(const h of [.242,.538])b.box(x+side*.035,h,z,.062,.107,.533,0x7c7973)
        }
        b.box(.404*side,.621,2.972,.028,.091,.328,0xc3bba5)
      }
    }
  },Math.atan(grade))
}
function barrier(b,seg,sign,section,flyover){
  const {a,b:c,route}=seg
  const mask=sign<0?1:2
  if(!(a.wall&mask&&c.wall&mask))return
  const outside=sign===1
  const rural=!(route.flags&128)&&Math.hypot(a.x-620,a.z-700)>3600
  const beam=!flyover&&(outside||route.flags&16)&&rural
  const detail=b.level===0
  const two=b.level===2
  if(beam){
    section(sign,-.204,.526,-.194,.817,0xb3b4ad,.714,1,'far')
    if(!two){
      section(sign,-.194,.818,-.061,.817,0xc9c9c1,.89,1,'far')
      section(sign,-.21,.638,-.216,.724,0x656c6c,.8,1,'far')
      if(detail)section(sign,-.216,.724,-.194,.755,0xd6d5d3,.773,1,'far')
    }
    traverse(a,c,2.54,0,p=>b.line(...at(p,edge(p,sign)-sign*.087,-.29),
      ...at(p,edge(p,sign)-sign*.087,.801),.118,.11,0x7e7f75))
  }else{
    const tint=noise(Math.floor(a.len/3.12),route.id)<.48?0xb4aea1:0xbab6aa
    const h=flyover?.964:.84
    const fw=b.region.motorways
    const back=seg.first?null:fw.station(route.first+seg.i-2)
    const ahead=seg.last?null:fw.station(route.first+seg.i+1)
    // Close both transitions even when the adjacent block is in a
    // different detail tier. Never cap a continuing run every 60 m.
    for(const [p,other] of [[a,back],[c,ahead]]){
      if(other?.wall&mask)continue
      const r=edge(p,sign)
      const end=(x,y)=>at(p,r+sign*x,y)
      b.face('pierFace',tint,end(-.529,.142),end(.011,.142),end(.011,-.059),end(-.529,-.059))
      b.face('pierFace',tint,end(-.529,.142),end(.011,.142),end(.011,h),end(-.226,h))
      if(p===a&&back&&sign===-1&&back.goreR>.48&&p.right-p.half>1.)
        bufferEnd(b,p,r+.041,(c.y-a.y)/seg.d)
    }
    if(two)section(sign,-.468,-.046,-.222,h,tint,.552,1)
    else{
      section(sign,-.529,-.06,-.528,.142,0x817d72,.418,.82)
      section(sign,-.528,.142,-.258,.45,tint,.776,.88)
      section(sign,-.258,.45,-.226,h,tint,.78,.985)
      if(detail) section(sign,-.228,h-.039,-.199,h,0xd1cdc4,.96,1)
    }
    section(sign,-.222,h,.012,h,0xc4c1b7)
    section(sign,.012,h,0,-.066,0xaea99d,1,.748)
    if(detail){
      traverse(a,c,3.13,.017,p=>{
        const r=edge(p,sign)
        b.line(...at(p,r-.219*sign,.468),...at(p,r-.22*sign,h),.016,.028,0x56534d)
        b.line(...at(p,r-.223*sign,h+.001),...at(p,r,h+.001),.018,.018,0x5d5851)
      })
      traverse(a,c,15.65,.67,p=>{
        const r=edge(p,sign)
        b.line(...at(p,r-.224*sign,h+.031),...at(p,r-.018*sign,h+.031),.079,.119,0x5e5f55)
        const a=at(p,r-.12*sign,h+.113)
        b.box(...a,.109,.112,.102,outside?0x942e24:0xe2b638)
      })
    }
  }
}
function foundation(b,seg,section,slab){
  const {a,b:c,route}=seg
  const plate=railSlab(route.id)
  if(plate)slab=plate
  const u=a.len/3,v=c.len/3
  b.face('pierFace',0x6e6b61,at(a,a.left,-slab),at(c,c.left,-slab),at(c,-c.right,-slab),at(a,-a.right,-slab),
    [u,a.left/3,v,c.left/3,v,-c.right/3,u,-a.right/3])
  for(const sign of [-1,1]){
    if(openSide(a,c,sign))continue
    section(sign,.01,.008,.01,-.389,0xb8b3a6,.976,.732)
    section(sign,.01,-.389,-.313,-slab,0x878378,.68,.378)
    if(b.level!==2)section(sign,.051,-.192,.051,-.263,0xb4b2a8)
  }
  if(b.level<2&&!plate){
    const count=Math.max(2,Math.round((a.right+a.left)/2.32))
    for(let i=0;i<count;i++){
      const fraction=(i+.5)/count
      const p=at(a,mix(-a.right,a.left,fraction),-slab)
      const q=at(c,mix(-c.right,c.left,fraction),-slab)
      b.line(...p,...q,.371,.316,0x7a786c,'plaster')
      if(!b.level)b.line(p[0],p[1]-.208,p[2],q[0],q[1]-.208,q[2],.13,.626,0x817f75,'plaster')
    }
  }
  if(hasPortal(route.id,seg.i))return
  traverse(a,c,35.88,14.1,p=>{
    const land=b.ground(p.x,p.z)
    const height=p.y-land
    if(height<slab+.81)return
    const base=p.y-slab
    const radius=clamp(.56+.0193*height+.053*route.lanes,.65,1.139)
    const shoulder=Math.min(p.left,p.right)
    // Try a single centre pier, then an eccentric column in a free
    // strip of land. No column is allowed in the path of a lower road.
    for(const r of [0,.45*shoulder,-.45*shoulder,.777*shoulder,-.777*shoulder]){
      const x=p.x+p.nx*r,z=p.z+p.nz*r
      const foot=b.ground(x,z)
      if(b.region.motorways.obscures(x,z,foot,base-foot,radius+.55,route))continue
      if(pierOnTrack(b.region,x,z,foot-.42,base,radius*1.721))continue
      const low=b.region.roadAt(x,z,radius+.763,q=>q.k>2&&q.k<15&&!(q.flags&6)&&q.id!==route.id)
      if(low)continue
      const head=base-.835
      if(foot+.2>head)continue
      const col=0x938e80
      b.pipe([x,foot-.42,z],[x,head,z],radius,col,'pierFace',radius*1.065,b.level?10:19)
      b.pipe([x,head-1.066,z],[x,head+.105,z],radius*1.053,0xa69f8e,'pierFace',radius*1.721,b.level?10:19)
      b.line(...at(p,-p.right*.845,-slab-.448),...at(p,p.left*.845,-slab-.448),.876,radius*2.811,0x9c978a,'pierFace')
      if(b.level===0){
        for(let y=foot+.62;y<head-.767;y+=1.28)b.pipe([x,y,z],[x,y+.024,z],radius*1.07,0x777261,'pierFace',radius*1.07,16,false)
        for(const t of [-.64,0,.64]){
          b.line(...at(p,t*shoulder-.308,-slab),...at(p,t*shoulder+.308,-slab),.21,1.06,0x4d4c44)
        }
      }
      break
    }
  })
}
function reversibleBarrier(b,a,c){
  const bottom=0xa6a296
  // The movable barrier continues through the two four-lane approaches
  // to the point where the directional carriageways split again.
  traverse(a,c,1.037,.519,(p,i)=>{
    const yaw=Math.atan2(p.nz,-p.nx)
    const slope=(c.y-a.y)/Math.max(.1,c.len-a.len)
    b.at(p.x,p.y+.052,p.z,yaw,()=>{
      b.box(0,.126,0,.551,.245,1.012,bottom,'pierFace')
      b.box(0,.373,0,.351,.259,1.011,0x969283,'pierFace')
      b.box(0,.637,0,.252,.444,1.008,bottom,'pierFace')
      b.box(0,.865,0,.411,.077,1.021,0xbcbbae)
      if(i%4===1)b.box(0,.935,0,.125,.08,.152,0xe8c570)
    },Math.atan(slope))
  })
}
function tunnel(b,seg,section){
  const {a,b:c}=seg
  const roof=5.58
  b.face('pierFace',0x504e49,at(a,a.left,roof),at(c,c.left,roof),at(c,-c.right,roof),at(a,-a.right,roof))
  // Separate top cover prevents a see-through roof where the soil has
  // been clipped away at the edge of a cutting.
  b.face('pierFace',0x858578,at(a,-a.right,roof+.3),at(c,-c.right,roof+.3),at(c,c.left,roof+.3),at(a,a.left,roof+.3))
  for(const sign of [-1,1]){
    section(sign,-.1,-.326,-.12,1.1,0x606256,.242,.64)
    section(sign,-.12,1.1,-.12,3.51,0xb3b3a6,.53,.74)
    section(sign,-.12,3.51,-.121,roof+.1,0x4c4d48)
    section(sign,-.141,1.1,-.141,1.26,0xb4a44a)
    section(sign,-.141,1.57,-.141,1.604,0xa7a58c)
    traverse(a,c,5.5,1,p=>{
      const r=edge(p,sign)-1.22*sign
      const [x,y,z]=at(p,r,roof-.14)
      b.line(x-p.nz*.77,y,z+p.nx*.77,x+p.nz*.77,y,z-p.nx*.77,.087,.309,0xe8e4bc,'fluoro')
    })
  }
}
function mast(b,seg){
  const {a,b:c,route}=seg
  if(route.flags&16||route.k>1)return
  traverse(a,c,53.2,19.4,(p,n)=>{
    // The east CMJ wall has its own floodlights and crossheads.
    if(route.id===119020523&&p.z>108&&p.z<310)return
    if(!(a.wall&2)||p.left-p.half<.713||route.signs.some(sign=>Math.abs(sign.station-seg.i)<4))return
    const r=p.left-.195
    const h=10.793
    const pos=(s,y)=>at(p,r-s,y)
    if(b.region.motorways.obscures(p.x+p.nx*r,p.z+p.nz*r,p.y,h+.56,.45,route))return
    // A local overbridge can cross either the column or its outreach.
    // Query midway up the required clearance so the lower motorway
    // cannot hide an upper footway, roadway or infilled central median.
    if(b.region.bridges)for(const arm of [0,1.19,2.51]){
      const [x,y,z]=pos(arm,0)
      const low=y+.79,high=y+h+2.89
      const deck=b.region.bridges.at(x,z,low,(low+high)*.5,.47)
      if(deck&&deck.height>=low&&deck.height<=high)return
    }
    const col=0x787c79
    b.pipe(pos(0,-.083),pos(0,h),.126,col,'paint',.065,b.level?5:8)
    b.pipe(pos(0,h),pos(.451,h+.723),.065,col,'paint',.05,6)
    b.pipe(pos(.451,h+.723),pos(1.963,h+.938),.05,0x949996,'paint',.04,6)
    b.line(...pos(1.744,h+.983),...pos(2.513,h+1.035),.142,.316,0x5a5c5b)
    if(!b.level){
      b.line(...pos(1.871,h+.906),...pos(2.463,h+.97),.05,.274,0xd0cdc0)
      b.pipe(pos(0,.337),pos(0,1.47),.16,col,'paint',.151,10)
    }
  })
}
export function motorwayMeshes(b){
  const segments=b.region.motorways.owned(b.cx,b.cz)
  if(!segments)return
  for(const seg of segments){
    if(seg.street)continue
    const {a,b:c,route}=seg
    b.region.motorways.seam(a,route)
    b.region.motorways.seam(c,route)
    const section=concrete(b,a,c)
    // Ramps under the CMJ viaducts are open spans. The stacked
    // road survey also marks them as covered, like actual tunnels.
    const open=junctionRamp(route.id)
    const covered=!open&&a.roof&&c.roof
    const deck=route.flags&2||a.lift>1.32||c.lift>1.32
    asphalt(b,a,c,covered)
    if(covered){
      tunnel(b,seg,section)
      continue
    }
    if(!open&&a.roof!==c.roof){
      const p=a.roof?a:c
      b.line(...at(p,-p.right-.362,5.994),...at(p,p.left+.362,5.994),.838,.77,0xb2ae9f,'pierFace')
      b.line(...at(p,-p.right-.367,6.481),...at(p,p.left+.367,6.481),.148,.967,0x8b897e,'pierFace')
      for(const k of [-1,1]){
        const r=edge(p,k)
        b.line(...at(p,r,.04),...at(p,r,5.8),.613,.832,0xb8b7a9,'pierFace')
      }
    }
    if(route.id===623894429||route.id===623894434)reversibleBarrier(b,a,c)
    if(deck)foundation(b,seg,section,clamp(.752+.165*route.lanes,.81,1.496))
    for(const side of [-1,1]){
      if(openSide(a,c,side))continue
      if(!deck)section(side,0,.008,.042,-Math.max(.463,a.lift+.28,c.lift+.28),0x635d51,.76,.335)
      if(!deck&&!(route.id===119020523&&side===1&&a.z>103&&a.z<310)){
        const rim=p=>{
          const edgePoint=at(p,edge(p,side)+side*.31)
          return clamp(b.region.terrain(edgePoint[0],edgePoint[2])-edgePoint[1]+.273,0,6.279)
        }
        const h=rim(a),g=rim(c)
        if(Math.max(h,g)>1.11||!open&&a.roof!==c.roof){
          const bottom=p=>at(p,edge(p,side)+side*.039,-.264)
          const top=(p,y)=>at(p,edge(p,side)+side*.221,y)
          b.face('pierFace',0x8f897c,bottom(a),bottom(c),top(c,g),top(a,h),[0,0,1,0,1,g/2.4,0,h/2.4],[.28,.28,.93,.93])
          b.line(...top(a,h),...top(c,g),.164,.349,0x9b968a,'pierFace')
        }
      }
      barrier(b,seg,side,section,deck)
    }
    for(const sign of route.signs)if(sign.station===seg.i-1)gantry(b,seg,sign)
    mast(b,seg)
  }
}
