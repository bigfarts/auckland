// Surveyed park loop at Hobsonville Point Primary School.
// See scripts/auckland/point-loop.md. Coordinates on the sheet's
// 5 cm grid, relative to (-7600,-7200) in the viewer.
import {laneStamp} from './architecture-plan-stamp.js'

const outer=[
  277,54,274,93,243,139,212,170,125,247,114,289,114,329,133,390,
  208,571,232,635,298,865,389,1078,413,1142,438,1231,467,1400,489,1473,
  518,1539,567,1631,594,1665,635,1703,672,1727,721,1753,828,1799,879,1811,
  902,1812,926,1808,959,1794,971,1783,980,1770,990,1740,1004,1665,1018,1623,
  1046,1566,1078,1525,1131,1476,1195,1428,1311,1349,1364,1307,1437,1239,1496,1168,
  1526,1126,1546,1087,1608,931,1635,877,1684,814,1793,708,1863,626,1935,525,
  1987,440,2008,392,2016,353,2015,325,2010,302,2003,283,1989,263,1950,230,
  1885,197,1829,176,1767,161,1712,155,1616,154,1572,149,1537,139,1502,121,
  1463,92,1405,37,1315,-60,1287,-98,1250,-122,1208,-134,1156,-136,1097,-128,
  1015,-110,983,-111
]
const returning=[
  974,-97,956,-79,841,-32,753,-4,650,14,543,27,389,54,365,55
]
const inner=[
  286,-196,298,-291,307,-326,320,-350,342,-368,368,-378,388,-381,411,-378,
  468,-357,866,-153,911,-134
]

const loop=784129611,spur=958298490

export function fitPointLoop(rows,j){
  const south=j===-6
  if(!south&&j!==-7)return false
  const main=rows.filter(r=>r[0]===loop)
  const side=rows.filter(r=>r[0]===spur)
  if(main.length!==(south?1:2)||side.length!==1)return false
  if(laneStamp(side[0])!==(south?3950459313:1730428657))return false
  const first=main.find(r=>laneStamp(r)===(south?2001713452:3622087080))
  const last=south?first:main.find(r=>laneStamp(r)===1196552885)
  if(!first||!last)return false

  const coords=p=>p.map((value,k)=>value+(k%2?(south?0:24000):16000))
  const start=outer.slice(0,2),finish=outer.slice(-2)
  // Both clipped copies follow the same points over the collar.
  // Preserve the entire approach from the unchanged fork crossing.
  const tail=last[7].slice((south?42:17)*2)
  const end=coords([...returning,...start]).concat(tail)
  if(!south)first[7]=coords(outer.slice(0,9*2))
  last[7]=coords(south?outer:outer.slice(47*2)).concat(end)
  side[0][7]=coords([...start,...inner,...finish])
  return true
}

// The general school apron includes two narrow branches along this
// path, simplified on a 30 cm raster. Keep the actual hardstanding at
// the fork. Let the surveyed strokes alone cover the narrower branches.
export function pointLoopApron([x,z,a,c,rings],region){
  if(x!==-7662||z!==-7211||a!==-7544||c!==-7110)return rings
  const rows=region?.at?.(-7586,-7197)?.r
  if(!rows)return rings
  const main=rows.filter(r=>r[0]===loop)
  const side=rows.filter(r=>r[0]===spur)
  if(main.length!==1||side.length!==1||
     laneStamp(main[0])!==1741067497||laneStamp(side[0])!==1166489051)return rings

  let h=2166136261
  for(const p of rings){
    h=Math.imul(h^p.length,16777619)
    for(const v of p)h=Math.imul(h^v,16777619)
  }
  if((h>>>0)!==2528961749)return rings
  const [p,...holes]=rings
  // 5 cm apron coordinates. Join 19 to 54 inside the west path.
  // End the wider fork where both edges meet the returning path.
  const rim=p.slice(0,40).concat(p.slice(108,120),
    [1632,293,1660,271,1640,259],p.slice(148,150),p.slice(160))
  return [rim,...holes]
}
