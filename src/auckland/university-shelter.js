// The former solid "Northern Underpass" footprint is a shallow red roof
// over a change of level. Its perimeter and elevation come from 2024
// Auckland points on BA32 3604 and the 15 cm orthophotography. Supports,
// metalwork and wayfinding within the shadow are approximations.
import {stationStrip} from './night-lamps-strips.js'

const centre=[1884.25,-526.4],angle=Math.atan2(-34.5,-34.25)
const clay=0x9b5246,bar=0x455559,base=0x97755d,trim=0xcdc8b4
export function underpassShelter(b){
  if(!b.covers(1863.44,-545.45))return
  b.at(centre[0],0,centre[1],-angle,()=>{
    b.box(28.346,39.16,-1.379,4.932,.168,8.843,0xb7ae98,'pierFace')
    b.box(28.346,39.261,-1.379,4.955,.049,8.881,clay,'metal')
    if(!b.level){
      for(let i=-11;i<=11;i++){
        b.box(28.346,39.292,-1.379+i*.383,4.948,.021,.024,0x7f463b,'metal')
      }
    }
    for(const t of [26.018,30.68]){
      b.box(t,39.154,-1.379,.17,.247,8.904,0x814334,'paint')
      b.box(t,39.243,-1.379,.193,.069,8.925,0x66564a,'metal')
      for(const v of [-5.806,-3.452,-.342,2.761]){
        const p=b.worldPoint(t,0,v)
        const y=b.ground(p.x,p.z)-.193
        const h=39.078-y
        b.box(t,y+h*.5,v,.165,h,.165,bar,'metal')
        b.box(t,y+.351,v,.245,.702,.24,base,'archBrick')
        b.box(t,y+.706,v,.273,.08,.264,trim,'kerb')
        b.hit(t,v,.203,.193)
      }
    }
    for(const v of [-5.762,-3.452,-.342,2.761]){
      b.box(28.348,39.062,v,4.87,.194,.142,bar,'metal')
      if(!b.level)b.box(28.348,38.972,v,4.87,.025,.204,0x40565c,'metal')
    }
    for(const v of [-4.638,1.241]){
      b.box(28.034,39.007,v,1.396,.096,.182,bar,'metal')
      stationStrip(b,28.034,38.95,v,1.339,.023,.155,0xfef0ce,v>0?37.08:35.15)
    }
    // Raised returns around the stair opening, clear of both flights.
    for(const [u,v,w,d] of [[30.476,-3.674,.186,4.161],[27.552,-1.731,5.73,.194],
      [27.37,-3.569,1.582,.174],[28.371,-5.764,4.326,.176]]){
      const p=b.worldPoint(u,0,v)
      const y=b.ground(p.x,p.z)-.19,h=38.107-y
      b.box(u,y+h*.5,v,w,h,d,base,'archBrick',.71)
      b.box(u,38.126,v,w+.055,.084,d+.055,trim,'kerb')
      b.hit(u,v,w,d)
    }
    b.at(25.888,38.858,-4.581,-Math.PI/2,()=>{
      b.box(0,0,0,2.136,.254,.06,0x1d3956,'metal')
      b.label('Northern Underpass',0,0,.032,2.005,.189,0xf1eee2,0x1d3956,'shop')
    })
  })
}
