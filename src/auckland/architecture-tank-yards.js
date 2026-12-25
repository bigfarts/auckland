// Paved ground around registered tanks, traced in metres from the LINZ
// 2024–25 mosaic. Keep existing carriageways, paths and access rules.
// A positive finish is sealed asphalt and a negative one is concrete.
import {tankSurvey} from './architecture-tank-plan.js'

const yards={
  '-4_-11':{id:-6000002043101,also:[-6000002043102],areas:[
    [1,[2.25,-5.83, 4.8,10.65, 1.74,26.14, -2.71,28.94, -7.87,-4.29]]]},
  '-9_4':{id:3726169,areas:[
    [1,[-29.4,-32, -25.8,-38.3, -20.3,-38.4, -20.8,-33.8,
        -15.6,-32.8, -9.5,-30.3, -9.8,-23, -22.9,-10.8,
        -27.2,2.8, -29,5.4, -35.6,4.3, -37.9,.4, -42.1,1.3,
        -40.3,-3.1, -37.9,-9.3, -34.8,-17.8, -32.3,-25.5]]]},
  '-2_-6':{id:3911893,areas:[
    [-1,[25.4,8.8, 31.9,5.3, 35.8,17.2, 36.8,23, 36.8,27,
          35.2,28.3, 32.6,23.9, 29.6,19.7, 27.4,16.7, 23.1,15.5]],
    [-1,[13.3,22.7, 15.6,21.9, 17.5,25, 16.7,26.8, 14.5,27.1, 13.4,26.3]]]},
  '8_-1':{id:3940644,areas:[
    [1,[8.8,-6.3, 13.6,-4.9, 10.8,5.5, 8.9,7.5, 6.2,8.1, 5.1,6.9,
        7.3,5.8, 8.7,3.3, 9.1,.3, 8.5,-2.7]],
    [-1,[2.1,-5.4, 3.5,-6.8, 5.4,-5.9, 7.4,-3.7, 8.4,-3.1, 8.1,-2.3, 6.2,-3, 4.7,-3.6]],
    [-1,[1.7,5.1, 4.2,5.3, 6.6,6.6, 6.4,7.8, 3.7,6.5, 1.6,6.2]]]},
  '-1_-12':{id:3857361,areas:[
    [1,[17,-3, 21.8,-2.9, 21.5,1.7, 18.3,8.8, 16.2,13.2, 12.4,18.4,
        8.7,21, -.1,22.3, -10.2,21.4, -14.3,18.1, -13,15.9, -7.2,17.1,
        .1,17.5, 8.7,16, 12.4,11.5, 14.7,6.6, 16.4,1.6]],
    [-1,[15.6,-11.5, 19.4,-12.1, 21.1,-7.9, 21.8,-2.6, 16.9,-2.7]]]},
  // One contiguous yard crosses x = 8400 m. Each mask is anchored on
  // its own sheet, including when only one road page has been requested.
  '6_14':{id:4159854,shift:[75.36,-10.31],areas:[
    [1,[-55.5,-86.4, -55.5,53.2, -112.2,59.5, -117,-4.2,
        -102.5,-42, -78.7,-47, -68,-56.7, -70.1,-84]]]},
  '7_14':{id:4159858,also:[4159850,4159852,4159856],areas:[
    [1,[-55.5,-86.4, 226,-117.8, 260,-113, 270,-95.4, 306,48,
        267,68.2, 177,74.6, 165,31.4, -55.5,53.2]],
    [-1,[-52,-81, 180,-107.8, 181,-94.4, -51.3,-67.3]],
    [-1,[-36.6,-72.1, -34,-72.5, -21,39, -23.6,39]],
    [-1,[179,-99, 181.8,-99, 195,58, 192.2,58]]]}
}

export function tankYards(s,sites){
  const page=yards[s.i+'_'+s.j]
  if(!page)return sites
  const fit=id=>tankSurvey(s.b.find(q=>q[0]===id))
  const anchor=fit(page.id)
  if(!anchor||page.also?.some(id=>!fit(id)))return sites
  const [u,v]=page.shift||[0,0],x=anchor.x-s.x+u,z=anchor.z-s.z+v
  return sites.concat(page.areas.map(([finish,path])=>{
    const ring=path.map((val,i)=>Math.round((val+(i%2?z:x))*10))
    ring.push(ring[0],ring[1])
    return [page.id,finish,ring,[]]
  }))
}
