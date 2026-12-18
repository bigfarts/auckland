// Downtown Ferry Terminal. A gate lies on the actual public edge and
// carries the GTFS platform id, independently of the stop pin. A GTFS
// point can land on a canopy, an upper ramp or the vessel itself.
import {ferries,berthed,ferryPoint,scheduled} from './quay-ferries.js'
import {outerBerths} from './ferry-landing.js'

const angle=(x,z)=>Math.atan2(x,-z)
function surveyed(index,path,reverse=false){
  const f=ferries[index]
  const [x,z]=ferryPoint(f,f.side*(f.w+f.gap),f.gate)
  return {x,z,y:f.shore,r:f.r,side:f.side,gap:f.gap,path,reverse}
}
function sawtooth(x,z,u,v,path){
  const r=angle(x-u,z-v),t=.785
  return {x:x+(u-x)*t,z:z+(v-z)*t,y:1.5,r,side:1,gap:.622,path}
}
// The Te Ngau o Horotiu floats have paired gates. Keep the two
// photographed boats on their original fingers. The four scheduled
// berths use the clear fingers, centred on the measured rail openings.
export const downtown={
  9701:[{x:1554.813,z:-1516.907,y:1.5,r:angle(-1.2,-20.9),side:1,gap:.803,
    path:[[1548,-1548],[1539,-1575],[1526,-1609],[1529,-1659],[1543,-1719],[1571,-1810]]}],
  9702:[{x:1566.21,z:-1556.519,y:1.5,r:angle(-2.1,-14.1),side:1,gap:.817,
    path:[[1556.35,-1582.76],[1546.12,-1601.6],[1538.37,-1622.3],[1542.76,-1661],[1554,-1711],[1577,-1809]]}],
  // The northern gangway sits higher. A longer plate on the small
  // Pine Harbour catamaran reaches its opening in the fixed balustrade.
  9703:[{...surveyed(3,[[1565,-1610],[1553,-1631],[1548,-1654],[1561,-1722],[1576,-1814]]),
    small:true,gap:4.438}],
  9705:[sawtooth(1592.2,-1674.8,1571.5,-1648.4,
    [[1580,-1668],[1577,-1695],[1568,-1731],[1573,-1788],[1581,-1826]])],
  9706:[sawtooth(1618.2,-1748.4,1599.4,-1725.9,
    [[1605,-1743],[1601,-1763],[1584,-1785],[1576,-1817]])],
  9707:[sawtooth(1639.4,-1808.8,1620.6,-1785.6,
    [[1626,-1802],[1624,-1821],[1608,-1844],[1582,-1867]])],
  9708:[sawtooth(1648.2,-1836.6,1631.1,-1815.8,
    [[1637,-1831],[1639,-1851],[1634,-1875],[1624,-1913]])],
  9711:[surveyed(2,[[1489,-1582],[1494,-1612],[1519,-1657],[1541,-1719],[1567,-1815]])],
  9713:[surveyed(1,[[1443,-1584],[1453,-1607],[1483,-1641],[1528,-1681],[1556,-1743],[1578,-1816]],true)],
  9714:[surveyed(0,[[1423,-1579],[1433,-1607],[1469,-1652],[1515,-1696],[1542,-1754],[1562,-1814]],true)]
}
export function gateList(stops){
  const gates=[]
  const occupied={9703:ferries[3],9711:ferries[2],9713:ferries[1],9714:ferries[0]}
  for(const stop of stops){
    const f=occupied[stop.code]
    if(f&&!scheduled(f))continue
    const slots=downtown[stop.code]||outerBerths[stop.code]||outerBerths[stop.id]||[]
    for(const [slot,g] of slots.entries())gates.push({...g,stop,slot})
  }
  return gates
}
const standard=berthed('queensS',[0,0],0,25.934,8.348,1.736,4.2,1,.721,5.393,22.21)
const small=berthed('pier4e',[0,0],0,19.642,6.88,1.671,4.2,1,.581,5.407,16.28)
// Use the same boat along the full itinerary, including short legs
// between successive island calls which never enter the central basin.
export function hullFor({route},from,to){
  if(from.small||to.small||route==='PINE'||route==='PHKP')return small
  if(route==='MTIA')return ferries[2]
  if(route==='MTID')return ferries[1]
  if(route==='RANG'||route==='MTAR'||route==='HCRU')return ferries[0]
  return standard
}
export function tied(g,f){
  const across=g.side*(f.w+g.gap),ahead=f.l*.5-f.gate
  const c=Math.cos(g.r),s=Math.sin(g.r)
  return [g.x-across*c+ahead*s,g.z-across*s-ahead*c]
}
export function shorePoint(g,n=1.224){
  const d=(g.landing??n)*g.side
  return {x:g.x+Math.cos(g.r)*d,z:g.z+Math.sin(g.r)*d,y:g.y,r:g.r+Math.PI*.5*g.side}
}
