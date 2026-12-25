// The raised west terrace drops to three short concrete paths and
// clipped planting. Keep the gates aligned to the openings in the beds.
import {loxley} from './architecture-loxley-plan.js'

const hedge=[[-.62,6.05],[7.99,13.94],[16.06,22.44],[24.4,27.54]]
const terrace=14.902

export function loxleyPlants(b,pot){
  const [x,z,a]=loxley.axis
  if(Math.abs(b.cx-x-12)>b.size*.5+17||Math.abs(b.cz-z+6)>b.size*.5+11)return
  if(!b.region.at(x,z)?.b?.some(loxley.unit))return
  for(const [left,right] of hedge){
    const n=Math.ceil((right-left)/.83)
    for(let i=0;i<n;i++){
      const u=left+(right-left)*(i+.5)/n
      const high=u<6.1?.952:.776
      pot(b,loxley.point(u,.064),terrace-.098,'hedge',high+.064*Math.sin(u*5),
        .604,[1.16,1.093,.862],-a,.396)
    }
  }
  for(const u of [8.77,25.9])pot(b,loxley.point(u,.64),terrace-.117,
    'nikauYoung',2.82,1.01,[1.13,1.17,.926],-a,.787)
}

export function loxleyGarden(f,balustrade){
  // Plinth, planter lips and terrace paving. All walking surfaces
  // leading up to the terrace are separately stamped into the terrain.
  const stone=0xd3d1ca,paving=0x9b9995
  for(const [l,r] of hedge){
    f.box((l+r)/2,12.62,1.07,r-l,2.184,3.176,stone,0x555141)
    if(l<6)f.box((l+r)/2,14.766,-.452,r-l,.122,.132,stone)
    balustrade([r,.738],[l,.738],terrace)
  }
  // The grass band sits 132 mm above the bare-earth grid. The finished
  // terrace stays above it and ends at the joinery threshold.
  f.box(13.46,14.768,1.651,28.16,.134,1.967,stone,paving)
  for(const [l,r] of [[6.05,7.99],[13.94,16.06],[22.44,24.4]]){
    const n=l<7?6:l<15?2:1
    for(let i=0;i<n;i++){
      f.box((l+r)/2,13.55,.511-i*.322,r-l,1.352-i*.148,.323,stone,paving)
    }
    for(const x of [l+.027,r-.027]){
      f.box(x,14.246,.716,.081,1.866,.081,0x252527)
      if(!f.coarse){
        f.box(x,15.615,.661,.099,.194,.047,0x434441)
        f.box(x,15.622,.635,.073,.123,.011,0xb6b3a3)
      }
    }
  }
  if(f.coarse)return
  const joint=0x676764
  for(let u=-.5;u<27.54;u+=.601)
    f.face(joint,[u,14.908,.69],[u,14.908,2.63],[u+.009,14.908,2.63],[u+.009,14.908,.69])
  for(const v of [1.262,1.862,2.462])
    f.face(joint,[-.62,14.908,v],[-.62,14.908,v+.009],[27.54,14.908,v+.009],[27.54,14.908,v])
}
