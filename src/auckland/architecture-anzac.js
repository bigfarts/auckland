// Anzac Avenue and the steep sites down to Beach Road. Changes of level,
// roof overhangs and heights were checked against LINZ's metre surface.
// Visual references, used only for proportions and construction details:
// https://www.metalroofing.org.nz/feature-articles/copthorne-hotel
// https://nigelmckenna.com/portfolios/unilodge-on-anzac/
// https://kalmar.co.nz/project/anzac-ave-unilodge/
// https://22degrees.co.nz/project/te-tirohanga-o-te-toangaroa-128-anzac-avenue-auckland-cbd/
// https://commons.wikimedia.org/wiki/File:Auckland_skyline_PA01.jpg
import {word} from './architecture-frame.js'
import {buildingAxes} from './architecture-towerlines.js'

const steel=0xa1a8a6,light=0xd0d3ce,slate=0x3f484e,ink=0x282d32,pearl=0xe6e4df
const tau=Math.PI*2

// Traverse the elevations clockwise as seen from inside. A positive
// setback on this local axis projects a sill, jamb or balcony outwards.
export function side(f,[x,z],[u,v]){
  const w=Math.hypot(u-x,v-z),c=(u-x)/w,s=(v-z)/w
  const pt=(a,y,d=0)=>[x+c*a-s*d,y,z+s*a+c*d]
  const skin=(a,b,h,k,col,d=0,mode=18)=>
    f.face(col,pt(a,h,d),pt(b,h,d),pt(b,k,d),pt(a,k,d),mode)
  const trim=(a,b,h,k,col,d=.11)=>skin(a,b,h,k,col,d,28)
  const glass=(a,b,h,k,col,cols,rows,form=1,d=0)=>
    f.glass(col,form,cols,rows,pt(a,h,d),pt(b,h,d),pt(b,k,d),pt(a,k,d))
  function lip(a,b,h,k,d,col,top=col){
    skin(a,b,h,k,col,d)
    f.face(top,pt(a,k,d),pt(b,k,d),pt(b,k),pt(a,k))
    f.face(col,pt(a,h),pt(a,h,d),pt(a,k,d),pt(a,k))
    f.face(col,pt(b,h,d),pt(b,h),pt(b,k),pt(b,k,d))
    if(d>.2||!f.coarse)f.face(col,pt(a,h),pt(b,h),pt(b,h,d),pt(a,h,d))
  }
  return {w,pt,skin,trim,glass,lip,axis:[c,s]}
}
const outline=(l,a,r,b)=>[[l,b],[r,b],[r,a],[l,a]]
const points=(ring,h)=>ring.map(([x,z])=>[x,h,z])
function join(f,ring,y,h,wall,deck){
  f.shell(points(ring,y),points(ring,h),wall,deck)
}
export function service(f,x,z,y,w,d,h,colour){
  f.box(x,y-.041,z,w,h,d,colour,steel)
  f.box(x,y+h-.077,z,w+.287,.131,d+.287,0x56595c,0x787a79)
  const l=x+w*.5
  f.face(0x606363,[l+.096,y+.264,z+d*.291],[l+.096,y+.264,z-d*.291],
    [l+.096,y+h*.773,z-d*.291],[l+.096,y+h*.773,z+d*.291],28)
}

