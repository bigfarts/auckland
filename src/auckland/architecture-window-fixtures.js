// Freestanding shop fittings at the first half metre of depth. Use
// the indoor arcade material for every face so the furnishings remain
// in the same batch as the lining, at both noon and closing time.
import {shade} from '../mesh.js'
import {sample,finishUV,panel,illuminated,enamel,silver,wood,ink} from './architecture-showroom-room.js'

const fabrics=[0x364745,0xd2b898,0x273440,0x7d8b90,0xe9e4dc,0x322921,0xa27158,0x323639,0x982e32]
const timber=[0x916341,0x674531,0xb39069,0xb7824c,0x62513e]
const glaze=[0x334b49,0xe5e2d7,0x904c39,0x595959,0x5d5945]
const petals=[0xd3a8a4,0xdcb35d,0xc02245,0xfff5dc,0xc06773]
const green=[0x586630,0x2f563f,0x718849,0x557348,0x4b6552]
const aisle='archAisle'

// Rectangular aluminium or timber sections, capped on the faces that
// can be seen from the pavement and darkened where a shelf meets stock.
function stand(b,x,y,z,w,h,d,c){
  const a=x-w*.5,r=x+w*.5,k=y+h,t=z-d
  const rim=[.737,.737,.987,.987]
  b.face(aisle,c,[a,y,z],[r,y,z],[r,k,z],[a,k,z],finishUV(40,w,h),rim)
  for(const p of [a,r]){
    const u=p===a?t:z,v=p===a?z:t
    b.face(aisle,c,[p,y,u],[p,y,v],[p,k,v],[p,k,u],finishUV(40,d,h),rim)
  }
  b.face(aisle,c,[a,k,z],[r,k,z],[r,k,t],[a,k,t],finishUV(40,w,d))
}

// A general cabinet can stand in a wide range of shops. Only put words
// on it when the operator or category identifies the kind of goods.
function headings(k,label){
  const text=[label?.detail,label?.name].join(' ')
  return k===1?/convenience|supermarket|grocer|dairy|superette|mini mart/i.test(text):
    k===7?/pharmacy|chemist/i.test(text):
    k===10?/hardware|doityourself|tools/i.test(text):false
}

function merchandise(b,w,k,i,main,label){
  const j=i%4
  const height=Math.min(main?.96+.117*j:.743,k===7?1.223:1.142)
  const width=Math.min(w,1.611)
  const f=-.102,h=height-.044
  const col=k===1?timber[i%5]:i%2?0x4f5456:0xa09482
  const dark=shade(col,.57)
  const shelves=k===7&&h>.949?5:k===7||k===1&&h>1.042?4:3
  const n=width>1.029?2:1
  const step=(width-.075)/n
  const y=.103
  stand(b,0,0,f,width,h,.284,dark)
  const signs=main&&headings(k,label)
  const cap=signs?.094:.042
  stand(b,0,h,f+.053,width+.035,cap,.397,col)
  for(let t=0;t<n;t++){
    const u=-width*.5+.038+t*step
    const r=u+step-.008
    const bay=(i+3*t)%5
    const m=4+102*bay,v=1+127*((i+t)%4)
    const g=2+104*bay
    let cut
    if(k===10)cut=[20,m,46,m+94,198]
    else if(k===13)cut=[26,(j+t)*73,71,(j+t)*73+72,167]
    else if(k===23)cut=[46,12+169*(t%2),63,157+169*(t%2),202]
    else if(k===24)cut=[48,v,57,v+124,201]
    else cut=[k===7?7:1,g,196.7-22.54*shelves,Math.min(510,g+98),196.7]
    sample(b,u,r,y,h-.007,f+.005,...cut)
    if(signs){
      const a=bay*(k===10?102:104),brow=k===10?42.5:51.5
      const x=(u+r)*.5,v=Math.min(.673,(r-u)*.962)*.5
      sample(b,x-v,x+v,h+.007,h+.087,f+.056,cut[0],a+3,brow-5.9,Math.min(510,a+99),brow+5.9)
    }
    if(k===1&&(bay===1||bay===4)){
      // Upright refrigerated case, interior light and return handle.
      const x=(u+r)*.5
      stand(b,x,y,f+.043,.033,h-y,.038,ink)
      illuminated(b,u+.006,(y+h)*.5,f+.044,.013,h-y-.021,0xfff7df)
      stand(b,x-.031,h*.466,f+.093,.018,.261,.029,silver)
      for(const dy of [.014,.23])stand(b,x-.014,h*.466+dy,f+.078,.043,.017,.037,ink)
    }
  }
  panel(b,0,.072,f+.009,width,.048,col)
  for(let t=1;t<shelves;t++){
    const y0=y+(h-y)*t/shelves
    stand(b,0,y0-.011,f+.029,width-.027,.019,.026,col)
    const x=width*((i+t)%5-2)*.121
    panel(b,x,y0,f+.033,.101,.042,t===2?0xf2d579:enamel)
    panel(b,x,y0+.005,f+.039,.063,.007,ink)
  }
}

