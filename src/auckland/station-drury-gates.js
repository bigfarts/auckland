import {parkReaders,parkPosts,southReaders,southPosts} from './station-drury-plan.js'
import {booth,payment,readers,slatRun} from './station-franklin-gates.js'
import {sign} from './station-furniture.js'

// Drury's two fare lines are different. The Great South Road entrance
// has the information case and booth on the left with three open lanes.
// Four lanes at Flanagan Road face the interchange. The only wide lane
// there is on the right. Relative positions from the opening photographs
// https://www.nzrailphotos.co.nz/photos/permalink/11188
// https://www.nzrailphotos.co.nz/photos/permalink/11197
const ink=0x222b36,navy=0x172338,steel=0x818892,cap=0xa3a8a9,white=0xdddeda
const pi=Math.PI
const label=(b,key,x,y,z,w,h)=>sign(b,'franklin',key,0,x,y,z,w,h)
export function drurySleeve(b,x,z){
  b.pipe([x,.012,z],[x,3.368,z],.107,0x562e26,'metal',.107,b.level?8:18)
  b.pipe([x,.005,z],[x,.034,z],.119,steel,'metal',.119,10)
  if(b.level>1)return
  // Silver inlays follow the sleeve around its curved front. The bands
  // are an approximation, not a reproduction of the original carving.
  const point=(a,h)=>[x+Math.sin(a)*.111,h,z+Math.cos(a)*.111]
  const stroke=(a,h,c,y,w=.008)=>b.line(...point(a,h),...point(c,y),w,.007,white,'metal')
  for(const d of [-1,1]){
    const row=y=>1.692+d*y
    for(const at of [.232,1.07]){
      const h=row(at)
      for(const dir of [-1,1]){
        stroke(0,h,dir*.623,h+.066)
        stroke(dir*.623,h+.066,0,h+.138)
        stroke(0,h,dir*.623,h-.066)
        stroke(dir*.623,h-.066,0,h-.138)
      }
      if(!b.level)for(let i=-2;i<=2;i++){
        const k=i%2?.27:.122
        stroke(-k,h+i*.026,k,h+i*.026,.016)
      }
    }
    for(const at of [.025,1.386])for(const dir of [-1,1]){
      let a=.12,h=row(at-.122)
      for(let j=1;j<=10;j++){
        const t=j*.448-.517
        const c=.618-Math.cos(t)*(.53-j*.036),y=row(at+Math.sin(t)*(.113-j*.007))
        stroke(dir*a,h,dir*c,y,.013)
        a=c;h=y
      }
    }
    if(!b.level)for(let j=0;j<3;j++)for(let i=0;i<4;i++){
      const h=row(.534+j*.102+i*.027)
      stroke(i*.167-.403,h,i*.167-.144,h,.013)
    }
  }
}
function overhead(b,role,x,y,z,w,h,out=true){
  b.box(x,y,z,w+.052,h+.037,.094,navy,'metal')
  b.at(x,y,z,out?0:pi,()=>label(b,role,0,0,.051,w,h))
  for(const d of [-1,1]){
    const a=x+d*(w*.5-.323)
    b.pipe([a,y+h*.5,z],[a,3.401,z],.038,steel,'metal',.038,7)
  }
}
function emergency(b,x,z){
  b.box(x,.852,z,.213,1.713,.198,0xf2571b,'metal')
  if(b.level>1)return
  sign(b,'help','',0,x,.691,z+.101,.194,1.211)
  sign(b,'helpHead','',0,x,1.423,z+.101,.194,.208)
  if(!b.level){
    b.box(x,.286,z+.103,.024,.512,.011,white)
    b.box(x,1.321,z+.105,.148,.069,.014,ink,'metal')
    b.box(x+.046,1.321,z+.122,.031,.034,.009,0xb8a99b)
  }
}
function information(b){
  b.at(-5.046,0,2.666,pi*.5,()=>{
    for(const i of [-1,1]){
      const x=i*.882
      b.box(x,1.171,0,.072,2.333,.102,cap,'metal')
      b.box(x,.012,0,.176,.019,.210,steel,'metal')
      b.box(i*.427,1.32,0,.858,1.29,.083,steel,'metal')
      b.box(i*.427,1.32,.045,.771,1.191,.014,0xbec3bb,'paint')
      if(!b.level){
        b.box(i*.427,1.823,.056,.766,.168,.012,navy)
        sign(b,'name','Drury',0,i*.427,1.821,.064,.723,.157)
        sign(b,'route','Drury',i>0?1:2,i*.427,1.283,.058,.387,.883)
        b.box(i*.427,1.32,.072,.766,1.194,.009,0x8498a3,'screenGlass')
      }
    }
    b.box(0,2.146,0,1.71,.373,.101,navy,'metal')
    label(b,'info',0,2.151,.053,1.644,.357)
  })
}
function casework(b,x,z){
  // Upper window, passenger instructions and inset handle on the
  // charcoal-blue kiosk. The service counter faces the paid side.
  booth(b,x,z)
  b.box(x-.631,1.536,z+.968,.847,1.126,.061,navy,'metal')
  b.box(x-.654,1.596,z+1.005,.519,.840,.015,0xc1c8c7,'metal')
  if(!b.level){
    b.box(x-.654,1.611,z+1.021,.443,.742,.018,0xd2d4cf)
    sign(b,'route','Drury',1,x-.654,1.622,z+1.035,.278,.643)
    label(b,'rules',x-.254,1.632,z+1.011,.175,.567)
    b.box(x+.938,1.045,z+.985,.047,.116,.047,steel,'metal')
    b.box(x+.879,1.068,z+1.032,.165,.025,.022,cap,'metal')
    for(const d of [-.571,.528])for(let k=0;k<5;k++)
      b.box(x+d,.168+.023*k,z+.967,.274,.011,.011,steel,'metal')
  }
}

