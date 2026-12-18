import {Body,Animation,Finish as f,paint,sides,lerp} from './train-body.js'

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

// A single continuous surface carries the brow, cheekbones, sockets,
// nose and jaw. Eye and lip contours sit on that same fitted surface.
const skull=[
  [.599,.024,.032,.048],[.607,.042,.05,.043],[.617,.054,.069,.03],
  [.631,.061,.076,.025],[.643,.064,.082,.021],[.657,.067,.087,.015],
  [.668,.07,.091,.013],[.676,.073,.094,.011],[.686,.075,.096,.009],
  [.696,.077,.098,.008],[.705,.078,.099,.007],[.713,.079,.1,.007],
  [.723,.08,.102,.006],[.735,.081,.104,.006],[.756,.081,.103,.006],
  [.778,.078,.103,.004],[.809,.07,.091,.003],[.833,.052,.069,.001],
  [.847,.032,.043,0],[.855,.009,.013,0]
]
const sclera=paint(0xb4a396,f.skin,.456,0)
const lip=paint(0x99584a,f.skin,.56,0)
function gaussian(x,y){return Math.exp(-x*x-y*y)}
function sculpt(x,y,d){
  const u=Math.abs(x)
  return d+.0078*gaussian((u-.041)/.021,(y-.681)/.017)
    -.0071*gaussian((u-.032)/.019,(y-.705)/.012)
    +.0048*gaussian((u-.031)/.026,(y-.721)/.01)
    +.0122*gaussian(x/.01,(y-.697)/.026)
    +.0191*gaussian(x/.014,(y-.676)/.009)
    +.0067*gaussian(x/.026,(y-.649)/.013)
}
function facePoint(x,y){
  const index=skull.findIndex(row=>row[0]>y)
  const lo=skull[Math.max(0,index-1)],hi=skull[Math.max(1,index)]
  const [_,w,d,z]=lerp(lo,hi,(y-lo[0])/(hi[0]-lo[0]))
  return sculpt(x,y,z+d*Math.sqrt(Math.max(0,1-x*x/(w*w))))
}
function portrait(b,p){
  const count=30
  const rows=skull.map(([h,w,d,z])=>Array.from({length:count},(_,i)=>{
    const a=Math.PI*2*i/count,s=Math.sin(a),c=Math.cos(a)
    const x=w*s,v=z+d*c
    return p(x,h,c>0?sculpt(x,h,v):v)
  }))
  const normals=rows.map((row,k)=>row.map((_,i)=>{
    const a=row[(i+count-1)%count],c=row[(i+1)%count]
    const l=rows[Math.max(0,k-1)][i],r=rows[Math.min(k+1,rows.length-1)][i]
    const x=c[0]-a[0],y=c[2]-a[2]
    const dx=r[0]-l[0],dy=r[1]-l[1],dz=r[2]-l[2]
    return normal(-y*dy,y*dx-x*dz,x*dy)
  }))
  b.loft(rows,normals,skin)
  b.face(rows[0].slice().reverse(),skin)
  for(const s of sides){
    const pt=(x,y,h=.002)=>p(s*x,y,facePoint(x,y)+h)
    // Narrow dark lashes and recessed pupils keep the gaze soft,
    // including when seen across a bright platform at night.
    const rim=[[.016,.703],[.022,.706],[.033,.708],[.041,.707],[.049,.704]]
    const under=[[.016,.703],[.022,.701],[.033,.7],[.041,.701],[.049,.704]]
    const top=rim.map(([x,y])=>pt(x,y)),bottom=under.map(([x,y])=>pt(x,y))
    b.face([bottom[0],bottom[1],top[1]],sclera)
    b.skin(bottom.slice(1,4),top.slice(1,4),sclera,false)
    b.face([bottom[3],bottom[4],top[3]],sclera)
    b.tube(top,[.0008,.0012,.0014,.0012,.0007],hair,4)
    b.tube(bottom,[.0008,.0011,.0013,.0011,.0005],lip,4)
    const iris=Array.from({length:8},(_,i)=>{
      const v=i*Math.PI*.25
      return pt(.032+.0051*Math.cos(v),.704+.00385*Math.sin(v),.0036)
    })
    b.face(iris,pupil)
    b.tube([[.013,.718],[.024,.723],[.038,.725],[.049,.723],[.058,.719]]
      .map(([x,y])=>pt(x,y,.0016)),[.0017,.0029,.0026,.002,.0008],hair,5)
    const mouth=[[0,.645],[.007,.645],[.016,.646],[.022,.647]]
    b.tube(mouth.map(([x,y])=>pt(x,y,.0018)),[.0015,.0018,.0012,.0006],shade,4)
    b.tube(mouth.map(([x,y])=>pt(x,y-.002,.0017)),[.0022,.0023,.0016,.0005],lip,5)
    b.rod(pt(.005,.67),pt(.012,.67),.0018,shade,5)
    const ear=[[.07,.678,.017],[.078,.681,.018],[.082,.703,.024],
      [.08,.719,.013],[.076,.707,-.004],[.073,.69,.002]]
    b.tube(ear.map(([x,y,z])=>p(s*x,y,z)),[.007,.009,.009,.01,.008,.005],skin,6)
    b.rod(p(s*.078,.685,.01),p(s*.08,.711,.012),.006,shade,6,.008)
    b.rod(p(s*.071,.71,.009),p(s*.074,.78,.012),.007,hair,6,.015)
  }
}
function head(b,p){
  const n=b.close?18:6
  b.rod(p(0,.519,-.009),p(0,.671,.011),.056,skin,n,.046,false)
  if(b.close)portrait(b,p)
  else contour(b,p,[
    [.607,.048,.066,.052],[.696,.078,.094,.021],[.758,.081,.102,.013],[.823,.055,.067,.011]
  ],skin,n)
  contour(b,p,[
    [.657,.064,.042,-.044],[.712,.081,.069,-.032],[.752,.085,.092,-.002],
    [.782,.086,.107,.006],[.82,.074,.091,.005],[.846,.052,.066,.002],
    [.859,.018,.029,.001],[.861,.009,.016,0]
  ],hair,n)
  if(!b.close)return
  for(const s of sides){
    for(let i=0;i<4;i++){
      const x=.011+i*.015
      const tip=.751+i*.004
      b.tube([p(s*(x-.011),.822,.068-x*.361),p(s*x,.786,.114-x*.274),
        p(s*(x+.006),tip,.113-x*.386)],[.011,.012,.002],hair,5)
    }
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
    const hip=p(s*.085,.012,-.034)
    if(!b.close){
      b.rod(hip,knee,.093,material,n,.073,false)
      b.rod(knee,ankle,.073,material,n,.046)
      b.rod(shoulder,elbow,.061,top,n,.047)
      b.rod(elbow,wrist,.045,top,n,.033)
      b.rod(wrist,hand,.029,skin,n,.022)
      continue
    }
    const ankleCuff=p(ankle[0],-.349,.257)
    b.tube([hip,lerp(hip,knee,.31),lerp(hip,knee,.68),lerp(hip,knee,.856),
      p(knee[0],.022,.291),p(knee[0],-.023,.311),p(knee[0],-.088,.306),
      p(knee[0],-.131,.286),p(ankle[0],-.249,.276),p(ankle[0],-.292,.267),
      p(ankle[0],-.309,.267),p(ankle[0],-.323,.267),ankleCuff,ankle],
      [.08,.088,.081,.079,.079,.07,.067,.069,.055,.051,.055,.053,.055,.046],material,9)
    b.tube([p(shoulder[0]*.81,.506,-.031),shoulder,p(shoulder[0]*1.104,.441,.009),
      lerp(shoulder,elbow,.551),lerp(shoulder,elbow,.784),
      p(elbow[0],elbow[1]+.013,elbow[2]-.007),lerp(elbow,wrist,.19),
      lerp(elbow,wrist,.351),lerp(elbow,wrist,.62),lerp(elbow,wrist,.793),
      lerp(elbow,wrist,.872),lerp(elbow,wrist,.928),wrist],
      [.026,.064,.066,.061,.058,.055,.052,.047,.044,.038,.04,.038,.033],top,8)
    b.tube([lerp(elbow,wrist,.874),lerp(elbow,wrist,.931),wrist],
      [.041,.039,.035],hem,8)
    b.tube([lerp(elbow,wrist,.952),wrist,lerp(wrist,hand,.532),hand],
      [.032,.029,.027,.024],skin,8)
    for(let f=0;f<4;f++){
      const gap=f*.009
      const a=reading?p(s*.043,.349-gap,.25):p(s*(.105-gap),.081,.319)
      const c=reading?p(s*.037,.35-gap,.262):p(s*(.107-gap),.067,.348)
      const d=reading?p(s*(.014+.002*f),.348-gap,.266):p(s*(.107-gap),.046,.353)
      b.tube([a,c,d],[.007,.0055,.004],skin,5)
    }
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
    if(b.close){
      b.box(-.024,.408,.253,.027,.039,.003,frames)
      for(const y of [.399,.416])b.rod([-.024,y,.254],[-.024,y,.257],.006,jeans)
    }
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