function oval(b,x,y,z,w,h,c,n=8){
  const p=j=>[x+w*.5*Math.cos((2*j+1)*Math.PI/n),y+h*.5*Math.sin((2*j+1)*Math.PI/n),z]
  for(let j=1;j<n-1;j+=2)b.face(aisle,c,p(0),p(j),p(j+1),p(j+2),finishUV(40,w,h))
}

function sideboard(b,w,h,z,d,c){
  stand(b,0,0,z-.028,w-.066,.068,d-.039,ink)
  stand(b,0,.068,z,w,h-.068,d,c)
  const seam=shade(c,.376)
  panel(b,0,h-.043,z+.004,w,.022,seam)
  panel(b,0,h*.5+.013,z+.004,.009,h-.081,seam)
  for(const x of [-w*.25,w*.25])panel(b,x,h-.119,z+.009,.161,.017,ink)
}

// Real-size frames on a stepped optical plinth. The temples fold back
// into the case, so the silhouettes hold together at oblique angles.
function frames(b,w,i,main){
  const width=Math.min(main?1.071:.73,w),height=main?.813:.679
  sideboard(b,width,height,-.069,.368,timber[i%5])
  stand(b,0,height,-.057,width+.022,.039,.394,enamel)
  const y=height+.039
  if(main)stand(b,0,y,-.147,.283,.19,.221,0xcbbda1)
  for(const j of main?[-1,0,1]:[-1,1]){
    const x=j*width*.316,a=y+(j?0:.19),c=[0x42322b,0x883e2e,ink][(i+j+1)%3]
    b.at(x,a,j?-.122:-.188,-j*.228,()=>{
      for(const d of [-1,1]){
        const u=d*.069
        oval(b,d*.037,.025,0,.068,.053,c)
        oval(b,d*.037,.024,.003,.057,.042,j?0xadc1c1:0x415053)
        const arm=[[u,.032,0],[u,.039,0],[d*.063,.011,-.13],[d*.063,0,-.13]]
        b.face(aisle,c,...(d>0?arm.reverse():arm),finishUV(40,.13,.01))
      }
      panel(b,0,.031,0,.021,.006,c)
    })
  }
  if(!main){
    stand(b,0,y,-.191,.014,.25,.022,silver)
    oval(b,0,y+.273,-.174,.241,.241,ink,16)
    oval(b,0,y+.273,-.17,.222,.222,0x9aa8af,16)
  }
}

function laundry(b,w,i){
  const n=w>1.32?2:1
  for(let k=0;k<n;k++){
    const x=(k-(n-1)*.5)*.655
    stand(b,x,0,-.073,.641,.901,.373,i%2?enamel:silver)
    panel(b,x,.807,-.068,.611,.123,ink)
    panel(b,x-.176,.811,-.063,.197,.081,silver)
    panel(b,x+.193,.816,-.063,.103,.043,0x759092)
    oval(b,x,.81,-.044,.087,.087,silver)
    oval(b,x,.434,-.063,.559,.559,ink,16)
    oval(b,x,.434,-.053,.496,.496,silver,16)
    oval(b,x,.434,-.041,.417,.417,0x283339,16)
    oval(b,x+.043,.482,-.033,.274,.257,0x424f52,12)
    panel(b,x+.228,.431,-.037,.041,.114,0x575955)
  }
}

