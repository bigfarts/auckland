import {groundPoint,platforms} from './station-index.js'
import {connections} from './station-routes.js'
import {lotPoint} from './station-drury-grade.js'

// The high-resolution street grid follows the constructed rail beds and
// access ramps. A middle-distance ridge usually reads the bare-earth
// raster directly. Preselect just the 12 m cells crossing an exposed
// formation so these same grades survive the renderer hand-off.
const tiles=new Map()
const key=(i,j)=>i*65536+j
function cover(x,z,X,Z,margin){
  const l=Math.floor((Math.min(x,X)-margin)/12),r=Math.floor((Math.max(x,X)+margin)/12)
  const a=Math.floor((Math.min(z,Z)-margin)/12),b=Math.floor((Math.max(z,Z)+margin)/12)
  for(let i=l;i<=r;i++)for(let j=a;j<=b;j++){
    const u=Math.floor(i/20),v=Math.floor(j/20),k=key(u,v)
    let mask=tiles.get(k)
    if(!mask)tiles.set(k,mask=new Uint8Array(400))
    mask[(i-u*20)+20*(j-v*20)]=1
  }
}
function apron(s,l,r,a,b){
  // Split larger forecourts along their local axis to avoid querying
  // the full grade solver for unrelated streets on diagonal stations.
  for(let u=l;u<r;u+=12)for(let v=a;v<b;v+=12){
    const [x,z]=groundPoint(s,u+6,v+6)
    cover(x,z,x,z,8.5)
  }
}
for(const s of platforms)if(!s.enclosed&&!s.trench){
  for(let i=1;i<s.rows.length;i++){
    const [u,a,b]=s.rows[i-1],[v,c,d]=s.rows[i]
    cover(...groundPoint(s,u,(a+b)/2),...groundPoint(s,v,(c+d)/2),Math.max(b-a,d-c)/2+7)
  }
  if(s.order)continue
  // Fill outside the historic platforms, including the full Drury
  // park-and-ride embankment and Paerātā's western bridge landing.
  if(s.name==='Drury'){
    apron(s,-135,70,-133,37)
    // Eastern park-and-ride and bus loop transition to Flanagan Road.
    // Index in the lot's local frame to retain the surrounding paddocks.
    for(let u=-18;u<175;u+=12)for(let v=-52;v<142;v+=12){
      const [x,z]=lotPoint(u+6,v+6)
      cover(x,z,x,z,8.5)
    }
  }
  if(s.name==='Paerata'){
    apron(s,-74,-6,-86,19)
  }
  if(s.name==='Parnell')apron(s,-118,33,-20,32)
}
for(const q of connections){
  if(q.s.enclosed||q.s.trench||q.indoor||q.hidden||q.subway||q.void)continue
  cover(q.x,q.z,q.x+q.tx*q.span,q.z+q.tz*q.span,q.half+4)
}
export const stationRelief=(ox,oz)=>tiles.get(key(ox/240,oz/240))
