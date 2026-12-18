// Auckland's New Lynn transit interchange. Four steel roof bays and
// three glazed lanterns, ochre braces and a shaded glass bus frontage.
// Layout from the LINZ survey and site photographs by NZ Strong.
import {trenchSection,lynnTop,lynnPoint} from './streetscape-lynn.js'
import {own} from './streetscape-lynn-structure.js'
import {stationStrip} from './night-lamps-strips.js'

const steel=0x404545,dark=0x212729,silver=0xbfc3c0,white=0xeeeae0,ochre=0xf0a228
const slate=0x223640,roof=0xd9dcdb,glass=0x9dafb2,red=0x985347,cream=0xebe4d4
const start=-227.866,end=-154.094,span=19.51,w=(end-start-3*span)
const height=23.162,top=height-.43,north=-.97,south=-18.9,center=(north+south)*.5
const datum=(u,v)=>lynnTop(trenchSection(u),v)+.132

function bay(b,l,r){
  const u=(l+r)*.5,depth=north-south+3.66
  if(!own(b,u,center))return
  b.box(u,height-.167,-center,r-l,.341,depth,roof,'metal')
  b.box(u,height-.374,-center,r-l-.216,.089,depth-.14,0xb9b5a9,'pierFace')
  for(const side of [-1,1]){
    const d=-center+side*depth*.5
    b.box(u,height-.161,d,r-l+.036,.437,.13,silver,'metal')
    const x=side>0?l:r
    b.box(x,height-.318,-center,.176,.66,depth,0x939b99,'metal')
    if(b.level===2)continue
    b.box(u,height-.287,d+side*.084,r-l,.078,.136,steel,'metal')
    for(let j=0;j<4;j++){
      const z=(j+.5)*depth/4-center-depth*.5
      if(!b.level)b.box(x,height+.074,z,.231,.118,.316,0xb0b1ae,'metal')
    }
  }
  if(b.level===2)return
  for(let i=0;i<12;i++){
    const x=l+(i+.5)*(r-l)/12
    b.box(x,height+.027,-center,.023,.053,depth-.131,silver,'metal')
    b.box(x,height-.434,-center,.017,.04,depth-.241,0x7c827f,'metal')
  }
  for(let j=0;j<3;j++){
    const x=l+(j+.5)*(r-l)/3
    b.box(x,top-.144,-center,.121,.235,north-south-.29,0x777d7a,'metal')
    for(const side of [-1,1]){
      const z=-center-side*4.5
      b.box(x,top-.313,z,.084,.138,4.73,steel,'metal')
      stationStrip(b,x,top-.397,z,.066,.041,3.87,white,datum(x,-z))
    }
  }
}
function lantern(b,l,r){
  const u=(l+r)*.5
  if(!own(b,u,center))return
  const high=height+.206,low=height-.027
  for(const [a,c,y,h] of [[l,u,low,high],[u,r,high,low]]){
    b.face('screenGlass',glass,[a,y,-south-.025],[c,h,-south-.025],[c,h,-north+.025],[a,y,-north+.025])
    b.line(a,y-.054,-south-.032,c,h-.054,-south-.032,.133,.099,steel,'metal')
    b.line(a,y-.051,-north+.032,c,h-.051,-north+.032,.133,.099,steel,'metal')
  }
  b.box(u,high-.064,-center,.092,.12,north-south,steel,'metal')
  const n=b.level===2?5:15
  for(let i=0;i<n;i++){
    const z=-(south+(north-south)*i/n)
    b.box(u,top+.091,z,r-l,.158,.123,ochre,'metal')
    if(!b.level){
      b.line(l,low-.09,z,u,high-.08,z,.065,.054,0x575e5d,'metal')
      b.line(u,high-.08,z,r,low-.09,z,.065,.054,0x575e5d,'metal')
    }
  }
}