// Products are staggered front to back. A salon keeps folded linen
// beside a pair of pumps, while a bottle shop has taller narrow necks.
function products(b,w,i,salon=false,wine=false){
  const width=Math.min(1.553,w),c=timber[i%5]
  const height=.51+.053*(i%4)
  sideboard(b,width,height,-.097,.327,c)
  stand(b,0,height,-.072,width+.043,.042,.373,enamel)
  stand(b,0,height+.042,-.298,width-.041,.177,.119,shade(c,.633))
  if(salon)for(let j=0;j<3;j++){
    const x=-.195+j*.006
    stand(b,x,height+.042+.061*j,-.108,.313-.009*j,.058,.173,j===1?0xc9baa5:enamel)
    panel(b,x,height+.054+.061*j,-.104,.296,.005,silver)
  }
  const n=salon?2:Math.min(7,Math.floor(width/.142)),step=width/n
  for(let j=0;j<n;j++){
    const x=salon?.123+j*.135:(j-(n-1)*.5)*step
    const tone=wine?(j%3?0x39352a:0x314635):fabrics[(i+Math.floor(j/2)*2)%9]
    const back=!salon&&j%2
    const high=height+(back?.22:.043),h=wine?.21:.19+.026*((j+i)%4)
    const z=back?-.311:-.124
    stand(b,x,high,z,.081,h,.081,tone)
    panel(b,x,high+h*.443,z+.003,.067,h*.339,enamel)
    panel(b,x,high+h*.442,z+.009,.048,.019,ink)
    const cap=i%2?enamel:ink
    if(wine||salon){
      const neck=wine?.093:.038
      if(wine)b.face(aisle,tone,[x-.04,high+h,z],[x+.04,high+h,z],
        [x+.014,high+h+.027,z-.026],[x-.014,high+h+.027,z-.026],finishUV(40,.08,.036))
      stand(b,x,high+h,z-.026,.029,neck,.029,wine?tone:ink)
      panel(b,x-(salon?.018:0),high+h+neck-.009,z-.021,salon?.069:.035,.021,wine?0xa57349:cap)
      continue
    }
    stand(b,x,high+h,z-.015,.051,.049,.051,cap)
    panel(b,x,high+h+.013,z-.013,.049,.006,shade(cap,.742))
  }
}

function books(b,w,i,main){
  const c=timber[i%5]
  const height=(main?.527:.35)+.042*(i%3)
  stand(b,0,0,-.127,w,height,.277,shade(c,.67))
  const n=Math.max(1,Math.floor(w/.914)),step=w/n
  for(let j=0;j<n;j++){
    const a=-w*.5+step*j,u=3+85*((i+j)%6)
    sample(b,a+.021,a+step-.021,.057,height-.041,-.119,30,u,148,u+81,201)
  }
  stand(b,0,height,-.064,w+.057,.049,.342,c)
  const count=Math.floor(w/.242),pitch=w/count
  for(let j=0;j<count;j++){
    const x=pitch*(j-(count-1)*.5),a=height+.049
    const h=.197+.013*((i+j)%6),col=fabrics[(i+4*j)%9]
    stand(b,x,a,-.131,.172,h,.047,col)
    const featured=(i+j)%3===1
    const title=featured?ink:shade(enamel,.872)
    panel(b,x,a+h*.823,-.127,.127,.016,title)
    panel(b,x,a+h*.702,-.127,.079,.011,title)
    panel(b,x,a+h*.358,-.127,.086,.074,featured?enamel:shade(col,.557))
  }
}

