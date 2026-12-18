import {westernCut} from './station-approach.js'
import {stations,nearbyPlatforms,localPoint,groundPoint,section} from './station-index.js'
import {connections} from './station-routes.js'
import {portalCuts} from './station-city-access.js'

const smooth=t=>t>=1?1:t<=0?0:t*t*(3-2*t)

// The terrain raster sometimes picks up a platform, canopy, or the
// embankment on the outside of a curve. Carve only the actual track
// formation and the underside of the deck. Leave the street above a
// station box intact.
export function stationGrade(x,z,raw){
  let y=raw
  for(const s of nearbyPlatforms(x,z)){
    if(s.enclosed)continue
    const [u,v]=localPoint(s,x,z)
    const end=Math.max(s.left-u,u-s.right)
    if(end>4.5)continue
    const p=section(s,u)
    const d=Math.max(p.a-v-(s.low?3.38:.42),v-p.b-(s.high?3.38:.42))
    if(d>1.79)continue
    const a=p.a-1.52,b=p.b+1.52
    const lift=Math.min(s.low?Math.abs(v-a):100,s.high?Math.abs(v-b):100)
    const level=p.ay+(p.by-p.ay)*Math.min(1,Math.max(0,(v-p.a)/(p.b-p.a)))
    if(s.trench&&raw-level>2.14)continue
    const cut=level-.324-.928*smooth((2.31-lift)/.85)
    if(y>cut)y+=(cut-y)*smooth((1.79-d)/1.34)*smooth((4.5-end)/3.97)
  }
  return y
}

// Entry slots are registered on both the base mask and the close-up
// pavement mask. Align to the surveyed hall or escalator frame.
const approach=stations.get('Maungawhau')[0]
const slots=[]
// Keep the only topographic opening beneath MIT inside the actual
// campus slab. The lobby and the atrium meet at an angled stairwell.
const terminal=stations.get('Manukau')[0]
for(const [l,r,a,d] of [[57.262,97.211,-18.891,17.924],[97.091,122.763,-18.87,11.493]]){
  const [x,z]=groundPoint(terminal,l,a)
  slots.push({x,z,tx:terminal.tx,tz:terminal.tz,w:r-l,d:d-a})
}
for(let i=1;i<westernCut.length;i++){
  const [l,a,c]=westernCut[i-1],[r,f,g]=westernCut[i]
  const [x,z]=groundPoint(approach,l,a)
  slots.push({x,z,tx:approach.tx,tz:approach.tz,w:r-l,d:c-a,other:[f-a,g-a]})
}
for(const {s,l,r,a,b} of portalCuts){
  const [x,z]=groundPoint(s,l,a)
  slots.push({x,z,tx:s.tx,tz:s.tz,w:r-l,d:b-a})
}
for(const q of connections)if(q.surface||q.subway){
  const t=q.subway?0:q.span*q.cut
  slots.push({x:q.x+t*q.tx+q.half*q.tz,z:q.z+t*q.tz-q.half*q.tx,
    tx:q.tx,tz:q.tz,w:q.span-t-.012,d:q.width})
}
const overlaps=(p,x,z,r)=>Math.abs(x-p.x)<r+p.w+p.d&&Math.abs(z-p.z)<r+p.w+p.d

// Two open-air cuts meet covered sections at a portal. The terrain
// mesh above the closed section remains continuous for the street.
export function cutStations(x,z,r){
  for(const p of slots)if(overlaps(p,x,z,r))return true
  for(const s of nearbyPlatforms(x,z)){
    if(!s.trench)continue
    const [a,b,c,d]=s.bounds
    if(x+r>a-9&&z+r>b-9&&x-r<c+9&&z-r<d+9)return true
  }
  return false
}

export function stationPaving(g,b){
  for(const p of slots)if(overlaps(p,b.cx,b.cz,b.size*.5+3)){
    g.save()
    g.transform(p.tx,p.tz,-p.tz,p.tx,p.x,p.z)
    g.globalCompositeOperation='destination-out'
    g.fillStyle='#000'
    // Leave space for the lip of the retaining wall. A clipped
    // texel on either side would expose thin wedges of grass inside.
    if(p.other){
      g.beginPath()
      g.moveTo(-.05,-.04);g.lineTo(p.w+.05,p.other[0]-.04)
      g.lineTo(p.w+.05,p.other[1]+.04);g.lineTo(-.05,p.d+.04)
      g.closePath();g.fill()
    }else g.fillRect(-.083,-.19,p.w+.166,p.d+.38)
    g.restore()
  }
  for(const s of nearbyPlatforms(b.cx,b.cz)){
    if(!s.trench)continue
    const l=s.left-.11,r=s.name==='Manukau'?43.84:68.309
    g.save()
    g.transform(s.tx,s.tz,-s.tz,s.tx,s.x,s.z)
    g.globalCompositeOperation='destination-out'
    g.fillStyle='#000'
    const rows=[section(s,l),...s.rows.filter(([u])=>u>l&&u<r).map(([u,a,b])=>({u,a,b})),section(s,r)]
    g.beginPath()
    for(const p of rows)g.lineTo(p.u,p.a-(s.low?4.07:.12))
    for(const p of rows.reverse())g.lineTo(p.u,p.b+(s.high?4.07:.12))
    g.closePath();g.fill()
    g.restore()
  }
}

// Reclaimed land above Waitematā: the concourse, track fans and both
// connecting tunnels sit under mean sea level. Follow the centre of
// the rail corridor at 2 metre texels, stopping before the harbour.
const reclaimed=[
  [1317,-1126,14],[1353,-1238,16],[1385,-1311,24],[1430,-1359,22],
  [1488,-1372,23],[1563,-1372,37],[1640,-1344,41],[1788,-1292,35],
  [1890,-1255,25],[2000,-1219,15],[2300,-1116,14],[2374,-1091,12]
]
export function dryStations(pixels,a,c){
  if(a>2390||a+1024<1296||c> -1077||c+1024< -1416)return false
  let active=false
  for(let i=1;i<reclaimed.length;i++){
    const [x,z,r]=reclaimed[i-1],[u,v,h]=reclaimed[i]
    const n=Math.ceil(Math.hypot(x-u,z-v)/5)
    for(let k=0;k<=n;k++){
      const t=k/n
      const cx=(x+(u-x)*t-a)*.5,cz=(z+(v-z)*t-c)*.5,d=(r+(h-r)*t)*.5
      if(cx+d<0||cx-d>=512)continue
      for(let row=Math.max(0,Math.ceil(cz-d-.5));row<512&&row+.5<=cz+d;row++){
        const w=Math.sqrt(Math.max(0,d*d-(row+.5-cz)**2))
        pixels.fill(255,row*512+Math.max(0,Math.floor(cx-w)),row*512+Math.min(512,Math.ceil(cx+w)))
        active=true
      }
    }
  }
  return active
}