// Five repeating room levels sit behind the limestone piers. The dark
// metal mansard is broken at each room by glazed dormers with metal trims.
function copthorne(f){
  const y=6.52,h=20.43,head=22.813
  const l=.161,r=15.171,a=.133,b=38.184,depth=b-a
  const body=0xc2bfb2,stone=0xb3b1a7,roof=0x383436,frame=0x38393c
  const lower=outline(l,a,r,b),upper=outline(l+.294,a+.333,r-.27,b-.333)
  const cornice=outline(l-.556,a-.447,r+.527,b+.431)
  for(const [u,v] of [[l,r],[r,l]]){
    const edge=side(f,[u,u===r?b:a],[u,u===r?a:b])
    edge.skin(0,depth,y,h,body)
    const along=[1.52,5.025,8.57,12.053,15.578,19.074,22.591,26.111,29.63,33.103]
    for(let j=0;j<along.length;j++){
      const x=along[j]
      // Leave the two narrow vertical service strips visible between bays.
      const half=j===7?.517:1.093
      edge.glass(x-half,x+half,y,h,0x171c1d,2,5,1,.141)
      for(const t of [x-half-.061,x+half+.061]){
        if(f.far)edge.trim(t-.065,t+.065,y,h,frame,.238)
        else edge.lip(t-.065,t+.065,y,h,.314,frame)
      }
      for(let k=1;k<5;k++){
        const y0=y+(h-y)*k/5
        if(f.far)edge.trim(x-half,x+half,y0-.527,y0+.244,0x202729,.392)
        else edge.lip(x-half,x+half,y0-.527,y0+.244,.397,0x20272a)
      }
      const p=edge.pt(x-half,h,.611),q=edge.pt(x+half,h,.611)
      const m=edge.pt(x-.815,head-.182,.572),n=edge.pt(x+.815,head-.182,.572)
      f.glass(0x172329,0,2,1,p,q,n,m)
      f.face(frame,m,n,edge.pt(x+.815,head-.182,-.41),edge.pt(x-.815,head-.182,-.41))
      for(const [start,end] of [[p,m],[q,n],[m,n]])f.line(start,end,.155,light)
    }
    edge.lip(0,depth,y-.029,y+.132,.297,stone)
    edge.lip(0,depth,h-.102,h+.021,.509,frame)
    for(let i=0;i<9;i++){
      const centre=(along[i]+along[i+1])*.5
      word(f,'COPTHORNE'[i],edge.pt(centre,h+.667,.449),1.099,1.113,pearl,edge.axis)
    }
  }
  for(const z of [a,b]){
    const short=z===a?side(f,[r,z],[l,z]):side(f,[l,z],[r,z])
    short.skin(0,short.w,y,h,body)
    for(const x of [1.091,6.112,12.93]){
      short.glass(x-.721,x+.721,y,h,0x20272b,1,5,0,.123)
    }
  }
  f.shell(points(cornice,h),points(upper,head),roof,0x646566)
  f.shell(points(lower,h-.036),points(cornice,h),frame)
  const box=outline(8.59,8.1,15.031,13.079)
  join(f,box,head-.069,24.639,0x423b39,0x393a39)
  f.shell(points(box,24.621),points(outline(8.912,8.42,14.711,12.743),25.812),roof,0x68665e)
  service(f,11.74,10.6,25.801,4.042,3.796,1.226,0x494444)
  service(f,6.211,20.285,head,4.308,9.796,.931,0x71706b)
}

// The student residence has an elliptical floor plan, a narrow silver
// profiled-metal skin and groups of windows between the heavier ribs.
function unilodge(f){
  beachRoad(f)
  const n=40,y=9.28,h=59.716,north=18.609
  const ellipse=(i,a=0)=>{
    const t=-i*tau/n
    return [14.197+(14.581+a)*Math.cos(t),26.746+(8.137+a)*Math.sin(t)]
  }
  const path=Array.from({length:n},(_,i)=>ellipse(i))
  const shade=0x858887
  for(let i=0;i<n;i++){
    const s=side(f,path[i],path[(i+1)%n])
    const j=(i+20)%20,full=j===0||j===1||j===17||j===14||j===7
    if(full){
      s.skin(0,s.w,y,h,shade,0,25)
    }else{
      s.glass(0,s.w,y,h,0x919495,j===2||j===12?1:2,17,6)
    }
    // Horizontal beads are visible at roof level. The lower ones merge
    // into the sheet colour before the building reaches the horizon.
    if(!f.coarse&&full)for(let k=1;k<17;k++){
      const t=y+k*(h-y)/17
      s.trim(0,s.w,t-.044,t+.028,0x767a7a,.024)
    }
    if([0,2,6,7,8,12,14,15,17,19].includes(j)){
      const [u,v]=ellipse(i,.068)
      f.line([u,y,v],[u,h+.11,v],.114,steel)
    }
  }
  for(const i of [19,39]){
    const [x,z]=ellipse(i,.157)
    f.box(x,y,z,.298,h-y+.04,.427,0xe9c029)
  }
  const rim=Array.from({length:n},(_,i)=>ellipse(i,.067))
  join(f,rim,h-.052,h+.154,0x959a99,0x696966)
  for(const u of [10.312,18.11])for(const v of [north+5.876,north+10.615]){
    f.box(u,h+.12,v,1.214,.264,1.164,0xb4b5b4,0x989a98)
  }
}

