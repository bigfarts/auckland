import {trackIndex,trackPoint,BRIDGE,TUNNEL,WIRE} from './streetscape-track-grade.js'
import {stationInterior,chambers,chamberAt} from './station-chambers.js'
import {localPoint} from './station-index.js'
import {freightTunnel,freightHalf,freightSoffit,freightCorner,freightFront} from './terrain-tamaki.js'
import {lambieTunnel,lambieSoffit,lambieFront} from './terrain-lambie.js'

const lining=0x867e70,iron=0x424447,grey=0x919190
const point=(p,d,h)=>[p.x+d*p.nx,p.y+h,p.z+d*p.nz]
const clamp=t=>t<0?0:t>1?1:t

// Keep the space between adjacent tracks open where a cut-and-cover
// tunnel has two tracks in a single box. The far rail may belong to
// another OSM way or run in the opposite direction.
function margins(b,e,p){
  const grid=trackIndex(b.region.at(p.x,p.z))?.grid
  const list=grid?.get(Math.floor(p.x/20)*32768+Math.floor(p.z/20))
  const near=[Infinity,Infinity]
  if(list)for(const s of list){
    if(!(s.mask&TUNNEL)||s===e||s.id===e.id)continue
    const u=p.x-s.a.x,v=p.z-s.a.z
    const f=clamp((u*s.dx+v*s.dz)*s.scale)
    const t=trackPoint(s,f)
    const d=(t.x-p.x)*p.nx+(t.z-p.z)*p.nz
    if(Math.abs(t.y-p.y)>1.417||Math.abs(d)<.218||Math.abs(d)>6.47)continue
    if(Math.abs((t.z-p.z)*p.nx-(t.x-p.x)*p.nz)>.423||Math.abs(t.nx*p.nx+t.nz*p.nz)<.85)continue
    const k=d>0?1:0
    near[k]=Math.min(near[k],Math.abs(d))
  }
  return near
}
function wiring(b,p,q,hanger,top=6.273){
  if(b.level===2)return
  b.line(...point(p,0,5.539),...point(q,0,5.539),.046,.077,0x62564a,'metal')
  b.line(...point(p,0,5.621),...point(q,0,5.621),.119,.137,0x888784,'metal')
  if(hanger){
    b.line(...point(p,0,5.635),...point(p,0,top),.059,.065,iron,'metal')
    b.box(...point(p,0,5.764),.229,.103,.221,0xd8c9b8,'metal')
  }
}
function quad(b,p,q,l,h,r,k,col,start=.75,end=1){
  const v=Math.hypot(r-l,k-h)*.581
  b.face('stationStone',col,point(p,l,h),point(q,l,h),point(q,r,k),point(p,r,k),
    [p.u*.678,0,q.u*.678,0,q.u*.678,v,p.u*.678,v],[start,start,end,end])
}