function face(b,l,r,v,side,door){
  const u=(l+r)*.5,d=r-l
  if(!own(b,u,v))return
  const z=-v,foot=datum(u,v),knee=19.09
  const signSide=side>0?Math.PI:0
  const bearing=side===1
  const edge=z-side*.13
  const emin=foot-.235
  b.box(u,top-.072,z,d,.155,.16,steel,'metal')
  b.box(u,knee,z,d,.209,.207,dark,'metal')
  b.box(u,knee+.209,z,d,.149,.101,silver,'metal')
  if(!door){
    b.box(u,foot+.353,z,d,.971,.128,bearing?0x5d6060:red,'pierFace',.625)
    b.hit(u,z,d,.153)
  }else{
    b.at(u,0,z,signSide,()=>{
      b.box(0,knee-.336,.178,d+.036,.448,.165,slate,'metal')
      b.label('New Lynn Station',0,knee-.329,.267,d-.208,.382,0xffffff,slate,'station')
      if(b.level<2)for(const side of [-1,1]){
        b.box(side*(d*.5-.373),foot+1.263,.019,.836,2.527,.113,silver,'metal')
        b.face('screenGlass',glass,[side*d*.5,foot,.081],[side*(d*.5-.764),foot,.081],
          [side*(d*.5-.764),knee-.623,.081],[side*d*.5,knee-.623,.081])
        b.box(side*(d*.5-.746),foot+1.284,.107,.052,2.559,.076,steel,'metal')
        b.hit(side*(d*.5-.373),0,.767,.083)
      }
    })
  }
  const count=door?2:8
  const width=d/count
  for(let i=0;i<count;i++){
    const a=l+i*width,c=a+width
    b.box(a,(emin+top)*.5,z,.097,top-emin,.129,steel,'metal')
    if(!door)b.face('screenGlass',glass,[a,foot+.719,z],[c,foot+.719,z],[c,knee,z],[a,knee,z])
    const mat=b.level===2?'pierFace':i%4===2?'paua':'screenGlass'
    b.face(mat,i%4===2?0x85a4ad:glass,[a,knee,z],[c,knee,z],[c,top,z],[a,top,z])
    if(b.level===2)continue
    const col=i%2?0xaeb6b4:0xd5d8d5
    if(bearing&&!door){
      const x=a+.044
      b.box(x,(top+knee)*.5,edge-side*.178,.057,top-knee,.683,col,'metal')
      b.box(x,top-.018,edge-side*.756,.052,.168,1.218,0x8b9998,'metal')
      if(!b.level){
        for(const y of [knee+.611,knee+2.569])b.box(x,y,z-.426,.108,.089,.927,steel,'metal')
      }
    }
    if(!b.level&&!door){
      b.box((a+c)*.5,foot+1.226,z-side*.03,width,.032,.021,0xc6cfcf,'metal')
      b.box((a+c)*.5,21.073,z,width,.038,.052,steel,'metal')
      if(i%2===0)b.box(a+.162,foot+1.193,z-side*.051,.133,.094,.021,white)
    }
  }
  if(!door){
    // The steel V's are carried clear of the uninterrupted glazing.
    for(const f of [-1,1]){
      const x=u+f*d*.468
      const y=datum(u,v)+.106,p=top+.171,offset=side*.312
      b.pipe([u,y,z-offset],[x,p,z-offset],.116,ochre,'paint',.116,b.level?6:10)
      if(!b.level){
        const t=(knee-y)/(p-y)
        b.box(u+(x-u)*t,knee,z-offset,.48,.11,.472,steel,'metal')
      }
    }
    b.box(u,foot+.122,z-side*.312,.636,.264,.546,0x6b6354,'metal')
    b.hit(u,z-side*.312,.638,.548)
    if(!b.level){
      for(const f of [-1,1])b.box(u+.228*f,foot+.27,z-side*.312,.05,.062,.05,steel,'metal')
    }
  }
  if(!bearing)return
  // Continuous shallow passenger awning, charcoal edge and drain.
  b.box(u,knee+.139,z-1.168,d,.153,2.489,steel,'metal')
  b.box(u,knee+.09,z-2.405,d,.216,.075,dark,'metal')
  if(!b.level){
    for(let i=0;i<4;i++){
      const x=l+(i+.5)*d/4
      b.box(x,knee+.024,z-1.182,.11,.154,2.37,dark,'metal')
    }
    stationStrip(b,u,knee+.049,z-1.314,d*.538,.061,.116,white,datum(u,1.314-z))
  }
}

function endWall(b,u,side){
  if(!own(b,u,center))return
  const high=height-.246,low=15.708
  const n=9,d=(north-south)/n
  for(let i=0;i<n;i++){
    const z=-north+i*d
    b.box(u,(low+high)*.5,z,.153,high-low,.155,steel,'metal')
    b.face('screenGlass',glass,[u,low,z],[u,low,z+d],[u,high,z+d],[u,high,z])
    b.box(u,16.593,z+d*.5,.227,1.774,d,side===1?0x646867:red,'pierFace',.49)
  }
  b.box(u,19.309,-center,.286,.26,north-south,steel,'metal')
  b.box(u,21.516,-center,.19,.067,north-south,steel,'metal')
  b.hit(u,-center,.223,north-south)
}