// The Beach Road elevation is separated from its uphill address by
// 20 metres of ground level. A grid of metal louvres fronts the glazing.
function beachRoad(f){
  const edge=side(f,[62.984,35.589],[62.282,-.057])
  const y=-11.33,base=-7.414,h=9.329,body=0x657377
  edge.skin(-.046,edge.w+.046,y-.496,h+.119,slate,.012)
  const bays=11,w=edge.w/bays
  for(let k=0;k<bays;k++){
    const x=w*k,r=x+w
    edge.glass(x,r,base,h,body,3,5,1,.134)
    if(!f.far){
      for(let i=1;i<3;i++){
        const a=x+i*w/3
        edge.trim(a-.036,a+.048,base,h,0x8c9392,.188)
      }
      for(let i=1;i<26;i++){
        const a=base+i*(h-base)/26
        edge.trim(x,r,a-.033,a+.042,0xb2bcba,.33)
      }
    }
    edge.glass(x,r,y+.452,base-.021,0x485254,3,1,1,.156)
    if(k===3||k===10){
      edge.lip(x-.042,r+.021,y+3.034,y+3.29,1.129,0x626c72,0x7c8487)
    }
    if(!f.coarse){
      edge.lip(x-.069,x+.072,y+.151,base,.294,0x454a4d)
      edge.lip(x+.191,r-.209,y-.116,y+.468,.222,0x858886)
    }
  }
  for(let k=0;k<=bays;k++){
    const x=w*k
    if(f.far)edge.trim(x-.117,x+.125,base,h+.214,steel,.337)
    else edge.lip(x-.094,x+.117,base,h+.214,.472,steel)
  }
  for(let k=0;k<=5;k++){
    const t=base+(h-base)*k*.2
    edge.trim(0,edge.w,t-.135,t+.151,steel,.282)
    if(k>=5)continue
    for(let j=1;j<=4;j++){
      edge.trim(0,edge.w,t+.681*j-.066,t+.681*j+.036,0xbabfbe,.247)
    }
  }
  for(let k=1;k<9;k++){
    const u=49.921+k*1.801
    if(k%2===0)continue
    f.box(u,h-.067,19.992,1.291,.412,2.061,0xb6b7b3,steel)
  }
  edge.lip(-.141,edge.w+.14,base-.194,base+.074,.44,slate)
  if(!f.coarse){
    edge.lip(w*9.184,w*10.937,y+2.41,y+3.038,.407,ink)
    word(f,'UNILODGE',edge.pt(10.061*w,y+2.521,.47),.387,4.017,pearl,edge.axis)
  }
  service(f,55.131,18.389,h,4.31,1.848,2.614,0x7f898d)
}

