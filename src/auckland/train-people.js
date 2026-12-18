import {Body,Animation,Finish as f,paint,sides} from './train-body.js'

const skin=paint(0xb37c60,f.skin,.63,0)
const shade=paint(0x6a3830,f.skin,.59,0)
const hair=paint(0x292320,f.hairstyle,.738,0)
const pupil=paint(0x312626,f.skin,.566,0)
const shirt=paint(0x173763,f.fabric,.718,0)
const vest=paint(0xff4d15,f.hiVis,.63,0)
const strip=paint(0xe1dbbb,f.hiVis,.384,.193)

const normal=(x,y,z)=>{
  const m=Math.hypot(x,y,z)||1
  return [x/m,y/m,z/m]
}
// Vary the width, depth and centre of each horizontal section. The
// normal is the cross product of the circumferential and axial tangents.
function contour(b,point,profile,material,count){
  const rings=[],normals=[]
  for(let k=0;k<profile.length;k++){
    const [h,w,d,z]=profile[k]
    const lo=profile[Math.max(0,k-1)],hi=profile[Math.min(profile.length-1,k+1)]
    const ring=[],row=[]
    for(let i=0;i<count;i++){
      const a=Math.PI*2*i/count,c=Math.cos(a),s=Math.sin(a)
      ring.push(point(w*s,h,z+d*c))
      const dr=(hi[1]-lo[1])*s,dy=hi[0]-lo[0],dz=hi[3]-lo[3]+(hi[2]-lo[2])*c
      row.push(normal(d*s*dy,-d*s*dr-w*c*dz,w*c*dy))
    }
    rings.push(ring)
    normals.push(row)
  }
  b.loft(rings,normals,material)
  b.face(rings.at(-1),material)
}

function head(b,p){
  const n=b.close?16:6
  b.rod(p(0,.531,-.009),p(0,.668,.011),.055,skin,n,.046,false)
  contour(b,p,b.close?[
    [.604,.018,.033,.072],[.615,.044,.061,.052],[.645,.066,.079,.037],
    [.694,.078,.094,.022],[.731,.079,.097,.014],[.758,.081,.102,.013],
    [.787,.078,.097,.01],[.824,.061,.074,.002],[.847,.019,.034,.003]
  ]:[
    [.607,.048,.066,.052],[.696,.078,.094,.021],[.758,.081,.102,.013],[.823,.055,.067,.011]
  ],skin,n)
  contour(b,p,[
    [.658,.064,.042,-.044],[.713,.081,.067,-.032],[.752,.084,.089,-.002],
    [.789,.084,.102,.007],[.827,.068,.082,.004],[.846,.044,.056,.001],
    [.854,.018,.028,.001]
  ],hair,n)
  if(!b.close)return
  b.rod(p(0,.716,.108),p(0,.682,.125),.006,skin,6,.013)
  b.rod(p(0,.682,.119),p(0,.683,.124),.016,skin,6,.01)
  for(const s of sides){
    b.rod(p(s*.073,.678,.014),p(s*.077,.722,.006),.011,skin,8,.015)
    b.rod(p(s*.079,.69,.016),p(s*.08,.714,.01),.006,shade,6,.008)
    b.rod(p(s*.047,.703,.097),p(s*.015,.705,.112),.0037,shade,5,.0026)
    b.rod(p(s*.036,.703,.105),p(s*.033,.702,.11),.004,pupil)
    b.rod(p(s*.055,.721,.09),p(s*.014,.719,.11),.002,hair,5,.0036)
    b.rod(p(s*.072,.718,.008),p(s*.075,.785,.012),.006,hair,5,.016)
    b.rod(p(s*.023,.649,.112),p(0,.65,.119),.0021,shade,5,.003)
  }
}

// The active driving end is set per instance. Only that cab has an
// operator at the traction desk, including on the return service.
export function operator(b,x,y,z){
  b.motion=Animation.driver
  const p=(a,h,d)=>[x+a,y+h,z+d]
  contour(b,p,[
    [.021,.165,.097,-.047],[.264,.156,.122,-.059],[.448,.188,.139,-.036],
    [.527,.205,.115,-.018],[.568,.183,.084,-.017],[.606,.065,.072,-.014]
  ],shirt,b.close?10:6)
  for(const s of sides){
    const arm=p(s*.196,.493,0),elbow=p(s*.211,.271,.107)
    b.rod(arm,elbow,.075,shirt,7,.05)
    b.rod(elbow,p(s*.183,.336,.425),.05,shirt,6,.033)
    b.rod(p(s*.185,.336,.405),p(s*.174,.337,.507),.035,skin,6,.027)
    // Open fluorescent vest, with a reflective shoulder strip.
    const jacket=[
      [.272,.061,.177,.067,.013],[.459,.055,.218,.108,.031],
      [.532,.071,.211,.114,.066],[.554,.077,.206,.094,.047],[.573,.081,.188,.065,.031],
      [.584,.088,.148,.001,-.011],[.56,.087,.174,-.079,-.069]
    ]
    const point=(row,t,gap=0)=>p(s*(row[1]+t*(row[2]-row[1])),row[0]+gap,row[3]+t*(row[4]-row[3])+gap)
    for(let i=1;i<jacket.length;i++){
      const a=jacket[i-1],c=jacket[i]
      b.face([point(a,0),point(c,0),point(c,1),point(a,1)],vest)
      if(b.close)b.face([point(a,.314,.003),point(c,.314,.003),point(c,.529,.003),point(a,.529,.003)],strip)
    }
    if(b.close){
      b.face([p(0,.526,.109),p(s*.082,.588,.057),p(s*.057,.608,.031)],shirt)
      b.rod(p(s*.199,.254,.123),p(s*.217,.294,.095),.044,shirt)
    }
  }
  head(b,p)
  b.motion=Animation.fixed
}