function bakeCase(b,w,k,i,fish=false){
  const a=Math.min(1.623,w)
  const c=k?timber[i%5]:enamel,stone=!k||i%3?silver:ink
  const h=.373+.032*(i%3),top=h+.637
  stand(b,0,0,-.063,a,h,.383,c)
  stand(b,0,h-.017,-.042,a+.038,.033,.421,stone)
  stand(b,0,h+.019,-.157,a-.044,.604,.278,0x574d40)
  // A brass pastry cabinet and a chilled cake display share the
  // counters pictured deeper in two different types of dining room.
  const u=i%3===1?129:i%3===2?379:3
  const fresh=k&&(k===2||i%3===2)
  const art=fresh?[10,55,128,190,208]:[29,u+1,133,u+116,206]
  if(k)sample(b,-a*.5+.035,a*.5-.035,h+.026,top-.021,-.153,...art,0xfff0dc)
  else{
    // Sloped chilled trays behind the glass instead of grocery shelves.
    const n=Math.floor(a/.278),pitch=(a-.086)/n
    const col=fish?[0xd09067,0xadaea0,0xe0d9c4]:[0x893e36,0xb47360,0xe3b3a4]
    for(let t=0;t<2;t++)for(let j=0;j<n;j++){
      const x=(j+.5-n*.5)*pitch,y=h+.044+t*.317
      stand(b,x,y,-.095,pitch-.013,.053,.061,enamel)
      for(let k=-1;k<=1;k++){
        const l=x+pitch*(k-.47)*.293,r=l+pitch*.24
        const top=y+.142+.012*((t+j+k+1)%4)
        b.face(aisle,col[(t+j)%3],[l,y+.053,-.106],[r,y+.053,-.106],
          [r+.022,top,-.15],[l+.012,top,-.15],finishUV(40,pitch,.129),[.652,.863,1,.924])
      }
    }
  }
  const cover=fresh?3:2
  for(let j=1;j<cover;j++){
    const y=h+.637*j/cover
    stand(b,0,y,-.094,a-.021,.019,.072,stone)
    panel(b,a*(j%2?.25:-.19),y-.033,-.089,.123,.049,enamel)
  }
  for(const side of [-1,1])stand(b,side*(a*.5-.024),h,-.069,.036,.634,.11,stone)
  stand(b,0,top,-.058,a+.003,.031,.397,stone)
  illuminated(b,0,top-.012,-.082,a-.043,.018,0xffedc1)
  panel(b,0,h-.084,-.052,a-.037,.014,shade(c,.434))
}

function pendant(b,x,y,top,i){
  const r=.116+.029*(i%3),z=-.218,c=i%2?0x8f6843:0x353936
  panel(b,x,(y+top)*.5,z,.012,top-y,ink)
  for(let j=0;j<5;j++){
    const p=(a,t)=>{
      const n=t?.045:r
      return [x+Math.cos(a*Math.PI*.2)*n,y+(t?.161:0),z+Math.sin(a*Math.PI*.2)*n]
    }
    b.face(aisle,c,p(j+1,0),p(j,0),p(j,1),p(j+1,1),finishUV(40,r,.163))
  }
  illuminated(b,x,y-.005,z+.025,1.94*r,.023,0xffe6ad)
}

function pot(b,x,y,z,i,flowers=false){
  const r=flowers?.099:.064,h=flowers?.221:.146,c=glaze[i%5]
  stand(b,x,y,z+r,r*1.72,h,r*1.697,c)
  panel(b,x,y+h-.018,z+r+.005,r*1.932,.036,shade(c,1.272))
  const height=flowers?.344:.219
  const n=flowers?9:6
  for(let j=0;j<n;j++){
    const k=j+(i%3),bend=r*3.9*(j/(n-1)-.5)
    const a=x+bend*.207,m=y+h-.005,u=x+bend
    const f=z+r*.649-1.094*r*(k%3)/2
    const v=m+height*(.617+.111*(k%5))
    const p=[a,m,f],t=[u,v,f+.02]
    const L=[a+bend*.386-.028,m+(v-m)*.509,f+.041]
    const R=[L[0]+.053,L[1]+.039,L[2]-.02]
    b.face(aisle,green[k%5],p,R,t,L,finishUV(40,.054,height))
    if(flowers&&j%3!==1){
      const tone=petals[(i+(j%2))%5]
      const q=f+.025
      b.face(aisle,tone,[u-.023,v-.017,q],[u+.023,v-.015,q],[u+.038,v+.047,q-.016],[u-.039,v+.043,q-.01],
        finishUV(41,.074,.058),[.481,.57,1,1])
    }
  }
}