// A separate 16.56 m² outline at the uphill approach contains the
// roller shutter equipment room. It is below the distant pack threshold
// and its surface confirms a flat cap 4.5 m above the forecourt.
function serviceWing(f){
  const pad=[[-39.715,13.151],[-36.149,13.652],[-35.647,9.18],[-39.114,8.69]]
  const y=20.063,head=24.642
  join(f,pad,18.92,head,0x606269,0x969897)
  const end=side(f,pad[3],pad[0]),width=end.w
  end.skin(.426,width-.483,y+.14,head-.651,0x484c50,.032)
  end.skin(.541,width-.588,y+.207,head-.849,0xabaaa4,.084)
  for(const a of [.385,width-.574]){
    end.lip(a,a+.123,y+.047,head-.716,.156,slate)
  }
  if(!f.coarse){
    for(let i=1;i<=33;i++){
      const h=y+.173+i*.104
      end.trim(.556,width-.6,h,h+.017,0x7b7b78,.101)
    }
    end.lip(.471,width-.514,y+.215,y+.256,.161,slate)
    end.lip(.54,width-.612,head-.878,head-.566,.131,0x505458)
    end.lip(.767,width-.774,y+.572,y+.597,.116,0x979898)
  }
  for(let j=0;j<4;j++){
    const e=side(f,pad[j],pad[(j+1)%4])
    e.trim(0,e.w,head-.104,head+.078,0x4f5255,.066)
  }
}

export function anzacApron(g,b){
  const limit=b.size*.5+3
  if(Math.abs(b.cx-2136.32)<limit+9&&Math.abs(b.cz+798.95)<limit+17){
    g.save()
    g.transform(cosine,sine,-sine,cosine,tx,tz)
    g.fillStyle='#05c400'
    g.fillRect(-41.592,-3.942,6.241,18.997)
    g.fillRect(-39.434,-2.458,8.226,15.307)
    g.fillStyle='#24c400'
    for(let j=0;j<10;j++)g.fillRect(-41.56,-3.238+1.878*j,6.248,.062)
    for(let j=0;j<3;j++)g.fillRect(-41.52+1.771*j,-3.193,.047,17.917)
    g.restore()
  }
}