// The ramp branches left at the bottom of the public stair. Mount
// the two return posts on the outside of the balustrade and keep the
// board clear of both the first riser and the full accessible route.
function stairDirection(b){
  b.at(1.057,0,-7.705,-.0228,()=>{
    for(const x of [-1.681,1.681]){
      b.box(x,1.377,0,.124,2.933,.146,ink,'metal')
      b.box(x,.082,0,.196,.192,.193,steel,'metal')
      if(!b.level){
        b.box(x,2.719,.013,.134,.013,.158,cap,'metal')
        b.box(x,2.834,.009,.151,.029,.152,cap,'metal')
      }
    }
    b.box(0,2.467,0,3.272,.477,.117,navy,'metal')
    label(b,'southStair',0,2.467,.061,3.238,.452)
    b.at(0,2.467,-.062,pi,()=>label(b,'southExit',0,0,0,3.243,.438))
  })
}
function south(b){
  stairDirection(b)
  casework(b,-2.519,-.834)
  slatRun(b,3.476,-1.454,3.779,pi*.5)
  slatRun(b,-3.49,-1.451,2.412,-pi*.5)
  b.at(-3.869,0,.376,-pi*.5,()=>{
    payment(b,0);payment(b,.938)
    b.box(.466,1.027,-.138,1.959,2.051,.097,ink,'metal')
    if(!b.level){
      b.box(1.444,1.011,.266,.059,1.97,.873,ink,'metal')
      b.at(1.478,1.493,.224,pi*.5,()=>label(b,'rules',0,0,0,.217,.674))
    }
  })
  information(b)
  drurySleeve(b,.073,1.787)
  emergency(b,4.018,2.532)
  overhead(b,'south',1.746,2.368,.012,3.033,.398)
  overhead(b,'southExit',1.77,2.384,-.611,3.18,.437,false)
  b.box(-1.104,1.683,-.441,.069,3.373,.079,ink,'metal')
  b.box(-.604,2.451,-.596,1.117,.699,.122,ink,'metal')
  b.at(-.604,2.45,-.661,pi,()=>label(b,'buses',0,0,0,1.027,.58))
}
function park(b){
  casework(b,4.601,-.675)
  for(const x of [-3.292,-2.348])payment(b,x)
  emergency(b,-1.746,.508)
  slatRun(b,-2.829,-.905,2.716)
  slatRun(b,-4.176,-.087,1.834,pi*.5)
  slatRun(b,-2.244,-2.809,3.797,pi*.5)
  slatRun(b,2.661,-2.612,4.141,pi*.5)
  slatRun(b,3.176,.335,.927)
  b.box(-1.343,1.674,1.761,.089,3.355,.094,ink,'metal')
  overhead(b,'park',-.736,2.356,.121,6.497,.414)
  overhead(b,'parkExit',.358,2.364,-.707,4.387,.421,false)
}

export function druryEquipment(b,west){
  const row=west?southReaders:parkReaders
  readers(b,false,row,west?0:row.length-1)
  if(west)south(b)
  else park(b)
  // Reuse the same openings, bollards and tactile strips in the
  // walking model, including the wider end gate on each side.
  for(const u of west?southPosts:parkPosts){
    const z=west?4.987:4.673
    b.pipe([u,-.007,z],[u,.882,z],.079,cap,'metal',.079,b.level?7:12)
    b.pipe([u,.778,z],[u,.816,z],.082,0xeeb925,'paint',.082,10)
    if(!b.level)b.pipe([u,.011,z],[u,.031,z],.111,steel,'metal',.111,12)
  }
  if(!b.level){
    const a=row[0]-.222,c=row.at(-1)+.217,w=c-a
    for(const z of [-1.427,1.394])b.face('tactile',0xf0bd40,[a,.011,z-.297],[a,.011,z+.297],
      [c,.011,z+.297],[c,.011,z-.297],[0,.301,0,.899,w,.899,w,.301])
  }
}
