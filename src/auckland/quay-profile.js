// NZTM coast from the Fergusson container terminal to Westhaven.
// Distances are in metres. The file stores 5 cm XY and 1 cm elevations.
// A common waterline controls clipping, grade, tops of the walls and feet.
import survey from './quay-data.json' with {type:'json'}
import {onQueensRim} from './quay-queen-levels.js'
const key=(a,b)=>a*65536+b
const span=16
const column=x=>Math.floor(x/span)
const banks=new Map(),rows=new Map()
const sea=survey.sea.map(x=>x*.05)
const paved=survey.pads.map(r=>r.map(x=>x*.05))
const greens=survey.grass.map(r=>r.map(x=>x*.05))

// A hardstand sits on the public walking plane. Blue distinguishes
// sealed paving from poured concrete without turning it into a road.
export const apronConcrete='#00edbf',sealedAsphalt='#00edff'
export const sealedYards=[
  // Fullers visitor kiosk, taxi crossing and west terminal forecourt.
  [1504.84,-1518.06,1501.247,-1532.688,1502.984,-1534.345,1509.135,-1535.861,
    1512.201,-1537.482,1515.298,-1536.179,1523.53,-1532.651,1522.761,-1507.092,
    1514.534,-1504.696,1509.617,-1505.76,1508.08,-1507.3,1507.02,-1510.89],
  // Short freight staging area at the head of the east basin.
  [1576.052,-1603.276,1575.345,-1611.336,1584.913,-1611.004,1587.491,-1606.89,
    1593.966,-1604.426,1594.192,-1600.308,1590.059,-1594.988,1584.181,-1597.956,1582.384,-1602.701]
]
// Dark seal behind the concrete loading edges at Bledisloe, Freyberg
// and Fergusson. Traced from the BA32 3505–08 and 3606–07 aerials.
// The southern run meets the north shoulder of the Quay Street sidings.
const freightYard=[
  2109.6,-1785.6,2119.2,-1803.6,2184.6,-1800,2220.6,-1796.4,2218.8,-1779,
  2274.6,-1773.6,2277,-1791,2379,-1778.4,2304,-1672.8,2277,-1640.4,
  2245.8,-1532.2,2242.6,-1500.2,2279.7,-1454.8,2303.2,-1444.8,2296.3,-1424,
  2344.3,-1408,2359.7,-1423.4,2457.6,-1437.6,2523.2,-1363.2,2536.8,-1332.8,
  2561.6,-1337.6,2555.2,-1312.8,2636.8,-1281.6,2643.2,-1308,2704,-1289.6,
  2842.4,-1384,2854.4,-1377.6,2871.2,-1260,2880,-1233.6,2950.6,-1168.7,
  3008.8,-1151.9,3065,-1130,3073.1,-1180.6,3101.6,-1157.3,3119.4,-1176.9,
  3017.6,-1780.8,3288.8,-1749.6,3298.4,-1657.6,3334.4,-1644.8,3393.2,-1642.3,
  3412.8,-1630.3,3426,-1602.7,3461.9,-1381.7,3433.3,-1293.3,3392,-1204.7,
  3359.4,-1153.1,3332.5,-1050.6,3318.8,-1028.7,3220,-1018.1,3214.4,-978.1,
  3101.9,-979.4,3097.5,-970,3001.9,-961.2,2975.6,-965,2952.9,-954.8,
  2930.6,-958.4,2911.6,-964.2,2843.5,-987.3,2366.4,-1155,2369.3,-1164.5,
  2353.9,-1195.8,2335.8,-1219.2,2308.9,-1243.1,2305.9,-1326.7,2295,-1338.2,
  2306.6,-1383,2208.6,-1417.6,2183.7,-1411.2,2170.9,-1422.1,2124.2,-1370.2,
  2112,-1310.1,2082.6,-1301.8,1937.9,-1353,1991,-1504,2018.6,-1527,
  2030.7,-1557.8
]
export const walls=[]
function add(index,k,item){
  if(!index.has(k))index.set(k,[])
  index.get(k).push(item)
}
for(let i=2;i<sea.length;i+=2){
  const x=sea[i-2],z=sea[i-1],u=sea[i],v=sea[i+1]
  if(z===v)continue
  const seg={x,z,v,m:(u-x)/(v-z)}
  for(let j=column(Math.min(z,v));j<=column(Math.max(z,v));j++)add(rows,j,seg)
}
// At the innermost fingers the tide can bias even the inshore
// samples. Carry the surrounding apron level into these small returns.
function pierDatum(x,z,h){
  if(onQueensRim(x,z))return Math.max(3.285,h)
  if(x<1493||x>1598||z< -1622||z> -1511)return h
  const t=Math.max(0,Math.min(1,(x-1493)/5,(1598-x)/7,(z+1622)/7,
    ((x<1544?-1531:-1511)-z)/7))
  return h+Math.max(0,3.075-h)*t
}
for(let i=1;i<survey.wall.length;i++){
  const p=survey.wall[i-1],q=survey.wall[i]
  const x=p[0]*.05,z=p[1]*.05,u=q[0]*.05,v=q[1]*.05
  const y=pierDatum(x,z,p[2]*.01),h=pierDatum(u,v,q[2]*.01)
  const dx=u-x,dz=v-z,l2=dx*dx+dz*dz
  if(l2<.0001)continue
  const item={x,z,u,v,y,h,dx,dz,r:1/l2,kind:p[3],length:Math.sqrt(l2)}
  walls.push(item)
  for(let a=column(Math.min(x,u)-24);a<=column(Math.max(x,u)+24);a++){
    for(let b=column(Math.min(z,v)-24);b<=column(Math.max(z,v)+24);b++)add(banks,key(a,b),item)
  }
}
export function atPort(x,z,r=0){
  return x> -690-r&&x<3463+r&&z> -2539-r&&z< -946+r
}
export function channel(x,z){
  const line=rows.get(column(z))
  let wet=false
  if(line)for(const s of line){
    if((s.z>z)!==(s.v>z)&&x<s.x+(z-s.z)*s.m)wet=!wet
  }
  return wet
}
export function profile(x,z,range=12.9){
  const local=banks.get(key(column(x),column(z)))
  if(!local)return
  let best=range*range,near,a=0
  for(const w of local){
    const dx=x-w.x,dz=z-w.z
    const f=Math.max(0,Math.min(1,(dx*w.dx+dz*w.dz)*w.r))
    const d=(dx-f*w.dx)**2+(dz-f*w.dz)**2
    if(d<best){best=d;near=w;a=f}
  }
  if(!near)return
  const h=near.y+a*(near.h-near.y)
  return {wet:channel(x,z),distance:Math.sqrt(best),h,rock:near.kind===0}
}
export function quayGrade(x,z,raw){
  // The survey interpolates part of the raised Te Wānanga shelf into
  // bare earth, beyond the usual 12.9 m edge band. Keep the harbour
  // below it open. The separate deck supplies the walking surface.
  if(x>1430&&x<1509&&z> -1537&&z< -1490&&channel(x,z))return Math.min(raw,-.61)
  const queens=onQueensRim(x,z)
  const ferry=queens||x>1487&&x<1617&&z> -1650&&z< -1480
  const p=profile(x,z,ferry?23.9:12.9)
  // Last narrow interpolation gap behind the east terminal hall.
  if(!p)return ferry&&x>1573&&x<1606&&z> -1525&&z< -1484?Math.max(raw,2.984):raw
  const {wet,h,distance:d,rock}=p
  if(wet)return Math.min(raw,-.61)
  const fill=queens?Math.max(3.153,h-.132):h-.132
  // Missing returns inside the two inner ferry basins are infill,
  // including the turnarounds more than 6 m back from the deck edge.
  if(ferry){
    const inner=queens?3.167:x>=1566?3.081:fill
    const t=Math.max(0,Math.min(1,(d-4.48)/9.25))
    const landing=queens||x>=1496&&z< -1538
    raw=Math.max(raw,fill+(inner-fill)*t-(landing?.021:.128))
  }
  if(raw<1.38&&(!rock||d<2.5)&&(d<7.51||ferry))return fill
  const t=Math.min(1,Math.max(0,(d-(rock?.49:1.46))/(rock?2.74:4.71)))
  return fill+(raw-fill)*t*t*(3-2*t)
}
// Extend the mesh across the mapped line by one triangle. The coverage
// mask clips this extension at sub-metre resolution. Water-side collision
// and depths still use the bare bed, without the extension.
export function apronVertex(x,z,y,step){
  if(!atPort(x,z)||y>1.55)return y
  const p=profile(x,z,step*1.501)
  return p?p.h-.132:y
}
function zoneIndex(paths){
  const bands=new Map()
  for(const p of paths)for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const z=p[j+1],v=p[i+1]
    if(z===v)continue
    const item={x:p[j],z,v,m:(p[i]-p[j])/(v-z)}
    for(let k=column(Math.min(z,v));k<=column(Math.max(z,v));k++)add(bands,k,item)
  }
  return (x,z)=>{
    const line=bands.get(column(z))
    let inside=false
    if(line)for(const a of line){
      if((a.z>z)!==(a.v>z)&&x<a.x+(z-a.z)*a.m)inside=!inside
    }
    return inside
  }
}
const hardstand=zoneIndex(paved),planter=zoneIndex(greens),sealed=zoneIndex([...sealedYards,freightYard])
export const pavedApron=(x,z)=>atPort(x,z)&&(hardstand(x,z)||sealed(x,z))&&!planter(x,z)
function path(g,p){
  g.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
  g.closePath()
}
export function paintApron(g){
  g.save()
  g.beginPath()
  for(const p of paved)path(g,p)
  g.fillStyle=apronConcrete
  g.fill('evenodd')
  g.beginPath()
  for(const p of sealedYards)path(g,p)
  g.fillStyle=sealedAsphalt
  g.fill('evenodd')
  g.beginPath()
  path(g,freightYard)
  g.fillStyle='#00e9ff' // deck.tar supports white, amber and red markings
  g.fill()
  g.beginPath()
  for(const p of greens)path(g,p)
  g.fillStyle='#002000'
  g.fill('evenodd')
  g.restore()
}
// A single 1 m ground mask handles the transition beyond the street
// mesh. It needs neither an extra file nor a texture per terrain tile.
export function distantApron(){
  const w=4096,h=1664
  const g=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true})
  g.fillStyle='#ffffff'
  g.fillRect(0,0,w,h)
  g.translate(633,2560)
  paintApron(g)
  openChannel(g)
  const rgba=g.getImageData(0,0,w,h).data
  const coverage=new Uint8Array(w*h)
  for(let i=0;i<w*h;i++){
    const blue=rgba[4*i+2]
    const pavement=blue>0&&rgba[4*i]===0
    // Let the darker orthophoto show through the sealed aprons in
    // the distant mesh. The brighter exposed decks still use cement.
    coverage[i]=rgba[4*i+3]*(pavement?(blue>223?.649:1):.5)
  }
  return {w,h,coverage}
}
export function portChart(g,land,water){
  g.fillStyle=land
  g.beginPath()
  for(const p of paved)path(g,p)
  g.fill('evenodd')
  g.beginPath();path(g,freightYard)
  g.fill()
  g.fillStyle=water
  g.beginPath();path(g,sea)
  g.fill()
}
export function openChannel(g){
  g.save()
  g.globalCompositeOperation='destination-out'
  g.fillStyle='#ffffff'
  g.beginPath();path(g,sea)
  g.fill()
  g.restore()
}