function counterSeat(b,w,h,k,i){
  const a=w-.086,top=.678+.044*(i%4),frame=i%2?0x433c31:ink
  const c=timber[i%5]
  for(const side of [-1,1])stand(b,side*(a*.5-.063),0,-.144,.054,top,.233,frame)
  stand(b,0,top-.072,-.258,a-.104,.059,.103,shade(c,.611))
  stand(b,0,top,-.045,a,.059,.398,c)
  panel(b,0,top+.049,-.041,a,.012,shade(c,1.237))
  const n=a>1.687?2:1
  for(let j=0;j<n;j++){
    const x=(j-(n-1)*.5)*a/n,t=(j+i)%2?-1:1
    pot(b,x-.186*t,top+.059,-.245,i+j)
    // A folded menu, napkins and a small cup sit on the window bench.
    const u=x+.065*t
    stand(b,u,top+.059,-.178,.128,.179,.059,frame)
    panel(b,u,top+.151,-.172,.107,.154,0xf5e8d4)
    panel(b,u,top+.203,-.167,.075,.008,ink)
    panel(b,u,top+.137,-.167,.046,.043,shade(c,.773))
    stand(b,x+.239*t,top+.059,-.149,.079,.103,.075,j%2?enamel:glaze[(i+2)%5])
    if(k===2||i%3!==1)pendant(b,x,h-.373-.072*((i+j)%3),h,i+j)
  }
}

function diningWindow(b,w,h,k,i,main){
  if(k===26||!main&&k!==28){
    counterSeat(b,w,h,k,i)
    return
  }
  const top=.563+.039*(i%4)
  const col=k===25?0x664634:k===28?0x9bbab2:k===29?0x606767:0xa57a4c
  const trim=k===25?0xb5945d:k===27?ink:enamel
  stand(b,0,0,-.119,w,top,.294,col)
  stand(b,0,top,-.063,w+.038,.039,.373,trim)
  panel(b,0,.051,-.112,w-.007,.102,shade(col,.47))
  const y=top+.04
  if(k===25){
    const span=Math.min(1.317,w-.093)
    const n=Math.max(4,Math.floor(span/.183)),dx=span/n
    for(let j=0;j<n;j++){
      const x=(j-(n-1)*.5)*dx,c=glaze[(i+j)%5]
      const a=y+.169+.027*((i+j)%4)
      stand(b,x,y,-.187,.08,a-y,.077,c)
      stand(b,x,a,-.205,.041,.09,.043,shade(c,.851))
      panel(b,x,a-.104,-.18,.062,.091,j%3?enamel:ink)
      panel(b,x,a-.091,-.175,.041,.016,timber[(j+2)%5])
    }
    panel(b,0,top-.191,-.109,w,.017,trim)
  }else if(k===27){
    const a=Math.min(1.713,w-.066)
    stand(b,0,y,-.144,a,.294,.252,ink)
    sample(b,-a*.5+.018,a*.5-.018,y+.017,y+.278,-.139,52,118,112,291,136)
    illuminated(b,0,y+.269,-.134,a-.045,.013,0xffefbd)
    // Short, separate lengths of fabric below the high lintel.
    const n=Math.max(3,Math.round(w/.376)),pitch=w/n
    for(let j=0;j<n;j++){
      const x=pitch*(j-(n-1)*.5),l=x-pitch*.476,r=x+pitch*.476
      const v=h-.277-.014*(j%2)
      b.face(aisle,0x374853,[l,v,-.166],[r,v+.017,-.201],[r,h,-.194],[l,h,-.184],
        finishUV(42,pitch,.277),[.84,.98,.696,.672])
    }
  }else if(k===28){
    const n=Math.max(4,Math.round(w/.189)),pitch=w/n
    for(let j=0;j<n;j++){
      const x=pitch*(j-(n-1)*.5),v=y+.147+.026*((i+j)%3)
      const c=[0xe9c9a3,0xbc9463,0xba8587,0xa7b489][(i+j)%4]
      b.face(aisle,c,[x-.031,y,-.177],[x+.031,y,-.177],[x+.047,v,-.161],[x-.047,v,-.161],finishUV(41,.079,.181))
      panel(b,x,v,-.152,.097,.016,enamel)
      panel(b,x,y+.073,-.162,.048,.064,enamel)
      panel(b,x+.011,v+.042,-.168,.012,.091,ink)
    }
    illuminated(b,0,top-.018,-.107,w-.043,.024,0xe3ece5)
  }else{
    const a=Math.min(w-.132,.93)
    stand(b,0,y,-.154,a,.198,.216,0x6b4c37)
    sample(b,-a*.5+.017,a*.5-.017,y+.015,y+.186,-.145,54,296,107,435,136)
    panel(b,0,top-.182,-.105,w-.019,.139,0x8b402c)
  }
  if(k!==27&&k!==29)pendant(b,0,h-.491,h,i)
}

