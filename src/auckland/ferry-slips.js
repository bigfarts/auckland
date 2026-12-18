// Downtown Ferry Terminal. A gate lies on the actual public edge and
// carries the GTFS platform id, independently of the stop pin. A GTFS
// point can land on a canopy, an upper ramp or the vessel itself.
import {ferries,berthed,ferryPoint,scheduled} from './quay-ferries.js'
import {outerBerths,landingLevel} from './ferry-landing.js'
import {vehicleGate,seaway,nose} from './ferry-seaway.js'

const angle=(x,z)=>Math.atan2(x,-z)
function surveyed(index,path,reverse=false){
  const f=ferries[index]
  const [x,z]=ferryPoint(f,f.side*(f.w+f.gap),f.gate)
  return {x,z,y:f.shore,r:f.r,side:f.side,gap:f.gap,path,reverse}
}
function sawtooth(x,z,u,v,path){
  const r=angle(x-u,z-v),t=.785
  return {x:x+(u-x)*t,z:z+(v-z)*t,y:1.5,r,side:1,gap:.622,release:26.13,path}
}
// The Te Ngau o Horotiu floats have paired gates. Keep the two
// photographed boats on their original fingers. The four scheduled
// berths use the clear fingers, centred on the measured rail openings.
export const downtown={
  9701:[{x:1554.813,z:-1516.907,y:1.5,r:angle(-1.2,-20.9),side:1,gap:.637,pivot:208,
    path:[[1548.4,-1548],[1546.9,-1577],[1540.9,-1615],[1525.4,-1659],[1515,-1719],[1532,-1810]]},
    // The timetable has two calls at the same time on some days.
    // Use the facing side of the same basin for the overflow movement.
    {x:1530.677,z:-1518.29,y:3.118,r:angle(1.5,-34.7),side:-1,gap:5.878,small:true,release:24.482,pivot:171.28,
      path:[[1540.58,-1536.4],[1537.75,-1551],[1537.4,-1577],[1530.8,-1597],[1528.1,-1615],[1516.5,-1633],[1502,-1652],[1503,-1718],[1528,-1819]]}],
  9702:[{x:1566.21,z:-1556.519,y:1.5,r:angle(-2.1,-14.1),side:1,gap:.817,pivot:251.31,
    path:[[1557.56,-1582.76],[1555.12,-1601.6],[1551.77,-1622.3],[1548.17,-1661],[1551,-1711],[1577,-1809]]}],
  // The northern gangway sits higher. A longer plate on the small
  // Pine Harbour catamaran reaches its opening in the fixed balustrade.
  9703:[{...surveyed(3,[[1565,-1610],[1563,-1631],[1560.7,-1654],[1552.4,-1722],[1555.8,-1814]]),
    small:true,gap:4.438}],
  9705:[{...sawtooth(1592.2,-1674.8,1571.5,-1648.4,
    [[1575,-1672],[1572,-1695],[1568,-1731],[1577,-1788],[1588,-1826]]),pivot:231.6}],
  9706:[{...sawtooth(1618.2,-1748.4,1599.4,-1725.9,
    [[1598.3,-1744.9],[1591,-1757],[1584,-1785],[1576,-1817]]),pivot:118.62},
    // On the occasional Rākino/West Harbour overlap, the southern
    // paired arm is clear. Use its other boarding door.
    {...sawtooth(1571.5,-1648.4,1592.2,-1674.8,
      [[1576,-1673],[1572,-1692],[1565,-1726],[1564,-1773],[1569,-1816]]),side:-1,reverse:true}],
  9707:[sawtooth(1639.4,-1808.8,1620.6,-1785.6,
    [[1619,-1804.5],[1615,-1818],[1608,-1844],[1582,-1867]])],
  9708:[sawtooth(1648.2,-1836.6,1631.1,-1815.8,
    [[1637,-1831],[1639,-1851],[1634,-1875],[1624,-1913]])],
  9711:[surveyed(2,[[1489,-1582],[1488,-1612],[1486,-1657],[1496,-1719],[1519,-1815]])],
  9713:[surveyed(1,[[1443,-1584],[1452,-1607],[1457,-1641],[1458,-1681],[1462,-1743],[1491,-1816]],true)],
  9714:[surveyed(0,[[1423,-1579],[1433,-1607],[1441,-1652],[1445,-1696],[1461,-1754],[1485,-1814],[1528,-1914]],true)]
}
export function gateList(stops,vehicles=false){
  const gates=[]
  const occupied={9703:ferries[3],9711:ferries[2],9713:ferries[1],9714:ferries[0]}
  for(const stop of stops){
    const f=occupied[stop.code]
    if(f&&!scheduled(f))continue
    const slots=downtown[stop.code]||outerBerths[stop.code]||outerBerths[stop.id]||[]
    const count=vehicles&&(stop.code==='9699'||stop.code==='9719')?0:slots.length
    for(let slot=0;slot<count;slot++)gates.push({...slots[slot],stop,slot})
    const slip=vehicles&&vehicleGate(stop,count)
    if(slip)gates.push(slip)
  }
  return gates
}
const standard=berthed('queensS',[0,0],0,25.934,8.348,1.736,4.2,1,.721,5.393,22.21)
const small=berthed('pier4e',[0,0],0,19.642,6.88,1.671,4.2,1,.581,5.407,16.28)
// Use the same boat along the full itinerary, including short legs
// between successive island calls which never enter the central basin.
export function hullFor({route,vehicle},from,to){
  if(vehicle)return seaway
  // A single Explore vessel can turn between BIRK and BAYS and
  // continue into the narrower second Pier 1 gate on either service.
  if(from.small||to.small||route==='PINE'||route==='PHKP'||route==='BIRK'||route==='BAYS')
    return small
  if(route==='MTIA')return ferries[2]
  if(route==='MTID')return ferries[1]
  if(route==='RANG'||route==='MTAR'||route==='HCRU')return ferries[0]
  return standard
}
export function tied(g,f){
  if(f.vehicle)return nose(g,f)
  const across=g.side*(f.w+g.gap),ahead=f.l*.5-f.gate
  const c=Math.cos(g.r),s=Math.sin(g.r)
  return [g.x-across*c+ahead*s,g.z-across*s-ahead*c]
}
export function shorePoint(g,n=1.224){
  const d=(g.landing??n)*g.side
  if(g.vehicle){
    const x=g.x+Math.sin(g.r)*d,z=g.z-Math.cos(g.r)*d
    return {x,z,y:landingLevel(x,z)??g.y,r:g.r}
  }
  return {x:g.x+Math.cos(g.r)*d,z:g.z+Math.sin(g.r)*d,y:g.y,r:g.r+Math.PI*.5*g.side}
}