function west(b){
  if(!own(b,-244.81,-.17))return
  b.box(-244.26,19.138,.18,29.34,.213,3.138,0x747e80,'metal')
  for(const side of [-1,1])b.box(-244.26,19.073,.18+1.532*side,29.38,.278,.086,steel,'metal')
  for(let i=0;i<=5;i++){
    const u=-258.195+i*5.503
    b.box(u,17.53,.616,.166,3.086,.168,steel,'metal')
    b.box(u,18.957,.219,.168,.151,2.953,steel,'metal')
    b.hit(u,.616,.183,.217)
    if(!b.level&&i<5){
      stationStrip(b,u+2.755,18.978,.478,2.476,.052,.105,white,datum(u+2.755,-.478))
      b.box(u+2.755,16.574,.048,2.63,.113,.472,0x998167,'siding')
      for(const f of [-1,1])b.box(u+2.755+f,16.356,.048,.093,.428,.221,steel,'metal')
      b.hit(u+2.755,.048,2.63,.476)
    }
  }
}

function service(b){
  if(!own(b,-169.28,-9.446))return
  const u=-167.147,y=datum(u,-9.916)
  b.box(u,y+1.454,9.916,7.115,3.369,6.583,red,'pierFace',.636)
  b.box(u,y+3.209,9.916,7.393,.12,6.845,steel,'metal')
  b.hit(u,9.916,7.115,6.583)
  b.at(u-3.621,y,9.916,-Math.PI*.5,()=>{
    b.box(0,1.524,0,4.561,1.499,.186,slate,'metal')
    b.box(0,1.522,.121,4.284,1.391,.118,0x50636b,'metal')
    b.box(0,.815,.278,4.713,.095,.482,white,'metal')
    b.label('Tickets',0,2.634,.133,2.197,.402,white,slate,'station')
    for(const x of [-2.171,0,2.171])b.box(x,1.587,.193,.056,1.42,.065,silver,'metal')
  })
  for(const side of [-1,1]){
    for(const x of [-1.439,1.439]){
      const z=9.916+side*3.42
      b.box(u+x,y+1.069,z,.962,2.126,.317,slate,'metal')
      b.box(u+x,y+1.487,z+side*.18,.718,.568,.076,0x698b94,'metal')
      b.box(u+x,y+.91,z+side*.18,.84,.185,.091,0x318792)
    }
  }
}

function validators(b){
  const u=-178.07
  for(let j=0;j<6;j++){
    const z=6.937+j*1.097,y=datum(u,-z)
    if(!own(b,u,-z))continue
    b.box(u,y+.506,z,1.195,1.09,.192,0x959c9c,'metal',.636)
    b.box(u,y+1.073,z,1.207,.093,.209,steel,'metal')
    b.box(u+.401,y+1.142,z,.294,.06,.188,0x2b9aaf)
    b.hit(u,z,1.21,.208)
    if(!b.level){
      for(const side of [-1,1])b.box(u+.603*side,y+.86,z,.019,.143,.118,0x89ae6c)
      b.box(u,y+.174,z,1.18,.396,.197,0x465057,'metal')
    }
  }
}

function palms(b){
  for(const [x,z] of [[-176,22.45],[-167,22.9],[-161,21.95]]){
    if(!own(b,x,-z))continue
    const y=b.ground(...lynnPoint(x,-z))
    const p=[[-1.864,-1.363],[2.089,-1.14],[-.702,1.773]].map(([dx,dz])=>[x+dx,y+.344,z+dz])
    b.face('kerb',0x615849,p[0],p[2],p[1])
    for(let i=0;i<3;i++){
      const a=p[i],c=p[(i+1)%3]
      b.line(a[0],a[1]-.188,a[2],c[0],c[1]-.188,c[2],.596,.194,cream,'pierFace')
      if(i===1)b.line(a[0],a[1]+.134,a[2],c[0],c[1]+.134,c[2],.131,.384,0x9f7952,'siding')
    }
    b.hit(x,z,2.51,1.873)
  }
}

export function hall(b){
  for(let i=0;i<4;i++){
    const l=start+i*span,r=l+w
    bay(b,l,r)
    for(const side of [-1,1]){
      const v=side>0?north:south
      face(b,l,r,v,side,false)
      if(i<3)face(b,r,l+span,v,side,true)
    }
    if(i<3)lantern(b,r,l+span)
  }
  endWall(b,start,-1);endWall(b,end,1)
  west(b)
  if(b.level===2)return
  palms(b)
  validators(b)
  service(b)
}