// The tall Anzac wing is visible in the 1 m surface and the aerial over
// the western lot, where the footprint archive only traced the Beach
// Road end. Both wings use the Beach Road engineering datum. The ground
// at the western entrance is almost twenty metres higher.
const left=-37.907,turn=-5.321,front=-2.539,back=7.906
const [tx,tz,theta]=buildingAxes.tiro
const cosine=Math.cos(theta),sine=Math.sin(theta)
export function tiroBarrier(x,z,r){
  const u=(x-tx)*cosine+(z-tz)*sine
  const v=-(x-tx)*sine+(z-tz)*cosine
  if(u>r||u<left-r)return false
  return u<turn?r+v>front&&v-r<back:v>-.09-r&&v<9.1+r
}
function shaft(f,edge,l,h,rows){
  const steps=5
  const dw=edge.w/steps
  for(let k=0;k<steps;k++){
    const u=k*dw,v=u+dw
    edge.skin(u,u+dw*.534,l,h,k%2===0?0xd0cfca:0xe7e7e5,0,22)
    edge.glass(u+dw*.534,v,l,h,0x252d32,1,rows,0)
    edge.trim(u-.03,u+.044,l,h,0x383e45)
    for(let j=0;j<rows;j+=2){
      const a=l+(h-l)*j/rows,b=l+(h-l)*(j+1)/rows
      edge.trim(u+.493*dw,u+.661*dw,a,b,0xb2b1ad,.115)
    }
  }
  edge.lip(-.04,edge.w+.04,h-.174,h,.282,0x3f464d)
}
function tiro(f){
  serviceWing(f)
  const wall=0x9a9b95,red=0x8c4933,amber=0xc47a39,plaster=0xb9bab3
  const west=outline(left,front,turn,back),east=outline(turn,-.04,17.612,10.572)
  const westTop=67.926,eastTop=52.418,doorTop=24.358
  const frontEnd=side(f,west[3],west[0])
  frontEnd.skin(0,frontEnd.w,12.42,doorTop,wall,0,22)
  frontEnd.glass(2.68,7.802,19.828,23.327,0x2f3c40,6,1,0,.09)
  frontEnd.lip(2.691,7.792,22.871,23.271,1.392,ink,slate)
  if(!f.coarse){
    frontEnd.lip(.729,4.904,23.392,24.213,.402,0x223953)
    word(f,'UNIVERSITY',frontEnd.pt(2.782,23.638,.489),.313,3.283,pearl,[0,1])
    frontEnd.lip(1.516,2.697,19.513,23.15,.212,0x30363b)
    frontEnd.lip(7.794,8.821,19.537,23.15,.212,0x30363b)
    for(let j=0;j<13;j++){
      const a=2.786+j*.402
      frontEnd.lip(a,a+.109,19.784,22.854,j<5?.17:.072,j===8?amber:ink)
    }
    for(let j=0;j<20;j++){
      const a=4.888+j*.246
      frontEnd.lip(a,a+.153,23.177,doorTop,.386,light)
    }
    for(const u of [3.601,4.207]){
      frontEnd.lip(u-.039,u+.039,20.433,21.522,.289,steel)
    }
  }
  shaft(f,frontEnd,doorTop,westTop,15)
  const eastEnd=side(f,west[1],west[2])
  eastEnd.skin(0,eastEnd.w,.092,westTop,wall,0,22)
  eastEnd.glass(3.883,7.001,eastTop,westTop-.379,0x17272c,2,5,0,.067)
  for(let k=0;k<5;k++){
    const a=eastTop+k*2.999
    eastEnd.trim(.589,eastEnd.w-.562,a,a+.396,0x555753,.171)
  }
  const cantilever=[0,5.471,7.511,9.563,11.575,13.637,15.721,17.769,19.831,21.934,24.017,26.091,28.188,32.586]
  for(const s of [1,-1]){
    const wallFace=s===1?side(f,west[0],west[1]):side(f,west[2],west[3])
    wallFace.skin(0,wallFace.w,-.731,doorTop,wall,0,22)
    if(s===1){
      wallFace.glass(0,11.591,19.612,23.008,0x334149,7,1,0,.15)
      wallFace.glass(13.531,wallFace.w,5.512,23.53,0x575650,8,6,6,.124)
    }
    for(let j=0;j<cantilever.length-1;j++){
      const x=cantilever[j],u=cantilever[j+1]
      if(j===0||j===12){
        wallFace.skin(x,u,doorTop,westTop,plaster,0,22)
        const centre=(x+u)*.5
        wallFace.glass(centre-.515,centre+.515,doorTop,westTop-.144,0x545658,1,15,6,.095)
      }else{
        wallFace.glass(x,u,doorTop,westTop,0x414749,1,15,0)
        const tone=j%3===2?amber:j%4===2?0x8d6a56:j%2===0?0xc2c4be:wall
        wallFace.skin(x-.062,x+.811,doorTop,westTop,tone,.176,22)
        wallFace.trim(x+.788,x+.911,doorTop,westTop,ink,.213)
      }
    }
    wallFace.lip(0,wallFace.w,doorTop-.26,doorTop,.344,slate)
    wallFace.trim(0,wallFace.w,westTop-.291,westTop,ink,.29)
  }
  join(f,west,westTop-.078,westTop+.134,ink,0xbab9b2)
  service(f,-10.781,4.009,westTop+.119,6.25,6.595,2.795,0x969894)
  const south=side(f,east[0],east[1]),north=side(f,east[2],east[3])
  const glass=side(f,east[1],east[2])
  const base=4.083,crown=50.175
  glass.glass(0,glass.w,base,24.625,0x293a40,4,7,0)
  shaft(f,glass,24.625,crown,9)
  glass.glass(0,glass.w,crown,eastTop,0x495559,5,1,0)
  for(const x of [.112,glass.w-.112])glass.lip(x-.159,x+.159,base,eastTop,.209,slate)
  for(const edge of [north,south]){
    edge.glass(0,edge.w,base,crown,0x262c31,11,16,0)
    const w=edge.w/11
    for(let k=0;k<11;k++){
      const n=edge===north?10-k:k
      const panel=(n<2||n>8)?wall:n%3===1?0x783d2e:red
      edge.skin(w*k,w*k+w*1.009*.672,base,crown,panel,.082,22)
    }
    for(let k=1;k<16;k+=2){
      const y=base+k*(crown-base)/16
      edge.trim(0,edge.w,y-.083,y+.076,0x414346,.171)
    }
    edge.skin(0,edge.w,crown,eastTop,0x8c8f90,0,22)
  }
  // The shared access wing and the high lift core descend into the bank.
  f.box(-2.691,-1.227,4.515,5.444,base+1.234,9.117,0x787a78)
  f.box(-3.992,base-.053,9.182,2.69,eastTop-base,2.802,0x989991)
  f.box(-4.932,base,-.082,.849,eastTop-base,.321,0x555b60)
  join(f,east,eastTop-.093,eastTop+.128,slate,0xa5a4a1)
  f.box(15.413,eastTop+.051,4.871,4.391,.662,9.845,0x81837f,0xd5d3cc)
}

