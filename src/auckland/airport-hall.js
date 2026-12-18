import {stationStrip} from './night-lamps-strips.js'
import {white,zinc,silver,steel} from './airport-frame.js'
import {checkin} from './airport-checkin.js'
import {welcome,concessions,luggage} from './airport-welcome.js'

const porcelain=0xd4d6d1,linen=0xd4c9b4,beech=0xb78252
const light=0xfffaed,inside='airportInside'

// Use the same mitred edges as the terminal roof. The inlaid floor
// follows the developed length of the curved international frontage.
export function hallLining(f,bay,bays,L,R,soffit,international){
  const {level:y,length:w,depth:d}=bay
  let start=0
  for(let i=0;i<bay.i;i++)start+=bays[i].length
  const slab=(material,shade,a,b,c,e,uv,ao)=>
    f.b.face(material,shade,...[a,b,c,e].map(p=>f.top(...p)),uv,ao)
  const side=(setback,low,high,col)=>slab(inside,col,
    R(low,setback),L(low,setback),L(high,setback),R(high,setback),null,[.724,.724,.941,.941])
  const h=international?y+4.827:soffit
  const edge=international?9.84:-.04
  slab('airportFloor',international?0x8aacc0:0xc0b49f,
    L(y,d),R(y,d),R(y,-.242),L(y,-.242),
    [start,d,start+w,d,start+w,-.242,start,-.242],[.753,.753,1,1])
  side(d-.73,y,h,international&&bay.i>=8?linen:porcelain)
  side(d-.77,y,y+.195,steel)
  slab(inside,porcelain,L(h,edge),R(h,edge),R(h,d),L(h,d))
  if(international){
    side(edge,h,soffit,porcelain)
    side(edge-.019,h+.021,h+.115,steel)
    side(edge-.014,h+1.527,h+2.336,0x465354)
    side(edge-.023,h+2.336,h+2.388,silver)
    slab(inside,0xe7e6e1,L(soffit,-.04),R(soffit,-.04),R(soffit,edge),L(soffit,edge))
  }
}

function structure(f,b,international,soffit){
  const {w,y,i,full}=b
  const h=international?y+4.827:soffit
  if(international){
    // Lightweight curved truss between the entrance curtain and
    // the mezzanine. Horizontal louvres sit in the shadowed recess.
    const t=.172
    b.line([t,soffit-.113,.023],[t,soffit-.113,9.829],.205,porcelain)
    b.line([t,soffit-.981,.023],[t,soffit-.981,9.829],.142,porcelain)
    for(let j=0;j<7;j++){
      const p=j%2
      b.line([t,soffit-.174-.754*p,.031+j*1.394],
        [t,soffit-.921+.754*p,.031+(j+1)*1.394],.096,white)
    }
    for(let j=0;j<6;j++)b.box(w*.5,h+1.596+j*.122,9.757,w,.044,.143,zinc,inside)
    for(const t of [w*.263,w*.768]){
      b.box(t,soffit-.369,4.832,.164,.152,9.477,steel,inside)
      b.box(t,soffit-.419,4.832,.179,.056,9.312,light,'archLantern')
    }
  }
  // The fixtures at the public waiting areas emit onto the same
  // deferred field as street lighting. Extra recessed lights share
  // the ceiling material's indirect light at every time of day.
  for(const d of international?[11.851,15.516,19.181,22.846]:[2.217,5.882,9.547,13.212]){
    for(let k=0;k<5;k++){
      const t=w*(k+.5)/5
      if(full)b.box(t,h-.019,d,.634,.044,.646,zinc,inside)
      if(k===1||k===3){
        b.place(t,h-.062,d,0,()=>stationStrip(f.b,0,0,0,.539,.041,.536,light,y,true))
      }else b.box(t,h-.058,d,.538,.044,.543,light,'archLantern')
    }
  }
  for(const t of [w*.062,w*.703]){
    const d=international?10.48:11.532
    const timber=international&&i>=8&&i<12
    b.pipe(t,d,y,h,timber?.457:.339,timber?beech:porcelain,inside)
    b.pipe(t,d,y,y+.539,timber?.466:.351,steel,'metal')
    b.pipe(t,d,y+.539,y+.592,timber?.472:.357,silver,'metal')
    if(timber&&full){
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6
        const x=t+Math.cos(a)*.446,z=d+Math.sin(a)*.446
        b.post(x,z,y+.616,h,.053,0x513323,inside)
      }
    }
    b.obstacle(t,d,timber?.855:.666,timber?.855:.666)
  }
}

export function passengerHall(f,b,international,soffit){
  structure(f,b,international,soffit)
  // Public hall layout approximated from Auckland Airport's visitor
  // maps and public photographs. Door axes are always kept clear.
  const {i}=b
  if(international){
    const h=b.y+4.827
    if(i===8)return welcome(f,b,h)
    const zone=['E','E','D','C','C','B','A','A'][i]||(i>=12?'T':null)
    if(zone)return checkin(f,b,true,h,zone)
    return concessions(f,b,true,h)
  }
  if(i===10||i===11||i===14)return luggage(f,b)
  const zone=i<3?'A':i>4&&i<9?'B':i>14?'C':null
  if(zone)return checkin(f,b,false,soffit,zone)
  concessions(f,b,false,soffit)
}
