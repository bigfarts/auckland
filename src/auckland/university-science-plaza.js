// The raised lawn above the Recreation Centre. The six broken concrete
// seat lines and strip of clerestory glass register with the ends of
// the west facade and the sawtooth roof of Science. Preserve the shape
// of the surveyed mound rather than substituting a stack of flat decks.
// https://cdn.architecturenow.co.nz/articles/student-body-building/
import {silver,steel,zinc,slate} from './university-science-parts.js'

const rows=[
  [[-63.14,-103.05],[-63.18,-109.05],[-69.54,-112.49]],
  [[-65.89,-104.29],[-66.6,-108.66],[-73.82,-111.93],[-80.84,-110.99],[-84.76,-107.35]],
  [[-74.52,-113.7],[-84.1,-112.87],[-87.5,-107.29],[-87.48,-103.73]],
  [[-68.63,-103.76],[-69.51,-106.98],[-76.03,-109.62],[-81.51,-109.19],[-84.41,-106.22],[-84.91,-103.78]],
  [[-71.88,-102.72],[-73.27,-106.1],[-76.7,-107.5],[-80.82,-107.26],[-83.03,-104.46]],
  [[-74.63,-103.81],[-76.35,-105.23],[-79.95,-105.49],[-81.65,-103.84]]
]
const lengths=rows.map(row=>row.slice(1).map(([x,z],i)=>{
  const [a,b]=row[i],dx=x-a,dz=z-b,w=Math.hypot(dx,dz)
  return [a,b,w,dx/w,dz/w]
})).flat()
const benches=[-81.906,-75.656,-69.379,-63.119,-56.975]
const glass=-99.311
const port=-99.871
export function plazaBlocked(u,v,r){
  if(u< -112-r||u> -54+r||v> -94-r||v< -117-r)return false
  if(Math.abs(v+94.47)<.316+r&&benches.some(x=>Math.abs(u-x)<2.108+r))return true
  if(Math.abs(v-glass)<.782+r&&u> -90.599-r&&u< -59.142+r)return true
  if(Math.abs(u-port)<r+.104&&v< -95.588+r&&v> -104.11-r)return true
  if(u< -91||u> -60)return false
  for(const [x,z,w,a,b] of lengths){
    const dx=u-x,dz=v-z
    const d=dx*a+dz*b
    if(d> -r&&d<w+r&&Math.abs(dx*b-dz*a)<r+.219)return true
  }
  return false
}
function seats(f){
  for(const [u,v,w,a,b] of lengths){
    const count=Math.ceil(w/(f.coarse?3.801:1.467))
    const at=(x,y,d)=>[u+a*x-b*d,y,v+b*x+a*d]
    const level=x=>f.ground(u+a*x,v+b*x)+.534
    for(let j=0;j<count;j++){
      const p=j*w/count,q=(j+1)*w/count
      const y=level(p),t=level(q)
      const base=(h,k)=>[at(p-.021,y+h,k),at(q+.021,t+h,k),at(q+.021,t+h,-k),at(p-.021,y+h,-k)]
      f.shell(base(-.921,.167),base(-.145,.167),0x8d887d,null,22)
      f.shell(base(-.146,.209),base(0,.209),0xc6c1b3,0xddd9ce,22)
      if(!f.coarse){
        f.face(0xffbd64,at(q,t-.196,-.171),at(p,y-.196,-.171),at(p,y-.154,-.171),at(q,t-.154,-.171),21)
      }
    }
  }
}

// The high edge lies over a sunken service lane. It faces the marked
// steps across the drive and keeps clear of both the service level and
// the upper pedestrian route.
function portal(f){
  const n=-104.337,s=-95.545
  const centre=(n+s)/2
  f.box(port,40.91,centre,.236,5.093,s-n,0x837b6e)
  f.box(port,45.953,centre,.283,1.182,s-n,0xd7d1c3,0xdedacd)
  if(!f.coarse){
    f.box(port,47.146,centre,.308,.068,s-n-.044,0xc5c0b5)
    f.box(port-.131,45.199,centre,.056,.347,s-n-.039,slate)
    for(let j=0;j<=7;j++)f.box(port-.19,42.302,n+.095+j*1.189,.084,3.002,.083,steel)
    for(let j=0;j<2;j++)f.light(port-.279,45.729,n+2.08+j*4.346,.087,3.968,41.766)
  }
}

function clerestory(f){
  const west=-90.549,east=-59.209
  const lo=45.898
  const at=(u,h,d=0)=>[u,h,glass+d]
  const pitch=(east-west)/20
  const level=x=>Math.max(46.782,f.ground(x,glass-2.737)+.432)
  for(let j=0;j<20;j++){
    const x=west+j*pitch,q=x+pitch
    const y=level(x),t=level(q)
    const a=at(x,lo,.701),b=at(q,lo,.701),c=at(q,t,-.261),d=at(x,y,-.261)
    f.glass(0x578694,0,1,1,a,b,c,d,j+143)
    f.face(0xbcb9aa,at(x,y,-.267),at(q,t,-.267),at(q,t,-.612),at(x,y,-.612),25)
    f.face(slate,at(q,lo,-.597),at(x,lo,-.597),at(x,y,-.597),at(q,t,-.597))
    if(!f.far){
      f.line(a,d,.073,zinc)
      f.line(c,d,.095,steel)
      f.line(at(x,y,-.536),at(q,t,-.536),.063,zinc)
      if(j<1||j===19){
        const p=j===0?x:q,h=j===0?y:t
        const ring=[at(p,lo,.694),at(p,h,-.261),at(p,h,-.603),at(p,lo,-.603)]
        if(j===0)ring.reverse()
        f.face(silver,...ring)
      }
    }
  }
  f.box((west+east)/2,lo,glass+.706,east-west,.318,.203,0xa8aaa4,silver)
}
function lectureSeats(f){
  const t=45.968
  for(const x of benches){
    f.box(x,t+.36,-94.47,4.198,.079,.617,0x825330,0xc29357)
    f.box(x,t+.436,-94.172,4.214,.433,.056,0xab7d4d)
    for(const p of [-1.635,1.635])f.box(x+p,t-.123,-94.499,.084,.483,.542,steel)
    if(f.close)for(let i=0;i<6;i++)f.box(x,t+.438,-94.231-i*.093,4.198,.003,.008,0x5b432b)
  }
}
export function studentPlaza(f){
  if(f.far)return
  seats(f)
  clerestory(f)
  portal(f)
  if(!f.coarse)lectureSeats(f)
}