// The dark end frames of Centur surround warm aluminium spandrels.
// The shallower west and south elevations are faceted in white precast.
function centur(f){
  const ring=[[0,22.918],[22.311,22.812],[22.287,2.392],[14.007,2.382],
    [13.997,.081],[7.008,.052],[6.937,2.377],[.038,2.267]]
  const low=5.217,h=51.767,frame=0x292a2f
  const faces=ring.map((p,i)=>side(f,p,ring[(i+1)%ring.length]))
  const end=faces[1]
  const gold=[0xb09053,0xc5a262,0xc7ae7b,0x978058,0xb7a26f]
  const pier=[0,.812,6.998,7.742,13.553,14.343,end.w-.697,end.w]
  for(let j=0;j<7;j++){
    const l=pier[j],r=pier[j+1]
    if(j%2===0){
      end.lip(l,r,low,h+.118,.327,frame,0x555962)
      continue
    }
    const w=(r-l)*.25
    for(let k=0;k<4;k++){
      const a=l+k*w,b=a+w
      end.glass(a,b,low,h,0x394948,1,15,1)
      for(let n=0;n<15;n++){
        const y=low+(h-low)*n/15
        const colour=(j*7+n*3+k*13)%5
        end.trim(a+.02,b-.02,y+.017,y+1.036,gold[colour],.161)
      }
      end.trim(b-.086,b+.084,low,h,frame,.216)
    }
  }
  for(let i=0;i<faces.length;i++){
    if(i===1)continue
    const edge=faces[i]
    const n=i===0||i===7?8:3
    if(edge.w<2.853)edge.skin(0,edge.w,low,h,slate)
    else{
      edge.glass(0,edge.w,low,h,0xb9b9b6,n,15,6,.024)
      for(let j=0;j<n;j++){
        const x=j*edge.w/n,w=edge.w/n
        edge.trim(x-.036,x+w*.157,low,h,j%3===0?0xacaeae:0x878a8b)
        for(let k=(j*3)%4;k<15;k+=5){
          const y=low+(h-low)*(k+.04)/15
          edge.trim(x+.008,x+w-.033,y,y+.604,0x818488)
        }
      }
    }
    edge.trim(.013,.595,low,h+.267,frame,.182)
    edge.trim(edge.w-.529,edge.w,low,h+.267,frame,.182)
  }
  join(f,ring,h-.031,h+.698,frame,0x70716b)
  const ridge=[11.363,54.614,11.341]
  for(let k=0;k<8;k++){
    const a=ring[k],b=ring[(k+1)%8]
    if(k>=2&&k<7)continue
    f.face(slate,[a[0],h+.643,a[1]],[b[0],h+.643,b[1]],ridge)
  }
  for(let k=2;k<=6;k++){
    const a=ring[k],b=ring[k+1]
    f.face(0x626568,[a[0],h+.65,a[1]],[b[0],h+.65,b[1]],ridge)
  }
  f.box(10.531,52.099,11.265,5.337,2.503,22.738,0x3a3a37,0x888985)
  end.lip(.067,end.w-.067,h-.156,h+.921,.368,frame,0x565a5d)
  end.trim(8.43,12.45,h-.123,h+.966,0xa4a5a3,.437)
}

export const anzac={copthorne,unilodge,tiro,centur}