function clothes(b,w,h,i,main){
  const n=Math.max(1,Math.floor(w/.657))
  const rail=Math.min(1.576,h-.169),step=w/n
  const steel=(i%3)?0x595e60:0xc4b6a6
  const heel=i%2?0x625b55:0xc0b6ae
  stand(b,0,0,-.048,w,.103,.36,heel)
  stand(b,0,rail,-.213,w-.071,.036,.036,steel)
  for(const side of [-1,1])
    stand(b,side*(w*.5-.051),.103,-.204,.035,rail-.084,.035,steel)
  const high=main?rail:rail-.051
  for(let j=0;j<n;j++){
    const x=step*(j-(n-1)*.5)
    const y=high-.133-.024*(j%2),z=-.223+.023*(j%3)
    const length=.621+.079*((i+j)%3)
    const hem=y-length
    const k=(i+j*3)%fabrics.length,c=fabrics[k]
    const w0=Math.min(.212,step*.279)
    // Folded shoulders and sleeves return on either side of the fabric
    // so a viewer looking along the rail sees the thickness of the hems.
    panel(b,x,(rail+y)*.5,z,.013,rail-y+.017,steel)
    const P=(a,v,depth)=>[x+a*w0,y-v*length,z+depth]
    for(const s of [-1,1]){
      const side=(a,d)=>s<0?d:a,other=(a,d)=>s<0?a:d
      const u=P(0,.015,.008),v=P(.91*s,.126,-.039)
      const A=P(.96*s,.994,.043),B=P(0,1,.083)
      b.face(aisle,c,side(B,A),other(B,A),other(u,v),side(u,v),finishUV(42,.223,length),[.815,.843,.978,.801])
      const a=P(s*.872,.351,.051),d=P(s*1.372,.407,.064)
      const m=P(s*1.081,.148,.017)
      b.face(aisle,shade(c,.883),side(a,d),other(a,d),other(v,m),side(v,m),finishUV(42,.087,.222))
      const back=[A[0],hem,-.324],shoulder=[v[0],v[1],-.31]
      b.face(aisle,shade(c,.729),side(A,back),other(A,back),other(v,shoulder),side(v,shoulder),finishUV(42,.096,length))
    }
    panel(b,x,y-.041,z+.028,.117,.027,shade(c,.482))
    panel(b,x,y-.026,z+.027,.073,.013,shade(c,.69))
    if((i+j)%3!==1)panel(b,x+.075,y-.211,z+.086,.046,.083,enamel)
  }
}