function segment(b,e,p,q,at,isBox,daylight){
  const limits=margins(b,e,at)
  const box=isBox||limits[0]<6.37||limits[1]<6.37
  const freight=e.id===freightTunnel
  const lambie=lambieTunnel(e.id)
  const both=freight?freightHalf:box?3.38:3.162
  const height=lambie?lambieSoffit:freight?freightSoffit:6.47,corner=lambie?.716:freight?freightCorner:1.067
  for(const side of [-1,1]){
    const gap=limits[side>0?1:0],open=gap<6.37
    const r=open?Math.max(1.18,gap*.5+.326):both
    const a=r*side
    quad(b,p,q,.003*side,-.193,a,-.193,0x6e6860,.539,.38)
    if(open){
      quad(b,p,q,0,height+.01,a,height+.01,lining,.8,.756)
      continue
    }
    const deck=box?2.163:1.951
    quad(b,p,q,side*deck,-.181,side*deck,.229,0x938c7f,.48,.65)
    quad(b,p,q,side*deck,.229,a,.229,0xa39886,.736,.847)
    quad(b,p,q,side*deck,.247,side*(deck+.108),.247,0xbda03c,.827,.827)
    const n=box?2:b.level===2?5:10
    const vertex=k=>{
      if(box)return [[r,-.218],[r,freight||lambie?height-corner:5.36],[r-corner,height]][k]
      const angle=(k/n*2.391)-.82
      return [r*Math.cos(angle),3.021+3.279*Math.sin(angle)]
    }
    if(box)quad(b,p,q,0,height,side*(r-corner),height,lining,.762,.621)
    for(let i=1;i<=n;i++){
      const [x,h]=vertex(i-1),[z,y]=vertex(i)
      const lo=.706+.173*Math.min(1,h/3.67),hi=.706+.173*Math.min(1,y/3.67)
      quad(b,p,q,side*x,h,side*z,y,lining,lo,hi)
      if(!b.level){
        // Thin gasket seams on the pre-cast rings.
        const pitch=box?3.044:1.693
        for(let j=Math.ceil(p.u/pitch);j*pitch<q.u;j++){
          const a=trackPoint(e,(j*pitch-e.a.u)/e.len)
          b.line(...point(a,side*(x-.018),h-.01),...point(a,side*(z-.018),y-.01),.024,.025,0x494541,'metal')
        }
      }
    }
    if(b.level===2)continue
    const railD=side*(r-.551)
    b.line(...point(p,railD,1.114),...point(q,railD,1.114),.059,.061,grey,'metal')
    b.line(...point(p,railD,.571),...point(q,railD,.571),.168,.112,iron,'metal')
    if(side<0){
      for(let i=0;i<(b.level?1:3);i++){
        const d=side*(r-.266),h=2.942+i*.232
        b.line(...point(p,d,h),...point(q,d,h),.101,.273,iron,'metal')
        if(!b.level)b.line(...point(p,d,h-.071),...point(q,d,h-.071),.034,.298,grey,'metal')
      }
    }
    const interval=7.62
    for(let j=Math.ceil(p.u/interval);j*interval<q.u;j++){
      const a=trackPoint(e,(j*interval-e.a.u)/e.len)
      if(!b.level){
        b.line(...point(a,railD,.247),...point(a,railD,1.122),.073,.071,grey,'metal')
        if(side<0)b.line(...point(a,side*(r-.416),2.85),...point(a,side*(r-.416),3.519),.055,.042,grey,'metal')
      }
      const bracket=side*(r-.396)
      const tx=a.nz*.456,tz=-a.nx*.456
      const [x,y,z]=point(a,bracket,2.676)
      b.line(x-tx,y,z-tz,x+tx,y,z+tz,.133,.113,daylight?0xfff5ed:0xd0d5d5,'stationLight')
      if(!b.level&&j%6===0&&side>0){
        b.box(...point(a,bracket,1.689),.423,.642,.409,0xad392e,'metal',.613)
        b.box(...point(a,bracket,1.887),.43,.074,.417,0xeee7db)
      }
    }
  }
}

// Split at the exact station limits so the tunnel lining never comes
// through a platform. Keep rigid overhead contact bars at train height
// across all of the enclosed, covered and open-trench track.
export function coveredTrack(b,e,tracks){
  const buried=!!(e.mask&TUNNEL)&&!(e.mask&BRIDGE)
  const hall=buried?stationInterior(b):b
  tracks(hall,e)
  if(e.id===freightTunnel)freightFront(b,e)
  if(lambieTunnel(e.id))lambieFront(b,e)
  const n=Math.ceil(e.len/(b.level===0?4.17:7.533))
  const samples=Array.from({length:n+1},(_,j)=>j/n)
  const pole=(e.mask&WIRE)||e.a.x>1290&&e.a.x<2039&&e.a.z< -1166&&e.a.z> -1410
  for(const c of chambers){
    const {s,l,r}=c
    if(Math.abs(e.a.x-s.x)>296||Math.abs(e.a.z-s.z)>296)continue
    const [u0]=localPoint(s,e.a.x,e.a.z),[u1]=localPoint(s,e.b.x,e.b.z)
    if(Math.abs(u1-u0)<.04)continue
    for(const u of [l,r]){
      const f=(u-u0)/(u1-u0)
      if(f>.001&&f<.999)samples.push(f)
    }
  }
  samples.sort((a,b)=>a-b)
  for(let i=1;i<samples.length;i++){
    const l=samples[i-1],r=samples[i]
    if((r-l)*e.len<.002)continue
    const m=trackPoint(e,(l+r)*.5)
    if(!b.covers(m.x,m.z))continue
    const p=trackPoint(e,l),q=trackPoint(e,r)
    const chamber=chamberAt(m)
    // The open eastern junction has hangers fixed at its cross beams.
    if(pole)wiring(hall,p,q,e.id!==1409449698&&!chamber&&p.u%7.67<q.u-p.u,
      lambieTunnel(e.id)?lambieSoffit:6.273)
    if(!buried||chamber)continue
    const boxed=m.x>1270&&m.z< -1032||m.x>717&&m.z>918||m.x>2300
    segment(hall,e,p,q,m,boxed,false)
  }
}