const top=paint(0xcfd2d5,f.clothTop,.796,0)
const hem=paint(0x53585f,f.clothTop,.863,0)
const jeans=paint(0x303a49,f.fabric,.819,0)
const boot=paint(0x212326,f.fabric,.57,.086)
const sole=paint(0x736d62,f.fabric,.616,0)
const collar=paint(0xc5c2b9,f.fabric,.832,0)
const device=paint(0x273036,f.phone,.168,.28)
const frames=paint(0x29272d,f.fabric,.307,.28)
const origin=(x,y,z)=>[x,y,z]

function sitting(b,reading){
  const p=origin,n=b.close?7:5
  const material=reading?jeans:boot
  b.motion=Animation.seated
  // The seat, rather than the floor, is the origin. The high saloons
  // and the accessible centre car have different absolute seat heights.
  contour(b,p,b.close?[
    [.017,.157,.1,-.023],[.117,.17,.12,-.021],[.148,.162,.123,-.027],
    [.224,.149,.115,-.031],[.388,.174,.124,-.015],[.479,.185,.11,-.012],
    [.526,.178,.088,-.011],[.565,.071,.074,-.012]
  ]:[
    [.022,.158,.13,-.022],[.449,.18,.118,-.009],[.557,.092,.091,-.017]
  ],top,b.close?12:7)
  const elbowY=reading?.219:.151
  for(const s of sides){
    const shoulder=p(s*.157,.478,-.013),elbow=p(s*.197,elbowY,.118)
    const wrist=p(s*(reading?.052:.103),reading?.307:.094,reading?.234:.274)
    const hand=p(s*(reading?.028:.089),reading?.339:.081,reading?.252:.328)
    const knee=p(s*(reading?.064:.103),.029,.293),ankle=p(s*(reading?.089:.106),-.369,.252)
    b.rod(p(s*.085,.012,-.034),knee,.093,material,n,.073,false)
    b.rod(knee,ankle,.073,material,n,.046)
    b.rod(shoulder,elbow,.061,top,n,.047)
    b.rod(elbow,wrist,.045,top,n,.033)
    b.rod(wrist,hand,.029,skin,n,.022)
    if(!b.close)continue
    b.rod(p(shoulder[0],.443,-.019),p(shoulder[0]*.946,.511,.007),.063,top,n,.046)
    b.rod(knee,p(knee[0],.014,.321),.069,material,n,.048)
    b.rod(p(knee[0],-.084,.283),p(ankle[0],-.277,.246),.071,material,n,.052)
    const shoe=(x,h,z)=>p(ankle[0]+x+.102*s*(z-.24),h,z)
    contour(b,shoe,[[-.461,.051,.114,.308],[-.44,.056,.12,.311]],sole,9)
    contour(b,shoe,[[-.44,.056,.119,.311],[-.413,.054,.112,.307],
      [-.394,.047,.087,.291],[-.36,.046,.053,.258]],boot,9)
    b.rod(p(s*(reading?.039:.094),reading?.318:.093,reading?.237:.295),
      p(s*(reading?.031:.087),reading?.347:.081,reading?.246:.328),.025,skin,7,.018)
    const seam=reading?.015:.064
    b.rod(p(s*seam,.167,.108),p(s*seam,.488,.102),.0043,hem,5)
    b.face([p(s*.066,.557,.031),p(s*.103,.482,.087),p(0,.458,.108)],reading?hem:collar)
    if(reading)b.rod(p(s*.035,.332,.242),p(s*.014,.347,.231),.009,skin,5)
  }
  if(reading){
    b.box(0,.359,.246,.083,.143,.012,boot)
    b.box(0,.362,.239,.075,.123,.006,device)
    if(b.close)contour(b,p,[[.455,.136,.109,-.089],[.537,.143,.124,-.059],
      [.589,.107,.118,-.037],[.605,.072,.087,-.026]],top,10)
  }else if(b.close){
    b.face([p(-.05,.553,.058),p(0,.362,.117),p(.051,.553,.058)],collar)
  }
  b.motion=Animation.portrait
  head(b,p)
  if(b.close){
    if(reading){
      for(const s of sides){
        const path=[[.009,.709,.116],[.054,.715,.105],[.057,.687,.104],
          [.019,.686,.112],[.009,.709,.116]]
        b.wire(path.map(([x,y,z])=>p(s*x,y,z)),.0018,frames,4)
        b.rod(p(s*.054,.712,.105),p(s*.084,.714,.014),.0017,frames,4)
      }
    }else{
      // Sweep the longer locks behind the jaw and over the collar.
      contour(b,p,[[.506,.087,.053,-.131],[.589,.098,.075,-.091],
        [.708,.089,.078,-.045],[.798,.082,.094,-.01]],hair,10)
      for(const s of sides)b.rod(p(s*.078,.763,.036),p(s*.091,.57,.026),.021,hair,7,.017)
    }
  }
  b.motion=Animation.fixed
}
export function traveller(level,reading=false){
  const b=new Body(level)
  sitting(b,reading)
  return b.finish()
}