function shoes(b,w,i,main){
  const col=i%2?wood:0xbdb5a2
  const n=w>1.825?4:w>1.12?3:2
  const step=w/n
  for(let j=0;j<n;j++){
    const x=step*(j-(n-1)*.5),t=(i+j)%2?-1:1
    const h=(main?.465:.251)+.199*((i+j)%3)
    stand(b,x,0,-.115,step-.063,h,.289,col)
    stand(b,x,h-.007,-.081,step-.039,.029,.361,i%3?ink:enamel)
    const c=fabrics[(i+j*4)%9]
    const sole=i%3===0&&j===0?ink:enamel
    stand(b,x,h,-.132,.283,.037,.157,sole)
    const p=(a,y,d)=>[x+t*a,h+y,-.142-d]
    const points=[p(-.141,.033,.005),p(-.124,.088,0),p(.109,.168,.023),p(.137,.036,0)]
    const tex=finishUV(42,.276,.122)
    b.face(aisle,c,...(t===1?points.reverse():points),tex)
    panel(b,x+.047*t,h+.091,-.134,.075,.023,shade(c,1.743))
    for(let k=0;k<3;k++)panel(b,x+t*(k*.023-.061),h+.087+k*.009,-.131,.012,.023,enamel)
    panel(b,x-.031,h-.129,-.111,.122,.069,enamel)
    panel(b,x-.031,h-.128,-.107,.069,.011,ink)
  }
}

function electronics(b,w,i){
  const sat=[0x7ca8c0,0x9aa9a6,0x5c8d9b,0x8e6381]
  const height=.594+.057*(i%3)
  stand(b,0,0,-.049,w,height,.352,i%3?enamel:0x7a8586)
  panel(b,0,.041,-.042,w,.084,0x343735)
  const n=Math.max(1,Math.floor(w/.552)),step=w/n
  for(let j=0;j<n;j++){
    const x=(j-(n-1)*.5)*step
    const u=(i+j)%6
    stand(b,x,height,-.077,.404,.023,.277,silver)
    stand(b,x,height-.016,-.057,.462,.019,.342,ink)
    stand(b,x,height+.023,-.309,.404,.257,.032,ink)
    illuminated(b,x,height+.147,-.303,.387,.233,sat[u%4])
    sample(b,x-.189,x+.189,height+.043,height+.25,-.299,40,11+84*u,46,79+84*u,88)
    panel(b,x+.137,height-.087,-.042,.123,.081,0xffdb7c)
    panel(b,x+.139,height-.065,-.039,.093,.012,ink)
  }
}

function flowerStand(b,w,i,main){
  const n=Math.max(2,Math.floor(w/.434)),step=w/n
  for(let j=0;j<n;j++){
    const x=step*(j-(n-1)*.5),h=(main?.28:.113)+.218*((i+j)%3)
    stand(b,x,0,-.087,step-.027,h,.359,timber[(i+j)%5])
    pot(b,x,h,-.242,i+j,true)
    panel(b,x,h-.081,-.082,.117,.064,enamel)
  }
}

// A compact upright cooler within the existing half-metre window recess.
// Row crops retain the package proportions of the stock sheet. Vary the
// shelf order independently of the general store wall behind the case.
function cooler(b,w,h,i){
  const pair=w>1.427
  const width=Math.min(w-.069,pair?1.784:.972)
  const height=Math.min(h-.133,1.487+.072*(i%5))
  const trim=[0x344142,0xbdb6a7,0x244866,0x893e31,0x20383b][(i>>>8)%5]
  const edge=shade(trim,.532),wall=-.119
  const base=.151,cap=height-.181
  const n=pair?2:1,span=(width-.057)/n
  stand(b,0,.013,wall,width,height-.013,.327,edge)
  stand(b,0,cap,wall+.067,width+.024,height-cap,.399,trim)
  panel(b,0,.084,wall+.026,width-.016,.138,ink)
  for(const y of [.049,.076,.103])panel(b,0,y,wall+.033,width*.73,.01,silver)
  const title=i%2?104:208
  const text=Math.min(.83,width-.11)*.5
  sample(b,-text,text,cap+.039,height-.039,wall+.07,1,title+3,45.7,title+99,57.4)
  illuminated(b,0,cap+.014,wall+.068,width-.043,.008,0xdddaca)
  const shelves=Math.min(6,Math.max(4,Math.round((cap-base)/.234)))
  const dy=(cap-base)/shelves
  for(let side=0;side<n;side++){
    const x=(side-.5*(n-1))*span,l=x-span*.5+.014,r=x+span*.5-.014
    const right=pair?side:((i>>>5)&1)
    for(let j=0;j<shelves;j++){
      const row=(i+side*2+j*5)%6,low=base+j*dy
      const start=[104,416,208][((i>>>4)+side+j)%3]
      const y=61.3+22.5*row
      sample(b,l,r,low,low+dy,wall+.009,1,start+3,y,Math.min(510,start+100),y+22.5,
        j%3===1?0xe0e2ea:0xeaeae6)
      panel(b,x,low,wall+.019,r-l,.012,silver)
    }
    const mid=(cap+base)*.5,u=right?l:r
    for(const s of [l,r])panel(b,s,mid,wall+.035,.034,cap-base,ink)
    illuminated(b,right?r-.022:l+.022,mid,wall+.024,.014,cap-base-.029,0xf4f7ff)
    illuminated(b,x,cap-.013,wall+.023,r-l-.04,.019,0xeceef8)
    const handle=u+(right?.041:-.041)
    stand(b,handle,mid-.182,wall+.105,.021,.364,.022,silver)
    for(const y of [mid-.17,mid+.15])stand(b,handle,y,wall+.086,.021,.018,.073,ink)
    panel(b,x,base-.012,wall+.037,r-l+.031,.018,silver)
  }
}

