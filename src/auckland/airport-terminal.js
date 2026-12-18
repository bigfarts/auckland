import {word} from './architecture-frame.js'
import {bayFace,silver,white,steel,zinc,ink} from './airport-frame.js'
import {internationalRoofs,domesticRoofs,frontageRoof} from './airport-roofs.js'
import {internationalShell,domesticShell} from './airport-mass.js'
import {domesticLink} from './airport-bridge.js'
import {entrance} from './airport-entrances.js'
import {hallLining,passengerHall} from './airport-hall.js'
import {approachSlabs} from './airport-forecourt.js'
import {trim} from './airport-trim.js'

// Use the passenger entrances, not the drip lines of the projecting
// roofs, as the leading edge of each hall. Dimensions follow the roof
// breaks in the one-metre surface model and the LINZ building outlines.
export function concourse(f,bays,international,bay){
  const first=bays[0],final=bays.at(-1)
  const h=first.level
  const top=international?20.35:13.48
  const soffit=international?15.45:10.37
  const rim=international?8.085:4.36
  const back=first.depth
  const roof=international?0xaeb4b3:0xc1c8c6
  const edges=bays.map(b=>b.at(0)).concat([final.at(final.length)])
  const normals=edges.map((_,i)=>{
    const a=bays[Math.max(i-1,0)],b=bays[Math.min(i,bays.length-1)]
    const x=a.dx+b.dx,z=a.dz+b.dz
    const m=1/Math.hypot(x,z)
    return [-z*m,x*m]
  })
  const at=(j,y,d=0)=>[edges[j][0]+normals[j][0]*d,y,edges[j][1]+normals[j][1]*d]
  const {i,length:w,door}=bay
  const b=bayFace(f,bay)
  const L=(y,d)=>at(i,y,d),R=(y,d)=>at(i+1,y,d)
  const strip=(y,d,m,colour,mode=18)=>f.face(colour,L(y,m),R(y,m),R(y,d),L(y,d),mode)
  // The public face and the back wall remain distinct. This also
  // leaves space for a sheltered, walkable arrivals/check-in strip.
  if(f.coarse)strip(h,-.242,back,0xb1aba1)
  else hallLining(f,bay,bays,L,R,soffit,international)
  b.panel(0,w,2.55,h,0,steel)
  const doorHalf=door?3.226:0
  const spans=door?[[0,w*.5-doorHalf],[w*.5+doorHalf,w]]:[[0,w]]
  for(const [l,r] of spans){
    b.panel(l,r,h,h+.18,0,0x364145)
    if(f.coarse)b.glass(l,r,h+.18,h+3.58,.002,0x7e979b,1)
  }
  if(door)b.panel(w*.5-doorHalf,w*.5+doorHalf,h+3.31,h+3.58,0,ink)
  b.panel(0,w,h+3.58,h+3.99,0,ink)
  if(international){
    if(f.coarse)b.glass(0,w,h+3.99,soffit,.045,0x98a6a8,0,0,2)
    b.panel(0,w,soffit,top,0,0x96a0a2)
  }else b.panel(0,w,h+3.99,top,0,0x989ea0)
  const shallow=international&&(i===0||i>10)
  const edge=shallow?5.94:rim
  const tip=international?top-.143+(i%2)*.018:soffit+.397
  strip(soffit,.01,-edge,international?0x92948e:0xafb6b8)
  strip(top,-(international?edge:.16),back,roof,27)
  if(!international)strip(tip,-edge,-.075,white,27)
  f.face(international?0x52616b:white,R(soffit,-edge),L(soffit,-edge),L(tip,-edge),R(tip,-edge))
  if(!f.coarse&&international){
    const d=-edge-.026
    const panel=[R(soffit,d),L(soffit,d),L(tip,d),R(tip,d)]
    const a=tip-soffit
    f.b.face('airportClad',0x596871,...panel.map(p=>f.top(...p)),[w,0,0,0,0,a,w,a])
  }
  if(international){
    const p=L(soffit-.056,-edge-.271),q=R(soffit-.056,-edge-.271)
    f.line(p,q,.354,silver,.692)
    if(!f.far)for(let j=0;j<6;j++){
      const p=b.pt((j+.5)*w/6,soffit-.218,-edge)
      f.line(p,b.pt((j+.5)*w/6,soffit-.218,-.149),.21,steel,.189)
    }
  }
  f.line(L(tip,-edge),R(tip,-edge),.173,0xa2a9a8,.148)
  // Continuous shaded return, kept clear of the passenger area.
  f.face(0x9da29f,L(h,back),R(h,back),R(top,back),L(top,back))
  f.face(0x555f60,R(h,back-.072),L(h,back-.072),L(top,back-.072),R(top,back-.072))
  if(f.coarse)strip(soffit,back,-.04,0xc7ccc9)
  if(!f.coarse){
    // Close the return behind the fascia and the side reveals.
    f.face(0xabb2ae,L(soffit,.123),R(soffit,.123),R(top,.123),L(top,.123))
    if(i===0||i===bays.length-1||international&&(i===1||i===10)){
      const side=i<2?L:R
      f.face(silver,side(soffit,-edge),side(soffit,.01),side(tip,.01),side(tip,-edge))
    }
  }
  frontageRoof(f,bay,top,international)
  if(international){
    // Sawtooth rooflights alternate with opaque bays along the curve.
    const triangle=(x,y,d)=>b.pt(w*.54+x,y,d)
    for(const sign of [-1,1]){
      const p=triangle(0,top+.012,15.9),q=triangle(sign*4.9,top+.012,1.34)
      const a=triangle(0,top+2.16,3.39)
      f.face(sign>0?0x556d73:0x839094,...(sign>0?[p,q,a]:[p,a,q]),null)
    }
    f.face(0x4b6468,triangle(4.9,top+.012,1.34),triangle(-4.9,top+.012,1.34),triangle(0,top+2.16,3.39),null)
  }
  if(!f.coarse){
    approachSlabs(f,bay,L,R)
    entrance(f,bay,international,spans,soffit,edge)
    const face=trim(f,bay)
    passengerHall(f,face,international,soffit)
    const d=international?-.047:-.032
    if(!international)face.clad(0,w,h+4.018,top,d,0xb2b4b1)
  }else if(door){
    const size=international?7.25:5.42
    b.sign(w*.5,h+3.98,-.281,size,.877,
      international?(door<8?'Departures':'Arrivals'):'Door '+door)
  }
  if(international&&i===5)
    word(f,'AUCKLAND',bay.pt(w*.49,16.124,-8.21),3.26,23.17,0xffffff,[-bay.dx,-bay.dz])
  if(!international&&i===10)word(f,'DOMESTIC',[537.4,11.126,455.91],1.982,14.24,0xf3f5f4)
  for(const [k,flip] of [[0,false],[bays.length,true]]){
    if(bay!==(flip?final:first))continue
    const points=[at(k,h),at(k,h,back),at(k,top,back),at(k,top)]
    f.face(zinc,...(flip?points.reverse():points))
    if(!f.coarse)f.b.face('airportInside',0xc0bcb9,...points.reverse().map(p=>f.top(...p)))
  }
}

export function international(f){
  internationalShell(f)
  internationalRoofs(f)
}

export function domestic(f){
  domesticShell(f,domesticLink)
  domesticRoofs(f)
}
