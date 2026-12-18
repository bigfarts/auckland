import {word} from './architecture-frame.js'
import {bayFace,silver,white,steel,zinc,ink} from './airport-frame.js'
import {internationalRoofs,domesticRoofs,frontageRoof} from './airport-roofs.js'
import {intBays,domBays} from './airport-plan.js'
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

function airSide(f){
  // West pier B. The long glazed corridor sits above the apron and
  // projects south at the four dog-leg boarding lounges.
  const cream=0xd4d6d1
  const pier=(x,y,v,w,h,d,base=10.57)=>{
    const l=x-w*.5,r=x+w*.5,a=v-d*.5,b=v+d*.5
    f.box(x,base,v,w,y-base,d,0x91999b,cream,true)
    f.glass([l,b],[r,b],y+.001,h,0x87a0a4,1,1,2.256)
    f.glass([r,a],[l,a],y+.001,h,0x779397,1,1,2.256)
    f.glass([r,b],[r,a],y+.001,h,0x879195)
    f.glass([l,a],[l,b],y+.001,h,0x879195)
    f.box(x,h,v,w+.36,.51,d+.39,0xb9bebf,white)
    const n=Math.ceil(w/15)
    for(let j=0;j<n;j++)f.post(l+(j+.5)*w/n,v,3,base,.972)
  }
  pier(-594.4,16.55,-119.25,175.3,22.32,13.2)
  pier(-450.33,16.28,-101.8,129.88,21.982,31.1)
  for(const [i,x] of [-676.9,-585.5,-499.5,-412.6].entries()){
    const inboard=i<2?-112.45:-86.13
    const outboard=i<2?-75:-46.46
    const n=i<2?12.44:9.577
    const mid=(inboard+outboard)*.5
    f.box(x,10.467,mid,n,6.132,outboard-inboard,0xb2b9b7,cream,true)
    f.glass([x-n*.5,outboard],[x+n*.5,outboard],16.599,19.11,0x77868d)
    f.box(x,16.599,mid,n-.14,2.819,outboard-inboard-.16,0xbec3c2,cream)
    f.box(x-3.35,3.7,outboard-6.2,3.48,7,3.81,steel)
  }
  f.ring([[-386,-108],[-358,-108],[-313,-44],[-324,-39],[-366,-98],[-386,-98]],11,22.141,silver,white,0,2)
  f.ring([[-324,-42],[-304,-46],[-277,-48],[-255,22],[-248,19],[-221,70],[-237,118],
    [-325,58]],3,19.746,0x97a2a1,cream,1,3,3.52)
  f.ring([[-239,88],[-213,76],[-162,106],[-178,156],[-238,144]],4.3,14.436,0x9fa6a6,cream)
  // Step around the western hall. The two roofs overlap in plan but
  // the pier's lower return ends behind the public check-in counters.
  f.ring([[-213,76],[-195,68],[-165,32],[-184.51,50.58],[-170.74,66.419],
    [-154.72,82.92],[-153,133],[-181,141]],3.45,17.772,0x8e9999,cream)
  // Pier A at the bend, with the split-level service undercroft.
  f.ring([[-212,206],[-179,226],[-279,323],[-277,395],[-320,395],[-322,314]],5.24,22.53,0xafbdbe,white,1,3,3.03)
  f.ring([[-205,203],[-188,212],[-292,318],[-291,384],[-315,384],[-316,311]],22.35,23.234,0xa8acac,0xd2d5d3)
  for(const z of [330,367]){
    f.box(-298.22,22.53,z,36.5,.869,6.831,zinc)
    f.box(-298.22,23.399,z,12.41,1.082,5.571,steel,silver)
  }
}

export function international(f){
  airSide(f)
  // The front curtain follows a long arc, while the departures and
  // mezzanine volumes behind it step up toward the crown of the roof.
  const front=intBays.map(b=>b.at(0,b.depth-.403))
  const end=intBays.at(-1)
  front.push(end.at(end.length,end.depth-.403))
  f.ring([...front,[83,203],[0,190],[-19,183],[-28,221],[-50,257],[-71,252],
    [-88,249],[-121,225],[-163,223],[-184,228],[-236,185],[-238,144],[-207,108]],
    3.56,18.542,0x988f84,0xd0d4ce,1,3,2.612)
  f.ring([[-233,137],[-181,108],[-91,158],[-44,181],[-58,247],[-126,221],
    [-182,224],[-233,183]],18.54,23.556,silver,white)
  f.ring([[-214,126],[-188,117],[-123,156],[-166,209],[-196,217],[-226,185]],23.55,25.079,zinc,0xd4d6d1)
  f.ring([[-145,117],[-122,105],[-66,145],[-90,175],[-153,137]],18.54,23.75,zinc,0xcecfca)
  f.ring([[-161,171],[-114,110],[-94,123],[-139,183]],23.53,29.62,silver,white)
  f.ring([[-107,148],[-74,167],[-26,191],[-39,211],[-113,191]],18.54,24.108,silver,0xd1d6d2)
  internationalRoofs(f)
}

export function domestic(f){
  // Distinct island car park and covered public bridge over the drop-off.
  const slab=(x,u,z,v)=>f.box((x+u)*.5,11.48,(z+v)*.5,u-x,.77,v-z,zinc,silver,true)
  slab(415.482,527.078,343.99,395.41)
  slab(415.482,452.672,395.41,400.57)
  slab(457.037,527.078,395.41,400.57)
  for(let i=0;i<3;i++){
    const y=12.25+3.096*i
    const wall=(a,b)=>f.glass(a,b,y,y+2.666,silver,9,1,4.4)
    wall([527.09,344.14],[415.53,344.14])
    wall([415.53,344.14],[415.53,400.81])
    wall([527.09,400.81],[527.09,344.14])
    if(i)wall([415.53,400.81],[527.09,400.81])
    else{
      wall([415.53,400.81],[452.68,400.81])
      wall([457.04,400.81],[527.09,400.81])
    }
    f.box(471.28,y+2.666,372.28,111.596,.432,56.58,silver,white)
  }
  for(let i=0;i<9;i++)for(const v of [349,374,397])
    f.post(420.81+i*12.701,v,3.57,11.48,.632)
  domesticLink(f)
  // Low steel hall with a raised central lantern and articulated ends.
  f.ring([[324,473.4],[665,473.4],[665,492],[630,492],[630,505],[502,506],[493,521],
    [483,518],[460,496],[349,498],[349,521],[324,521]],3,13.212,0xa7a79e,white,1,2,2.92)
  f.box(675.47,3,468,20.7,11.14,14.73,zinc,white)
  f.box(384.93,13.19,491,63.35,2.896,9.021,silver,white)
  f.box(437.44,13.19,485.45,27.05,4.936,13.98,zinc,white)
  f.box(543.52,13.19,487.59,154.39,1.47,7.781,silver,white)
  for(const u of [372.3,419.4,474.8,502.5,562.41,630.27]){
    f.box(u,13.22,463.36,10.56,1.55,8.76,silver,0xb6bfbd)
    f.box(u,14.77,463.36,7.51,.61,3.4,steel,silver)
  }
  domesticRoofs(f)
}