// Short bays leave a sightline over the counter. The two ranks of
// goods differ from both each other and the wall display.
function grocerStand(b,w,i){
  const width=Math.min(w-.032,1.798)
  const count=width>1.291?2:1,dx=(width-.046)/count
  const h=.537+.084*(i%4),y=.12,dy=(h-y)/3
  const tint=timber[i%5],dark=shade(tint,.579)
  stand(b,0,0,-.141,width,h,.293,dark)
  for(let j=0;j<3;j++){
    const low=y+j*dy
    for(let side=0;side<count;side++){
      const x=(side-.5*(count-1))*dx
      const g=104*(((i>>>4)+side*2+j*3)%5)
      const top=61.3+22.5*((i+j+side*3)%6)
      sample(b,x-dx*.5,x+dx*.5,low,low+dy,-.133,1,g+2,top,Math.min(510,g+101),top+22.5)
    }
    stand(b,0,low-.029,-.056,width,.033,.096,tint)
    const x=width*.104*((i+j*3)%7-3)
    panel(b,x,low-.029,-.052,.142,.058,j===1?enamel:0xeeda83)
    panel(b,x,low-.018,-.049,.084,.009,ink)
  }
  stand(b,0,h,-.081,width+.023,.035,.354,tint)
}

export function stockWindow(b,width,height,stock,seed,main,label){
  if(!stock&&label.detail==='laundry')laundry(b,width,seed)
  else if(!stock)bakeCase(b,width,0,seed,label.detail!=='butcher')
  else if(stock===1&&label?.k===2&&/^(convenience|dairy)$/.test(label.detail)){
    if(main&&/\bflowers?\b/i.test(label.name))flowerStand(b,Math.min(1.498,width),seed,true)
    else if(main&&seed%4!==2||!main&&seed%4===1)cooler(b,width,height,seed)
    else grocerStand(b,width,seed)
  }
  else if(stock===5)frames(b,width,seed,main)
  else if(stock>=25)diningWindow(b,width,height,stock,seed,main)
  else if(stock===3||stock===2&&(!main||seed%3===1))counterSeat(b,width,height,stock,seed)
  else if(stock===14&&!main)counterSeat(b,width,height,stock,seed)
  else if(stock===14||stock===2)bakeCase(b,width,stock,seed)
  else if(stock===4)clothes(b,width,height,seed,main)
  else if(stock===11||stock===7&&!main)products(b,width,seed,stock===11)
  else if(stock===24&&/^(?:alcohol|liquor|wine)$/.test(label?.detail))products(b,width,seed,false,true)
  else if(stock===15)books(b,width,seed,main)
  else if(stock===12)flowerStand(b,width,seed,main)
  else if(stock===20)electronics(b,width,seed)
  else if(stock===21)pendant(b,0,height-.721,height,seed)
  else if(stock===22)shoes(b,width,seed,main)
  else merchandise(b,width,stock,seed,main,label)
}
